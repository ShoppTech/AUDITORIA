import { useState, useCallback, useMemo, useEffect } from "react";
import { parse, isValid, isBefore, isAfter } from "date-fns";
import UploadZone from "./UploadZone";
import UploadSuccessBanner from "./UploadSuccessBanner";
import StatCards from "./StatCards";
import DashboardCharts from "./DashboardCharts";
import OperatorDetails from "./OperatorDetails";
import TechnicianDetails from "./TechnicianDetails";
import DateFilterBar, { type DateFilter } from "./DateFilterBar";
import { processData, type ProcessedData, type ProcessedRow } from "@/lib/csvProcessor";

interface AuditoriaModuleProps {
  onFileUploaded: (rows: Record<string, string>[], fileName: string) => void;
  tecnicoFilter?: string | null;
  persistedRows?: Record<string, string>[];
  loading?: boolean;
  lastUpdate?: string | null;
  activeVersion?: number;
}

const AuditoriaModule = ({ onFileUploaded, tecnicoFilter, persistedRows, loading, lastUpdate, activeVersion }: AuditoriaModuleProps) => {
  const [data, setData] = useState<ProcessedData | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [dateFilter, setDateFilter] = useState<DateFilter>({ type: "all" });

  // Load persisted data from DB
  useEffect(() => {
    if (persistedRows && persistedRows.length > 0) {
      const processed = processData(persistedRows);
      setData(processed);
      setRawRows(persistedRows);
    } else if (persistedRows && persistedRows.length === 0 && !loading) {
      setData(null);
      setRawRows([]);
    }
  }, [persistedRows, loading]);

  const handleDataLoaded = useCallback((rows: Record<string, string>[], fileName: string) => {
    const processed = processData(rows);
    setData(processed);
    setRawRows(rows);
    setDateFilter({ type: "all" });
    onFileUploaded(rows, fileName);
  }, [onFileUploaded]);

  const filteredProcessed = useMemo(() => {
    if (!data) return null;
    if (dateFilter.type === "all") return data;
    const filtered = rawRows.filter((row) => {
      const dateStr = row.DATA || "";
      if (dateFilter.type === "range") {
        const d = parse(dateStr, "dd/MM/yyyy", new Date());
        if (!isValid(d)) return true;
        if (dateFilter.rangeFrom) {
          const from = parse(dateFilter.rangeFrom, "dd/MM/yyyy", new Date());
          if (isValid(from) && isBefore(d, from)) return false;
        }
        if (dateFilter.rangeTo) {
          const to = parse(dateFilter.rangeTo, "dd/MM/yyyy", new Date());
          if (isValid(to) && isAfter(d, to)) return false;
        }
        return true;
      }
      const parts = dateStr.split("/");
      if (parts.length !== 3) return true;
      const [day, month, year] = parts;
      if (dateFilter.year && year !== dateFilter.year) return false;
      if (dateFilter.type === "year") return true;
      if (dateFilter.month && month !== dateFilter.month) return false;
      if (dateFilter.type === "month") return true;
      if (dateFilter.day && day !== dateFilter.day) return false;
      return true;
    });
    return processData(filtered);
  }, [data, rawRows, dateFilter]);

  const isOperator = useMemo(() => {
    if (!filteredProcessed || !tecnicoFilter) return false;
    const matchesTech = filteredProcessed.byTechnician.some((t) => t.tecnico === tecnicoFilter);
    const matchesOp = filteredProcessed.byOperator.some((o) => o.operador === tecnicoFilter);
    return !matchesTech && matchesOp;
  }, [filteredProcessed, tecnicoFilter]);

  const displayData = useMemo(() => {
    if (!filteredProcessed) return null;
    if (!tecnicoFilter) return filteredProcessed;

    // Filter rows by technician OR operator name
    const rows = filteredProcessed.rawRows.filter(
      (r) => r.Tecnico_01 === tecnicoFilter || r.Tecnico_02 === tecnicoFilter || r.OPERADOR === tecnicoFilter
    );
    return {
      ...filteredProcessed,
      byTechnician: filteredProcessed.byTechnician.filter((t) => t.tecnico === tecnicoFilter),
      byOperator: filteredProcessed.byOperator.filter((o) => o.operador === tecnicoFilter),
      rawRows: rows,
      totals: {
        total: rows.length,
        estrutural: rows.filter((r) => r.baseType === "estrutural").length,
        manutencao: rows.filter((r) => r.baseType === "manutencao").length,
        naoEstrutural: rows.filter((r) => r.baseType === "naoEstrutural").length,
      },
    };
  }, [filteredProcessed, tecnicoFilter]);

  const allDates = useMemo(() => data?.rawRows.map((r) => r.DATA) || [], [data]);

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
          <p className="text-muted-foreground">Nenhum dado de produção disponível no momento.</p>
        </div>
      );
    }
    return <UploadZone onDataLoaded={handleDataLoaded} />;
  }

  return (
    <div>
      <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-2">
        Análise de Auditoria - O.S.
        {tecnicoFilter && <span className="text-lg font-normal text-muted-foreground ml-2">({tecnicoFilter})</span>}
      </h2>
      <p className="text-muted-foreground mb-4">
        Dashboard completo com análise detalhada de {displayData!.totals.total} ordens de serviço
      </p>

      {/* Last update banner */}
      <UploadSuccessBanner lastUpdate={lastUpdate || null} type="auditoria" version={activeVersion} />

      <DateFilterBar dates={allDates} filter={dateFilter} onFilterChange={setDateFilter} />

      {!tecnicoFilter && (
        <>
          <StatCards totals={displayData!.totals} />
          <DashboardCharts data={displayData!} />
          <OperatorDetails operators={displayData!.byOperator} isAdmin={!tecnicoFilter} />
        </>
      )}
      {tecnicoFilter && isOperator ? (
        <OperatorDetails operators={displayData!.byOperator} isAdmin={false} />
      ) : (
        <TechnicianDetails technicians={displayData!.byTechnician} isAdmin={!tecnicoFilter} />
      )}
    </div>
  );
};

export default AuditoriaModule;
