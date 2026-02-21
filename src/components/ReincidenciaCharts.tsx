import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import type { ReincProcessedData } from "@/lib/reincidenciaProcessor";

interface ReincidenciaChartsProps {
  data: ReincProcessedData;
}

const COLORS = [
  'hsl(263, 70%, 58%)', 'hsl(211, 68%, 57%)', 'hsl(145, 63%, 49%)',
  'hsl(25, 83%, 57%)', 'hsl(38, 92%, 50%)', 'hsl(340, 65%, 55%)',
  'hsl(180, 55%, 45%)', 'hsl(290, 50%, 55%)',
];

const ReincidenciaCharts = ({ data }: ReincidenciaChartsProps) => {
  const topTecnicos = data.byTecnico.slice(0, 10);
  const topDefeitos = data.byDefeito.slice(0, 8);
  const topCidades = data.byCidade.slice(0, 6);

  return (
    <div className="space-y-6 mb-8">
      {/* Row 1: Técnico bar + Defeito pie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-foreground mb-4">📊 Reincidências por Técnico</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topTecnicos} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="tecnico" width={60} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-foreground mb-4">🔧 Distribuição por Defeito</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={topDefeitos}
                dataKey="total"
                nameKey="defeito"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label={({ defeito, percent }) => `${defeito.substring(0, 12)}${defeito.length > 12 ? '..' : ''} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
                fontSize={10}
              >
                {topDefeitos.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Cidades */}
      <div className="bg-card rounded-xl p-6 shadow-sm">
        <h3 className="text-base font-bold text-foreground mb-4">🏙️ Reincidências por Cidade</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={topCidades}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="cidade" tick={{ fontSize: 12 }} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="total" radius={[4, 4, 0, 0]}>
              {topCidades.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ReincidenciaCharts;
