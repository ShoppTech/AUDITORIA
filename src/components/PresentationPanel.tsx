import { useState, useEffect, useCallback, useRef } from "react";
import { usePresentationItems, type PresentationItem } from "@/hooks/usePresentationItems";
import { Maximize, Pause, Play, SkipForward, SkipBack } from "lucide-react";

const PresentationPanel = () => {
  const { items } = usePresentationItems();
  const activeItems = items.filter((i) => i.is_active);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const current = activeItems[currentIdx] || null;

  const next = useCallback(() => {
    setCurrentIdx((i) => (i + 1) % Math.max(activeItems.length, 1));
  }, [activeItems.length]);

  const prev = useCallback(() => {
    setCurrentIdx((i) => (i - 1 + activeItems.length) % Math.max(activeItems.length, 1));
  }, [activeItems.length]);

  useEffect(() => {
    if (!playing || !current || activeItems.length <= 1) return;
    timerRef.current = setTimeout(next, current.duration_seconds * 1000);
    return () => clearTimeout(timerRef.current);
  }, [playing, current, currentIdx, next, activeItems.length]);

  useEffect(() => {
    if (currentIdx >= activeItems.length && activeItems.length > 0) setCurrentIdx(0);
  }, [activeItems.length, currentIdx]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      if (e.key === "Escape" && isFullscreen) document.exitFullscreen();
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev, isFullscreen]);

  if (activeItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground">Nenhum conteúdo ativo para exibir.</p>
        <p className="text-xs text-muted-foreground mt-1">Adicione conteúdos em "Gerenciar Conteúdos".</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className="text-xl md:text-[28px] font-bold text-foreground">Painel de Apresentação</h2>
          <p className="text-muted-foreground text-sm">{activeItems.length} conteúdo(s) ativo(s) · Slide {currentIdx + 1}/{activeItems.length}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prev} className="p-2 rounded-md bg-secondary text-foreground hover:bg-secondary/80 transition-colors"><SkipBack className="h-4 w-4" /></button>
          <button onClick={() => setPlaying(!playing)} className="p-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button onClick={next} className="p-2 rounded-md bg-secondary text-foreground hover:bg-secondary/80 transition-colors"><SkipForward className="h-4 w-4" /></button>
          <button onClick={toggleFullscreen} className="p-2 rounded-md bg-secondary text-foreground hover:bg-secondary/80 transition-colors"><Maximize className="h-4 w-4" /></button>
        </div>
      </div>

      <div ref={containerRef} className={`relative bg-black rounded-lg overflow-hidden ${isFullscreen ? "flex items-center justify-center" : "aspect-video"}`}>
        <SlideContent item={current} isFullscreen={isFullscreen} />
        {/* Clock overlay */}
        <div className="absolute top-4 right-4 bg-black/60 text-white px-3 py-1.5 rounded-md text-sm font-mono">
          <Clock />
        </div>
        {/* Progress bar */}
        {playing && current && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div className="h-full bg-primary animate-progress" style={{ animationDuration: `${current.duration_seconds}s` }} key={`${currentIdx}-${Date.now()}`} />
          </div>
        )}
      </div>
    </div>
  );
};

function SlideContent({ item, isFullscreen }: { item: PresentationItem | null; isFullscreen: boolean }) {
  if (!item) return null;
  const cls = isFullscreen ? "w-screen h-screen object-contain" : "w-full h-full object-contain absolute inset-0";

  if (item.type === "image") return <img src={item.file_url!} alt={item.title} className={cls} />;
  if (item.type === "video") return <video src={item.file_url!} autoPlay muted loop className={cls} />;
  if (item.type === "audio") return (
    <div className={`flex flex-col items-center justify-center ${isFullscreen ? "w-screen h-screen" : "absolute inset-0"} bg-gradient-to-br from-primary/20 to-primary/5`}>
      <p className="text-2xl font-bold text-white mb-4">{item.title}</p>
      <audio src={item.file_url!} autoPlay controls className="w-80" />
    </div>
  );
  if (item.type === "text") return (
    <div className={`flex items-center justify-center p-8 ${isFullscreen ? "w-screen h-screen" : "absolute inset-0"} bg-gradient-to-br from-primary/20 to-primary/5`}>
      <div className="text-center max-w-3xl">
        <h3 className="text-3xl font-bold text-white mb-4">{item.title}</h3>
        <p className="text-xl text-white/80 whitespace-pre-wrap">{item.content}</p>
      </div>
    </div>
  );
  return null;
}

function Clock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  return <>{time.toLocaleTimeString("pt-BR")} · {time.toLocaleDateString("pt-BR")}</>;
}

export default PresentationPanel;
