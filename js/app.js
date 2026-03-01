/**
 * MIT Debt Management Application
 * Main application: company CRUD, spreadsheet rendering, detail forms, event handling.
 */
class MITApp {
    constructor() {
        this.companies = [];
        this.nextId = 1;
        this.expandedId = null;
        this.activeMainTab = 'config';
        this.activeDebitTab = 'irpj';
        this.init();
    }

    // ==================== Initialization ====================

    init() {
        this.load();
        this.bindGlobalEvents();
        this.bindTableEvents();
        this.render();
    }

    bindGlobalEvents() {
        document.getElementById('btnAddCompany').addEventListener('click', () => this.addCompany());
        document.getElementById('btnExportAll').addEventListener('click', () => this.exportAll());
        document.getElementById('btnSave').addEventListener('click', () => {
            this.save();
            this.showToast('Dados salvos com sucesso!', 'success');
        });
        document.getElementById('btnClearAll').addEventListener('click', () => {
            if (confirm('Tem certeza que deseja limpar TODOS os dados? Esta ação não pode ser desfeita.')) {
                this.companies = [];
                this.nextId = 1;
                this.expandedId = null;
                this.save();
                this.render();
                this.showToast('Todos os dados foram removidos.');
            }
        });

        // CSV Import
        const csvInput = document.getElementById('csvFileInput');
        document.getElementById('btnImportCSV').addEventListener('click', () => csvInput.click());
        csvInput.addEventListener('change', (e) => this.handleCSVImport(e));
    }

    /**
     * Event delegation on the table body - bound once, works after re-renders.
     */
    bindTableEvents() {
        const tbody = document.getElementById('tableBody');

        // Click events (buttons, tabs)
        tbody.addEventListener('click', (e) => {
            // Tab clicks
            const tab = e.target.closest('[data-maintab]');
            if (tab) {
                this.activeMainTab = tab.dataset.maintab;
                this.render();
                return;
            }
            const subtab = e.target.closest('[data-subtab]');
            if (subtab) {
                this.activeDebitTab = subtab.dataset.subtab;
                this.render();
                return;
            }

            // Action buttons
            const target = e.target.closest('[data-action]');
            if (!target) return;
            this.handleAction(target);
        });

        // Change events (inputs, selects)
        tbody.addEventListener('change', (e) => this.handleFieldChange(e.target));

        // Input event for CNPJ mask
        tbody.addEventListener('input', (e) => {
            if (e.target.classList.contains('cnpj-mask')) {
                const pos = e.target.selectionStart;
                const digits = e.target.value.replace(/\D/g, '').substring(0, 14);
                e.target.value = this.formatCNPJ(digits);
            }
        });
    }

    // ==================== Action Handler ====================

    handleAction(target) {
        const action = target.dataset.action;
        const id = target.dataset.id ? parseInt(target.dataset.id) : null;
        const company = this.expandedId ? this.getCompany(this.expandedId) : null;

        switch (action) {
            case 'toggle':
                this.toggleExpand(id);
                break;

            case 'export':
                this.exportCompany(id);
                break;

            case 'delete':
                this.deleteCompany(id);
                break;

            case 'addEvento':
                if (company) {
                    const nextEvId = company.listaEventosEspeciais.length + 1;
                    company.listaEventosEspeciais.push({
                        idEvento: nextEvId, diaEvento: 1, tipoEvento: 1
                    });
                    this.save();
                    this.render();
                }
                break;

            case 'removeEvento':
                if (company) {
                    company.listaEventosEspeciais.splice(parseInt(target.dataset.index), 1);
                    // Re-sequence IDs
                    company.listaEventosEspeciais.forEach((ev, i) => ev.idEvento = i + 1);
                    this.save();
                    this.render();
                }
                break;

            case 'addDebit': {
                if (!company) break;
                const taxType = target.dataset.taxtype;
                const listType = target.dataset.listtype;
                const taxData = company.debitos[taxType];
                // IdDebito is global across ALL tax types
                const maxId = this.getGlobalMaxDebitId(company);
                const newDebit = { idDebito: maxId + 1, codigoDebito: '', valorDebito: 0 };
                if (listType === 'listaDebitos' && company.listaEventosEspeciais.length > 0) {
                    newDebit.idEventoDebito = 1;
                }
                taxData[listType].push(newDebit);
                this.save();
                this.render();
                break;
            }

            case 'removeDebit': {
                if (!company) break;
                company.debitos[target.dataset.taxtype][target.dataset.listtype]
                    .splice(parseInt(target.dataset.index), 1);
                this.save();
                this.render();
                break;
            }

            case 'addSuspensao':
                if (company) {
                    company.listaSuspensoes.push({
                        tipoSuspensao: 1, motivoSuspensao: 1,
                        comDeposito: false, processoTerceiro: false,
                        dataDecisao: '', varaJudiciaria: '',
                        codigoMunicipioSj: '', numeroProcesso: '',
                        listaDebitosSuspensos: []
                    });
                    this.save();
                    this.render();
                }
                break;

            case 'removeSuspensao':
                if (company) {
                    company.listaSuspensoes.splice(parseInt(target.dataset.index), 1);
                    this.save();
                    this.render();
                }
                break;

            case 'addDebitoSuspenso':
                if (company) {
                    const si = parseInt(target.dataset.suspindex);
                    company.listaSuspensoes[si].listaDebitosSuspensos.push({
                        idDebitoSuspenso: 1, valorSuspenso: 0
                    });
                    this.save();
                    this.render();
                }
                break;

            case 'removeDebitoSuspenso':
                if (company) {
                    const si2 = parseInt(target.dataset.suspindex);
                    const di2 = parseInt(target.dataset.dsindex);
                    company.listaSuspensoes[si2].listaDebitosSuspensos.splice(di2, 1);
                    this.save();
                    this.render();
                }
                break;
        }
    }

