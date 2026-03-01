/**
 * MIT Reference Data - Tax codes, qualifications, and field configurations.
 */
const MIT_CODES = {
    qualificacaoPj: {
        1: 'PJ em geral',
        2: 'Ag. Fomento/Banco',
        3: 'Cooperativa de Crédito',
        4: 'Soc. Corretora de Seguros',
        5: 'Soc. Seguradora/Capitaliz.',
        6: 'Ent. Prev. Complementar s/ fins',
        7: 'Sociedade Cooperativa',
        8: 'Coop. Produção/Consumo',
        9: 'Autarquia/Fundação Pública',
        10: 'Empresa Pública/Econ. Mista',
        11: 'Estado/DF/Município/Adm. Direta',
        12: 'Mais de uma qualificação'
    },

    tributacaoLucro: {
        1: 'Real Anual',
        2: 'Real Trimestral',
        3: 'Presumido',
        4: 'Arbitrado',
        5: 'Imune do IRPJ',
        6: 'Isenta do IRPJ',
        7: 'Simples Nacional'
    },

    variacoesMonetarias: {
        1: 'Regime de Caixa',
        2: 'Regime de Competência',
        3: 'Caixa - Elevada oscilação câmbio'
    },

    regimePisCofins: {
        1: 'Não-cumulativa',
        2: 'Cumulativa',
        3: 'Não-cumulativa e Cumulativa',
        4: 'Não se aplica'
    },

    tipoEvento: {
        1: 'Extinção',
        2: 'Fusão',
        3: 'Cisão Total',
        4: 'Cisão Parcial',
        5: 'Incorporação (incorporada)',
        6: 'Incorporação (incorporadora)'
    },

    tipoSuspensao: {
        1: 'Administrativa',
        2: 'Judicial'
    },

    motivoSuspensao: {
        1: 'Liminar em Mandado de Segurança',
        2: 'Depósito judicial do montante integral',
        4: 'Antecipação de tutela',
        5: 'Liminar em Medida Cautelar',
        8: 'Sentença em MS favorável',
        9: 'Sentença em Ação Ord. favorável (TRF)',
        10: 'Acórdão do TRF favorável',
        11: 'Acórdão do STJ em RE favorável',
        12: 'Acórdão do STF em RE favorável',
        13: 'Sentença 1ª inst. não transitada'
    },

    ufOptions: [
        'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS',
        'MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC',
        'SP','SE','TO'
    ],

    // Tax type configurations with their specific fields
    taxTypes: {
        irpj: {
            label: 'IRPJ',
            jsonKey: 'Irpj',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'anoPostergado', 'trimPostergado', 'anoDebito', 'cnpjScp', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'anoPostergado', 'trimPostergado', 'anoDebito', 'cnpjScp', 'valorDebito']
        },
        csll: {
            label: 'CSLL',
            jsonKey: 'Csll',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'anoPostergado', 'trimPostergado', 'anoDebito', 'cnpjScp', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'anoPostergado', 'trimPostergado', 'anoDebito', 'cnpjScp', 'valorDebito']
        },
        irrf: {
            label: 'IRRF',
            jsonKey: 'Irrf',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'valorDebito']
        },
        ipi: {
            label: 'IPI',
            jsonKey: 'Ipi',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'cnpjEstabelecimento', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'cnpjEstabelecimento', 'valorDebito']
        },
        iof: {
            label: 'IOF',
            jsonKey: 'Iof',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'paDebito', 'codigoMunicipioOuro', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'paDebito', 'codigoMunicipioOuro', 'valorDebito']
        },
        pisPasep: {
            label: 'PIS/PASEP',
            jsonKey: 'PisPasep',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'paDebito', 'cnpjScp', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'paDebito', 'cnpjScp', 'valorDebito']
        },
        cofins: {
            label: 'COFINS',
            jsonKey: 'Cofins',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'paDebito', 'cnpjScp', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'paDebito', 'cnpjScp', 'valorDebito']
        },
        contribuicoesDiversas: {
            label: 'Contrib. Diversas',
            jsonKey: 'ContribuicoesDiversas',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'paDebito', 'cnpjEstabelecimento', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'paDebito', 'cnpjEstabelecimento', 'valorDebito']
        },
        cpss: {
            label: 'CPSS',
            jsonKey: 'Cpss',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'paDebito', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'paDebito', 'valorDebito']
        },
        retPagamentoUnificado: {
            label: 'RET/Pgto Unificado',
            jsonKey: 'RetPagamentoUnificado',
            fieldsDebitos: ['idDebito', 'idEventoDebito', 'codigoDebito', 'cnpjIncorporacao', 'valorDebito'],
            fieldsAposEvento: ['idDebito', 'codigoDebito', 'cnpjIncorporacao', 'valorDebito']
        }
    },

    fieldLabels: {
        idDebito: 'ID',
        idEventoDebito: 'ID Evento',
        codigoDebito: 'Cód. Débito',
        valorDebito: 'Valor (R$)',
        anoPostergado: 'Ano Posterg.',
        trimPostergado: 'Trim. Posterg.',
        anoDebito: 'Ano Débito',
        cnpjScp: 'CNPJ SCP',
        cnpjEstabelecimento: 'CNPJ Estab.',
        cnpjIncorporacao: 'CNPJ Incorp.',
        paDebito: 'PA Débito',
        codigoMunicipioOuro: 'Cód. Mun. Ouro'
    },

    // Maps field names to JSON output types
    fieldTypes: {
        idDebito: 'integer',
        idEventoDebito: 'integer',
        codigoDebito: 'string',
        valorDebito: 'number',
        anoPostergado: 'integer',
        trimPostergado: 'integer',
        anoDebito: 'integer',
        cnpjScp: 'string',
        cnpjEstabelecimento: 'string',
        cnpjIncorporacao: 'string',
        paDebito: 'integer',
        codigoMunicipioOuro: 'string'
    },

    // Maps camelCase field names to PascalCase JSON keys
    fieldJsonKeys: {
        idDebito: 'IdDebito',
        idEventoDebito: 'IdEventoDebito',
        codigoDebito: 'CodigoDebito',
        valorDebito: 'ValorDebito',
        anoPostergado: 'AnoPostergado',
        trimPostergado: 'TrimPostergado',
        anoDebito: 'AnoDebito',
        cnpjScp: 'CnpjScp',
        cnpjEstabelecimento: 'CnpjEstabelecimento',
        cnpjIncorporacao: 'CnpjIncorporacao',
        paDebito: 'PaDebito',
        codigoMunicipioOuro: 'CodigoMunicipioOuro'
    },

    // Integer fields that need parseInt in nested data paths
    integerFields: new Set([
        'mesApuracao', 'anoApuracao', 'qualificacaoPj', 'tributacaoLucro',
        'variacoesMonetarias', 'regimePisCofins', 'tipoSuspensao', 'motivoSuspensao',
        'idEvento', 'diaEvento', 'tipoEvento', 'idDebito', 'idEventoDebito',
        'paDebito', 'anoPostergado', 'trimPostergado', 'anoDebito',
        'dataDecisao', 'varaJudiciaria', 'idDebitoSuspenso'
    ]),

    floatFields: new Set(['valorDebito', 'valorSuspenso']),

    booleanFields: new Set([
        'semMovimento', 'balancoLucroReal', 'comDeposito', 'processoTerceiro'
    ])
};
