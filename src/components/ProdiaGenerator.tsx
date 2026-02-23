import { useState } from "react";
import { invokeFunction } from "@/lib/api";
import { Download, Loader2, ImageIcon, Wand2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { usePinchZoom } from "@/hooks/usePinchZoom";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PRODIA_MODELS = [
  // --- Flux Fast ---
  { id: "inference.flux-fast.schnell.txt2img.v2", label: "FLUX Schnell Fast v2", desc: "Velocissimo, ottimizzato", cat: "Flux Fast" },
  { id: "inference.flux-fast.dev.txt2img.v1", label: "FLUX Dev Fast", desc: "Dev ottimizzato veloce", cat: "Flux Fast" },
  // --- Flux Standard ---
  { id: "inference.flux.schnell.txt2img.v2", label: "FLUX Schnell v2", desc: "Veloce, standard", cat: "Flux" },
  { id: "inference.flux.schnell.txt2img.v1", label: "FLUX Schnell v1", desc: "Veloce, v1", cat: "Flux" },
  { id: "inference.flux.dev.txt2img.v2", label: "FLUX Dev v2", desc: "Alta qualità + LoRA", cat: "Flux" },
  { id: "inference.flux.dev.txt2img.v1", label: "FLUX Dev v1", desc: "Alta qualità v1", cat: "Flux" },
  // --- Flux Pro ---
  { id: "inference.flux.pro.txt2img.v1", label: "FLUX Pro", desc: "Professionale BFL", cat: "Flux Pro" },
  { id: "inference.flux.pro11.txt2img.v1", label: "FLUX Pro 1.1", desc: "Pro migliorato", cat: "Flux Pro" },
  // --- Flux 2 ---
  { id: "inference.flux-2.pro.txt2img.v1", label: "FLUX 2 Pro", desc: "Ultima gen. Pro", cat: "Flux 2" },
  { id: "inference.flux-2.flex.txt2img.v1", label: "FLUX 2 Flex", desc: "Flessibile, ultima gen.", cat: "Flux 2" },
  // --- Stable Diffusion ---
  { id: "inference.sdxl.txt2img.v1", label: "SDXL", desc: "Stable Diffusion XL", cat: "Stable Diffusion" },
  { id: "inference.sdxl.mj52.txt2img.v1", label: "SDXL Midjourney 5.2", desc: "SDXL stile MJ", cat: "Stable Diffusion" },
  { id: "inference.sd15.txt2img.v1", label: "SD 1.5", desc: "Stable Diffusion 1.5", cat: "Stable Diffusion" },
  // --- Recraft ---
  { id: "inference.recraft.txt2img.v1", label: "Recraft V3", desc: "Design, illustrazioni, testo", cat: "Recraft" },
  // --- Seedream ---
  { id: "inference.seedream.txt2img.v1", label: "Seedream", desc: "ByteDance Seedream", cat: "Seedream" },
  { id: "inference.seedream-4.txt2img.v1", label: "Seedream 4", desc: "Seedream ultima gen.", cat: "Seedream" },
];

const SIZES = [
  { label: "1:1", width: 1024, height: 1024 },
  { label: "16:9", width: 1280, height: 720 },
  { label: "9:16", width: 720, height: 1280 },
  { label: "4:3", width: 1152, height: 896 },
];

const ProdiaGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState(0);
  const [selectedModel, setSelectedModel] = useState("inference.flux-fast.schnell.txt2img.v2");
  const { containerRef: pinchRef, style: pinchStyle, scale, reset: resetZoom, zoomIn, zoomOut } = usePinchZoom();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Inserisci un prompt per generare l'immagine");
      return;
    }

    setLoading(true);
    try {
      const { width, height } = SIZES[selectedSize];
      const data = await invokeFunction("generate-image-prodia", {
        prompt, width, height, jobType: selectedModel,
      });

      if (data?.error) throw new Error(data.error);

      const base64 = `data:image/jpeg;base64,${data.image}`;
      setImageData(base64);
      toast.success("Immagine generata con Prodia!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Errore nella generazione Prodia");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageData) return;
    const link = document.createElement("a");
    link.href = imageData;
    link.download = `prodia-${Date.now()}.jpg`;
    link.click();
  };

  const categories = PRODIA_MODELS.reduce((acc, m) => {
    if (!acc[m.cat]) acc[m.cat] = [];
    acc[m.cat].push(m);
    return acc;
  }, {} as Record<string, typeof PRODIA_MODELS>);

  return (
    <div className="glass rounded-xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
          <span className="text-accent-foreground text-sm font-bold">P</span>
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Prodia AI</h2>
          <p className="text-xs text-muted-foreground">inference.prodia.com · {PRODIA_MODELS.length} modelli</p>
        </div>
      </div>

      <label className="text-sm font-medium text-muted-foreground mb-2 block">Prompt</label>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Descrivi l'immagine da generare..."
        className="w-full bg-muted/50 border border-border rounded-lg p-3 text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-sans text-sm min-h-[80px]"
        rows={2}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate();
        }}
      />

      <div className="flex flex-wrap items-center gap-3 mt-3">
        <Select value={selectedModel} onValueChange={setSelectedModel}>
          <SelectTrigger className="w-[240px] bg-muted border-border text-foreground text-sm">
            <SelectValue placeholder="Modello" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-[100] max-h-[400px]">
            {Object.entries(categories).map(([cat, models]) => (
              <div key={cat}>
                <div className="px-2 py-1.5 text-xs font-bold text-primary/70 uppercase tracking-wider">{cat}</div>
                {models.map((m) => (
                  <SelectItem key={m.id} value={m.id} className="text-foreground focus:bg-muted">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{m.label}</span>
                      <span className="text-xs text-muted-foreground">{m.desc}</span>
                    </div>
                  </SelectItem>
                ))}
              </div>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5">
          {SIZES.map((size, i) => (
            <button
              key={size.label}
              onClick={() => setSelectedSize(i)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                selectedSize === i
                  ? "bg-primary text-primary-foreground glow-primary-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
              }`}
            >
              {size.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <button
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
          className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          {loading ? "Generazione..." : "Genera"}
        </button>
      </div>

      {/* Image result */}
      <div className="mt-5">
        {imageData ? (
          <div className="relative group overflow-hidden rounded-lg" ref={pinchRef}>
            <img
              src={imageData}
              alt={prompt}
              className="w-full object-contain max-h-[500px] mx-auto"
              style={pinchStyle}
              onDoubleClick={resetZoom}
            />
            <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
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
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40">
            <ImageIcon className="w-12 h-12 mb-3" />
            <p className="text-xs">L'immagine Prodia apparirà qui</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProdiaGenerator;