    // ==================== Field Change Handler ====================

    handleFieldChange(input) {
        // Inline table fields (nome, cnpj)
        if (input.dataset.field) {
            const id = parseInt(input.dataset.id);
            const company = this.getCompany(id);
            if (!company) return;

            if (input.dataset.field === 'cnpj') {
                company.cnpj = input.value.replace(/\D/g, '').substring(0, 14);
                input.value = this.formatCNPJ(company.cnpj);
            } else {
                company[input.dataset.field] = input.value;
            }
            this.save();
            return;
        }

        // Detail panel fields via data-path
        if (input.dataset.path) {
            const company = this.getCompany(this.expandedId);
            if (!company) return;

            this.setNestedValue(company, input.dataset.path, input.value);
            this.save();

            // Re-render if structural field changed (affects visible UI)
            const lastKey = input.dataset.path.split('.').pop();
            if (['tipoSuspensao', 'semMovimento'].includes(lastKey)) {
                this.render();
            } else {
                // Update totals in the spreadsheet row without full re-render
                this.updateRowTotals(this.expandedId);
            }
        }
    }

    // ==================== Data Management ====================

    createDefaultCompany() {
        const now = new Date();
        return {
            id: this.nextId++,
            nome: '',
            cnpj: '',
            periodoApuracao: {
                mesApuracao: now.getMonth() + 1,
                anoApuracao: now.getFullYear()
            },
            listaEventosEspeciais: [],
            dadosIniciais: {
                semMovimento: false,
                qualificacaoPj: 1,
                tributacaoLucro: 1,
                variacoesMonetarias: 1,
                regimePisCofins: 1,
                responsavelApuracao: {
                    cpfResponsavel: '',
                    telResponsavel: { ddd: '', numTelefone: '' },
                    emailResponsavel: '',
                    registroCrc: { ufRegistro: '', numRegistro: '' }
                }
            },
            debitos: {
                balancoLucroReal: false,
                irpj: { listaDebitos: [], listaDebitosAposEvento: [] },
                csll: { listaDebitos: [], listaDebitosAposEvento: [] },
                irrf: { listaDebitos: [], listaDebitosAposEvento: [] },
                ipi: { listaDebitos: [], listaDebitosAposEvento: [] },
                iof: { listaDebitos: [], listaDebitosAposEvento: [] },
                pisPasep: { listaDebitos: [], listaDebitosAposEvento: [] },
                cofins: { listaDebitos: [], listaDebitosAposEvento: [] },
                contribuicoesDiversas: { listaDebitos: [], listaDebitosAposEvento: [] },
                cpss: { listaDebitos: [], listaDebitosAposEvento: [] },
                retPagamentoUnificado: { listaDebitos: [], listaDebitosAposEvento: [] }
            },
            listaSuspensoes: []
        };
    }

    addCompany() {
        const company = this.createDefaultCompany();
        this.companies.push(company);
        this.expandedId = company.id;
        this.activeMainTab = 'config';
        this.save();
        this.render();
    }

    deleteCompany(id) {
        if (!confirm('Remover esta empresa e todos os seus dados?')) return;
        this.companies = this.companies.filter(c => c.id !== id);
        if (this.expandedId === id) this.expandedId = null;
        this.save();
        this.render();
    }

