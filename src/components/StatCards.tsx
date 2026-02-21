import { ClipboardList, HardHat, Wrench, AlertTriangle } from "lucide-react";
import type { Totals } from "@/lib/csvProcessor";

interface StatCardsProps {
  totals: Totals;
}

const StatCards = ({ totals }: StatCardsProps) => {
  const cards = [
    { label: "Total de O.S.", value: totals.total, gradient: "stat-card-gradient-purple", icon: ClipboardList },
    { label: "Base Estrutural", value: totals.estrutural, gradient: "stat-card-gradient-green", pct: ((totals.estrutural / totals.total) * 100).toFixed(1), icon: HardHat },
    { label: "Base Manutenção", value: totals.manutencao, gradient: "stat-card-gradient-blue", pct: ((totals.manutencao / totals.total) * 100).toFixed(1), icon: Wrench },
    { label: "Base Não Estrutural", value: totals.naoEstrutural, gradient: "stat-card-gradient-orange", pct: ((totals.naoEstrutural / totals.total) * 100).toFixed(1), icon: AlertTriangle },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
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

export default StatCards;
