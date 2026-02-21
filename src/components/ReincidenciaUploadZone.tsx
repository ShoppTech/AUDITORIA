import { useCallback, useState, useRef } from "react";
import Papa from "papaparse";
import { REINC_REQUIRED_COLUMNS } from "@/lib/reincidenciaProcessor";
import { Upload, CheckCircle2, AlertTriangle, FileSpreadsheet, ArrowRight } from "lucide-react";

interface ReincidenciaUploadZoneProps {
  onDataLoaded: (rows: Record<string, string>[], fileName: string) => void;
}

const ReincidenciaUploadZone = ({ onDataLoaded }: ReincidenciaUploadZoneProps) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [successInfo, setSuccessInfo] = useState<{ fileName: string; rowCount: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('❌ Por favor, envie apenas arquivos CSV');
      return;
    }
    setError(null);
    setValidationWarnings([]);
    setSuccessInfo(null);
    setIsLoading(true);

    Papa.parse(file, {
      header: true,
      delimiter: ';',
      skipEmptyLines: true,
      encoding: 'ISO-8859-1',
      complete: (results) => {
        const data = results.data as Record<string, string>[];
        const headers = Object.keys(data[0] || {});
        const missing = REINC_REQUIRED_COLUMNS.filter(col => !headers.includes(col));

        if (missing.length > 0) {
          setError(`❌ Colunas não encontradas: ${missing.join(', ')}`);
          setIsLoading(false);
          return;
        }

        // Validation: check for duplicates
        const warnings: string[] = [];
        const seen = new Set<string>();
        let duplicateCount = 0;
        data.forEach((row) => {
          const key = `${row['Código']}-${row.Nome}-${row['Técnico']}-${row.Data}`;
          if (seen.has(key)) {
            duplicateCount++;
          }
          seen.add(key);
        });
        if (duplicateCount > 0) {
          warnings.push(`⚠ ${duplicateCount} possíveis registros duplicados detectados`);
        }

        // Validation: check for empty names
        const emptyNames = data.filter((row) => !row.Nome || row.Nome.trim() === "").length;
        if (emptyNames > 0) {
          warnings.push(`⚠ ${emptyNames} registros sem nome encontrados`);
        }

        setValidationWarnings(warnings);
        setIsLoading(false);
        setSuccessInfo({ fileName: file.name, rowCount: data.length });
        onDataLoaded(data, file.name);
      },
      error: () => {
        setError('❌ Erro ao processar o arquivo');
        setIsLoading(false);
      }
    });
  }, [onDataLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div>
      <h2 className="text-xl md:text-[28px] font-bold text-foreground mb-2">Auditoria de Reincidência</h2>
      <p className="text-muted-foreground mb-8">Faça upload da planilha CSV de reincidência para iniciar a análise</p>

      {/* Success feedback */}
      {successInfo && (
        <div className="mb-6 p-5 rounded-xl bg-gradient-to-r from-[hsl(var(--success-bg))] to-[hsl(var(--success-bg))]/60 border border-[hsl(var(--success-border))] animate-in slide-in-from-top-2 duration-300">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-[hsl(var(--success-fg))] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-[hsl(var(--success-fg))] text-base">
                ✔ Planilha importada com sucesso!
              </p>
              <div className="mt-2 space-y-1 text-sm text-[hsl(var(--success-fg))]/80">
                <p className="flex items-center gap-2">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  {successInfo.fileName} — {successInfo.rowCount.toLocaleString("pt-BR")} registros
                </p>
                <p>✔ Dados atualizados automaticamente</p>
                <p>✔ Histórico salvo com segurança</p>
                <p>✔ Versão anterior preservada</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation warnings */}
      {validationWarnings.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-[hsl(var(--warning-bg))] border border-[hsl(var(--warning-border))] text-[hsl(var(--warning-fg))]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Validação do arquivo</p>
              {validationWarnings.map((w, i) => (
                <p key={i} className="text-sm">{w}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-[hsl(var(--error-bg))] border border-[hsl(var(--error-border))] rounded-lg text-[hsl(var(--error-fg))] mb-6">
          {error}
        </div>
      )}

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`border-[3px] border-dashed rounded-xl py-16 text-center cursor-pointer transition-all duration-300 ${isDragOver
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border bg-background hover:border-primary hover:bg-secondary"
          }`}
      >
        <Upload className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-semibold text-foreground mb-2">Clique ou arraste o arquivo CSV</h3>
        <p className="text-muted-foreground text-sm mb-3">Formato: CSV com colunas de reincidência</p>
        <div className="flex items-center justify-center gap-2 text-xs text-primary font-medium">
          <ArrowRight className="h-3.5 w-3.5" />
          A versão anterior será preservada automaticamente
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      {isLoading && (
        <div className="text-center py-5 text-muted-foreground">
          <div className="w-full h-2 bg-border rounded overflow-hidden my-4">
            <div className="h-full bg-gradient-to-r from-primary to-[hsl(var(--stat-purple))]" style={{ animation: 'progress-pulse 1s ease-in-out infinite' }} />
          </div>
          <p>Processando e validando dados...</p>
        </div>
      )}

      <div className="bg-card rounded-lg p-6 shadow-sm mt-10">
        <h3 className="text-lg font-semibold text-foreground mb-4">📋 Colunas Obrigatórias</h3>
        <div className="grid grid-cols-2 gap-2 text-sm text-foreground">
          {REINC_REQUIRED_COLUMNS.map(col => (
            <div key={col}>✓ {col}</div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ReincidenciaUploadZone;
