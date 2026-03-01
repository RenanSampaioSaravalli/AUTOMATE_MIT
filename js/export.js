/**
 * MIT JSON Exporter - Generates JSON files matching the official MIT import schema.
 * File naming: {CNPJ_8digits}-MIT-{YYYYMM}.json
 */
class MITExporter {

    /**
     * Generate the MIT-compatible JSON object from a company's data.
     */
    static toJSON(company) {
        const json = {};

        // PeriodoApuracao (required)
        json.PeriodoApuracao = {
            MesApuracao: parseInt(company.periodoApuracao.mesApuracao),
            AnoApuracao: parseInt(company.periodoApuracao.anoApuracao)
        };

        // ListaEventosEspeciais (optional)
        if (company.listaEventosEspeciais && company.listaEventosEspeciais.length > 0) {
            json.ListaEventosEspeciais = company.listaEventosEspeciais.map(e => ({
                IdEvento: parseInt(e.idEvento),
                DiaEvento: parseInt(e.diaEvento),
                TipoEvento: parseInt(e.tipoEvento)
            }));
        }

        // DadosIniciais (required)
        json.DadosIniciais = this._buildDadosIniciais(company);

        // Debitos (required if SemMovimento is false)
        if (!company.dadosIniciais.semMovimento) {
            const debitos = this._buildDebitos(company);
            if (debitos) {
                json.Debitos = debitos;
            }
        }

        // ListaSuspensoes (optional)
        if (company.listaSuspensoes && company.listaSuspensoes.length > 0) {
            json.ListaSuspensoes = this._buildSuspensoes(company.listaSuspensoes);
        }

        return json;
    }

    static _buildDadosIniciais(company) {
        const di = company.dadosIniciais;
        const result = {
            SemMovimento: Boolean(di.semMovimento),
            QualificacaoPj: parseInt(di.qualificacaoPj)
        };

        // TributacaoLucro: required if SemMovimento=false and QualificacaoPj != 11
        if (!di.semMovimento && parseInt(di.qualificacaoPj) !== 11 && di.tributacaoLucro) {
            result.TributacaoLucro = parseInt(di.tributacaoLucro);
        }

        // VariacoesMonetarias: required if SemMovimento=false
        if (!di.semMovimento && di.variacoesMonetarias) {
            result.VariacoesMonetarias = parseInt(di.variacoesMonetarias);
        }

        // RegimePisCofins
        if (di.regimePisCofins) {
            result.RegimePisCofins = parseInt(di.regimePisCofins);
        }

        // ResponsavelApuracao (required)
        result.ResponsavelApuracao = this._buildResponsavel(di.responsavelApuracao);

        return result;
    }

    static _buildResponsavel(resp) {
        const result = {
            CpfResponsavel: String(resp.cpfResponsavel || '')
        };

        // TelResponsavel (optional)
        if (resp.telResponsavel && (resp.telResponsavel.ddd || resp.telResponsavel.numTelefone)) {
            result.TelResponsavel = {
                Ddd: String(resp.telResponsavel.ddd || ''),
                NumTelefone: String(resp.telResponsavel.numTelefone || '')
            };
        }

        // EmailResponsavel (optional)
        if (resp.emailResponsavel) {
            result.EmailResponsavel = String(resp.emailResponsavel);
        }

        // RegistroCrc (optional)
        if (resp.registroCrc && (resp.registroCrc.ufRegistro || resp.registroCrc.numRegistro)) {
            result.RegistroCrc = {
                UfRegistro: String(resp.registroCrc.ufRegistro || ''),
                NumRegistro: String(resp.registroCrc.numRegistro || '')
            };
        }

        return result;
    }