    getCompany(id) {
        return this.companies.find(c => c.id === id);
    }

    toggleExpand(id) {
        if (this.expandedId === id) {
            this.expandedId = null;
        } else {
            this.expandedId = id;
            this.activeMainTab = 'config';
            this.activeDebitTab = 'irpj';
        }
        this.render();
    }

    setNestedValue(obj, path, rawValue) {
        const parts = path.split('.');
        let current = obj;

        for (let i = 0; i < parts.length - 1; i++) {
            const key = isNaN(parts[i]) ? parts[i] : parseInt(parts[i]);
            current = current[key];
            if (!current) return;
        }

        const lastKey = parts[parts.length - 1];
        let value = rawValue;

        // Type coercion based on field name
        if (MIT_CODES.booleanFields.has(lastKey)) {
            value = rawValue === 'true' || rawValue === true;
        } else if (MIT_CODES.integerFields.has(lastKey)) {
            value = rawValue === '' ? '' : parseInt(rawValue);
        } else if (MIT_CODES.floatFields.has(lastKey)) {
            value = rawValue === '' ? '' : parseFloat(rawValue);
        }

        current[lastKey] = value;
    }

    // ==================== Calculations ====================

    /**
     * Get the highest IdDebito across ALL tax types for a company.
     */
    getGlobalMaxDebitId(company) {
        let maxId = 0;
        for (const key of Object.keys(MIT_CODES.taxTypes)) {
            const taxData = company.debitos[key];
            if (!taxData) continue;
            for (const d of (taxData.listaDebitos || [])) {
                maxId = Math.max(maxId, parseInt(d.idDebito) || 0);
            }
            for (const d of (taxData.listaDebitosAposEvento || [])) {
                maxId = Math.max(maxId, parseInt(d.idDebito) || 0);
            }
        }
        return maxId;
    }

    getTaxTotal(company, taxType) {
        const data = company.debitos[taxType];
        if (!data) return 0;
        let total = 0;
        (data.listaDebitos || []).forEach(d => total += parseFloat(d.valorDebito) || 0);
        (data.listaDebitosAposEvento || []).forEach(d => total += parseFloat(d.valorDebito) || 0);
        return Math.round(total * 100) / 100;
    }

    getOthersTotal(company) {
        return ['ipi', 'iof', 'contribuicoesDiversas', 'cpss', 'retPagamentoUnificado']
            .reduce((sum, t) => sum + this.getTaxTotal(company, t), 0);
    }

    getGrandTotal(company) {
        return Object.keys(MIT_CODES.taxTypes)
            .reduce((sum, t) => sum + this.getTaxTotal(company, t), 0);
    }

    // ==================== Rendering ====================

    render() {
        const tbody = document.getElementById('tableBody');
        const emptyState = document.getElementById('emptyState');
        const wrapper = document.querySelector('.spreadsheet-wrapper');
        const count = document.getElementById('companyCount');

        count.textContent = `${this.companies.length} empresa${this.companies.length !== 1 ? 's' : ''}`;

        if (this.companies.length === 0) {
            tbody.innerHTML = '';
            emptyState.style.display = 'block';
            wrapper.style.display = 'none';
            return;
        }

        emptyState.style.display = 'none';
        wrapper.style.display = 'block';

        let html = '';
        this.companies.forEach((company, index) => {
            html += this.renderCompanyRow(company, index);
            if (this.expandedId === company.id) {
                html += `<tr class="detail-row"><td colspan="15">${this.renderDetail(company)}</td></tr>`;
            }
        });

        tbody.innerHTML = html;
    }

