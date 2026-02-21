import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

interface PresentationItem {
  id: string;
  title: string;
  type: "image" | "video" | "audio" | "text";
  content: string | null;
  file_url: string | null;
  display_order: number;
  duration_seconds: number;
}

const PublicScreen = () => {
  const [items, setItems] = useState<PresentationItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [time, setTime] = useState(new Date());
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchItems = useCallback(async () => {
    const { data } = await supabase
      .from("presentation_items")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (data) setItems(data as PresentationItem[]);
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("public_screen_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "presentation_items" }, () => fetchItems())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchItems]);

  // Clock
  useEffect(() => {
    const i = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  // Auto advance
  const current = items[currentIdx] || null;
  useEffect(() => {
    if (!current || items.length <= 1) return;
    const t = setTimeout(() => setCurrentIdx((i) => (i + 1) % items.length), current.duration_seconds * 1000);
    return () => clearTimeout(t);
  }, [current, currentIdx, items.length]);

  useEffect(() => {
    if (currentIdx >= items.length && items.length > 0) setCurrentIdx(0);
  }, [items.length, currentIdx]);

  // Auto fullscreen on click
  const goFullscreen = () => {
    if (containerRef.current && !document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white" onClick={goFullscreen} ref={containerRef}>
        <div className="text-center">
          <p className="text-2xl font-bold mb-2">Painel de Apresentação</p>
          <p className="text-white/60">Nenhum conteúdo disponível</p>
          <p className="text-white/40 text-sm mt-4">{time.toLocaleTimeString("pt-BR")} · {time.toLocaleDateString("pt-BR")}</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} onClick={goFullscreen} className="relative w-screen h-screen bg-black overflow-hidden cursor-none">
      {/* Content */}
      <div className="absolute inset-0 flex items-center justify-center transition-opacity duration-1000">
        {current?.type === "image" && <img src={current.file_url!} alt={current.title} className="w-full h-full object-contain" />}
        {current?.type === "video" && <video src={current.file_url!} autoPlay muted loop className="w-full h-full object-contain" />}
        {current?.type === "audio" && (
          <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-900 to-black">
            <p className="text-4xl font-bold text-white mb-6">{current.title}</p>
            <audio src={current.file_url!} autoPlay controls className="w-96" />
          </div>
        )}
        {current?.type === "text" && (
          <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-blue-900 to-black p-12">
            <div className="text-center max-w-4xl">
              <h2 className="text-5xl font-bold text-white mb-6">{current.title}</h2>
              <p className="text-2xl text-white/80 whitespace-pre-wrap leading-relaxed">{current.content}</p>
            </div>
          </div>
        )}
      </div>

      {/* Clock overlay */}
      <div className="absolute top-6 right-6 bg-black/60 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-lg font-mono">
        {time.toLocaleTimeString("pt-BR")} · {time.toLocaleDateString("pt-BR")}
      </div>

      {/* Slide indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
        {items.map((_, i) => (
          <div key={i} className={`w-2 h-2 rounded-full transition-all duration-300 ${i === currentIdx ? "bg-white w-6" : "bg-white/30"}`} />
        ))}
      </div>

      {/* Progress bar */}
      {current && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
          <div className="h-full bg-blue-500 animate-progress" style={{ animationDuration: `${current.duration_seconds}s` }} key={`${currentIdx}-progress`} />
        </div>
      )}
    </div>
  );
};

export default PublicScreen;
