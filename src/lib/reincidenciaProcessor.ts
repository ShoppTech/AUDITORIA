export const REINC_REQUIRED_COLUMNS = [
  'Código', 'Nome', 'Telefone', 'Estado', 'Cidade',
  'Bairro', 'Logradouro', 'Reinc', 'Defeito', 'Técnico', 'Data'
];

export interface ReincidenciaRow {
  Código: string;
  Nome: string;
  Telefone: string;
  Estado: string;
  Cidade: string;
  Bairro: string;
  Logradouro: string;
  Reinc: string;
  Defeito: string;
  'Técnico': string;
  Data: string;
  reincCount: number;
  [key: string]: unknown;
}

export interface ReincTotals {
  totalRegistros: number;
  totalReincidencias: number;
  reinc2: number;
  reinc3: number;
  reinc4plus: number;
}

export interface ReincByTecnico {
  tecnico: string;
  total: number;
  reinc2: number;
  reinc3: number;
  reinc4plus: number;
  defeitos: Record<string, number>;
}

export interface ReincByDefeito {
  defeito: string;
  total: number;
}

export interface ReincByCidade {
  cidade: string;
  total: number;
}

export interface ReincProcessedData {
  totals: ReincTotals;
  byTecnico: ReincByTecnico[];
  byDefeito: ReincByDefeito[];
  byCidade: ReincByCidade[];
  rawRows: ReincidenciaRow[];
}

export function processReincidencia(rows: Record<string, string>[]): ReincProcessedData {
  const validRows = rows.filter(row => row.Nome && row.Nome.trim() !== '');

  const processed: ReincidenciaRow[] = validRows.map(row => ({
    ...row,
    reincCount: parseInt(row.Reinc) || 0,
  })) as ReincidenciaRow[];

  const totals: ReincTotals = {
    totalRegistros: processed.length,
    totalReincidencias: processed.reduce((sum, r) => sum + r.reincCount, 0),
    reinc2: processed.filter(r => r.reincCount === 2).length,
    reinc3: processed.filter(r => r.reincCount === 3).length,
    reinc4plus: processed.filter(r => r.reincCount >= 4).length,
  };

  // By Técnico
  const byTecMap: Record<string, ReincByTecnico> = {};
  processed.forEach(row => {
    const tec = (row['Técnico'] || '').trim();
    if (!tec) return;
    if (!byTecMap[tec]) {
      byTecMap[tec] = { tecnico: tec, total: 0, reinc2: 0, reinc3: 0, reinc4plus: 0, defeitos: {} };
    }
    byTecMap[tec].total++;
    if (row.reincCount === 2) byTecMap[tec].reinc2++;
    else if (row.reincCount === 3) byTecMap[tec].reinc3++;
    else if (row.reincCount >= 4) byTecMap[tec].reinc4plus++;
    const defeito = (row.Defeito || '').trim();
    if (defeito) byTecMap[tec].defeitos[defeito] = (byTecMap[tec].defeitos[defeito] || 0) + 1;
  });

  // By Defeito
  const byDefMap: Record<string, number> = {};
  processed.forEach(row => {
    const defeito = (row.Defeito || '').trim();
    if (defeito) byDefMap[defeito] = (byDefMap[defeito] || 0) + 1;
  });

  // By Cidade
  const byCidMap: Record<string, number> = {};
  processed.forEach(row => {
    const cidade = (row.Cidade || '').trim();
    if (cidade) byCidMap[cidade] = (byCidMap[cidade] || 0) + 1;
  });

  return {
    totals,
    byTecnico: Object.values(byTecMap).sort((a, b) => b.total - a.total),
    byDefeito: Object.entries(byDefMap).map(([defeito, total]) => ({ defeito, total })).sort((a, b) => b.total - a.total),
    byCidade: Object.entries(byCidMap).map(([cidade, total]) => ({ cidade, total })).sort((a, b) => b.total - a.total),
    rawRows: processed,
  };
}
