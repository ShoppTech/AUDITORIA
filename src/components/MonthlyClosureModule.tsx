import { useState } from "react";
import { Lock, Unlock, Calendar, CheckCircle2, AlertTriangle, FileText, Shield } from "lucide-react";
import type { MonthlyClosureRecord } from "@/hooks/useUploads";
import { useAuth } from "@/hooks/useAuth";

interface MonthlyClosureModuleProps {
    closures: MonthlyClosureRecord[];
    onClosePeriod: (type: string, dateFrom: string, dateTo: string, label: string, notes?: string) => Promise<boolean>;
    onReopenPeriod: (closureId: string) => Promise<void>;
    isPeriodOverlapping: (type: string, dateFrom: string, dateTo: string) => boolean;
}

const MONTHS_PT = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const MonthlyClosureModule = ({
    closures,
    onClosePeriod,
    onReopenPeriod,
    isPeriodOverlapping,
}: MonthlyClosureModuleProps) => {
    const { isAdmin } = useAuth();
    const [selectedType, setSelectedType] = useState<"auditoria" | "reincidencia">("auditoria");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [label, setLabel] = useState("");
    const [notes, setNotes] = useState("");
    const [isClosing, setIsClosing] = useState(false);
    const [closeSuccess, setCloseSuccess] = useState(false);
    const [closeError, setCloseError] = useState<string | null>(null);
    const [confirmReopen, setConfirmReopen] = useState<string | null>(null);

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

    const isOverlapping = dateFrom && dateTo ? isPeriodOverlapping(selectedType, dateFrom, dateTo) : false;

    const handleClose = async () => {
        if (!isAdmin || !dateFrom || !dateTo || !label) {
            setCloseError("Por favor, preencha todos os campos obrigatórios (Datas e Nome do Período).");
            return;
        }
        if (dateFrom > dateTo) {
            setCloseError("A data inicial não pode ser maior que a data final.");
            return;
        }

        setIsClosing(true);
        setCloseError(null);

        const success = await onClosePeriod(selectedType, dateFrom, dateTo, label, notes || undefined);

        setIsClosing(false);
        if (success) {
            setCloseSuccess(true);
            setNotes("");
            setTimeout(() => setCloseSuccess(false), 4000);
        } else {
            setCloseError("Erro ao fechar o período. Verifique se as datas não se sobrepõem a outro período já fechado.");
        }
    };

    const handleReopen = async (closureId: string) => {
        if (confirmReopen === closureId) {
            await onReopenPeriod(closureId);
            setConfirmReopen(null);
        } else {
            setConfirmReopen(closureId);
            setTimeout(() => setConfirmReopen(null), 5000);
        }
    };

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-1">
                    🔒 Fechamento Mensal
                </h2>
                <p className="text-muted-foreground">
                    Congele os dados do mês para auditoria e mantenha um histórico seguro
                </p>
            </div>

            {/* Success message */}
            {closeSuccess && (
                <div className="mb-6 p-4 rounded-xl bg-[hsl(var(--success-bg))] border border-[hsl(var(--success-border))] text-[hsl(var(--success-fg))] flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div>
                        <p className="font-semibold">✔ Período fechado com sucesso!</p>
                        <p className="text-sm opacity-80">Snapshot gerado. Dados protegidos contra alterações retroativas.</p>
                    </div>
                </div>
            )}

            {/* Error message */}
            {closeError && (
                <div className="mb-6 p-4 rounded-xl bg-[hsl(var(--error-bg))] border border-[hsl(var(--error-border))] text-[hsl(var(--error-fg))] flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <p className="font-medium">{closeError}</p>
                </div>
            )}

            {/* Close month form */}
            {isAdmin && (
                <div className="bg-card rounded-xl shadow-sm border border-border p-6 mb-8">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Shield className="h-5 w-5 text-primary" />
                        Fechar Período
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Tipo</label>
                            <select
                                value={selectedType}
                                onChange={(e) => setSelectedType(e.target.value as typeof selectedType)}
                                className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all cursor-pointer"
                            >
                                <option value="auditoria">Auditoria</option>
                                <option value="reincidencia">Reincidência</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Data Inicial</label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Data Final</label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                min={dateFrom}
                                className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">Nome do Período</label>
                            <input
                                type="text"
                                value={label}
                                onChange={(e) => setLabel(e.target.value)}
                                placeholder="ex: Ciclo 1 - Janeiro"
                                className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                            />
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-foreground mb-1.5">Observações (opcional)</label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Adicione notas sobre este fechamento..."
                            className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none h-20"
                        />
                    </div>

                    {isOverlapping ? (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-[hsl(var(--warning-bg))] border border-[hsl(var(--warning-border))] text-[hsl(var(--warning-fg))]">
                            <Lock className="h-4 w-4" />
                            <span className="text-sm font-medium">
                                O período de {new Date(dateFrom + "T12:00:00").toLocaleDateString("pt-BR")} até {new Date(dateTo + "T12:00:00").toLocaleDateString("pt-BR")} conflita com um fechamento existente.
                            </span>
                        </div>
                    ) : (
                        <button
                            onClick={handleClose}
                            disabled={isClosing || !dateFrom || !dateTo || !label}
                            className="flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
                        >
                            <Lock className="h-4 w-4" />
                            {isClosing ? "Fechando..." : "Fechar Período"}
                        </button>
                    )}
                </div>
            )}

            {/* Closures list */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                <div className="px-6 py-4 border-b border-border">
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-primary" />
                        Períodos Fechados
                    </h3>
                </div>

                {closures.length === 0 ? (
                    <div className="px-6 py-12 text-center text-muted-foreground">
                        <Lock className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">Nenhum período fechado</p>
                        <p className="text-sm mt-1">Use o formulário acima para criar um fechamento de período</p>
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {closures.map((closure) => (
                            <div
                                key={closure.id}
                                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-secondary/30 transition-colors"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                        <Lock className="h-5 w-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-foreground">
                                            {closure.type === "auditoria" ? "Auditoria" : "Reincidência"} —{" "}
                                            {closure.label}
                                            <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">
                                                FECHADO
                                            </span>
                                        </p>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                De {new Date(closure.dateFrom + "T12:00:00").toLocaleDateString("pt-BR")} até {new Date(closure.dateTo + "T12:00:00").toLocaleDateString("pt-BR")}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                Fechado em {new Date(closure.closedAt).toLocaleDateString("pt-BR")} às{" "}
                                                {new Date(closure.closedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                                            </span>
                                            <span>Por: {closure.closedByName}</span>
                                            <span>{closure.snapshotRowCount.toLocaleString("pt-BR")} registros</span>
                                        </div>
                                        {closure.notes && (
                                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                                <FileText className="h-3 w-3" />
                                                {closure.notes}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {isAdmin && (
                                    <button
                                        onClick={() => handleReopen(closure.id)}
                                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 ${confirmReopen === closure.id
                                            ? "bg-destructive text-destructive-foreground"
                                            : "text-muted-foreground hover:text-foreground hover:bg-secondary border border-border"
                                            }`}
                                        title={confirmReopen === closure.id ? "Confirmar reabertura" : "Reabrir período"}
                                    >
                                        <Unlock className="h-3.5 w-3.5" />
                                        {confirmReopen === closure.id ? "Confirmar?" : "Reabrir"}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MonthlyClosureModule;
