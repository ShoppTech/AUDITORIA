import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, Save, ChevronDown, ChevronRight, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface FinancialRow {
  id?: string;
  data: string;
  premiacao: number;
  convocado: number;
  divergencia_estoque: number;
  desconto_estoque: number;
  reincidencia: number;
  reincidencia_desconto: number;
  cliente_sem_atend: number;
  desconto_sem_atend: number;
  saldo_a_pagar: number;
  obs: string;
  isNew?: boolean;
}

interface TechnicianFinancialsProps {
  tecnicoNome: string;
  isAdmin?: boolean;
}

const calcSaldo = (row: FinancialRow): number => {
  const base = row.premiacao + row.convocado;
  const desc1 = row.premiacao * (row.desconto_estoque / 100);
  const desc2 = row.premiacao * (row.reincidencia_desconto / 100);
  const total = base - desc1 - desc2 - row.desconto_sem_atend;
  return Math.max(0, parseFloat(total.toFixed(2)));
};

const emptyRow = (): FinancialRow => ({
  data: "",
  premiacao: 0,
  convocado: 0,
  divergencia_estoque: 0,
  desconto_estoque: 0,
  reincidencia: 0,
  reincidencia_desconto: 0,
  cliente_sem_atend: 0,
  desconto_sem_atend: 0,
  saldo_a_pagar: 0,
  obs: "",
  isNew: true,
});

const numericFields = [
  { key: "premiacao", label: "PREMIAÇÃO", isPercent: false },
  { key: "convocado", label: "CONVOCADO", isPercent: false },
  { key: "divergencia_estoque", label: "DIV. ESTOQUE", isPercent: false },
  { key: "desconto_estoque", label: "DESC. 10%", isPercent: true },
  { key: "reincidencia", label: "REINCIDÊNCIA", isPercent: false },
  { key: "reincidencia_desconto", label: "DESC. 10%", isPercent: true },
  { key: "cliente_sem_atend", label: "CLI. S/ ATEND.", isPercent: true },
  { key: "desconto_sem_atend", label: "DESCONTO", isPercent: false },
  { key: "saldo_a_pagar", label: "SALDO A PAGAR", isPercent: false },
] as const;

type NumericKey = typeof numericFields[number]["key"];