    renderCompanyRow(company, index) {
        const isExpanded = this.expandedId === company.id;
        const irpj = this.getTaxTotal(company, 'irpj');
        const csll = this.getTaxTotal(company, 'csll');
        const irrf = this.getTaxTotal(company, 'irrf');
        const pis = this.getTaxTotal(company, 'pisPasep');
        const cofins = this.getTaxTotal(company, 'cofins');
        const outros = this.getOthersTotal(company);
        const total = this.getGrandTotal(company);

        return `
        <tr class="company-row ${isExpanded ? 'expanded' : ''}" data-id="${company.id}">
            <td class="text-center">
                <button class="btn-expand ${isExpanded ? 'expanded' : ''}" data-action="toggle" data-id="${company.id}">
                    ${isExpanded ? '▼' : '▶'}
                </button>
            </td>
            <td class="text-center">${index + 1}</td>
            <td>
                <input type="text" class="inline-edit" value="${this.esc(company.nome)}"
                    placeholder="Nome da empresa" data-field="nome" data-id="${company.id}">
            </td>
            <td>
                <input type="text" class="inline-edit cnpj-mask" value="${this.formatCNPJ(company.cnpj)}"
                    placeholder="00.000.000/0000-00" data-field="cnpj" data-id="${company.id}" maxlength="18">
            </td>
            <td class="text-center">${String(company.periodoApuracao.mesApuracao).padStart(2, '0')}/${company.periodoApuracao.anoApuracao}</td>
            <td class="text-center">${company.dadosIniciais.qualificacaoPj}</td>
            <td class="text-center">${company.dadosIniciais.semMovimento ? '-' : (company.dadosIniciais.tributacaoLucro || '-')}</td>
            <td class="text-right amount-cell ${irpj > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(irpj)}</td>
            <td class="text-right amount-cell ${csll > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(csll)}</td>
            <td class="text-right amount-cell ${irrf > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(irrf)}</td>
            <td class="text-right amount-cell ${pis > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(pis)}</td>
            <td class="text-right amount-cell ${cofins > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(cofins)}</td>
            <td class="text-right amount-cell ${outros > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(outros)}</td>
            <td class="text-right amount-cell font-bold ${total > 0 ? 'amount-positive' : 'amount-zero'}">${this.fmtCur(total)}</td>
            <td class="text-center">
                <button class="btn-export" data-action="export" data-id="${company.id}" title="Exportar JSON para MIT">📥 JSON</button>
                <button class="btn-delete-row" data-action="delete" data-id="${company.id}" title="Remover empresa">✕</button>
            </td>
        </tr>`;
    }

    updateRowTotals(companyId) {
        const row = document.querySelector(`tr.company-row[data-id="${companyId}"]`);
        if (!row) return;
        const company = this.getCompany(companyId);
        if (!company) return;

        const cells = row.querySelectorAll('.amount-cell');
        const values = [
            this.getTaxTotal(company, 'irpj'),
            this.getTaxTotal(company, 'csll'),
            this.getTaxTotal(company, 'irrf'),
            this.getTaxTotal(company, 'pisPasep'),
            this.getTaxTotal(company, 'cofins'),
            this.getOthersTotal(company),
            this.getGrandTotal(company)
        ];

        cells.forEach((cell, i) => {
            cell.textContent = this.fmtCur(values[i]);
            cell.classList.toggle('amount-positive', values[i] > 0);
            cell.classList.toggle('amount-zero', values[i] === 0);
        });
    }

    // ==================== Detail Panel ====================

    renderDetail(company) {
        const tab = this.activeMainTab;
        let html = `<div class="detail-panel" data-company-id="${company.id}">`;

        // Main tabs
        html += `<div class="tabs">`;
        html += `<button class="tab ${tab === 'config' ? 'active' : ''}" data-maintab="config">⚙️ Configuração</button>`;
        html += `<button class="tab ${tab === 'eventos' ? 'active' : ''}" data-maintab="eventos">📅 Eventos Especiais</button>`;
        html += `<button class="tab ${tab === 'debitos' ? 'active' : ''}" data-maintab="debitos">💰 Débitos</button>`;
        html += `<button class="tab ${tab === 'suspensoes' ? 'active' : ''}" data-maintab="suspensoes">⏸️ Suspensões</button>`;
        html += `</div>`;

        html += `<div class="tab-content">`;
        switch (tab) {
            case 'config': html += this.renderConfigTab(company); break;
            case 'eventos': html += this.renderEventosTab(company); break;
            case 'debitos': html += this.renderDebitosTab(company); break;
            case 'suspensoes': html += this.renderSuspensoesTab(company); break;
        }
        html += `</div></div>`;
        return html;
    }

