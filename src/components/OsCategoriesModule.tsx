import { useState, useMemo } from "react";
import {
    Upload, Trash2, Tag, ArrowRight, CheckCircle2, Layers,
    ClipboardPaste, X
} from "lucide-react";
import {
    useOsCategories,
    CATEGORY_LABELS,
    CATEGORY_COLORS,
    type OsCategory,
    type OsType,
} from "@/hooks/useOsCategories";
import { useAuth } from "@/hooks/useAuth";

const CATEGORIES: OsCategory[] = ["estrutural", "nao_estrutural", "manutencao"];

const OsCategoriesModule = () => {
    const { isAdmin } = useAuth();
    const { types, loading, importTypes, changeCategory, deleteType } = useOsCategories();

    const [importText, setImportText] = useState("");
    const [importResult, setImportResult] = useState<{ added: number; duplicates: number } | null>(null);
    const [importing, setImporting] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    // Group by category
    const grouped = useMemo(() => {
        const map: Record<OsCategory, OsType[]> = {
            nao_classificado: [],
            estrutural: [],
            nao_estrutural: [],
            manutencao: [],
        };
        types.forEach((t) => {
            if (!map[t.category]) map[t.category] = [];
            map[t.category].push(t);
        });
        return map;
    }, [types]);

    const handleImport = async () => {
        if (!importText.trim()) return;
        setImporting(true);
        setImportResult(null);

        const lines = importText.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean);
        const result = await importTypes(lines);
        setImportResult(result);
        setImporting(false);
        if (result.added > 0) setImportText("");
    };

    const handleDelete = (id: string) => {
        if (confirmDeleteId === id) {
            deleteType(id);
            setConfirmDeleteId(null);
        } else {
            setConfirmDeleteId(id);
            setTimeout(() => setConfirmDeleteId(null), 4000);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-1 flex items-center gap-2">
                    <Layers className="h-7 w-7 text-primary" />
                    Classificação de Tipos de O.S.
                </h2>
                <p className="text-muted-foreground">
                    Importe os tipos de O.S. e classifique cada um como Estrutural, Não Estrutural ou Manutenção.
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="bg-card rounded-xl p-3.5 border border-border shadow-sm">
                    <p className="text-xs text-muted-foreground mb-0.5">Total</p>
                    <p className="text-xl font-bold text-foreground">{types.length}</p>
                </div>
                {CATEGORIES.map((cat) => (
                    <div key={cat} className="bg-card rounded-xl p-3.5 border border-border shadow-sm">
                        <p className="text-xs text-muted-foreground mb-0.5">{CATEGORY_LABELS[cat]}</p>
                        <p className="text-xl font-bold" style={{ color: CATEGORY_COLORS[cat] }}>
                            {grouped[cat].length}
                        </p>
                    </div>
                ))}
            </div>

            {/* Import Section */}
            {isAdmin && (
                <div className="bg-card rounded-xl border border-border shadow-sm p-5 mb-6">
                    <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                        <ClipboardPaste className="h-4 w-4 text-primary" />
                        Importar Tipos de O.S.
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                        Cole os tipos de O.S. abaixo, um por linha. Depois de importar, classifique cada um nas categorias.
                    </p>
                    <textarea
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        placeholder={"Cole aqui os tipos de O.S.\nUm por linha, ex:\nInstalação de fibra\nReparo de cabo\nTroca de modem"}
                        rows={5}
                        className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-y font-mono mb-3"
                    />

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleImport}
                            disabled={!importText.trim() || importing}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {importing ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground" />
                            ) : (
                                <Upload className="h-4 w-4" />
                            )}
                            Importar
                        </button>

                        {importResult && (
                            <span className="text-sm text-muted-foreground">
                                <span className="text-[hsl(var(--success-fg))] font-medium">{importResult.added} adicionados</span>
                                {importResult.duplicates > 0 && (
                                    <> · <span className="text-amber-500">{importResult.duplicates} duplicados</span></>
                                )}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Não classificados */}
            {grouped.nao_classificado.length > 0 && (
                <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5 mb-6">
                    <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                        <Tag className="h-4 w-4 text-amber-500" />
                        Não Classificados
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[11px] font-bold">
                            {grouped.nao_classificado.length}
                        </span>
                    </h3>
                    <div className="space-y-1.5">
                        {grouped.nao_classificado.map((t) => (
                            <div
                                key={t.id}
                                className="flex items-center gap-2 bg-card rounded-lg px-3 py-2 border border-border group"
                            >
                                <span className="text-sm text-foreground flex-1 font-medium">{t.name}</span>
                                <div className="flex items-center gap-1">
                                    {CATEGORIES.map((cat) => (
                                        <button
                                            key={cat}
                                            onClick={() => changeCategory(t.id, cat)}
                                            className="px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all hover:scale-105"
                                            style={{
                                                borderColor: `${CATEGORY_COLORS[cat]}40`,
                                                color: CATEGORY_COLORS[cat],
                                                backgroundColor: `${CATEGORY_COLORS[cat]}10`,
                                            }}
                                            title={`Mover para ${CATEGORY_LABELS[cat]}`}
                                        >
                                            {CATEGORY_LABELS[cat]}
                                        </button>
                                    ))}
                                    {isAdmin && (
                                        <button
                                            onClick={() => handleDelete(t.id)}
                                            className={`p-1.5 rounded-md ml-1 transition-all ${confirmDeleteId === t.id
                                                    ? "text-destructive bg-destructive/10"
                                                    : "text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100"
                                                }`}
                                            title={confirmDeleteId === t.id ? "Confirmar exclusão" : "Excluir"}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* 3 Category Columns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CATEGORIES.map((cat) => (
                    <div
                        key={cat}
                        className="bg-card rounded-xl border border-border shadow-sm overflow-hidden"
                    >
                        {/* Column header */}
                        <div
                            className="px-4 py-3 border-b border-border flex items-center gap-2"
                            style={{ borderLeftWidth: 4, borderLeftColor: CATEGORY_COLORS[cat] }}
                        >
                            <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                            />
                            <h3 className="text-sm font-semibold text-foreground flex-1">
                                {CATEGORY_LABELS[cat]}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-secondary text-muted-foreground">
                                {grouped[cat].length}
                            </span>
                        </div>

                        {/* Items */}
                        <div className="p-2 space-y-1 max-h-[400px] overflow-y-auto">
                            {grouped[cat].length === 0 ? (
                                <p className="text-xs text-muted-foreground italic text-center py-6">
                                    Nenhum tipo nesta categoria
                                </p>
                            ) : (
                                grouped[cat].map((t) => (
                                    <div
                                        key={t.id}
                                        className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-secondary/50 group transition-colors"
                                    >
                                        <Tag className="h-3 w-3 shrink-0" style={{ color: CATEGORY_COLORS[cat] }} />
                                        <span className="text-sm text-foreground flex-1 truncate">{t.name}</span>

                                        {/* Move buttons */}
                                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
                                            {CATEGORIES.filter((c) => c !== cat).map((otherCat) => (
                                                <button
                                                    key={otherCat}
                                                    onClick={() => changeCategory(t.id, otherCat)}
                                                    className="p-1 rounded transition-colors"
                                                    style={{ color: CATEGORY_COLORS[otherCat] }}
                                                    title={`Mover para ${CATEGORY_LABELS[otherCat]}`}
                                                >
                                                    <ArrowRight className="h-3 w-3" />
                                                </button>
                                            ))}
                                            {isAdmin && (
                                                <button
                                                    onClick={() => handleDelete(t.id)}
                                                    className={`p-1 rounded transition-colors ${confirmDeleteId === t.id
                                                            ? "text-destructive"
                                                            : "text-muted-foreground hover:text-destructive"
                                                        }`}
                                                    title={confirmDeleteId === t.id ? "Confirmar" : "Excluir"}
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default OsCategoriesModule;