const TechnicianFinancials = ({ tecnicoNome, isAdmin = true }: TechnicianFinancialsProps) => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<FinancialRow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRows = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabase
      .from("technician_financials")
      .select("*")
      .eq("tecnico_nome", tecnicoNome)
      .order("data", { ascending: true });

    if (!error && data) {
      setRows(data.map((r: any) => {
        const row: FinancialRow = {
          id: r.id,
          data: r.data,
          premiacao: Number(r.premiacao) || 0,
          convocado: Number(r.convocado) || 0,
          divergencia_estoque: Number(r.divergencia_estoque) || 0,
          desconto_estoque: Number(r.desconto_estoque) || 0,
          reincidencia: Number(r.reincidencia) || 0,
          reincidencia_desconto: Number(r.reincidencia_desconto) || 0,
          cliente_sem_atend: Number(r.cliente_sem_atend) || 0,
          desconto_sem_atend: Number(r.desconto_sem_atend) || 0,
          saldo_a_pagar: Number(r.saldo_a_pagar) || 0,
          obs: r.obs || "",
        };
        row.saldo_a_pagar = calcSaldo(row);
        return row;
      }));
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) fetchRows();
  }, [open, tecnicoNome]);

  const addRow = () => setRows([...rows, emptyRow()]);

  const updateRow = (index: number, field: keyof FinancialRow, value: string | number) => {
    const updated = [...rows];
    const numVal = typeof value === "string" ? value : Math.max(0, value);
    (updated[index] as any)[field] = numVal;
    if (field !== "data" && field !== "obs" && field !== "saldo_a_pagar") {
      updated[index].saldo_a_pagar = calcSaldo(updated[index]);
    }
    setRows(updated);
  };

  const saveRow = async (index: number) => {
    const row = rows[index];
    if (!row.data) { toast.error("Preencha a data"); return; }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Faça login novamente"); return; }

    const payload = {
      user_id: user.id,
      tecnico_nome: tecnicoNome,
      data: row.data,
      premiacao: row.premiacao,
      convocado: row.convocado,
      divergencia_estoque: row.divergencia_estoque,
      desconto_estoque: row.desconto_estoque,
      reincidencia: row.reincidencia,
      reincidencia_desconto: row.reincidencia_desconto,
      cliente_sem_atend: row.cliente_sem_atend,
      desconto_sem_atend: row.desconto_sem_atend,
      saldo_a_pagar: row.saldo_a_pagar,
      obs: row.obs,
    };

    if (row.id) {
      const { error } = await supabase.from("technician_financials").update(payload).eq("id", row.id);
      if (error) { toast.error("Erro ao atualizar"); return; }
    } else {
      const { data, error } = await supabase.from("technician_financials").insert(payload).select().single();
      if (error) { toast.error("Erro ao salvar"); return; }
      const upd = [...rows];
      upd[index] = { ...upd[index], id: data.id, isNew: false };
      setRows(upd);
    }
    toast.success("Salvo com sucesso!");
  };

  const deleteRow = async (index: number) => {
    const row = rows[index];
    if (row.id) {
      const { error } = await supabase.from("technician_financials").delete().eq("id", row.id);
      if (error) { toast.error("Erro ao excluir"); return; }
    }
    setRows(rows.filter((_, i) => i !== index));
    toast.success("Registro removido");
  };

  const totals = rows.reduce(
    (acc, r) => {
      for (const { key } of numericFields) {
        acc[key] = (acc[key] || 0) + r[key];
      }
      return acc;
    },
    {} as Record<NumericKey, number>
  );

  const handleNumericChange = (index: number, key: string, rawValue: string) => {
    const val = parseFloat(rawValue);
    updateRow(index, key as keyof FinancialRow, isNaN(val) ? 0 : Math.max(0, val));
  };

  return (
    <div className="mb-3">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 bg-card p-3 rounded-md font-semibold text-sm text-primary hover:bg-primary/5 transition-colors"
      >
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <DollarSign className="h-4 w-4" />
        Financeiro / Premiação ({rows.length} {rows.length === 1 ? "registro" : "registros"})
      </button>

      {open && (
        <div className="bg-card p-4 mt-2 rounded-md">
          {loading ? (
            <p className="text-muted-foreground text-sm">Carregando...</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-[12px] border-collapse min-w-[1200px]">
                  <thead>
                    <tr className="bg-primary/10">
                      <th className="p-2 text-center font-semibold text-primary">DATA</th>
                      {numericFields.map(({ key, label, isPercent }) => (
                        <th key={key} className="p-2 text-center font-semibold text-primary whitespace-nowrap">
                          {label}{isPercent ? " (%)" : ""}
                        </th>
                      ))}
                      <th className="p-2 text-center font-semibold text-primary">OBS</th>
                      {isAdmin && <th className="p-2 text-center font-semibold text-primary">AÇÕES</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={row.id || `new-${i}`} className="border-b border-border hover:bg-muted/30">
                        <td className="p-1.5">
                          {isAdmin ? (
                            <input
                              type="text"
                              value={row.data}
                              onChange={(e) => updateRow(i, "data", e.target.value)}
                              placeholder="DD/MM/AAAA"
                              className="w-[90px] bg-background border border-border rounded px-2 py-1 text-[12px] text-center"
                            />
                          ) : (
                            <span className="text-[12px] text-center block">{row.data}</span>
                          )}
                        </td>
                        {numericFields.map(({ key }) => (
                          <td key={key} className="p-1.5">
                            {key === "saldo_a_pagar" ? (
                              <div className="w-[90px] mx-auto text-[12px] text-center text-muted-foreground">—</div>
                            ) : isAdmin ? (
                              <input
                                type="number"
                                min="0"
                                value={row[key] || ""}
                                onChange={(e) => handleNumericChange(i, key, e.target.value)}
                                className="w-[90px] bg-background border border-border rounded px-2 py-1 text-center text-[12px]"
                              />
                            ) : (
                              <span className="text-[12px] text-center block">{row[key]}</span>
                            )}
                          </td>
                        ))}
                        <td className="p-1.5">
                          {isAdmin ? (
                            <input
                              type="text"
                              value={row.obs}
                              onChange={(e) => updateRow(i, "obs", e.target.value)}
                              className="w-full min-w-[80px] bg-background border border-border rounded px-2 py-1 text-[12px] text-center"
                            />
                          ) : (
                            <span className="text-[12px] text-center block">{row.obs}</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="p-1.5">
                            <div className="flex gap-1 justify-center">
                              <button onClick={() => saveRow(i)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded" title="Salvar">
                                <Save className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => deleteRow(i)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Excluir">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                    {rows.length > 0 && (
                      <tr className="bg-primary/5 font-bold border-t-2 border-primary/30">
                        <td className="p-2 text-[12px] text-primary text-center">TOTAL</td>
                        {numericFields.map(({ key }) => (
                          <td key={key} className="p-2 text-center text-[12px] text-primary font-bold">
                            {(totals[key] || 0).toFixed(2)}
                          </td>
                        ))}
                        <td colSpan={isAdmin ? 2 : 1}></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {rows.length === 0 && (
                <p className="text-muted-foreground text-[13px] text-center py-4">
                  Nenhum registro financeiro. Clique em "Adicionar" para começar.
                </p>
              )}

              {isAdmin && (
                <button
                  onClick={addRow}
                  className="mt-3 flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-[12px] font-semibold hover:bg-primary/90 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default TechnicianFinancials;
