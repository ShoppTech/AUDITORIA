import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type OsCategory = "estrutural" | "nao_estrutural" | "manutencao" | "nao_classificado";

export interface OsType {
    id: string;
    name: string;
    category: OsCategory;
}

export const CATEGORY_LABELS: Record<OsCategory, string> = {
    estrutural: "Estrutural",
    nao_estrutural: "Não Estrutural",
    manutencao: "Manutenção",
    nao_classificado: "Não Classificado",
};

export const CATEGORY_COLORS: Record<OsCategory, string> = {
    estrutural: "#3b82f6",
    nao_estrutural: "#f97316",
    manutencao: "#22c55e",
    nao_classificado: "#6b7280",
};

export function useOsCategories() {
    const { user } = useAuth();
    const [types, setTypes] = useState<OsType[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchTypes = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data } = await supabase
            .from("os_types")
            .select("id, name, category")
            .order("name");

        if (data) {
            setTypes(
                (data as Record<string, unknown>[]).map((t) => ({
                    id: t.id as string,
                    name: t.name as string,
                    category: (t.category as OsCategory) || "nao_classificado",
                }))
            );
        }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        fetchTypes();
    }, [fetchTypes]);

    const importTypes = useCallback(async (names: string[]): Promise<{ added: number; duplicates: number }> => {
        const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
        let added = 0;
        let duplicates = 0;

        for (const name of unique) {
            const exists = types.some((t) => t.name.toLowerCase() === name.toLowerCase());
            if (exists) { duplicates++; continue; }

            const { data, error } = await supabase
                .from("os_types")
                .insert({ name, category: "nao_classificado" })
                .select("id, name, category")
                .single();

            if (error) {
                if (error.code === "23505") duplicates++;
                continue;
            }
            if (data) {
                const d = data as Record<string, unknown>;
                setTypes((prev) => [...prev, { id: d.id as string, name: d.name as string, category: "nao_classificado" }]);
                added++;
            }
        }
        return { added, duplicates };
    }, [types]);

    const changeCategory = useCallback(async (id: string, category: OsCategory) => {
        await supabase.from("os_types").update({ category }).eq("id", id);
        setTypes((prev) => prev.map((t) => (t.id === id ? { ...t, category } : t)));
    }, []);

    const deleteType = useCallback(async (id: string) => {
        await supabase.from("os_types").delete().eq("id", id);
        setTypes((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return { types, loading, importTypes, changeCategory, deleteType, refreshData: fetchTypes };
}
