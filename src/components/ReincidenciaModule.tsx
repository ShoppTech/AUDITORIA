import { useState, useCallback, useEffect } from "react";
import ReincidenciaUploadZone from "./ReincidenciaUploadZone";
import UploadSuccessBanner from "./UploadSuccessBanner";
import ReincidenciaStatCards from "./ReincidenciaStatCards";
import ReincidenciaCharts from "./ReincidenciaCharts";
import ReincidenciaTable from "./ReincidenciaTable";
import { processReincidencia, type ReincProcessedData } from "@/lib/reincidenciaProcessor";

interface ReincidenciaModuleProps {
  onFileUploaded: (rows: Record<string, string>[], fileName: string) => void;
  tecnicoFilter?: string | null;
  persistedRows?: Record<string, string>[];
  loading?: boolean;
  lastUpdate?: string | null;
  activeVersion?: number;
}

const ReincidenciaModule = ({ onFileUploaded, tecnicoFilter, persistedRows, loading, lastUpdate, activeVersion }: ReincidenciaModuleProps) => {
  const [data, setData] = useState<ReincProcessedData | null>(null);

  // Load persisted data from DB
  useEffect(() => {
    if (persistedRows && persistedRows.length > 0) {
      setData(processReincidencia(persistedRows));
    } else if (persistedRows && persistedRows.length === 0 && !loading) {
      setData(null);
    }
  }, [persistedRows, loading]);

  const handleDataLoaded = useCallback((rows: Record<string, string>[], fileName: string) => {
    const processed = processReincidencia(rows);
    setData(processed);
    onFileUploaded(rows, fileName);
  }, [onFileUploaded]);

  // Filter data for technician view
  const filteredData = data && tecnicoFilter
    ? {
      ...data,
      byTecnico: data.byTecnico.filter(t => t.tecnico === tecnicoFilter),
      rawRows: data.rawRows.filter(r => (r['Técnico'] || '').trim() === tecnicoFilter),
      totals: (() => {
        const rows = data.rawRows.filter(r => (r['Técnico'] || '').trim() === tecnicoFilter);
        return {
          totalRegistros: rows.length,
          totalReincidencias: rows.reduce((sum, r) => sum + r.reincCount, 0),
          reinc2: rows.filter(r => r.reincCount === 2).length,
          reinc3: rows.filter(r => r.reincCount === 3).length,
          reinc4plus: rows.filter(r => r.reincCount >= 4).length,
        };
      })(),
    }
    : data;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando dados...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    if (tecnicoFilter) {
      return (
        <div className="flex items-center justify-center py-20">
          <p className="text-muted-foreground">Nenhum dado de reincidência disponível no momento.</p>
        </div>
      );
    }
    return <ReincidenciaUploadZone onDataLoaded={handleDataLoaded} />;
  }

  const displayData = filteredData!;

  return (
    <div>
      <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-2">
        Auditoria de Reincidência
        {tecnicoFilter && <span className="text-lg font-normal text-muted-foreground ml-2">({tecnicoFilter})</span>}
      </h2>
      <p className="text-muted-foreground mb-4">
        Dashboard completo com análise de {displayData.totals.totalRegistros} registros de reincidência
      </p>

      {/* Last update banner */}
      <UploadSuccessBanner lastUpdate={lastUpdate || null} type="reincidencia" version={activeVersion} />

      {!tecnicoFilter && (
        <>
          <ReincidenciaStatCards totals={displayData.totals} />
          <ReincidenciaCharts data={displayData} />
        </>
      )}
      <ReincidenciaTable tecnicos={displayData.byTecnico} rawRows={displayData.rawRows} />
    </div>
  );
};

export default ReincidenciaModule;
