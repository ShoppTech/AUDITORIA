import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface UploadRecord {
  id: string;
  fileName: string;
  uploadedAt: string;
  rowCount: number;
  version: number;
  isActive: boolean;
  status: string;
}

export interface MonthlyClosureRecord {
  id: string;
  type: string;
  dateFrom: string;
  dateTo: string;
  label: string;
  closedAt: string;
  closedByName: string;
  uploadId: string | null;
  snapshotRowCount: number;
  notes: string | null;
}

interface UseUploadsReturn {
  // Auditoria
  auditUploads: UploadRecord[];
  auditRows: Record<string, string>[];
  selectedAuditUploadId: string | null;
  loadingAudit: boolean;
  saveAuditUpload: (rows: Record<string, string>[], fileName: string) => Promise<void>;
  selectAuditUpload: (id: string) => Promise<void>;
  deleteAuditUpload: (id: string) => Promise<void>;
  restoreAuditUpload: (id: string) => Promise<void>;
  // Reincidencia
  reincUploads: UploadRecord[];
  reincRows: Record<string, string>[];
  selectedReincUploadId: string | null;
  loadingReinc: boolean;
  saveReincUpload: (rows: Record<string, string>[], fileName: string) => Promise<void>;
  selectReincUpload: (id: string) => Promise<void>;
  deleteReincUpload: (id: string) => Promise<void>;
  restoreReincUpload: (id: string) => Promise<void>;
  // Monthly closures
  closures: MonthlyClosureRecord[];
  loadingClosures: boolean;
  closePeriod: (type: string, dateFrom: string, dateTo: string, label: string, notes?: string) => Promise<boolean>;
  reopenPeriod: (closureId: string) => Promise<void>;
  isPeriodOverlapping: (type: string, dateFrom: string, dateTo: string) => boolean;
  // Last update info
  lastAuditUpdate: string | null;
  lastReincUpdate: string | null;
}

