import { CheckCircle2, Database, Shield, Clock } from "lucide-react";

interface UploadSuccessBannerProps {
    lastUpdate: string | null;
    type: "auditoria" | "reincidencia";
    version?: number;
    className?: string;
}

const UploadSuccessBanner = ({ lastUpdate, type, version, className = "" }: UploadSuccessBannerProps) => {
    if (!lastUpdate) return null;

    const date = new Date(lastUpdate);
    const formatted = date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
    const time = date.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <div className={`rounded-xl p-4 mb-6 bg-gradient-to-r from-[hsl(var(--success-bg))] to-[hsl(var(--success-bg))]/60 border border-[hsl(var(--success-border))] ${className}`}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="flex items-center gap-2 text-[hsl(var(--success-fg))]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-sm font-semibold">
                        ✅ Última atualização: {formatted} às {time}
                    </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-[hsl(var(--success-fg))]/80">
                    <span className="flex items-center gap-1">
                        <Database className="h-3 w-3" />
                        Dados atualizados automaticamente
                    </span>
                    <span className="flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Histórico salvo com segurança
                    </span>
                    {version && (
                        <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Versão {version}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UploadSuccessBanner;
