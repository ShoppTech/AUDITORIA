import { useState, useMemo } from "react";
import type { TechnicianData } from "@/lib/csvProcessor";
import { ChevronDown, ChevronRight, HardHat, Wrench, AlertTriangle, Coffee, XCircle } from "lucide-react";
import TechnicianFinancials from "./TechnicianFinancials";
import { parse, isValid, differenceInCalendarDays } from "date-fns";

interface TechnicianDetailsProps {
  technicians: TechnicianData[];
  isAdmin?: boolean;
}

function computeDiasFolga(porData: Record<string, number>): number {
  const dates = Object.keys(porData)
    .map((d) => parse(d, "dd/MM/yyyy", new Date()))
    .filter((d) => isValid(d))
    .sort((a, b) => a.getTime() - b.getTime());
  if (dates.length < 2) return 0;
  const totalCalendarDays = differenceInCalendarDays(dates[dates.length - 1], dates[0]) + 1;
  return Math.max(0, totalCalendarDays - dates.length);
}

const TechnicianCard = ({ tec, isAdmin }: { tec: TechnicianData; isAdmin?: boolean }) => {
  const [showDaily, setShowDaily] = useState(false);
  const [showTypes, setShowTypes] = useState(false);
  const diasFolga = useMemo(() => computeDiasFolga(tec.porData), [tec.porData]);

  return (
    <div className="border-l-[5px] border-team-border rounded-lg bg-background p-5 mb-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-5 flex-wrap gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <span className="text-base sm:text-[22px] font-bold text-foreground">👤 {tec.tecnico}</span>
            <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-bold">
              {tec.totalDias} {tec.totalDias === 1 ? 'DIA' : 'DIAS'} TRABALHADOS
            </span>
            {diasFolga > 0 && (
              <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                <Coffee className="h-3 w-3" />
                {diasFolga} {diasFolga === 1 ? 'DIA' : 'DIAS'} DE FOLGA
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-[13px] mb-1"><strong>Operador(es):</strong> {tec.operadores}</p>
          <p className="text-muted-foreground text-[13px] mb-2">
            <strong>{tec.equipes.length === 1 ? 'Equipe' : 'Equipes'}:</strong> {tec.equipes.join(' | ')}
          </p>
          <div className="inline-block bg-primary/10 px-3 py-2 rounded-md mt-1">
            <span className="text-primary text-[13px] font-semibold">📊 Média: {tec.mediaPorDia} O.S. por dia</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl sm:text-[42px] font-bold text-primary">{tec.total}</div>
          <div className="text-muted-foreground text-[13px] font-semibold">TOTAL DE O.S.</div>
        </div>
      </div>

      {/* Distribution Cards */}
      <div className="bg-card p-4 rounded-lg mb-4">
        <h4 className="text-sm font-bold text-foreground mb-3">📈 DISTRIBUIÇÃO E STATUS</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "BASE ESTRUTURAL",
              value: tec.estrutural,
              pct: tec.total > 0 ? ((tec.estrutural / tec.total) * 100).toFixed(1) + "%" : "0%",
              icon: HardHat,
              bg: "bg-gradient-to-br from-emerald-50 to-green-100",
              border: "border-l-4 border-emerald-400",
              textColor: "text-emerald-700",
              valueColor: "text-emerald-800",
              badgeBg: "bg-emerald-200/60 text-emerald-800",
            },
            {
              label: "BASE MANUTENÇÃO",
              value: tec.manutencao,
              pct: tec.total > 0 ? ((tec.manutencao / tec.total) * 100).toFixed(1) + "%" : "0%",
              icon: Wrench,
              bg: "bg-gradient-to-br from-blue-50 to-sky-100",
              border: "border-l-4 border-sky-400",
              textColor: "text-sky-700",
              valueColor: "text-sky-800",
              badgeBg: "bg-sky-200/60 text-sky-800",
            },
            {
              label: "BASE NÃO ESTRUTURAL",
              value: tec.naoEstrutural,
              pct: tec.total > 0 ? ((tec.naoEstrutural / tec.total) * 100).toFixed(1) + "%" : "0%",
              icon: AlertTriangle,
              bg: "bg-gradient-to-br from-amber-50 to-orange-100",
              border: "border-l-4 border-amber-400",
              textColor: "text-amber-700",
              valueColor: "text-amber-800",
              badgeBg: "bg-amber-200/60 text-amber-800",
            },
            {
              label: "❌ NÃO EXECUTADAS",
              value: tec.naoFeito,
              pct: "NÃO FEITO",
              icon: XCircle,
              bg: "bg-gradient-to-br from-red-50 to-red-100",
              border: "border-l-4 border-red-500",
              textColor: "text-red-700",
              valueColor: "text-red-800",
              badgeBg: "bg-red-200/60 text-red-800",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`${card.bg} ${card.border} rounded-xl p-4 text-center relative overflow-hidden shadow-sm`}
              >
                <Icon className={`absolute top-3 right-3 h-7 w-7 opacity-10 ${card.valueColor}`} />
                <div className={`text-[11px] font-semibold tracking-wide uppercase mb-1 ${card.textColor}`}>
                  {card.label}
                </div>
                <div className={`text-3xl font-extrabold ${card.valueColor}`}>{card.value}</div>
                <div className={`inline-block mt-2 text-[11px] font-semibold rounded-full px-2.5 py-0.5 ${card.badgeBg}`}>
                  {card.pct}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible: Daily production */}
      <div className="mb-3">
        <button
          onClick={() => setShowDaily(!showDaily)}
          className="w-full flex items-center gap-2 bg-card p-3 rounded-md font-semibold text-sm text-primary hover:bg-primary/5 transition-colors"
        >
          {showDaily ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          📅 Produção Diária ({tec.totalDias} dias trabalhados{diasFolga > 0 ? `, ${diasFolga} dias de folga` : ''})
        </button>
        {showDaily && (
          <div className="bg-card p-4 mt-2 rounded-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {Object.entries(tec.porDataBase)
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([data, base]) => {
                  const count = tec.porData?.[data] || 0;
                  return (
                    <div key={data} className="p-3 bg-background rounded border-l-[3px] border-primary text-[13px]">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold">{data}</span>
                        <strong className="text-primary">{count} O.S.</strong>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                          Estrutural: {base.estrutural}
                        </span>
                        <span className="text-[11px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-medium">
                          Manutenção: {base.manutencao}
                        </span>
                        <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-medium">
                          Não Estrutural: {base.naoEstrutural}
                        </span>
                        {base.naoFeito > 0 && (
                          <span className="text-[11px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-medium">
                            Não Feito: {base.naoFeito}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible: OS types */}
      <div className="mb-3">
        <button
          onClick={() => setShowTypes(!showTypes)}
          className="w-full flex items-center gap-2 bg-card p-3 rounded-md font-semibold text-sm text-primary hover:bg-primary/5 transition-colors"
        >
          {showTypes ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          📋 Tipos de O.S. Executados ({Object.keys(tec.porTipo).length} tipos diferentes)
        </button>
        {showTypes && (
          <div className="bg-card p-4 mt-2 rounded-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {Object.entries(tec.porTipo)
                .sort((a, b) => b[1] - a[1])
                .map(([tipo, count]) => (
                  <div key={tipo} className="flex justify-between items-center p-2 bg-background rounded text-[13px]">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{tipo}</div>
                      <div className="text-[11px] text-muted-foreground">{((count / tec.total) * 100).toFixed(1)}% do total</div>
                    </div>
                    <strong className="text-base ml-2">{count}</strong>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Financials */}
      <TechnicianFinancials tecnicoNome={tec.tecnico} isAdmin={isAdmin} />

      {/* Summary */}
      <div className="bg-success-bg border border-success-border p-3 rounded-md mt-3">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-xs text-success-fg font-semibold">RESUMO GERAL</div>
            <div className="text-[11px] text-success-fg mt-0.5">
              {tec.totalDias} dias trabalhados{diasFolga > 0 ? ` • ${diasFolga} dias de folga` : ''} • {tec.total} O.S. • Média de {tec.mediaPorDia} O.S./dia
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-success-fg">Trabalhou em</div>
            <div className="text-sm text-success-fg font-bold">
              {tec.equipes.length} {tec.equipes.length === 1 ? 'EQUIPE' : 'EQUIPES'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TechnicianDetails = ({ technicians, isAdmin }: TechnicianDetailsProps) => (
  <div className="bg-card rounded-lg p-6 shadow-sm mb-8">
    <h3 className="text-lg font-semibold text-foreground mb-1">🔧 Produção Individual por Técnico - Informações Centralizadas</h3>
    <p className="text-muted-foreground text-sm mb-3">
      Todas as informações de cada técnico em um único local
    </p>
    <div className="bg-warning-bg border-l-4 border-warning-border p-3 rounded-md mb-5">
      <strong className="text-warning-fg text-sm">💡 Nota importante:</strong>{' '}
      <span className="text-warning-fg text-[13px]">
        O total de cada técnico inclui O.S. feitas sozinho + O.S. em dupla. Quando 2 técnicos trabalham juntos na mesma O.S., ambos contam +1. Por isso a soma de todos os técnicos é maior que o total geral de O.S.
      </span>
    </div>
    {technicians.map(tec => (
      <TechnicianCard key={tec.tecnico} tec={tec} isAdmin={isAdmin} />
    ))}
  </div>
);

export default TechnicianDetails;