    renderConfigTab(company) {
        const di = company.dadosIniciais;
        const pa = company.periodoApuracao;
        const resp = di.responsavelApuracao;

        let html = '';

        // Período
        html += `<div class="section-header">Período de Apuração</div>`;
        html += `<div class="form-grid">`;
        html += this.fg('Mês', `<select data-path="periodoApuracao.mesApuracao">${this.monthOpts(pa.mesApuracao)}</select>`);
        html += this.fg('Ano', `<input type="number" value="${pa.anoApuracao}" min="2025" data-path="periodoApuracao.anoApuracao">`);
        html += `</div>`;

        // Dados Iniciais
        html += `<div class="section-header">Dados Iniciais</div>`;
        html += `<div class="form-grid">`;
        html += this.fg('Sem Movimento', `<select data-path="dadosIniciais.semMovimento">
            <option value="false" ${!di.semMovimento ? 'selected' : ''}>Não</option>
            <option value="true" ${di.semMovimento ? 'selected' : ''}>Sim</option>
        </select>`);
        html += this.fg('Qualificação PJ', `<select data-path="dadosIniciais.qualificacaoPj">${this.selOpts(MIT_CODES.qualificacaoPj, di.qualificacaoPj)}</select>`);

        if (!di.semMovimento) {
            html += this.fg('Tributação do Lucro', `<select data-path="dadosIniciais.tributacaoLucro">${this.selOpts(MIT_CODES.tributacaoLucro, di.tributacaoLucro)}</select>`);
            html += this.fg('Variações Monetárias', `<select data-path="dadosIniciais.variacoesMonetarias">${this.selOpts(MIT_CODES.variacoesMonetarias, di.variacoesMonetarias)}</select>`);
            html += this.fg('Regime PIS/COFINS', `<select data-path="dadosIniciais.regimePisCofins">${this.selOpts(MIT_CODES.regimePisCofins, di.regimePisCofins)}</select>`);
        }
        html += `</div>`;

        // Responsável
        html += `<div class="section-header">Responsável pela Apuração</div>`;
        html += `<div class="form-grid">`;
        html += this.fg('CPF (11 dígitos)', `<input type="text" value="${this.esc(resp.cpfResponsavel)}" maxlength="11" placeholder="00000000000" data-path="dadosIniciais.responsavelApuracao.cpfResponsavel">`);
        html += this.fg('DDD', `<input type="text" value="${this.esc(resp.telResponsavel.ddd)}" maxlength="2" placeholder="00" data-path="dadosIniciais.responsavelApuracao.telResponsavel.ddd">`);
        html += this.fg('Telefone', `<input type="text" value="${this.esc(resp.telResponsavel.numTelefone)}" maxlength="9" placeholder="000000000" data-path="dadosIniciais.responsavelApuracao.telResponsavel.numTelefone">`);
        html += this.fg('E-mail', `<input type="email" value="${this.esc(resp.emailResponsavel)}" maxlength="60" placeholder="email@exemplo.com" data-path="dadosIniciais.responsavelApuracao.emailResponsavel">`);
        html += this.fg('UF CRC', `<select data-path="dadosIniciais.responsavelApuracao.registroCrc.ufRegistro">
            <option value="">—</option>
            ${MIT_CODES.ufOptions.map(uf => `<option value="${uf}" ${resp.registroCrc.ufRegistro === uf ? 'selected' : ''}>${uf}</option>`).join('')}
        </select>`);
        html += this.fg('Nº Registro CRC', `<input type="text" value="${this.esc(resp.registroCrc.numRegistro)}" maxlength="11" data-path="dadosIniciais.responsavelApuracao.registroCrc.numRegistro">`);
        html += `</div>`;

        // Balanço Lucro Real
        if (!di.semMovimento) {
            html += `<div class="section-header">Configuração de Débitos</div>`;
            html += `<div class="form-grid">`;
            html += this.fg('Balanço/Lucro Real', `<select data-path="debitos.balancoLucroReal">
                <option value="false" ${!company.debitos.balancoLucroReal ? 'selected' : ''}>Não</option>
                <option value="true" ${company.debitos.balancoLucroReal ? 'selected' : ''}>Sim</option>
            </select>`);
            html += `</div>`;
        }

        return html;
    }

    renderEventosTab(company) {
        let html = `<div class="section-header">
            <span>Eventos Especiais (máx. 5)</span>
            ${company.listaEventosEspeciais.length < 5
                ? `<button class="btn btn-sm btn-primary" data-action="addEvento">+ Adicionar Evento</button>`
                : ''}
        </div>`;

        if (company.listaEventosEspeciais.length === 0) {
            html += `<p class="empty-message">Nenhum evento especial cadastrado.</p>`;
        } else {
            html += `<table class="debt-table"><thead><tr>
                <th style="width:100px">ID Evento</th>
                <th style="width:120px">Dia do Evento</th>
                <th>Tipo do Evento</th>
                <th style="width:60px">Ações</th>
            </tr></thead><tbody>`;

            company.listaEventosEspeciais.forEach((ev, i) => {
                html += `<tr>
                    <td><input type="number" value="${ev.idEvento}" min="1" max="5" data-path="listaEventosEspeciais.${i}.idEvento"></td>
                    <td><input type="number" value="${ev.diaEvento}" min="1" max="31" data-path="listaEventosEspeciais.${i}.diaEvento"></td>
                    <td><select data-path="listaEventosEspeciais.${i}.tipoEvento">${this.selOpts(MIT_CODES.tipoEvento, ev.tipoEvento)}</select></td>
                    <td class="text-center"><button class="btn-delete-item" data-action="removeEvento" data-index="${i}" title="Remover">✕</button></td>
                </tr>`;
            });
            html += `</tbody></table>`;
        }
        return html;
    }

