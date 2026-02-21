import { useState, useRef } from "react";
import { usePresentationItems, type PresentationItem } from "@/hooks/usePresentationItems";
import { Plus, Trash2, Eye, EyeOff, GripVertical, Upload, FileText, Image, Film, Music, Pencil, ExternalLink, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TYPE_ICONS = { image: Image, video: Film, audio: Music, text: FileText };
const TYPE_LABELS = { image: "Imagem", video: "Vídeo", audio: "Áudio", text: "Texto" };
const ACCEPT_MAP: Record<string, string> = { image: "image/*", video: "video/*", audio: "audio/*" };

const PresentationManage = () => {
  const { items, loading, addItem, updateItem, deleteItem, uploadFile } = usePresentationItems();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [newType, setNewType] = useState<PresentationItem["type"]>("image");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newDuration, setNewDuration] = useState(10);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const publicUrl = `${window.location.origin}/apresentacao/tela`;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const url = await uploadFile(file);
    if (url) {
      setNewContent(url);
      if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ""));
    }
    setUploading(false);
  };

  const handleAdd = async () => {
    if (!newTitle.trim()) { toast({ title: "Informe um título", variant: "destructive" }); return; }
    if (newType !== "text" && !newContent) { toast({ title: "Faça upload de um arquivo", variant: "destructive" }); return; }
    await addItem({
      title: newTitle,
      type: newType,
      content: newType === "text" ? newContent : null,
      file_url: newType !== "text" ? newContent : null,
      display_order: items.length,
      duration_seconds: newDuration,
      is_active: true,
    });
    setNewTitle(""); setNewContent(""); setNewDuration(10); setAdding(false);
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    await updateItem(items[idx].id, { display_order: items[target].display_order });
    await updateItem(items[target].id, { display_order: items[idx].display_order });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl md:text-[28px] font-bold text-foreground">Gerenciar Conteúdos</h2>
          <p className="text-muted-foreground text-sm">Adicione imagens, vídeos, áudios e textos para o painel de apresentação</p>
        </div>
        <button onClick={() => setAdding(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="h-4 w-4" /> Novo Conteúdo
        </button>
      </div>

      {/* Public link */}
      <div className="mb-6 p-3 bg-secondary/50 rounded-lg flex items-center gap-3 flex-wrap">
        <ExternalLink className="h-4 w-4 text-primary shrink-0" />
        <span className="text-sm text-foreground font-medium">Link público:</span>
        <code className="text-xs bg-background px-2 py-1 rounded border border-border break-all">{publicUrl}</code>
        <button onClick={() => { navigator.clipboard.writeText(publicUrl); toast({ title: "Link copiado!" }); }} className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
          <Copy className="h-4 w-4" />
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="mb-6 p-4 border border-border rounded-lg bg-card space-y-3">
          <div className="flex gap-2 flex-wrap">
            {(["image", "video", "audio", "text"] as const).map((t) => {
              const Icon = TYPE_ICONS[t];
              return (
                <button key={t} onClick={() => { setNewType(t); setNewContent(""); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors ${newType === t ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>
                  <Icon className="h-3.5 w-3.5" /> {TYPE_LABELS[t]}
                </button>
              );
            })}
          </div>
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Título do conteúdo" className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm" />
          {newType === "text" ? (
            <textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Texto informativo..." rows={4} className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm resize-y" />
          ) : (
            <div>
              <input ref={fileRef} type="file" accept={ACCEPT_MAP[newType]} onChange={handleFileUpload} className="hidden" />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 border border-dashed border-border rounded-md text-sm text-muted-foreground hover:bg-secondary transition-colors">
                <Upload className="h-4 w-4" /> {uploading ? "Enviando..." : newContent ? "Arquivo selecionado ✓" : `Enviar ${TYPE_LABELS[newType]}`}
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">Duração (seg):</label>
            <input type="number" value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value))} min={3} max={300} className="w-20 px-2 py-1 border border-border rounded-md bg-background text-foreground text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAdd} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">Salvar</button>
            <button onClick={() => { setAdding(false); setNewContent(""); setNewTitle(""); }} className="px-4 py-2 bg-secondary text-foreground rounded-md text-sm hover:bg-secondary/80">Cancelar</button>
          </div>
        </div>
      )}

      {/* Items list */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Image className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nenhum conteúdo adicionado ainda.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => {
            const Icon = TYPE_ICONS[item.type];
            return (
              <div key={item.id} className="flex items-center gap-3 p-3 border border-border rounded-lg bg-card hover:bg-secondary/30 transition-colors">
                <div className="flex flex-col gap-1">
                  <button onClick={() => moveItem(idx, -1)} disabled={idx === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"><GripVertical className="h-3 w-3 rotate-90" /></button>
                  <button onClick={() => moveItem(idx, 1)} disabled={idx === items.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"><GripVertical className="h-3 w-3 rotate-90" /></button>
                </div>
                <div className="p-2 rounded bg-primary/10"><Icon className="h-5 w-5 text-primary" /></div>
                <div className="flex-1 min-w-0">
                  {editingId === item.id ? (
                    <input defaultValue={item.title} onBlur={(e) => { updateItem(item.id, { title: e.target.value }); setEditingId(null); }} onKeyDown={(e) => { if (e.key === "Enter") { updateItem(item.id, { title: (e.target as HTMLInputElement).value }); setEditingId(null); }}} autoFocus className="px-2 py-1 border border-border rounded text-sm bg-background w-full" />
                  ) : (
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                  )}
                  <p className="text-[10px] text-muted-foreground">{TYPE_LABELS[item.type]} · {item.duration_seconds}s</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setEditingId(item.id)} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" title="Editar título"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => updateItem(item.id, { is_active: !item.is_active })} className={`p-1.5 rounded transition-colors ${item.is_active ? "text-primary hover:bg-primary/10" : "text-muted-foreground hover:bg-secondary"}`} title={item.is_active ? "Desativar" : "Ativar"}>
                    {item.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button onClick={() => deleteItem(item.id)} className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Excluir"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PresentationManage;
