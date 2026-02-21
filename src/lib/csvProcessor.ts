export const BASE_ESTRUTURAL = [
  'INST. FTTH',
  'MUDANÇA COBRADA',
  'MUDANÇA GRATIS',
  'REATIVAÇÃO FTTH ISENTO',
  'REATIVAÇÃO FTTH COBRADO',
  'NEGOCIAÇÃO/COBRANÇA'
];

export const BASE_MANUTENCAO = [
  'REDE PARADA',
  'ROMPIMENTO',
  'EXPANSAO CTO',
  'VIABILIDADE',
  'EXPANSAO DE PON',
  'ACOMPANHAR TROCA DE POSTE DA ENEL'
];

export const REQUIRED_COLUMNS = [
  'DATA', 'OPERADOR', 'Tecnico_01', 'Tecnico_02', 'Cliente',
  'Endereço', 'Nº ', 'Bairro', 'Tipo OS', 'Enviado',
  'Status', 'Início', 'Fim', 'Dur.', 'Observações Gerais', 'Validação'
];

export type BaseType = 'estrutural' | 'manutencao' | 'naoEstrutural';

export interface ProcessedRow {
  DATA: string;
  OPERADOR: string;
  Tecnico_01: string;
  Tecnico_02: string;
  Cliente: string;
  'Tipo OS': string;
  'Dur.': string;
  Status: string;
  baseType: BaseType;
  duracao: number;
  [key: string]: unknown;
}

export interface Totals {
  total: number;
  estrutural: number;
  manutencao: number;
  naoEstrutural: number;
  naoFeito: number;
}

export interface OperatorData {
  operador: string;
  total: number;
  estrutural: number;
  manutencao: number;
  naoEstrutural: number;
  naoFeito: number;
  tempoTotal: number;
  countComTempo: number;
  tempoMedio: number;
  porTipo: Record<string, number>;
  porData: Record<string, number>;
  porDataBase: Record<string, { estrutural: number; manutencao: number; naoEstrutural: number; naoFeito: number }>;
  totalDias: number;
  mediaPorDia: string;
  tecnicos: string[];
}

export interface DateData {
  data: string;
  total: number;
  estrutural: number;
  manutencao: number;
  naoEstrutural: number;
}

export interface TechnicianData {
  tecnico: string;
  operadores: string;
  equipes: string[];
  total: number;
  estrutural: number;
  manutencao: number;
  naoEstrutural: number;
  naoFeito: number;
  porTipo: Record<string, number>;
  porData: Record<string, number>;
  porDataBase: Record<string, { estrutural: number; manutencao: number; naoEstrutural: number; naoFeito: number }>;
  totalDias: number;
  mediaPorDia: string;
  tempoTotal: number;
  countComTempo: number;
  tempoMedio: number;
}

export interface ProcessedData {
  totals: Totals;
  byDate: DateData[];
  byOperator: OperatorData[];
  byTechnician: TechnicianData[];
  rawRows: ProcessedRow[];
}

export function parseDuration(durStr: string): number {
  if (!durStr || durStr.trim() === '') return 0;
  const parts = durStr.split(':');
  if (parts.length < 2) return 0;
  const hours = parseInt(parts[0]) || 0;
  const minutes = parseInt(parts[1]) || 0;
  const seconds = parts.length === 3 ? (parseInt(parts[2]) || 0) : 0;
  return hours * 60 + minutes + seconds / 60;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours > 0) return `${hours}h ${mins}min`;
  return `${mins}min`;
}

export function classifyBase(tipoOS: string): BaseType {
  if (!tipoOS || tipoOS.trim() === '') return 'naoEstrutural';
  const normalized = tipoOS.toUpperCase().trim().replace(/\s+/g, ' ');
  if (BASE_ESTRUTURAL.some(b => normalized.includes(b))) return 'estrutural';
  if (BASE_MANUTENCAO.some(b => normalized.includes(b))) return 'manutencao';
  return 'naoEstrutural';
}