    renderDebitosTab(company) {
        if (company.dadosIniciais.semMovimento) {
            return `<p class="empty-message">Apuração marcada como <strong>Sem Movimento</strong>. Não é necessário informar débitos.</p>`;
        }

        const dt = this.activeDebitTab;
        let html = `<div class="sub-tabs">`;
        for (const [key, config] of Object.entries(MIT_CODES.taxTypes)) {
            const total = this.getTaxTotal(company, key);
            const badge = total > 0 ? `<span class="badge">${this.fmtCur(total)}</span>` : '';
            html += `<button class="sub-tab ${dt === key ? 'active' : ''}" data-subtab="${key}">${config.label}${badge}</button>`;
        }
        html += `</div>`;

        const config = MIT_CODES.taxTypes[dt];
        if (config) {
            html += this.renderTaxTypeContent(company, dt, config);
        }
        return html;
    }

    renderTaxTypeContent(company, taxType, config) {
        const data = company.debitos[taxType];
        let html = '';

        // ListaDebitos
        html += `<div class="debt-section">`;
        html += `<div class="section-header">
            <span>Lista de Débitos (${data.listaDebitos.length})</span>
            <button class="btn btn-xs btn-primary" data-action="addDebit" data-taxtype="${taxType}" data-listtype="listaDebitos">+ Adicionar Débito</button>
        </div>`;
        html += this.renderDebitTable(data.listaDebitos, config.fieldsDebitos, taxType, 'listaDebitos');
        html += `</div>`;

        // ListaDebitosAposEvento
        html += `<div class="debt-section">`;
        html += `<div class="section-header">
            <span>Débitos Após Evento (${data.listaDebitosAposEvento.length})</span>
            <button class="btn btn-xs btn-primary" data-action="addDebit" data-taxtype="${taxType}" data-listtype="listaDebitosAposEvento">+ Adicionar Débito</button>
        </div>`;
        html += this.renderDebitTable(data.listaDebitosAposEvento, config.fieldsAposEvento, taxType, 'listaDebitosAposEvento');
        html += `</div>`;

        return html;
    }

    renderDebitTable(debits, fields, taxType, listType) {
        if (debits.length === 0) {
            return `<p class="empty-message">Nenhum débito cadastrado nesta lista.</p>`;
        }

        let html = `<table class="debt-table"><thead><tr>`;
        fields.forEach(f => html += `<th>${MIT_CODES.fieldLabels[f]}</th>`);
        html += `<th style="width:50px">Ações</th></tr></thead><tbody>`;

        debits.forEach((d, i) => {
            html += `<tr>`;
            fields.forEach(f => {
                const type = MIT_CODES.fieldTypes[f];
                const inputType = (type === 'integer' || type === 'number') ? 'number' : 'text';
                const step = type === 'number' ? ' step="0.01"' : '';
                const val = d[f] !== undefined && d[f] !== null ? d[f] : '';
                const maxLen = type === 'string' ? ` maxlength="${this.getMaxLength(f)}"` : '';
                html += `<td><input type="${inputType}"${step}${maxLen} value="${val}" data-path="debitos.${taxType}.${listType}.${i}.${f}"></td>`;
            });
            html += `<td class="text-center">
                <button class="btn-delete-item" data-action="removeDebit" data-taxtype="${taxType}" data-listtype="${listType}" data-index="${i}" title="Remover">✕</button>
            </td></tr>`;
        });

        html += `</tbody></table>`;
        return html;
    }

