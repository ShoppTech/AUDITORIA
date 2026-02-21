import { Users, Repeat2, AlertOctagon, Flame } from "lucide-react";
import type { ReincTotals } from "@/lib/reincidenciaProcessor";

interface ReincidenciaStatCardsProps {
  totals: ReincTotals;
}

const ReincidenciaStatCards = ({ totals }: ReincidenciaStatCardsProps) => {
  const cards = [
    { label: "Total de Registros", value: totals.totalRegistros, gradient: "stat-card-gradient-purple", icon: Users },
    { label: "Total de Reincidências", value: totals.totalReincidencias, gradient: "stat-card-gradient-blue", icon: Repeat2 },
    { label: "Reinc. 2x", value: totals.reinc2, gradient: "stat-card-gradient-blue", pct: ((totals.reinc2 / totals.totalRegistros) * 100).toFixed(1), icon: Repeat2 },
    { label: "Reinc. 3x", value: totals.reinc3, gradient: "stat-card-gradient-orange", pct: ((totals.reinc3 / totals.totalRegistros) * 100).toFixed(1), icon: AlertOctagon },
    { label: "Reinc. 4x+", value: totals.reinc4plus, gradient: "stat-card-gradient-green", pct: ((totals.reinc4plus / totals.totalRegistros) * 100).toFixed(1), icon: Flame },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5 mb-8">
      {cards.map(card => {
        const Icon = card.icon;
        return (
          <div key={card.label} className={`${card.gradient} rounded-xl p-6 text-primary-foreground shadow-lg relative overflow-hidden`}>
            <Icon className="absolute top-4 right-4 h-10 w-10 opacity-20" />
            <h3 className="text-sm font-medium opacity-90 mb-1">{card.label}</h3>
            <div className="text-4xl font-extrabold tracking-tight">{card.value}</div>
            {card.pct && (
              <div className="mt-2 inline-flex items-center gap-1 bg-white/20 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {card.pct}% do total
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ReincidenciaStatCards;
