import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface PresentationItem {
  id: string;
  title: string;
  type: "image" | "video" | "audio" | "text";
  content: string | null;
  file_url: string | null;
  display_order: number;
  duration_seconds: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export function usePresentationItems() {
  const [items, setItems] = useState<PresentationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("presentation_items")
      .select("*")
      .order("display_order", { ascending: true });
    if (error) {
      toast({ title: "Erro ao carregar conteúdos", description: error.message, variant: "destructive" });
    } else {
      setItems((data as PresentationItem[]) || []);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("presentation_items_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "presentation_items" }, () => {
        fetchItems();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchItems]);

  const addItem = useCallback(async (item: Omit<PresentationItem, "id" | "created_at" | "updated_at" | "user_id">) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("presentation_items").insert({ ...item, user_id: user.id });
    if (error) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Conteúdo adicionado!" });
      fetchItems();
    }
  }, [fetchItems, toast]);

  const updateItem = useCallback(async (id: string, updates: Partial<PresentationItem>) => {
    const { error } = await supabase.from("presentation_items").update(updates).eq("id", id);
    if (error) {
      toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
    } else {
      fetchItems();
    }
  }, [fetchItems, toast]);

  const deleteItem = useCallback(async (id: string) => {
    const { error } = await supabase.from("presentation_items").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Conteúdo removido!" });
      fetchItems();
    }
  }, [fetchItems, toast]);

  const uploadFile = useCallback(async (file: File): Promise<string | null> => {
    const ext = file.name.split(".").pop();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("presentation-media").upload(path, file);
    if (error) {
      toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
      return null;
    }
    const { data: urlData } = supabase.storage.from("presentation-media").getPublicUrl(path);
    return urlData.publicUrl;
  }, [toast]);

  return { items, loading, addItem, updateItem, deleteItem, uploadFile, refetch: fetchItems };
}