    renderSuspensoesTab(company) {
        let html = `<div class="section-header">
            <span>Suspensões (${company.listaSuspensoes.length})</span>
            <button class="btn btn-sm btn-primary" data-action="addSuspensao">+ Adicionar Suspensão</button>
        </div>`;

        if (company.listaSuspensoes.length === 0) {
            html += `<p class="empty-message">Nenhuma suspensão cadastrada.</p>`;
            return html;
        }

        company.listaSuspensoes.forEach((susp, si) => {
            const isJudicial = parseInt(susp.tipoSuspensao) === 2;

            html += `<div class="suspension-card">`;
            html += `<div class="suspension-card-header">
                <strong>⏸️ Suspensão ${si + 1}</strong>
                <button class="btn btn-xs btn-danger" data-action="removeSuspensao" data-index="${si}">✕ Remover</button>
            </div>`;

            html += `<div class="form-grid">`;
            html += this.fg('Tipo', `<select data-path="listaSuspensoes.${si}.tipoSuspensao">${this.selOpts(MIT_CODES.tipoSuspensao, susp.tipoSuspensao)}</select>`);
            html += this.fg('Nº Processo', `<input type="text" value="${this.esc(susp.numeroProcesso)}" maxlength="20" placeholder="Nº do processo" data-path="listaSuspensoes.${si}.numeroProcesso">`);

            if (isJudicial) {
                html += this.fg('Motivo', `<select data-path="listaSuspensoes.${si}.motivoSuspensao">${this.selOpts(MIT_CODES.motivoSuspensao, susp.motivoSuspensao)}</select>`);
                html += this.fg('Com Depósito', `<select data-path="listaSuspensoes.${si}.comDeposito">
                    <option value="false" ${!susp.comDeposito ? 'selected' : ''}>Não</option>
                    <option value="true" ${susp.comDeposito ? 'selected' : ''}>Sim</option>
                </select>`);
                html += this.fg('Processo Terceiro', `<select data-path="listaSuspensoes.${si}.processoTerceiro">
                    <option value="false" ${!susp.processoTerceiro ? 'selected' : ''}>Não</option>
                    <option value="true" ${susp.processoTerceiro ? 'selected' : ''}>Sim</option>
                </select>`);
                html += this.fg('Data Decisão (AAAAMMDD)', `<input type="number" value="${susp.dataDecisao || ''}" placeholder="20250101" data-path="listaSuspensoes.${si}.dataDecisao">`);
                html += this.fg('Vara Judiciária', `<input type="number" value="${susp.varaJudiciaria || ''}" min="1" data-path="listaSuspensoes.${si}.varaJudiciaria">`);
                html += this.fg('Cód. Município SJ (7 díg.)', `<input type="text" value="${this.esc(susp.codigoMunicipioSj)}" maxlength="7" data-path="listaSuspensoes.${si}.codigoMunicipioSj">`);
            }
            html += `</div>`;

            // ListaDebitosSuspensos
            html += `<div class="section-header mt-2">
                <span>Débitos Suspensos (${susp.listaDebitosSuspensos.length})</span>
                <button class="btn btn-xs btn-primary" data-action="addDebitoSuspenso" data-suspindex="${si}">+ Adicionar</button>
            </div>`;

            if (susp.listaDebitosSuspensos.length > 0) {
                html += `<table class="debt-table"><thead><tr>
                    <th>ID Débito Suspenso</th><th>Valor Suspenso (R$)</th><th style="width:50px">Ações</th>
                </tr></thead><tbody>`;
                susp.listaDebitosSuspensos.forEach((ds, di) => {
                    html += `<tr>
                        <td><input type="number" value="${ds.idDebitoSuspenso}" min="1" data-path="listaSuspensoes.${si}.listaDebitosSuspensos.${di}.idDebitoSuspenso"></td>
                        <td><input type="number" value="${ds.valorSuspenso}" step="0.01" data-path="listaSuspensoes.${si}.listaDebitosSuspensos.${di}.valorSuspenso"></td>
                        <td class="text-center"><button class="btn-delete-item" data-action="removeDebitoSuspenso" data-suspindex="${si}" data-dsindex="${di}" title="Remover">✕</button></td>
                    </tr>`;
                });
                html += `</tbody></table>`;
            } else {
                html += `<p class="empty-message">Nenhum débito suspenso.</p>`;
            }
            html += `</div>`;
        });

        return html;
    }

    // ==================== CSV Import ====================

