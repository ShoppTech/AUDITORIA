import type { OperatorData } from "@/lib/csvProcessor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface OperatorTableProps {
  operators: OperatorData[];
}

const OperatorTable = ({ operators }: OperatorTableProps) => {
  const maxTotal = Math.max(...operators.map(op => op.total), 1);

  return (
    <Card className="mb-8 border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
          <span className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-primary/10 text-primary text-sm">📊</span>
          Produção por Operador
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Operador</th>
                <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total</th>
                <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Estrutural</th>
                <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Manutenção</th>
                <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Não Estrutural</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-[180px]">Proporção</th>
              </tr>
            </thead>
            <tbody>
              {operators.map((op, i) => (
                <tr key={op.operador} className={`border-b border-border/50 transition-colors hover:bg-muted/30 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="px-4 py-2.5 text-sm font-semibold text-foreground">{op.operador}</td>
                  <td className="px-4 py-2.5 text-sm font-bold text-center text-primary">{op.total}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded text-[11px] font-semibold bg-success-bg text-success-fg">{op.estrutural}</span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded text-[11px] font-semibold" style={{ background: 'hsl(var(--stat-blue) / 0.15)', color: 'hsl(var(--stat-blue))' }}>{op.manutencao}</span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded text-[11px] font-semibold bg-warning-bg text-warning-fg">{op.naoEstrutural}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div className="h-full rounded-full stat-card-gradient-blue transition-all" style={{ width: `${(op.total / maxTotal) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

export default OperatorTable;
