import { useState } from "react";
import { ChevronDown, ChevronRight, HardHat, AlertTriangle, Flame, User, MapPin, Calendar } from "lucide-react";
import type { ReincByTecnico, ReincidenciaRow } from "@/lib/reincidenciaProcessor";

interface ReincidenciaTableProps {
  tecnicos: ReincByTecnico[];
  rawRows: ReincidenciaRow[];
}

const ReincidenciaTable = ({ tecnicos, rawRows }: ReincidenciaTableProps) => {
  const [expandedTec, setExpandedTec] = useState<string | null>(null);
  const [showClients, setShowClients] = useState(false);

  return (
    <div className="bg-card rounded-xl shadow-sm overflow-hidden">
      <div className="p-6 border-b border-border">
        <h3 className="text-lg font-bold text-foreground">👨‍🔧 Detalhamento por Técnico</h3>
        <p className="text-sm text-muted-foreground mt-1">Clique para expandir e ver os detalhes completos</p>
      </div>

      <div className="divide-y divide-border">
        {tecnicos.map(tec => {
          const isOpen = expandedTec === tec.tecnico;
          const topDefeitos = Object.entries(tec.defeitos).sort((a, b) => b[1] - a[1]);
          const tecRows = rawRows.filter(r => (r['Técnico'] || '').trim() === tec.tecnico);

          return (
            <div key={tec.tecnico}>
              <button
                onClick={() => { setExpandedTec(isOpen ? null : tec.tecnico); setShowClients(false); }}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-secondary/50 transition-colors text-left"
              >
                {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <span className="font-semibold text-foreground flex-1">{tec.tecnico}</span>
                <span className="text-sm font-bold text-primary">{tec.total} reinc.</span>
              </button>

              {isOpen && (
                <div className="px-6 pb-5 space-y-4">
                  {/* Distribution Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        label: "REINC. 2x", value: tec.reinc2,
                        pct: ((tec.reinc2 / tec.total) * 100).toFixed(1),
                        icon: HardHat,
                        bg: "bg-gradient-to-br from-blue-50 to-sky-100",
                        border: "border-l-4 border-sky-400",
                        textColor: "text-sky-700", valueColor: "text-sky-800",
                        badgeBg: "bg-sky-200/60 text-sky-800",
                      },
                      {
                        label: "REINC. 3x", value: tec.reinc3,
                        pct: ((tec.reinc3 / tec.total) * 100).toFixed(1),
                        icon: AlertTriangle,
                        bg: "bg-gradient-to-br from-amber-50 to-orange-100",
                        border: "border-l-4 border-amber-400",
                        textColor: "text-amber-700", valueColor: "text-amber-800",
                        badgeBg: "bg-amber-200/60 text-amber-800",
                      },
                      {
                        label: "REINC. 4x+", value: tec.reinc4plus,
                        pct: ((tec.reinc4plus / tec.total) * 100).toFixed(1),
                        icon: Flame,
                        bg: "bg-gradient-to-br from-red-50 to-rose-100",
                        border: "border-l-4 border-rose-400",
                        textColor: "text-rose-700", valueColor: "text-rose-800",
                        badgeBg: "bg-rose-200/60 text-rose-800",
                      },
                    ].map(card => {
                      const Icon = card.icon;
                      return (
                        <div key={card.label} className={`${card.bg} ${card.border} rounded-xl p-4 text-center relative overflow-hidden shadow-sm`}>
                          <Icon className={`absolute top-3 right-3 h-7 w-7 opacity-10 ${card.valueColor}`} />
                          <div className={`text-[11px] font-semibold tracking-wide uppercase mb-1 ${card.textColor}`}>{card.label}</div>
                          <div className={`text-3xl font-extrabold ${card.valueColor}`}>{card.value}</div>
                          <div className={`inline-block mt-2 text-[11px] font-semibold rounded-full px-2.5 py-0.5 ${card.badgeBg}`}>{card.pct}%</div>
                        </div>
                      );
                    })}
                  </div>


                  {/* Collapsible: Client Details */}
                  <div>
                    <button
                      onClick={() => setShowClients(!showClients)}
                      className="w-full flex items-center gap-2 bg-card border border-border p-3 rounded-md font-semibold text-sm text-primary hover:bg-primary/5 transition-colors"
                    >
                      {showClients ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      <User className="h-4 w-4" />
                      📋 Detalhamento Completo ({tecRows.length} registros)
                    </button>
                    {showClients && (
                      <div className="mt-2 bg-card border border-border rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-secondary/50 text-left">
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide">Cliente</th>
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide">Cidade</th>
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide">Bairro</th>
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide text-center">Reinc.</th>
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide">Defeito</th>
                                <th className="px-4 py-3 font-semibold text-foreground text-xs uppercase tracking-wide">Data</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {tecRows.map((row, idx) => {
                                const reincBg = row.reincCount >= 4
                                  ? "bg-rose-50 text-rose-700"
                                  : row.reincCount === 3
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-sky-50 text-sky-700";
                                return (
                                  <tr key={idx} className="hover:bg-secondary/30 transition-colors">
                                    <td className="px-4 py-3">
                                      <div className="font-medium text-foreground">{row.Nome}</div>
                                      <div className="text-[11px] text-muted-foreground">{row.Código}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      <div className="flex items-center gap-1.5 text-foreground">
                                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                        {row.Cidade}
                                      </div>
                                    </td>
                                    <td className="px-4 py-3 text-foreground">{row.Bairro}</td>
                                    <td className="px-4 py-3 text-center">
                                      <span className={`inline-block font-bold text-xs px-2.5 py-1 rounded-full ${reincBg}`}>
                                        {row.reincCount}x
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-foreground">{row.Defeito}</td>
                                    <td className="px-4 py-3">
                                      <div className="flex items-center gap-1.5 text-foreground">
                                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                        {row.Data}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReincidenciaTable;
