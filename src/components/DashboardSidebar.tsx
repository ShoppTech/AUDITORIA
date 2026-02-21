import { useState, useEffect } from "react";
import {
  BarChart3, ChevronDown, ChevronRight, PanelLeftClose, PanelLeft,
  FileSpreadsheet, Trash2, Clock, RefreshCw, Users, LogOut, Monitor,
  Layout, Settings, FolderOpen, Lock, CheckCircle2, PieChart, Layers
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export interface UploadHistoryItem {
  id: string;
  fileName: string;
  uploadedAt: string;
  rowCount: number;
  version: number;
  isActive: boolean;
}

interface DashboardSidebarProps {
  activeModule: string;
  onModuleChange: (module: string) => void;
  uploadedFileName?: string;
  uploadHistory: UploadHistoryItem[];
  onLoadFromHistory: (item: UploadHistoryItem) => void;
  onDeleteFromHistory: (id: string) => void;
  onRestoreFromHistory: (id: string) => void;
  reincHistory: UploadHistoryItem[];
  onLoadFromReincHistory: (item: UploadHistoryItem) => void;
  onDeleteFromReincHistory: (id: string) => void;
  onRestoreFromReincHistory: (id: string) => void;
  presentationSubModule?: string;
  onPresentationSubModuleChange?: (sub: string) => void;
  resultsSubModule?: string;
  onResultsSubModuleChange?: (sub: string) => void;
}

const COLLAPSED_KEY = "sidebar-collapsed";

const DashboardSidebar = ({
  activeModule,
  onModuleChange,
  uploadHistory,
  onLoadFromHistory,
  onDeleteFromHistory,
  onRestoreFromHistory,
  reincHistory,
  onLoadFromReincHistory,
  onDeleteFromReincHistory,
  onRestoreFromReincHistory,
  presentationSubModule,
  onPresentationSubModuleChange,
  resultsSubModule,
  onResultsSubModuleChange,
}: DashboardSidebarProps) => {
  const { isAdmin, profile, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(COLLAPSED_KEY) === "true";
  });
  const [subMenuOpen, setSubMenuOpen] = useState(activeModule === "auditoria");
  const [reincSubMenuOpen, setReincSubMenuOpen] = useState(activeModule === "reincidencia");
  const [presentSubMenuOpen, setPresentSubMenuOpen] = useState(activeModule === "apresentacao");
  const [resultsSubMenuOpen, setResultsSubMenuOpen] = useState(activeModule === "resultados");
  const [adminSubMenuOpen, setAdminSubMenuOpen] = useState(activeModule === "historico" || activeModule === "fechamento");
  const isCategoriesActive = activeModule === "categorias_os";

  useEffect(() => {
    localStorage.setItem(COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

  const isAuditoriaActive = activeModule === "auditoria";
  const isReincActive = activeModule === "reincidencia";
  const isAdminActive = activeModule === "historico" || activeModule === "fechamento";

  const renderHistoryItem = (
    item: UploadHistoryItem,
    onLoad: (item: UploadHistoryItem) => void,
    onDelete: (id: string) => void,
    onRestore: (id: string) => void,
  ) => (
    <div
      key={item.id}
      className={`group flex items-start gap-2 px-2 py-2 rounded-md hover:bg-secondary cursor-pointer transition-colors ${item.isActive ? "bg-primary/5 border border-primary/20" : ""
        }`}
      onClick={() => onLoad(item)}
    >
      <FileSpreadsheet className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <p className="text-xs font-medium text-foreground truncate" title={item.fileName}>
            {item.fileName}
          </p>
          {item.isActive && (
            <CheckCircle2 className="h-3 w-3 text-[hsl(var(--success-fg))] shrink-0" />
          )}
        </div>
        <p className="text-[10px] text-muted-foreground">
          {new Date(item.uploadedAt).toLocaleDateString("pt-BR")} · v{item.version} · {item.rowCount} reg.
        </p>
      </div>
      <div className="flex flex-col gap-0.5">
        {!item.isActive && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRestore(item.id);
            }}
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-[hsl(var(--success-fg))] transition-all"
            title="Restaurar esta versão"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        )}
        {isAdmin && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-destructive transition-all"
            title="Remover do histórico"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <aside
      className={`${collapsed ? "w-[60px] min-w-[60px]" : "w-[270px] min-w-[270px]"
        } bg-card shadow-[2px_0_5px_rgba(0,0,0,0.08)] flex flex-col overflow-y-auto transition-all duration-300`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!collapsed && (
          <h1 className="text-lg font-bold text-foreground truncate">📊 Dashboard O.S.</h1>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shrink-0"
          title={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-1">
        {/* Auditoria main button */}
        <button
          onClick={() => {
            onModuleChange("auditoria");
            if (!collapsed) setSubMenuOpen(!subMenuOpen);
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${isAuditoriaActive
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-secondary"
            }`}
          title="Auditoria de O.S"
        >
          <BarChart3 className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Auditoria de O.S</span>
              {subMenuOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              )}
            </>
          )}
        </button>

        {/* Sub-menu: Upload History */}
        {!collapsed && subMenuOpen && (
          <div className="ml-3 pl-3 border-l-2 border-border space-y-0.5">
            <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Clock className="h-3 w-3" />
              Histórico de Uploads
            </div>

            {uploadHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground px-2 py-2 italic">
                Nenhum upload realizado
              </p>
            ) : (
              uploadHistory.map((item) =>
                renderHistoryItem(item, onLoadFromHistory, onDeleteFromHistory, onRestoreFromHistory)
              )
            )}
          </div>
        )}

        {/* Reincidência main button */}
        <button
          onClick={() => {
            onModuleChange("reincidencia");
            if (!collapsed) setReincSubMenuOpen(!reincSubMenuOpen);
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${isReincActive
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-secondary"
            }`}
          title="Auditoria de Reincidência"
        >
          <RefreshCw className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Reincidência</span>
              {reincSubMenuOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              )}
            </>
          )}
        </button>

        {/* Sub-menu: Reincidência History */}
        {!collapsed && reincSubMenuOpen && (
          <div className="ml-3 pl-3 border-l-2 border-border space-y-0.5">
            <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Clock className="h-3 w-3" />
              Histórico de Uploads
            </div>

            {reincHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground px-2 py-2 italic">
                Nenhum upload realizado
              </p>
            ) : (
              reincHistory.map((item) =>
                renderHistoryItem(item, onLoadFromReincHistory, onDeleteFromReincHistory, onRestoreFromReincHistory)
              )
            )}
          </div>
        )}

        {/* Divider */}
        <div className="my-2 border-t border-border" />

        {/* Resultados */}
        <button
          onClick={() => {
            onModuleChange("resultados");
            if (!collapsed) setResultsSubMenuOpen(!resultsSubMenuOpen);
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${activeModule === "resultados"
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-secondary"
            }`}
          title="Resultados Geriais"
        >
          <PieChart className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Resultados</span>
              {resultsSubMenuOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              )}
            </>
          )}
        </button>

        {/* Sub-menu: Resultados */}
        {!collapsed && resultsSubMenuOpen && activeModule === "resultados" && (
          <div className="ml-3 pl-3 border-l-2 border-border space-y-1 mt-1 mb-2">
            <button
              onClick={(e) => { e.stopPropagation(); onResultsSubModuleChange?.("tecnicos"); }}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-[13px] font-medium transition-colors ${resultsSubModule === "tecnicos"
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
            >
              Técnicos
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onResultsSubModuleChange?.("operadores"); }}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-[13px] font-medium transition-colors ${resultsSubModule === "operadores"
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
            >
              Operadores
            </button>
          </div>
        )}

        <div className="my-2 border-t border-border" />

        {/* Importação & Fechamento */}
        <button
          onClick={() => {
            if (activeModule !== "historico" && activeModule !== "fechamento") {
              onModuleChange("historico");
            }
            if (!collapsed) setAdminSubMenuOpen(!adminSubMenuOpen);
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${isAdminActive
            ? "bg-primary text-primary-foreground"
            : "text-foreground hover:bg-secondary"
            }`}
          title="Importação & Fechamento"
        >
          <FolderOpen className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Importação & Fechamento</span>
              {adminSubMenuOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              )}
            </>
          )}
        </button>

        {/* Sub-menu: Importação & Fechamento */}
        {!collapsed && adminSubMenuOpen && isAdminActive && (
          <div className="ml-3 pl-3 border-l-2 border-border space-y-1 mt-1 mb-2">
            <button
              onClick={(e) => { e.stopPropagation(); onModuleChange("historico"); }}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-[13px] font-medium transition-colors ${activeModule === "historico"
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
              Histórico de Importação
            </button>
            {isAdmin && (
              <button
                onClick={(e) => { e.stopPropagation(); onModuleChange("fechamento"); }}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-[13px] font-medium transition-colors ${activeModule === "fechamento"
                  ? "bg-secondary text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Fechamento Mensal
              </button>
            )}
          </div>
        )}

        {/* Categorias de O.S. */}
        {isAdmin && (
          <button
            onClick={() => onModuleChange("categorias_os")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${isCategoriesActive
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-secondary"
              }`}
            title="Categorias de O.S."
          >
            <Layers className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="flex-1">Categorias de O.S.</span>}
          </button>
        )}

        {/* Divider */}
        <div className="my-2 border-t border-border" />

        {/* Apresentação main button - admin only */}
        {isAdmin && (
          <>
            <button
              onClick={() => {
                onModuleChange("apresentacao");
                if (!collapsed) setPresentSubMenuOpen(!presentSubMenuOpen);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${activeModule === "apresentacao"
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-secondary"
                }`}
              title="Apresentação"
            >
              <Monitor className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1">Apresentação</span>
                  {presentSubMenuOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 opacity-70" />
                  )}
                </>
              )}
            </button>

            {!collapsed && presentSubMenuOpen && (
              <div className="ml-3 pl-3 border-l-2 border-border space-y-0.5">
                <button
                  onClick={() => { onModuleChange("apresentacao"); onPresentationSubModuleChange?.("painel"); }}
                  className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-xs font-medium transition-colors ${activeModule === "apresentacao" && presentationSubModule === "painel" ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                >
                  <Layout className="h-3.5 w-3.5" />
                  Painel de Apresentação
                </button>
                <button
                  onClick={() => { onModuleChange("apresentacao"); onPresentationSubModuleChange?.("gerenciar"); }}
                  className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left text-xs font-medium transition-colors ${activeModule === "apresentacao" && presentationSubModule === "gerenciar" ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                  Gerenciar Conteúdos
                </button>
              </div>
            )}
          </>
        )}

        {/* Users module - admin only */}
        {isAdmin && (
          <button
            onClick={() => onModuleChange("usuarios")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-sm font-medium transition-all duration-200 ${activeModule === "usuarios"
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-secondary"
              }`}
            title="Gerenciar Usuários"
          >
            <Users className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="flex-1">Usuários</span>}
          </button>
        )}
      </nav>

      {/* Footer: user info + logout */}
      <div className="border-t border-border p-3">
        {!collapsed && (
          <div className="mb-2 px-2">
            <p className="text-xs font-medium text-foreground truncate">{profile?.full_name}</p>
            <p className="text-[10px] text-muted-foreground truncate">{profile?.email}</p>
          </div>
        )}
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          title="Sair"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
