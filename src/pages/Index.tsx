import { useState } from "react";
import { invokeFunction } from "@/lib/api";
import DezgoGenerator from "@/components/DezgoGenerator";
import ProdiaGenerator from "@/components/ProdiaGenerator";
import RunpodGenerator from "@/components/RunpodGenerator";
import { Sparkles, Download, Loader2, ImageIcon, Wand2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePinchZoom } from "@/hooks/usePinchZoom";

const MODELS = [
  // --- Proprietari getimg.ai ---
  { id: "flux-schnell", label: "FLUX.1 Schnell", desc: "Veloce ed economico", api: "getimg", cat: "Flux" },
  { id: "flux-dev", label: "FLUX.1 Dev", desc: "Alta qualità", api: "getimg", cat: "Flux" },
  { id: "essential-v2", label: "Essential V2", desc: "Proprietario getimg.ai", api: "getimg", cat: "Proprietari" },
  { id: "seedream-v4", label: "Seedream 4.0", desc: "Immagini 4K", api: "getimg", cat: "Proprietari" },
  { id: "sdxl", label: "Stable Diffusion XL", desc: "Base SDXL", api: "getimg", cat: "Proprietari" },
  { id: "sd15", label: "Stable Diffusion 1.5", desc: "Base SD 1.5", api: "getimg", cat: "Proprietari" },
  // --- SDXL Community ---
  { id: "juggernaut-xl-v10", label: "JuggernautXL X", desc: "Fotorealistico XL", api: "getimg", cat: "SDXL Community" },
  { id: "realvis-xl-v4", label: "RealVisXL V4.0", desc: "Ultra realistico XL", api: "getimg", cat: "SDXL Community" },
  { id: "reproduction-v3-31", label: "Reproduction v3.31", desc: "Realistico XL", api: "getimg", cat: "SDXL Community" },
  { id: "real-cartoon-xl-v6", label: "RealCartoonXL v6", desc: "Cartoon realistico XL", api: "getimg", cat: "SDXL Community" },
  { id: "sdvn7-niji-style-xl-v1", label: "SDVN7 NijiStyle XL", desc: "Stile Niji/Anime XL", api: "getimg", cat: "SDXL Community" },
  { id: "counterfeit-xl-v2-5", label: "CounterfeitXL v2.5", desc: "Anime XL", api: "getimg", cat: "SDXL Community" },
  { id: "animagine-xl-v-3-1", label: "Animagine v3.1", desc: "Anime XL avanzato", api: "getimg", cat: "SDXL Community" },
  { id: "stable-diffusion-xl-v1-0", label: "SDXL v1.0 Base", desc: "Base ufficiale SDXL", api: "getimg", cat: "SDXL Community" },
  // --- SD1.5 Community: Realistici ---
  { id: "absolute-reality-v1-8-1", label: "AbsoluteReality v1.8.1", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "absolute-reality-v1-6", label: "AbsoluteReality v1.6", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "realistic-vision-v5-1", label: "Realistic Vision v5.1", desc: "Ultra realistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "realistic-vision-v3", label: "Realistic Vision v3", desc: "Realistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "realistic-vision-v1-3", label: "Realistic Vision v1.3", desc: "Realistico classico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "icbinp-seco", label: "ICBINP SECO", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "icbinp-final", label: "ICBINP Final", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "icbinp-relapse", label: "ICBINP Relapse", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "icbinp-afterburn", label: "ICBINP Afterburn", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "icbinp", label: "ICBINP", desc: "Fotorealistico", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "moonfilm-reality-v3", label: "MoonFilm Reality v3", desc: "Cinematografico reale", api: "getimg", cat: "SD1.5 Realistici" },
  { id: "analog-diffusion", label: "Analog Diffusion", desc: "Stile analogico/film", api: "getimg", cat: "SD1.5 Realistici" },
  // --- SD1.5 Community: Generali ---
  { id: "dream-shaper-v8", label: "DreamShaper v8", desc: "Versatile, sogni", api: "getimg", cat: "SD1.5 Generali" },
  { id: "neverending-dream", label: "NeverEnding Dream", desc: "Sogni, fantasy", api: "getimg", cat: "SD1.5 Generali" },
  { id: "openjourney-v4", label: "Openjourney v4", desc: "Stile Midjourney", api: "getimg", cat: "SD1.5 Generali" },
  { id: "openjourney-v1-0", label: "Openjourney v1", desc: "Stile Midjourney", api: "getimg", cat: "SD1.5 Generali" },
  { id: "moonfilm-utopia-v3", label: "MoonFilm Utopia v3", desc: "Cinematografico utopia", api: "getimg", cat: "SD1.5 Generali" },
  { id: "moonfilm-film-grain-v1", label: "MoonFilm FilmGrain v1", desc: "Grana pellicola", api: "getimg", cat: "SD1.5 Generali" },
  // --- SD1.5 Community: Anime & Stili ---
  { id: "dark-sushi-mix-v2-25", label: "Dark Sushi Mix v2.25", desc: "Anime scuro", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "eimis-anime-diffusion-v1-0", label: "Anime Diffusion", desc: "Anime", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "something-v2-2", label: "Something V2.2", desc: "Anime/illustrazione", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "arcane-diffusion", label: "Arcane Diffusion", desc: "Stile Arcane", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "synthwave-punk-v2", label: "SynthwavePunk v2", desc: "Synthwave/cyberpunk", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "mo-di-diffusion", label: "Modern Disney", desc: "Stile Disney moderno", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "van-gogh-diffusion", label: "Van Gogh Diffusion", desc: "Stile Van Gogh", api: "getimg", cat: "SD1.5 Anime/Stili" },
  { id: "anashel-rpg", label: "RPG", desc: "Fantasy RPG", api: "getimg", cat: "SD1.5 Anime/Stili" },
  // --- SD1.5 Community: Speciali ---
  { id: "xsarchitectural-interior-design", label: "InteriorDesign", desc: "Design interni", api: "getimg", cat: "SD1.5 Speciali" },
  { id: "stable-diffusion-v2-1", label: "SD v2.1", desc: "Base SD 2.1", api: "getimg", cat: "SD1.5 Speciali" },
  { id: "stable-diffusion-v1-5", label: "SD v1.5 Base", desc: "Base ufficiale SD 1.5", api: "getimg", cat: "SD1.5 Speciali" },
  // --- Prodia ---
  { id: "prodia-flux-schnell", label: "⚡ FLUX Schnell (Prodia)", desc: "Velocissimo, Prodia", api: "prodia", cat: "Prodia" },
  { id: "prodia-flux-dev", label: "⚡ FLUX Dev (Prodia)", desc: "Alta qualità, Prodia", api: "prodia", cat: "Prodia" },
  { id: "prodia-sdxl", label: "⚡ SDXL (Prodia)", desc: "Versatile, Prodia", api: "prodia", cat: "Prodia" },
];

const SIZES = [
  { label: "1:1", width: 1024, height: 1024 },
  { label: "16:9", width: 1344, height: 768 },
  { label: "9:16", width: 768, height: 1344 },
  { label: "4:3", width: 1152, height: 896 },
];

const Index = () => {
  const [prompt, setPrompt] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState(0);
  const [selectedModel, setSelectedModel] = useState("flux-schnell");
  const [history, setHistory] = useState<{ prompt: string; image: string; model: string }[]>([]);
  const { containerRef: pinchRef, style: pinchStyle, scale, reset: resetZoom, zoomIn, zoomOut } = usePinchZoom();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Inserisci un prompt per generare l'immagine");
      return;
    }

    setLoading(true);
    try {
      const { width, height } = SIZES[selectedSize];
      const model = selectedModel;
      const modelLabel = MODELS.find(m => m.id === selectedModel)?.label || selectedModel;
      const data = await invokeFunction("generate-image", {
        prompt, width, height, steps: 30, model,
      });

      if (data?.error) throw new Error(data.error);

      const base64 = `data:image/png;base64,${data.image}`;
      setImageData(base64);
      setHistory((prev) => [{ prompt, image: base64, model: modelLabel }, ...prev.slice(0, 9)]);
      toast.success("Immagine generata con successo!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Errore nella generazione");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageData) return;
    const link = document.createElement("a");
    link.href = imageData;
    link.download = `generated-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-background gradient-mesh">
      {/* Header */}
      <header className="border-b border-border/50 glass sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center glow-primary-sm">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">PixelForge AI</h1>
            <p className="text-xs text-muted-foreground">Text to Image Generator</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Prompt Area */}
        <div className="glass rounded-xl p-6 mb-8">
          <label className="text-sm font-medium text-muted-foreground mb-2 block">
            Descrivi la tua immagine
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Un paesaggio futuristico con montagne di cristallo al tramonto..."
            className="w-full bg-muted/50 border border-border rounded-lg p-4 text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-sans text-sm min-h-[100px]"
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
          />

          {/* Controls row */}
          <div className="flex flex-wrap items-center gap-4 mt-4">
            {/* Model selector */}
            <Select value={selectedModel} onValueChange={setSelectedModel}>
              <SelectTrigger className="w-[260px] bg-muted border-border text-foreground">
                <SelectValue placeholder="Scegli modello" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border z-[100] max-h-[400px]">
                {(() => {
                  const categories = [...new Set(MODELS.map(m => m.cat))];
                  return categories.map(cat => (
                    <div key={cat}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-primary/70 uppercase tracking-wider">{cat}</div>
                      {MODELS.filter(m => m.cat === cat).map(m => (
                        <SelectItem key={m.id} value={m.id} className="text-foreground focus:bg-muted">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{m.label}</span>
                            <span className="text-xs text-muted-foreground">{m.desc}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </div>
                  ));
                })()}
              </SelectContent>
            </Select>

            {/* Size selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Dimensione:</span>
              <div className="flex gap-1.5">
                {SIZES.map((size, i) => (
                  <button
                    key={size.label}
                    onClick={() => setSelectedSize(i)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      selectedSize === i
                        ? "bg-primary text-primary-foreground glow-primary-sm"
                        : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                    }`}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1" />

            <button
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              {loading ? "Generazione..." : "Genera"}
            </button>
          </div>
        </div>

        {/* Image Display */}
        <div className="glass rounded-xl p-6 mb-8">
          {imageData ? (
            <div className="relative group overflow-hidden rounded-lg" ref={pinchRef}>
              <img
                src={imageData}
                alt={prompt}
                className="w-full object-contain max-h-[600px] mx-auto"
                style={pinchStyle}
                onDoubleClick={resetZoom}
              />
              <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button onClick={zoomIn} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted" title="Zoom in">
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button onClick={zoomOut} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted" title="Zoom out">
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button onClick={resetZoom} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted" title="Reset zoom">
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button onClick={handleDownload} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted" title="Scarica immagine">
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/40">
              <ImageIcon className="w-16 h-16 mb-4" />
              <p className="text-sm">La tua immagine apparirà qui</p>
              <p className="text-xs mt-1">Premi Ctrl+Enter per generare rapidamente</p>
            </div>
          )}
        </div>

        {/* Dezgo Section */}
        <DezgoGenerator />

        {/* Prodia Section */}
        <div className="mt-8">
          <ProdiaGenerator />
        </div>

        {/* RunPod Section */}
        <div className="mt-8">
          <RunpodGenerator />
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4">Cronologia</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {history.map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setImageData(item.image);
                    setPrompt(item.prompt);
                  }}
                  className="group relative aspect-square rounded-lg overflow-hidden border border-border hover:border-primary/50 transition-all"
                >
                  <img src={item.image} alt={item.prompt} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-start justify-end p-2">
                    <span className="text-[9px] text-primary font-medium mb-0.5">{item.model}</span>
                    <p className="text-[10px] text-foreground line-clamp-2">{item.prompt}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