export function processData(rows: Record<string, string>[]): ProcessedData {
  const validRows = rows.filter(row => row.DATA && row.DATA.trim() !== '');

  const processed: ProcessedRow[] = validRows.map(row => ({
    ...row,
    baseType: classifyBase(row['Tipo OS']),
    duracao: parseDuration(row['Dur.'])
  })) as ProcessedRow[];

  const normalizedStatus = (s: string) => (s || '').toUpperCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const totals: Totals = {
    total: processed.filter(r => normalizedStatus(r.Status) === 'FEITO').length,
    estrutural: processed.filter(r => normalizedStatus(r.Status) === 'FEITO' && r.baseType === 'estrutural').length,
    manutencao: processed.filter(r => normalizedStatus(r.Status) === 'FEITO' && r.baseType === 'manutencao').length,
    naoEstrutural: processed.filter(r => normalizedStatus(r.Status) === 'FEITO' && r.baseType === 'naoEstrutural').length,
    naoFeito: processed.filter(r => normalizedStatus(r.Status) === 'NAO FEITO').length
  };

  // By date (only FEITO)
  const byDateMap: Record<string, DateData> = {};
  processed.forEach(row => {
    if (normalizedStatus(row.Status) !== 'FEITO') return;
    const date = row.DATA;
    if (!byDateMap[date]) {
      byDateMap[date] = { data: date, total: 0, estrutural: 0, manutencao: 0, naoEstrutural: 0 };
    }
    byDateMap[date].total++;
    byDateMap[date][row.baseType]++;
  });

  // By operator
  const byOperatorMapRaw: Record<string, {
    operador: string;
    total: number; estrutural: number; manutencao: number; naoEstrutural: number; naoFeito: number;
    tempoTotal: number; countComTempo: number;
    porTipo: Record<string, number>;
    porData: Record<string, number>;
    porDataBase: Record<string, { estrutural: number; manutencao: number; naoEstrutural: number; naoFeito: number }>;
    diasTrabalhados: Set<string>;
    tecnicos: Set<string>;
  }> = {};
  processed.forEach(row => {
    const op = row.OPERADOR;
    if (!byOperatorMapRaw[op]) {
      byOperatorMapRaw[op] = {
        operador: op, total: 0, estrutural: 0, manutencao: 0, naoEstrutural: 0, naoFeito: 0,
        tempoTotal: 0, countComTempo: 0,
        porTipo: {}, porData: {}, porDataBase: {},
        diasTrabalhados: new Set(), tecnicos: new Set()
      };
    }
    const o = byOperatorMapRaw[op];
    const stat = normalizedStatus(row.Status);

    if (!o.porDataBase[row.DATA]) o.porDataBase[row.DATA] = { estrutural: 0, manutencao: 0, naoEstrutural: 0, naoFeito: 0 };

    if (stat === 'FEITO') {
      o.total++;
      o[row.baseType]++;
      if (row.duracao > 0) { o.tempoTotal += row.duracao; o.countComTempo++; }
      const tipoRaw = (row['Tipo OS'] || '').trim().toUpperCase().replace(/\s+/g, ' ');
      o.porTipo[tipoRaw] = (o.porTipo[tipoRaw] || 0) + 1;
      o.porData[row.DATA] = (o.porData[row.DATA] || 0) + 1;
      o.porDataBase[row.DATA][row.baseType]++;
      o.diasTrabalhados.add(row.DATA);
    } else if (stat === 'NAO FEITO') {
      o.naoFeito++;
      o.porDataBase[row.DATA].naoFeito++;
    }

    const tec1 = (row.Tecnico_01 || '').trim();
    const tec2 = (row.Tecnico_02 || '').trim();
    if (tec1) o.tecnicos.add(tec1);
    if (tec2) o.tecnicos.add(tec2);
  });
  const byOperatorMap: Record<string, OperatorData> = {};
  Object.values(byOperatorMapRaw).forEach(o => {
    byOperatorMap[o.operador] = {
      operador: o.operador, total: o.total, estrutural: o.estrutural, manutencao: o.manutencao, naoEstrutural: o.naoEstrutural, naoFeito: o.naoFeito,
      tempoTotal: o.tempoTotal, countComTempo: o.countComTempo,
      tempoMedio: o.countComTempo > 0 ? o.tempoTotal / o.countComTempo : 0,
      porTipo: o.porTipo, porData: o.porData, porDataBase: o.porDataBase,
      totalDias: o.diasTrabalhados.size,
      mediaPorDia: o.diasTrabalhados.size > 0 ? (o.total / o.diasTrabalhados.size).toFixed(1) : '0.0',
      tecnicos: Array.from(o.tecnicos)
    };
  });

  // By technician
  const byTechMap: Record<string, {
    tecnico: string;
    operadores: Set<string>;
    equipes: Set<string>;
    total: number;
    estrutural: number;
    manutencao: number;
    naoEstrutural: number;
    naoFeito: number;
    porTipo: Record<string, number>;
    porData: Record<string, number>;
    porDataBase: Record<string, { estrutural: number; manutencao: number; naoEstrutural: number; naoFeito: number }>;
    diasTrabalhados: Set<string>;
    tempoTotal: number;
    countComTempo: number;
  }> = {};

  const addTech = (techName: string, row: ProcessedRow, equipe: string) => {
    if (!techName) return;
    if (!byTechMap[techName]) {
      byTechMap[techName] = {
        tecnico: techName,
        operadores: new Set(),
        equipes: new Set(),
        total: 0, estrutural: 0, manutencao: 0, naoEstrutural: 0, naoFeito: 0,
        porTipo: {}, porData: {}, porDataBase: {},
        diasTrabalhados: new Set(),
        tempoTotal: 0, countComTempo: 0
      };
    }
    const t = byTechMap[techName];
    t.operadores.add(row.OPERADOR);
    t.equipes.add(equipe);

    const stat = normalizedStatus(row.Status);

    if (!t.porDataBase[row.DATA]) t.porDataBase[row.DATA] = { estrutural: 0, manutencao: 0, naoEstrutural: 0, naoFeito: 0 };

    if (stat === 'FEITO') {
      t.total++;
      t[row.baseType]++;
      if (row.duracao > 0) { t.tempoTotal += row.duracao; t.countComTempo++; }
      const tipoRaw = (row['Tipo OS'] || '').trim().toUpperCase().replace(/\s+/g, ' ');
      t.porTipo[tipoRaw] = (t.porTipo[tipoRaw] || 0) + 1;
      t.porData[row.DATA] = (t.porData[row.DATA] || 0) + 1;
      t.porDataBase[row.DATA][row.baseType]++;
      t.diasTrabalhados.add(row.DATA);
    } else if (stat === 'NAO FEITO') {
      t.naoFeito++;
      t.porDataBase[row.DATA].naoFeito++;
    }
  };

  processed.forEach(row => {
    const tec1 = (row.Tecnico_01 || '').trim();
    const tec2 = (row.Tecnico_02 || '').trim();
    const equipe = tec2 ? `${tec1} + ${tec2}` : tec1;
    if (tec1) addTech(tec1, row, equipe);
    if (tec2) addTech(tec2, row, equipe);
  });

  const byTechnician: TechnicianData[] = Object.values(byTechMap)
    .map(t => ({
      tecnico: t.tecnico,
      operadores: Array.from(t.operadores).join(', '),
      equipes: Array.from(t.equipes),
      total: t.total,
      estrutural: t.estrutural,
      manutencao: t.manutencao,
      naoEstrutural: t.naoEstrutural,
      naoFeito: t.naoFeito,
      porTipo: t.porTipo,
      porData: t.porData,
      porDataBase: t.porDataBase,
      totalDias: t.diasTrabalhados.size,
      mediaPorDia: t.diasTrabalhados.size > 0 ? (t.total / t.diasTrabalhados.size).toFixed(1) : '0.0',
      tempoTotal: t.tempoTotal,
      countComTempo: t.countComTempo,
      tempoMedio: t.countComTempo > 0 ? t.tempoTotal / t.countComTempo : 0
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totals,
    byDate: Object.values(byDateMap).sort((a, b) => a.data.localeCompare(b.data)),
    byOperator: Object.values(byOperatorMap).sort((a, b) => b.total - a.total),
    byTechnician,
    rawRows: processed
  };
}