    static _buildDebitos(company) {
        const debitos = {};
        let hasAny = false;
        let globalIdDebito = 1; // Sequential counter across ALL tax types

        // BalancoLucroReal
        if (company.debitos.balancoLucroReal !== undefined) {
            debitos.BalancoLucroReal = Boolean(company.debitos.balancoLucroReal);
        }

        // Each tax type - IDs are assigned sequentially across all types
        for (const [key, config] of Object.entries(MIT_CODES.taxTypes)) {
            const taxData = company.debitos[key];
            if (!taxData) continue;

            const hasListaDebitos = taxData.listaDebitos && taxData.listaDebitos.length > 0;
            const hasListaApos = taxData.listaDebitosAposEvento && taxData.listaDebitosAposEvento.length > 0;

            if (hasListaDebitos || hasListaApos) {
                hasAny = true;
                const taxObj = {};

                if (hasListaDebitos) {
                    taxObj.ListaDebitos = taxData.listaDebitos.map(d => {
                        const item = this._mapDebitItem(d, config.fieldsDebitos);
                        item.IdDebito = globalIdDebito++;
                        return item;
                    });
                }

                if (hasListaApos) {
                    taxObj.ListaDebitosAposEvento = taxData.listaDebitosAposEvento.map(d => {
                        const item = this._mapDebitItem(d, config.fieldsAposEvento);
                        item.IdDebito = globalIdDebito++;
                        return item;
                    });
                }

                debitos[config.jsonKey] = taxObj;
            }
        }

        return hasAny ? debitos : null;
    }

    static _mapDebitItem(debit, fields) {
        const obj = {};

        for (const field of fields) {
            const value = debit[field];
            if (value === undefined || value === null || value === '') continue;

            const jsonKey = MIT_CODES.fieldJsonKeys[field];
            const type = MIT_CODES.fieldTypes[field];

            if (type === 'integer') {
                const parsed = parseInt(value);
                if (!isNaN(parsed)) obj[jsonKey] = parsed;
            } else if (type === 'number') {
                const parsed = parseFloat(value);
                if (!isNaN(parsed)) obj[jsonKey] = Math.round(parsed * 100) / 100;
            } else {
                obj[jsonKey] = String(value);
            }
        }

        return obj;
    }

    static _buildSuspensoes(suspensoes) {
        return suspensoes.map(s => {
            const obj = {
                TipoSuspensao: parseInt(s.tipoSuspensao),
                NumeroProcesso: String(s.numeroProcesso || '')
            };

            // Judicial-specific fields
            if (parseInt(s.tipoSuspensao) === 2) {
                if (s.motivoSuspensao) obj.MotivoSuspensao = parseInt(s.motivoSuspensao);
                if (parseInt(s.motivoSuspensao) !== 2 && s.comDeposito !== undefined) {
                    obj.ComDeposito = Boolean(s.comDeposito);
                }
                if (s.processoTerceiro !== undefined) obj.ProcessoTerceiro = Boolean(s.processoTerceiro);
                if (s.dataDecisao) obj.DataDecisao = parseInt(s.dataDecisao);
                if (s.varaJudiciaria) obj.VaraJudiciaria = parseInt(s.varaJudiciaria);
                if (s.codigoMunicipioSj) obj.CodigoMunicipioSj = String(s.codigoMunicipioSj);
            }

            // ListaDebitosSuspensos (required)
            obj.ListaDebitosSuspensos = (s.listaDebitosSuspensos || []).map(ds => ({
                IdDebitoSuspenso: parseInt(ds.idDebitoSuspenso),
                ValorSuspenso: Math.round((parseFloat(ds.valorSuspenso) || 0) * 100) / 100
            }));

            return obj;
        });
    }

    /**
     * Download the JSON file for a single company.
     * Filename: {CNPJ_8digits}-MIT-{YYYYMM}.json
     */
    static download(company) {
        const json = this.toJSON(company);
        const cnpjDigits = (company.cnpj || '00000000').replace(/\D/g, '');
        const cnpjRaiz = cnpjDigits.substring(0, 8).padEnd(8, '0');
        const mes = String(company.periodoApuracao.mesApuracao).padStart(2, '0');
        const ano = company.periodoApuracao.anoApuracao;
        const filename = `${cnpjRaiz}-MIT-${ano}${mes}.json`;

        const content = JSON.stringify(json, null, 2);
        const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        setTimeout(() => URL.revokeObjectURL(url), 100);
        return filename;
    }

    /**
     * Download JSON files for all companies.
     */
    static downloadAll(companies) {
        const filenames = [];
        companies.forEach((c, i) => {
            setTimeout(() => {
                filenames.push(this.download(c));
            }, i * 200); // stagger downloads
        });
        return filenames;
    }
}
