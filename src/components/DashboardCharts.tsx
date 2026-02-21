import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell
} from "recharts";
import type { ProcessedData } from "@/lib/csvProcessor";
import { formatDuration } from "@/lib/csvProcessor";

interface DashboardChartsProps {
  data: ProcessedData;
}

const PURPLE_SHADES = ['#8b5cf6','#7c3aed','#6d28d9','#5b21b6','#4c1d95','#6366f1','#4f46e5','#4338ca','#3730a3','#312e81'];
const GREEN_SHADES = ['#10b981','#059669','#047857','#065f46','#064e3b','#14b8a6','#0d9488','#0f766e','#115e59','#134e4a'];
const TIME_COLORS = ['#10b981','#34d399','#fbbf24','#fb923c','#f87171','#ef4444'];

const DashboardCharts = ({ data }: DashboardChartsProps) => {
  const top10Operators = data.byOperator.slice(0, 10).map(op => ({
    name: op.operador,
    total: op.total,
    tempoMedio: op.tempoMedio
  }));

  const top10Techs = data.byTechnician.slice(0, 10).map(t => ({
    name: t.tecnico,
    total: t.total,
    tempoMedio: t.tempoMedio,
    mediaPorDia: t.mediaPorDia
  }));

  const fastestTechs = data.byTechnician
    .filter(t => t.total >= 10 && t.tempoMedio > 0)
    .sort((a, b) => a.tempoMedio - b.tempoMedio)
    .slice(0, 10)
    .map(t => ({ name: t.tecnico, tempoMedio: Math.round(t.tempoMedio * 10) / 10, total: t.total }));

  // Time distribution from raw data
  const intervals = [
    { label: '0-15min', min: 0, max: 15 },
    { label: '15-30min', min: 15, max: 30 },
    { label: '30-45min', min: 30, max: 45 },
    { label: '45-60min', min: 45, max: 60 },
    { label: '1-2h', min: 60, max: 120 },
    { label: '2h+', min: 120, max: Infinity },
  ];
  const rowsWithTime = data.rawRows.filter(r => r.duracao > 0);
  const timeDist = intervals.map(interval => {
    const count = rowsWithTime.filter(r => r.duracao >= interval.min && r.duracao < interval.max).length;
    return { name: interval.label, value: count, pct: rowsWithTime.length > 0 ? Math.round(count / rowsWithTime.length * 100) : 0 };
  });

  const lineData = data.byDate.map(d => ({
    name: d.data,
    Total: d.total,
    Estrutural: d.estrutural,
    Manutenção: d.manutencao,
    'Não Estrutural': d.naoEstrutural
  }));

  return (
    <>
      {/* Top charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-card rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-1">🏆 Top 10 Melhores Operadores</h3>
          <p className="text-muted-foreground text-xs mb-4">Ranking por quantidade de O.S. realizadas</p>
          <div className="h-[300px]">
            <ResponsiveContainer>
              <BarChart data={top10Operators} layout="vertical" margin={{ left: 60 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} width={60} />
                <Tooltip formatter={(value: number, _: string, props: { payload: { tempoMedio: number } }) => [
                  `${value} O.S. | Tempo médio: ${props.payload.tempoMedio > 0 ? formatDuration(props.payload.tempoMedio) : 'N/A'}`,
                  'Total'
                ]} />
                <Bar dataKey="total" radius={[0, 8, 8, 0]}>
                  {top10Operators.map((_, i) => <Cell key={i} fill={PURPLE_SHADES[i % PURPLE_SHADES.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-1">👨‍🔧 Top 10 Melhores Técnicos</h3>
          <p className="text-muted-foreground text-xs mb-4">Ranking por produtividade individual</p>
          <div className="h-[300px]">
            <ResponsiveContainer>
              <BarChart data={top10Techs} layout="vertical" margin={{ left: 60 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} width={60} />
                <Tooltip formatter={(value: number, _: string, props: { payload: { tempoMedio: number; mediaPorDia: string } }) => [
                  `${value} O.S. | Média/dia: ${props.payload.mediaPorDia}`,
                  'Total'
                ]} />
                <Bar dataKey="total" radius={[0, 8, 8, 0]}>
                  {top10Techs.map((_, i) => <Cell key={i} fill={GREEN_SHADES[i % GREEN_SHADES.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Second charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-card rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-1">⚡ Técnicos Mais Rápidos</h3>
          <p className="text-muted-foreground text-xs mb-4">Menor tempo médio por O.S. (mínimo 10 O.S.)</p>
          <div className="h-[300px]">
            <ResponsiveContainer>
              <BarChart data={fastestTechs} layout="vertical" margin={{ left: 60 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} label={{ value: 'Minutos', position: 'insideBottom', offset: -5, style: { fontSize: 11, fontWeight: 'bold' } }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} width={60} />
                <Tooltip formatter={(value: number, _: string, props: { payload: { total: number } }) => [
                  `${formatDuration(value)} | Total: ${props.payload.total} O.S.`,
                  'Tempo médio'
                ]} />
                <Bar dataKey="tempoMedio" fill="#f59e0b" radius={[0, 8, 8, 0]} stroke="#d97706" strokeWidth={2} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-1">📊 Distribuição de Tempo de Execução</h3>
          <p className="text-muted-foreground text-xs mb-4">Como os tempos de atendimento estão distribuídos</p>
          <div className="h-[300px]">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={timeDist} dataKey="value" nameKey="name" cx="40%" cy="50%" innerRadius={60} outerRadius={100} strokeWidth={3} stroke="#fff">
                  {timeDist.map((_, i) => <Cell key={i} fill={TIME_COLORS[i]} />)}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [`${value} O.S.`, name]} />
                <Legend layout="vertical" verticalAlign="middle" align="right"
                  formatter={(value: string, entry: any) => `${value} (${entry?.payload?.pct ?? 0}%)`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Line chart */}
      <div className="bg-card rounded-lg p-6 shadow-sm mb-8">
        <h3 className="text-lg font-semibold text-foreground mb-4">📈 Evolução de Produção por Data</h3>
        <div className="h-[350px]">
          <ResponsiveContainer>
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Total" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Estrutural" stroke="#48bb78" strokeWidth={2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="Manutenção" stroke="#4299e1" strokeWidth={2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="Não Estrutural" stroke="#ed8936" strokeWidth={2} dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

export default DashboardCharts;
