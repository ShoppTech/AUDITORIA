import { useState, useMemo, useCallback } from "react";
import DashboardSidebar, { type UploadHistoryItem } from "@/components/DashboardSidebar";
import AuditoriaModule from "@/components/AuditoriaModule";
import ReincidenciaModule from "@/components/ReincidenciaModule";
import UserManagementModule from "@/components/UserManagementModule";
import PresentationModule from "@/components/PresentationModule";
import ImportHistoryModule from "@/components/ImportHistoryModule";
import MonthlyClosureModule from "@/components/MonthlyClosureModule";
import ResultsModule from "@/components/ResultsModule";
import OsCategoriesModule from "@/components/OsCategoriesModule";
import { useAuth } from "@/hooks/useAuth";
import { useUploads } from "@/hooks/useUploads";
import { useIsMobile } from "@/hooks/use-mobile";
import { Menu, X } from "lucide-react";

const Index = () => {
  const { isAdmin, profile } = useAuth();
  const uploads = useUploads();
  const [activeModule, setActiveModule] = useState("auditoria");
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [presentationSubModule, setPresentationSubModule] = useState("painel");
  const [resultsSubModule, setResultsSubModule] = useState("tecnicos");

  const tecnicoFilter = isAdmin ? null : profile?.tecnico_nome || null;

  // Map upload records to sidebar history items
  const uploadHistory: UploadHistoryItem[] = useMemo(
    () =>
      uploads.auditUploads.map((u) => ({
        id: u.id,
        fileName: u.fileName,
        uploadedAt: u.uploadedAt,
        rowCount: u.rowCount,
        version: u.version,
        isActive: u.isActive,
      })),
    [uploads.auditUploads]
  );

  const reincHistory: UploadHistoryItem[] = useMemo(
    () =>
      uploads.reincUploads.map((u) => ({
        id: u.id,
        fileName: u.fileName,
        uploadedAt: u.uploadedAt,
        rowCount: u.rowCount,
        version: u.version,
        isActive: u.isActive,
      })),
    [uploads.reincUploads]
  );

  // Get active versions
  const activeAuditVersion = useMemo(
    () => uploads.auditUploads.find((u) => u.isActive)?.version,
    [uploads.auditUploads]
  );
  const activeReincVersion = useMemo(
    () => uploads.reincUploads.find((u) => u.isActive)?.version,
    [uploads.reincUploads]
  );

  const handleFileUploaded = useCallback(
    async (rows: Record<string, string>[], fileName: string) => {
      await uploads.saveAuditUpload(rows, fileName);
    },
    [uploads.saveAuditUpload]
  );

  const handleReincFileUploaded = useCallback(
    async (rows: Record<string, string>[], fileName: string) => {
      await uploads.saveReincUpload(rows, fileName);
    },
    [uploads.saveReincUpload]
  );

  const handleLoadFromHistory = useCallback(
    (item: UploadHistoryItem) => {
      uploads.selectAuditUpload(item.id);
      setActiveModule("auditoria");
    },
    [uploads.selectAuditUpload]
  );

  const handleDeleteFromHistory = useCallback(
    (id: string) => {
      uploads.deleteAuditUpload(id);
    },
    [uploads.deleteAuditUpload]
  );

  const handleRestoreFromHistory = useCallback(
    (id: string) => {
      uploads.restoreAuditUpload(id);
    },
    [uploads.restoreAuditUpload]
  );

  const handleLoadFromReincHistory = useCallback(
    (item: UploadHistoryItem) => {
      uploads.selectReincUpload(item.id);
      setActiveModule("reincidencia");
    },
    [uploads.selectReincUpload]
  );

  const handleDeleteFromReincHistory = useCallback(
    (id: string) => {
      uploads.deleteReincUpload(id);
    },
    [uploads.deleteReincUpload]
  );

  const handleRestoreFromReincHistory = useCallback(
    (id: string) => {
      uploads.restoreReincUpload(id);
    },
    [uploads.restoreReincUpload]
  );

  // Import History Module handlers
  const handleViewUpload = useCallback(
    (id: string, type: "auditoria" | "reincidencia") => {
      if (type === "auditoria") {
        uploads.selectAuditUpload(id);
        setActiveModule("auditoria");
      } else {
        uploads.selectReincUpload(id);
        setActiveModule("reincidencia");
      }
    },
    [uploads.selectAuditUpload, uploads.selectReincUpload]
  );

  const handleRestoreUpload = useCallback(
    (id: string, type: "auditoria" | "reincidencia") => {
      if (type === "auditoria") {
        uploads.restoreAuditUpload(id);
      } else {
        uploads.restoreReincUpload(id);
      }
    },
    [uploads.restoreAuditUpload, uploads.restoreReincUpload]
  );

  const handleDeleteUpload = useCallback(
    (id: string, type: "auditoria" | "reincidencia") => {
      if (type === "auditoria") {
        uploads.deleteAuditUpload(id);
      } else {
        uploads.deleteReincUpload(id);
      }
    },
    [uploads.deleteAuditUpload, uploads.deleteReincUpload]
  );

  const handleModuleChange = useCallback(
    (mod: string) => {
      setActiveModule(mod);
      if (isMobile) setSidebarOpen(false);
    },
    [isMobile]
  );

  return (
    <div className="flex h-screen overflow-hidden relative">
      {/* Mobile hamburger */}
      {isMobile && (
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="fixed top-3 left-3 z-50 p-2 rounded-lg bg-card shadow-md border border-border text-foreground"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      )}

      {/* Sidebar overlay on mobile */}
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30" onClick={() => setSidebarOpen(false)} />
      )}

      <div
        className={`${isMobile ? "fixed inset-y-0 left-0 z-40 transition-transform duration-300" : ""} ${isMobile && !sidebarOpen ? "-translate-x-full" : "translate-x-0"
          }`}
      >
        <DashboardSidebar
          activeModule={activeModule}
          onModuleChange={handleModuleChange}
          uploadHistory={uploadHistory}
          onLoadFromHistory={handleLoadFromHistory}
          onDeleteFromHistory={handleDeleteFromHistory}
          onRestoreFromHistory={handleRestoreFromHistory}
          reincHistory={reincHistory}
          onLoadFromReincHistory={handleLoadFromReincHistory}
          onDeleteFromReincHistory={handleDeleteFromReincHistory}
          onRestoreFromReincHistory={handleRestoreFromReincHistory}
          presentationSubModule={presentationSubModule}
          onPresentationSubModuleChange={setPresentationSubModule}
          resultsSubModule={resultsSubModule}
          onResultsSubModuleChange={setResultsSubModule}
        />
      </div>

      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        {isMobile && <div className="h-12" />}
        {activeModule === "auditoria" && (
          <AuditoriaModule
            onFileUploaded={handleFileUploaded}
            tecnicoFilter={tecnicoFilter}
            persistedRows={uploads.auditRows}
            loading={uploads.loadingAudit}
            lastUpdate={uploads.lastAuditUpdate}
            activeVersion={activeAuditVersion}
          />
        )}
        {activeModule === "reincidencia" && (
          <ReincidenciaModule
            onFileUploaded={handleReincFileUploaded}
            tecnicoFilter={tecnicoFilter}
            persistedRows={uploads.reincRows}
            loading={uploads.loadingReinc}
            lastUpdate={uploads.lastReincUpdate}
            activeVersion={activeReincVersion}
          />
        )}
        {activeModule === "historico" && (
          <ImportHistoryModule
            auditUploads={uploads.auditUploads}
            reincUploads={uploads.reincUploads}
            onViewUpload={handleViewUpload}
            onRestoreUpload={handleRestoreUpload}
            onDeleteUpload={handleDeleteUpload}
          />
        )}
        {activeModule === "fechamento" && (
          <MonthlyClosureModule
            closures={uploads.closures}
            onClosePeriod={uploads.closePeriod}
            onReopenPeriod={uploads.reopenPeriod}
            isPeriodOverlapping={uploads.isPeriodOverlapping}
          />
        )}
        {activeModule === "apresentacao" && <PresentationModule subModule={presentationSubModule} />}
        {activeModule === "resultados" && <ResultsModule subModule={resultsSubModule} persistedRows={uploads.auditRows} loading={uploads.loadingAudit} />}
        {activeModule === "categorias_os" && <OsCategoriesModule />}
        {activeModule === "usuarios" && <UserManagementModule />}
      </main>
    </div>
  );
};

export default Index;
