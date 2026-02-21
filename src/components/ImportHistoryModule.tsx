import { useState } from "react";
import { FileSpreadsheet, Eye, RotateCcw, Trash2, CheckCircle2, XCircle, Clock, Search, Filter } from "lucide-react";
import type { UploadRecord } from "@/hooks/useUploads";
import { useAuth } from "@/hooks/useAuth";

interface ImportHistoryModuleProps {
    auditUploads: UploadRecord[];
    reincUploads: UploadRecord[];
    onViewUpload: (id: string, type: "auditoria" | "reincidencia") => void;
    onRestoreUpload: (id: string, type: "auditoria" | "reincidencia") => void;
    onDeleteUpload: (id: string, type: "auditoria" | "reincidencia") => void;
}

const MONTHS_PT = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const ImportHistoryModule = ({
    auditUploads,
    reincUploads,
    onViewUpload,
    onRestoreUpload,
    onDeleteUpload,
}: ImportHistoryModuleProps) => {
    const { isAdmin, profile } = useAuth();
    const [filterType, setFilterType] = useState<"all" | "auditoria" | "reincidencia">("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);

    // Merge and sort all uploads
    const allUploads = [
        ...auditUploads.map((u) => ({ ...u, type: "auditoria" as const })),
        ...reincUploads.map((u) => ({ ...u, type: "reincidencia" as const })),
    ].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    // Apply filters
    const filtered = allUploads.filter((u) => {
        if (filterType !== "all" && u.type !== filterType) return false;
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            return (
                u.fileName.toLowerCase().includes(term) ||
                u.type.toLowerCase().includes(term) ||
                new Date(u.uploadedAt).toLocaleDateString("pt-BR").includes(term)
            );
        }
        return true;
    });

    const handleRestore = (id: string, type: "auditoria" | "reincidencia") => {
        onRestoreUpload(id, type);
        setRestoreSuccess(id);
        setTimeout(() => setRestoreSuccess(null), 3000);
    };

    const handleDelete = (id: string, type: "auditoria" | "reincidencia") => {
        if (confirmDelete === id) {
            onDeleteUpload(id, type);
            setConfirmDelete(null);
        } else {
            setConfirmDelete(id);
            setTimeout(() => setConfirmDelete(null), 5000);
        }
    };

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return {
            date: d.toLocaleDateString("pt-BR"),
            time: d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
            full: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }),
        };
    };

    const getStatusBadge = (status: string, isActive: boolean) => {
        if (isActive) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[hsl(var(--success-bg))] text-[hsl(var(--success-fg))] border border-[hsl(var(--success-border))]">
                    <CheckCircle2 className="h-3 w-3" />
                    Ativo
                </span>
            );
        }
        if (status === "error") {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[hsl(var(--error-bg))] text-[hsl(var(--error-fg))] border border-[hsl(var(--error-border))]">
                    <XCircle className="h-3 w-3" />
                    Erro
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-secondary text-muted-foreground">
                <Clock className="h-3 w-3" />
                Versão anterior
            </span>
        );
    };

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-1">
                    📁 Histórico de Importações
                </h2>
                <p className="text-muted-foreground">
                    Visualize, restaure ou gerencie todas as versões de planilhas importadas
                </p>
            </div>

            {/* Restore success toast */}
            {restoreSuccess && (
                <div className="mb-4 p-4 rounded-lg bg-[hsl(var(--success-bg))] border border-[hsl(var(--success-border))] text-[hsl(var(--success-fg))] flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div>
                        <p className="font-semibold">✔ Versão restaurada com sucesso</p>
                        <p className="text-sm opacity-80">Os dados ativos foram atualizados automaticamente</p>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Buscar por nome do arquivo, data..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value as typeof filterType)}
                        className="px-3 py-2.5 rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all cursor-pointer"
                    >
                        <option value="all">Todos os tipos</option>
                        <option value="auditoria">Auditoria</option>
                        <option value="reincidencia">Reincidência</option>
                    </select>
                </div>
            </div>

            {/* Stats summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
                    <p className="text-sm text-muted-foreground mb-1">Total de Importações</p>
                    <p className="text-2xl font-bold text-foreground">{allUploads.length}</p>
                </div>
                <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
                    <p className="text-sm text-muted-foreground mb-1">Auditoria</p>
                    <p className="text-2xl font-bold text-[hsl(var(--chart-purple))]">{auditUploads.length}</p>
                </div>
                <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
                    <p className="text-sm text-muted-foreground mb-1">Reincidência</p>
                    <p className="text-2xl font-bold text-[hsl(var(--chart-blue))]">{reincUploads.length}</p>
                </div>
            </div>

            {/* Table */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border bg-secondary/50">
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Data do Upload
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Arquivo
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Tipo
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Versão
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Registros
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    Ações
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                                        <FileSpreadsheet className="h-12 w-12 mx-auto mb-3 opacity-30" />
                                        <p className="font-medium">Nenhuma importação encontrada</p>
                                        <p className="text-sm mt-1">Importe uma planilha para começar</p>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((upload) => {
                                    const { date, time } = formatDate(upload.uploadedAt);
                                    return (
                                        <tr
                                            key={upload.id}
                                            className={`hover:bg-secondary/30 transition-colors ${upload.isActive ? "bg-[hsl(var(--success-bg))]/20" : ""
                                                }`}
                                        >
                                            <td className="px-4 py-3">
                                                <div>
                                                    <p className="text-sm font-medium text-foreground">{date}</p>
                                                    <p className="text-[11px] text-muted-foreground">{time}</p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                                                    <span className="text-sm text-foreground font-medium truncate max-w-[200px]" title={upload.fileName}>
                                                        {upload.fileName}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${upload.type === "auditoria"
                                                            ? "bg-[hsl(var(--chart-purple))]/10 text-[hsl(var(--chart-purple))]"
                                                            : "bg-[hsl(var(--chart-blue))]/10 text-[hsl(var(--chart-blue))]"
                                                        }`}
                                                >
                                                    {upload.type === "auditoria" ? "Auditoria" : "Reincidência"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm font-mono font-semibold text-foreground">
                                                    v{upload.version}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-foreground">
                                                    {upload.rowCount.toLocaleString("pt-BR")}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                {getStatusBadge(upload.status, upload.isActive)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={() => onViewUpload(upload.id, upload.type)}
                                                        className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                                                        title="Visualizar dados"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    {!upload.isActive && (
                                                        <button
                                                            onClick={() => handleRestore(upload.id, upload.type)}
                                                            className="p-2 rounded-lg text-muted-foreground hover:text-[hsl(var(--success-fg))] hover:bg-[hsl(var(--success-bg))] transition-colors"
                                                            title="Restaurar esta versão"
                                                        >
                                                            <RotateCcw className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                    {isAdmin && (
                                                        <button
                                                            onClick={() => handleDelete(upload.id, upload.type)}
                                                            className={`p-2 rounded-lg transition-colors ${confirmDelete === upload.id
                                                                    ? "text-destructive bg-destructive/10"
                                                                    : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                                }`}
                                                            title={confirmDelete === upload.id ? "Clique novamente para confirmar exclusão" : "Excluir"}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" /> Visualizar
                </div>
                <div className="flex items-center gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" /> Restaurar versão
                </div>
                <div className="flex items-center gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" /> Excluir (duplo clique)
                </div>
            </div>
        </div>
    );
};

export default ImportHistoryModule;