export function useUploads(): UseUploadsReturn {
  const { user, profile } = useAuth();
  const [auditUploads, setAuditUploads] = useState<UploadRecord[]>([]);
  const [reincUploads, setReincUploads] = useState<UploadRecord[]>([]);
  const [auditRows, setAuditRows] = useState<Record<string, string>[]>([]);
  const [reincRows, setReincRows] = useState<Record<string, string>[]>([]);
  const [selectedAuditUploadId, setSelectedAuditUploadId] = useState<string | null>(null);
  const [selectedReincUploadId, setSelectedReincUploadId] = useState<string | null>(null);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [loadingReinc, setLoadingReinc] = useState(false);
  const [closures, setClosures] = useState<MonthlyClosureRecord[]>([]);
  const [loadingClosures, setLoadingClosures] = useState(false);
  const [lastAuditUpdate, setLastAuditUpdate] = useState<string | null>(null);
  const [lastReincUpdate, setLastReincUpdate] = useState<string | null>(null);

  // Fetch upload lists + closures on mount
  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      // Fetch uploads
      const { data: all } = await supabase
        .from("uploads")
        .select("id, file_name, created_at, row_count, type, version, is_active, status")
        .order("created_at", { ascending: false });

      if (all) {
        const mapRecord = (u: typeof all[0]): UploadRecord => ({
          id: u.id,
          fileName: u.file_name,
          uploadedAt: u.created_at,
          rowCount: u.row_count,
          version: u.version,
          isActive: u.is_active,
          status: u.status,
        });

        const audits = all.filter((u) => u.type === "auditoria").map(mapRecord);
        const reincs = all.filter((u) => u.type === "reincidencia").map(mapRecord);

        setAuditUploads(audits);
        setReincUploads(reincs);

        // Auto-select active or most recent
        const activeAudit = audits.find((u) => u.isActive) || audits[0];
        if (activeAudit) {
          loadRows(activeAudit.id, "auditoria");
          setLastAuditUpdate(activeAudit.uploadedAt);
        }
        const activeReinc = reincs.find((u) => u.isActive) || reincs[0];
        if (activeReinc) {
          loadRows(activeReinc.id, "reincidencia");
          setLastReincUpdate(activeReinc.uploadedAt);
        }
      }

      // Fetch period closures
      const { data: closureData } = await supabase
        .from("monthly_closures")
        .select("*")
        .order("date_from", { ascending: false });

      if (closureData) {
        setClosures(
          closureData.map((c: Record<string, unknown>) => ({
            id: c.id as string,
            type: c.type as string,
            dateFrom: c.date_from as string,
            dateTo: c.date_to as string,
            label: c.label as string,
            closedAt: c.closed_at as string,
            closedByName: c.closed_by_name as string,
            uploadId: c.upload_id as string | null,
            snapshotRowCount: c.snapshot_row_count as number,
            notes: c.notes as string | null,
          }))
        );
      }
    };
    fetchAll();
  }, [user]);

  const loadRows = async (uploadId: string, type: "auditoria" | "reincidencia") => {
    const setter = type === "auditoria" ? setAuditRows : setReincRows;
    const setSelected = type === "auditoria" ? setSelectedAuditUploadId : setSelectedReincUploadId;
    const setLoading = type === "auditoria" ? setLoadingAudit : setLoadingReinc;

    setLoading(true);
    setSelected(uploadId);

    let allRows: Record<string, string>[] = [];
    let from = 0;
    const pageSize = 1000;
    let keepGoing = true;

    while (keepGoing) {
      const { data } = await supabase
        .from("upload_rows")
        .select("row_data")
        .eq("upload_id", uploadId)
        .range(from, from + pageSize - 1);

      if (data && data.length > 0) {
        allRows = allRows.concat(data.map((r) => r.row_data as Record<string, string>));
        from += pageSize;
        if (data.length < pageSize) keepGoing = false;
      } else {
        keepGoing = false;
      }
    }

    setter(allRows);
    setLoading(false);
  };

  const getNextVersion = (type: "auditoria" | "reincidencia"): number => {
    const uploads = type === "auditoria" ? auditUploads : reincUploads;
    if (uploads.length === 0) return 1;
    return Math.max(...uploads.map((u) => u.version)) + 1;
  };

  const saveUpload = async (
    rows: Record<string, string>[],
    fileName: string,
    type: "auditoria" | "reincidencia"
  ) => {
    if (!user) return;

    const nextVersion = getNextVersion(type);

    // Deactivate all uploads of this type for this user
    await supabase
      .from("uploads")
      .update({ is_active: false })
      .eq("user_id", user.id)
      .eq("type", type);

    // Insert new upload record as active
    const { data: upload, error } = await supabase
      .from("uploads")
      .insert({
        user_id: user.id,
        type,
        file_name: fileName,
        row_count: rows.length,
        version: nextVersion,
        is_active: true,
        status: "processed",
      })
      .select("id, file_name, created_at, row_count, version, is_active, status")
      .single();

    if (error || !upload) {
      console.error("Error saving upload:", error);
      return;
    }

    // Insert rows in batches of 500
    const batchSize = 500;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize).map((row) => ({
        upload_id: upload.id,
        row_data: row,
      }));
      await supabase.from("upload_rows").insert(batch);
    }

    const newRecord: UploadRecord = {
      id: upload.id,
      fileName: upload.file_name,
      uploadedAt: upload.created_at,
      rowCount: upload.row_count,
      version: upload.version,
      isActive: true,
      status: upload.status,
    };

    if (type === "auditoria") {
      setAuditUploads((prev) =>
        [newRecord, ...prev.map((u) => ({ ...u, isActive: false }))]
      );
      setAuditRows(rows);
      setSelectedAuditUploadId(upload.id);
      setLastAuditUpdate(upload.created_at);
    } else {
      setReincUploads((prev) =>
        [newRecord, ...prev.map((u) => ({ ...u, isActive: false }))]
      );
      setReincRows(rows);
      setSelectedReincUploadId(upload.id);
      setLastReincUpdate(upload.created_at);
    }
  };

  const restoreUpload = async (id: string, type: "auditoria" | "reincidencia") => {
    if (!user) return;

    // Deactivate all of this type
    await supabase
      .from("uploads")
      .update({ is_active: false })
      .eq("user_id", user.id)
      .eq("type", type);

    // Activate selected
    await supabase
      .from("uploads")
      .update({ is_active: true })
      .eq("id", id);

    // Update local state
    const setUploads = type === "auditoria" ? setAuditUploads : setReincUploads;
    setUploads((prev) =>
      prev.map((u) => ({ ...u, isActive: u.id === id }))
    );

    // Load its rows
    await loadRows(id, type);

    // Update last update timestamp
    const uploads = type === "auditoria" ? auditUploads : reincUploads;
    const restored = uploads.find((u) => u.id === id);
    if (restored) {
      if (type === "auditoria") {
        setLastAuditUpdate(restored.uploadedAt);
      } else {
        setLastReincUpdate(restored.uploadedAt);
      }
    }
  };

  const saveAuditUpload = useCallback(
    (rows: Record<string, string>[], fileName: string) => saveUpload(rows, fileName, "auditoria"),
    [user, auditUploads]
  );

  const saveReincUpload = useCallback(
    (rows: Record<string, string>[], fileName: string) => saveUpload(rows, fileName, "reincidencia"),
    [user, reincUploads]
  );

  const selectAuditUpload = useCallback(async (id: string) => {
    await loadRows(id, "auditoria");
  }, []);

  const selectReincUpload = useCallback(async (id: string) => {
    await loadRows(id, "reincidencia");
  }, []);

  const restoreAuditUpload = useCallback(
    (id: string) => restoreUpload(id, "auditoria"),
    [user, auditUploads]
  );

  const restoreReincUpload = useCallback(
    (id: string) => restoreUpload(id, "reincidencia"),
    [user, reincUploads]
  );

  const deleteUpload = async (id: string, type: "auditoria" | "reincidencia") => {
    const uploads = type === "auditoria" ? auditUploads : reincUploads;
    const toDelete = uploads.find((u) => u.id === id);

    await supabase.from("uploads").delete().eq("id", id);

    if (type === "auditoria") {
      setAuditUploads((prev) => prev.filter((u) => u.id !== id));
      if (selectedAuditUploadId === id) {
        // If we deleted the active one, activate the next most recent
        const remaining = uploads.filter((u) => u.id !== id);
        if (remaining.length > 0) {
          await restoreUpload(remaining[0].id, "auditoria");
        } else {
          setSelectedAuditUploadId(null);
          setAuditRows([]);
          setLastAuditUpdate(null);
        }
      }
    } else {
      setReincUploads((prev) => prev.filter((u) => u.id !== id));
      if (selectedReincUploadId === id) {
        const remaining = uploads.filter((u) => u.id !== id);
        if (remaining.length > 0) {
          await restoreUpload(remaining[0].id, "reincidencia");
        } else {
          setSelectedReincUploadId(null);
          setReincRows([]);
          setLastReincUpdate(null);
        }
      }
    }
  };

  const deleteAuditUpload = useCallback(
    (id: string) => deleteUpload(id, "auditoria"),
    [selectedAuditUploadId, auditUploads]
  );

  const deleteReincUpload = useCallback(
    (id: string) => deleteUpload(id, "reincidencia"),
    [selectedReincUploadId, reincUploads]
  );

  // Period Closure functions
  const closePeriod = useCallback(
    async (type: string, dateFrom: string, dateTo: string, label: string, notes?: string): Promise<boolean> => {
      if (!user || !profile) return false;

      const currentUploads = type === "auditoria" ? auditUploads : reincUploads;
      const activeUpload = currentUploads.find((u) => u.isActive);

      const { data, error } = await supabase
        .from("monthly_closures")
        .insert({
          user_id: user.id,
          type,
          date_from: dateFrom,
          date_to: dateTo,
          label,
          closed_by_name: profile.full_name,
          upload_id: activeUpload?.id || null,
          snapshot_row_count: activeUpload?.rowCount || 0,
          notes: notes || null,
        })
        .select()
        .single();

      if (error) {
        console.error("Error closing period:", error);
        return false;
      }

      if (data) {
        const newClosure: MonthlyClosureRecord = {
          id: (data as Record<string, unknown>).id as string,
          type: (data as Record<string, unknown>).type as string,
          dateFrom: (data as Record<string, unknown>).date_from as string,
          dateTo: (data as Record<string, unknown>).date_to as string,
          label: (data as Record<string, unknown>).label as string,
          closedAt: (data as Record<string, unknown>).closed_at as string,
          closedByName: (data as Record<string, unknown>).closed_by_name as string,
          uploadId: (data as Record<string, unknown>).upload_id as string | null,
          snapshotRowCount: (data as Record<string, unknown>).snapshot_row_count as number,
          notes: (data as Record<string, unknown>).notes as string | null,
        };
        setClosures((prev) => [newClosure, ...prev]);
      }

      return true;
    },
    [user, profile, auditUploads, reincUploads]
  );

  const reopenPeriod = useCallback(
    async (closureId: string) => {
      await supabase.from("monthly_closures").delete().eq("id", closureId);
      setClosures((prev) => prev.filter((c) => c.id !== closureId));
    },
    []
  );

  const isPeriodOverlapping = useCallback(
    (type: string, dateFrom: string, dateTo: string): boolean => {
      return closures.some((c) => {
        if (c.type !== type) return false;
        // Check date range overlap
        return c.dateFrom <= dateTo && c.dateTo >= dateFrom;
      });
    },
    [closures]
  );

  return {
    auditUploads,
    auditRows,
    selectedAuditUploadId,
    loadingAudit,
    saveAuditUpload,
    selectAuditUpload,
    deleteAuditUpload,
    restoreAuditUpload,
    reincUploads,
    reincRows,
    selectedReincUploadId,
    loadingReinc,
    saveReincUpload,
    selectReincUpload,
    deleteReincUpload,
    restoreReincUpload,
    closures,
    loadingClosures,
    closePeriod,
    reopenPeriod,
    isPeriodOverlapping,
    lastAuditUpdate,
    lastReincUpdate,
  };
}