    handleCSVImport(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const lines = event.target.result.split('\n').filter(l => l.trim());
                if (lines.length < 2) { this.showToast('CSV vazio ou inválido.', 'error'); return; }

                const headers = lines[0].split(';').map(h => h.trim().toLowerCase());
                const nameIdx = headers.findIndex(h => h.includes('empresa') || h.includes('nome') || h.includes('razao'));
                const cnpjIdx = headers.findIndex(h => h.includes('cnpj'));

                if (nameIdx === -1 && cnpjIdx === -1) {
                    this.showToast('CSV deve conter colunas "Empresa" e/ou "CNPJ".', 'error');
                    return;
                }

                let count = 0;
                for (let i = 1; i < lines.length; i++) {
                    const cols = lines[i].split(';').map(c => c.trim().replace(/^"|"$/g, ''));
                    const company = this.createDefaultCompany();
                    if (nameIdx !== -1 && cols[nameIdx]) company.nome = cols[nameIdx];
                    if (cnpjIdx !== -1 && cols[cnpjIdx]) company.cnpj = cols[cnpjIdx].replace(/\D/g, '').substring(0, 14);
                    if (company.nome || company.cnpj) {
                        this.companies.push(company);
                        count++;
                    }
                }

                this.save();
                this.render();
                this.showToast(`${count} empresa(s) importada(s) com sucesso!`, 'success');
            } catch (err) {
                this.showToast('Erro ao processar CSV: ' + err.message, 'error');
            }
        };
        reader.readAsText(file, 'UTF-8');
        e.target.value = '';
    }

    // ==================== Export ====================

    exportCompany(id) {
        const company = this.getCompany(id);
        if (!company) return;

        if (!company.cnpj || company.cnpj.length < 8) {
            this.showToast('Preencha o CNPJ antes de exportar (mínimo 8 dígitos).', 'error');
            return;
        }

        const filename = MITExporter.download(company);
        this.showToast(`Arquivo "${filename}" exportado!`, 'success');
    }

    exportAll() {
        if (this.companies.length === 0) {
            this.showToast('Nenhuma empresa para exportar.', 'error');
            return;
        }

        const invalid = this.companies.filter(c => !c.cnpj || c.cnpj.length < 8);
        if (invalid.length > 0) {
            this.showToast(`${invalid.length} empresa(s) sem CNPJ válido. Preencha antes de exportar.`, 'error');
            return;
        }

        MITExporter.downloadAll(this.companies);
        this.showToast(`Exportando ${this.companies.length} arquivo(s) JSON...`, 'success');
    }

    // ==================== Persistence ====================

    save() {
        try {
            localStorage.setItem('mit_app_companies', JSON.stringify(this.companies));
            localStorage.setItem('mit_app_nextId', String(this.nextId));
        } catch (e) {
            console.error('Erro ao salvar:', e);
        }
    }

    load() {
        try {
            const data = localStorage.getItem('mit_app_companies');
            if (data) this.companies = JSON.parse(data);
            const nextId = localStorage.getItem('mit_app_nextId');
            if (nextId) this.nextId = parseInt(nextId);
        } catch (e) {
            console.error('Erro ao carregar dados:', e);
            this.companies = [];
        }
    }

    // ==================== Helpers ====================

    fg(label, input) {
        return `<div class="form-group"><label>${label}</label>${input}</div>`;
    }

    monthOpts(selected) {
        const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                       'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
        return months.map((m, i) =>
            `<option value="${i + 1}" ${parseInt(selected) === i + 1 ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} - ${m}</option>`
        ).join('');
    }

    selOpts(options, selected) {
        return Object.entries(options).map(([k, v]) =>
            `<option value="${k}" ${String(selected) === String(k) ? 'selected' : ''}>${k} - ${v}</option>`
        ).join('');
    }

    esc(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
            .replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    fmtCur(value) {
        if (!value || value === 0) return '—';
        return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    formatCNPJ(cnpj) {
        const d = (cnpj || '').replace(/\D/g, '');
        if (d.length <= 2) return d;
        if (d.length <= 5) return d.replace(/(\d{2})(\d+)/, '$1.$2');
        if (d.length <= 8) return d.replace(/(\d{2})(\d{3})(\d+)/, '$1.$2.$3');
        if (d.length <= 12) return d.replace(/(\d{2})(\d{3})(\d{3})(\d+)/, '$1.$2.$3/$4');
        return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{1,2})/, '$1.$2.$3/$4-$5');
    }

    getMaxLength(field) {
        const lengths = {
            codigoDebito: 6, cnpjScp: 14, cnpjEstabelecimento: 6,
            cnpjIncorporacao: 14, codigoMunicipioOuro: 7
        };
        return lengths[field] || 20;
    }

    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        setTimeout(() => toast.classList.add('hidden'), 3000);
    }
}

// Boot the application
document.addEventListener('DOMContentLoaded', () => {
    window.mitApp = new MITApp();
});
