import { useState } from "react";
import { invokeFunction } from "@/lib/api";
import { Download, Loader2, ImageIcon, Wand2, ZoomIn, ZoomOut, RotateCcw, Settings2, Search, ChevronDown } from "lucide-react";
import { usePinchZoom } from "@/hooks/usePinchZoom";
import { toast } from "sonner";

const SIZES = [
  { label: "1:1", width: 1024, height: 1024 },
  { label: "16:9", width: 1024, height: 576 },
  { label: "9:16", width: 576, height: 1024 },
  { label: "4:3", width: 896, height: 672 },
];

const RunpodGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [negPrompt, setNegPrompt] = useState("ugly, blurry, bad anatomy, worst quality, low quality, deformed");
  const [imageData, setImageData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Config
  const [endpointId, setEndpointId] = useState("");
  const [modelName, setModelName] = useState("");
  const [loraName, setLoraName] = useState("");
  const [loraStrength, setLoraStrength] = useState(0.8);
  const [steps, setSteps] = useState(20);
  const [cfg, setCfg] = useState(3.5);
  const [seed, setSeed] = useState(-1);

  // Worker info
  const [workerInfo, setWorkerInfo] = useState<{ checkpoints: {name:string,type:string}[], loras: string[], vaes: string[] } | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [showModelList, setShowModelList] = useState(false);

  const { containerRef: pinchRef, style: pinchStyle, reset: resetZoom, zoomIn, zoomOut } = usePinchZoom();

  const handleDiscoverModels = async () => {
    if (!endpointId.trim()) {
      toast.error("Inserisci prima l'Endpoint ID");
      return;
    }
    setLoadingInfo(true);
    setShowModelList(true);
    try {
      const data = await invokeFunction("runpod-info", { endpoint_id: endpointId });
      setWorkerInfo(data);
      if (data.checkpoints?.length > 0) {
        toast.success(`Trovati ${data.checkpoints.length} modelli sul worker!`);
        // Auto-seleziona il primo modello
        if (!modelName) setModelName(data.checkpoints[0].name);
      } else {
        toast.warning("Nessun modello trovato. Controlla i log del worker su RunPod.");
      }
    } catch (err: any) {
      toast.error(err.message || "Errore nel recupero info worker");
    } finally {
      setLoadingInfo(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) { toast.error("Inserisci un prompt"); return; }
    if (!endpointId.trim()) { toast.error("Inserisci il RunPod Endpoint ID"); return; }
    if (!modelName.trim()) { toast.error("Inserisci o seleziona un modello"); return; }

    setLoading(true);
    try {
      const { width, height } = SIZES[selectedSize];
      const data = await invokeFunction("generate-image-runpod", {
        prompt, negative_prompt: negPrompt,
        width, height, steps, cfg, seed,
        model: modelName,
        lora_name: loraName,
        lora_strength: loraStrength,
        endpoint_id: endpointId,
      });

      if (data?.error) throw new Error(data.error);
      setImageData(`data:image/png;base64,${data.image}`);
      toast.success("Immagine generata con RunPod!");
    } catch (err: any) {
      toast.error(err.message || "Errore generazione RunPod");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageData) return;
    const link = document.createElement("a");
    link.href = imageData;
    link.download = `runpod-${Date.now()}.png`;
    link.click();
  };

  const typeColor: Record<string, string> = {
    FLUX: "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
    SDXL: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
    "SD1.5": "bg-green-500/20 text-green-400 border border-green-500/30",
  };

  return (
    <div className="glass rounded-xl p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
          <span className="text-violet-400 text-sm font-bold">R</span>
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">RunPod ComfyUI</h2>
          <p className="text-xs text-muted-foreground">api.runpod.ai · txt2img + LoRA · FLUX / SDXL / SD1.5</p>
        </div>
      </div>

      {/* Endpoint ID + Discover */}
      <div className="mb-4 p-3 bg-violet-500/5 border border-violet-500/20 rounded-lg">
        <label className="text-xs font-medium text-violet-400 mb-1.5 block">RunPod Endpoint ID</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={endpointId}
            onChange={(e) => setEndpointId(e.target.value)}
            placeholder="es. d524meo9jw4jpv"
            className="flex-1 bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-violet-500/40 font-mono"
          />
          <button
            onClick={handleDiscoverModels}
            disabled={loadingInfo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-violet-600/20 border border-violet-500/30 text-violet-400 text-xs font-medium hover:bg-violet-600/30 transition-all disabled:opacity-40"
          >
            {loadingInfo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Scopri modelli
          </button>
        </div>
      </div>

      {/* Worker model list */}
      {showModelList && (
        <div className="mb-4 border border-border rounded-lg overflow-hidden">
          <button
            onClick={() => setShowModelList(!showModelList)}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/30 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            <span>
              {loadingInfo ? "Caricamento modelli..." : `Modelli sul worker (${workerInfo?.checkpoints?.length ?? 0})`}
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showModelList ? "rotate-180" : ""}`} />
          </button>

          {!loadingInfo && workerInfo && (
            <div className="p-3 space-y-1 max-h-48 overflow-y-auto">
              {workerInfo.checkpoints?.length > 0 ? (
                workerInfo.checkpoints.map((m) => (
                  <button
                    key={m.name}
                    onClick={() => {
                      setModelName(m.name);
                      // Auto-aggiusta steps e cfg per tipo modello
                      if (m.type === "FLUX") { setSteps(20); setCfg(3.5); }
                      else if (m.type === "SDXL") { setSteps(30); setCfg(7); }
                      else { setSteps(25); setCfg(7); }
                      toast.success(`Modello selezionato: ${m.name}`);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-all hover:bg-muted/50 ${modelName === m.name ? "bg-violet-500/10 border border-violet-500/30" : ""}`}
                  >
                    <span className="text-sm text-foreground font-mono truncate">{m.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ml-2 flex-shrink-0 ${typeColor[m.type] || ""}`}>{m.type}</span>
                  </button>
                ))
              ) : (
                <div className="text-xs text-muted-foreground text-center py-4">
                  Nessun modello rilevato automaticamente.<br/>
                  <span className="text-violet-400">Inserisci il nome manualmente nelle opzioni avanzate.</span>
                </div>
              )}

              {workerInfo.loras?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-2">LoRA disponibili ({workerInfo.loras.length})</p>
                  {workerInfo.loras.map((l) => (
                    <button
                      key={l}
                      onClick={() => { setLoraName(l); setShowAdvanced(true); }}
                      className="w-full text-left px-3 py-1.5 rounded-md text-xs text-cyan-400 hover:bg-muted/50 font-mono"
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {loadingInfo && (
            <div className="flex items-center justify-center gap-2 py-6 text-muted-foreground text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Interrogo il worker...
            </div>
          )}
        </div>
      )}

      {/* Selected model badge */}
      {modelName && (
        <div className="mb-3 flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Modello attivo:</span>
          <span className="font-mono text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">{modelName}</span>
        </div>
      )}

      {/* Prompt */}
      <label className="text-sm font-medium text-muted-foreground mb-2 block">Prompt</label>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="beautiful woman, high quality, detailed, photorealistic..."
        className="w-full bg-muted/50 border border-border rounded-lg p-3 text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-sans text-sm min-h-[80px]"
        rows={2}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate(); }}
      />

      {/* Advanced */}
      <button
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mt-2 mb-3 transition-colors"
      >
        <Settings2 className="w-3.5 h-3.5" />
        {showAdvanced ? "Nascondi" : "Mostra"} opzioni avanzate
      </button>

      {showAdvanced && (
        <div className="space-y-3 mb-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Negative Prompt</label>
            <textarea value={negPrompt} onChange={(e) => setNegPrompt(e.target.value)}
              className="w-full bg-muted/50 border border-border rounded-md p-2 text-foreground text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 font-sans min-h-[50px]" rows={2} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Modello (modifica manuale)</label>
            <input type="text" value={modelName} onChange={(e) => setModelName(e.target.value)}
              placeholder="flux1-dev-fp8.safetensors"
              className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs text-muted-foreground mb-1 block">LoRA Name (opzionale)</label>
              <input type="text" value={loraName} onChange={(e) => setLoraName(e.target.value)}
                placeholder="nome_lora.safetensors"
                className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary/50" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Strength</label>
              <input type="number" value={loraStrength} onChange={(e) => setLoraStrength(Number(e.target.value))}
                min={0} max={1} step={0.05}
                className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Steps</label>
              <input type="number" value={steps} onChange={(e) => setSteps(Number(e.target.value))} min={10} max={50}
                className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">CFG Scale</label>
              <input type="number" value={cfg} onChange={(e) => setCfg(Number(e.target.value))} min={1} max={20} step={0.5}
                className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Seed (-1=random)</label>
              <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full bg-muted/50 border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
            </div>
          </div>
        </div>
      )}

      {/* Size + Generate */}
      <div className="flex flex-wrap items-center gap-3 mt-2">
        <div className="flex items-center gap-1.5">
          {SIZES.map((size, i) => (
            <button key={size.label} onClick={() => setSelectedSize(i)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${selectedSize === i ? "bg-primary text-primary-foreground glow-primary-sm" : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"}`}>
              {size.label}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <button onClick={handleGenerate} disabled={loading || !prompt.trim() || !endpointId.trim() || !modelName.trim()}
          className="flex items-center gap-2 px-5 py-2 rounded-lg bg-violet-600 text-white font-semibold text-sm transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          {loading ? "Generazione..." : "Genera"}
        </button>
      </div>

      {loading && (
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          RunPod sta processando... può richiedere 20-60 secondi
        </div>
      )}

      {/* Image output */}
      <div className="mt-5">
        {imageData ? (
          <div className="relative group overflow-hidden rounded-lg" ref={pinchRef}>
            <img src={imageData} alt={prompt} className="w-full object-contain max-h-[500px] mx-auto" style={pinchStyle} onDoubleClick={resetZoom} />
            <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
              <button onClick={zoomIn} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted"><ZoomIn className="w-4 h-4" /></button>
              <button onClick={zoomOut} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted"><ZoomOut className="w-4 h-4" /></button>
              <button onClick={resetZoom} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted"><RotateCcw className="w-4 h-4" /></button>
              <button onClick={handleDownload} className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border text-foreground hover:bg-muted"><Download className="w-4 h-4" /></button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40">
            <ImageIcon className="w-12 h-12 mb-3" />
            <p className="text-xs">L'immagine RunPod apparirà qui</p>
            <p className="text-xs mt-1 text-violet-400/40">Clicca "Scopri modelli" per vedere cosa è installato</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RunpodGenerator;
