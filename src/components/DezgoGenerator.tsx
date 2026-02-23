import { useState } from "react";
import { invokeFunction } from "@/lib/api";
import { Download, Loader2, ImageIcon, Wand2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { usePinchZoom } from "@/hooks/usePinchZoom";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DEZGO_MODELS = [
  // --- Flux ---
  { id: "text2image_flux", label: "FLUX.1 Schnell", desc: "Flux veloce", cat: "Flux" },
  { id: "text2image_flux_2", label: "FLUX 2", desc: "Ultimo modello Flux", cat: "Flux" },
  // --- SDXL Lightning ---
  { id: "xl_light__juggernautxl_9_lightning_1024px", label: "JuggernautXL v9 ⚡", desc: "Fotorealistico Lightning", cat: "XL Lightning" },
  { id: "xl_light__juggernautxl_10_hyper", label: "JuggernautXL v10 Hyper ⚡", desc: "Fotorealistico Hyper", cat: "XL Lightning" },
  { id: "xl_light__dreamshaperxl_lightning_1024px", label: "DreamShaperXL ⚡", desc: "Realistico veloce XL", cat: "XL Lightning" },
  { id: "xl_light__envy_starlight_xl_01_lightning_1024px", label: "Envy Starlight XL ⚡", desc: "Stile artistico Lightning", cat: "XL Lightning" },
  { id: "xl_light__ponyxl_6_turbo_dpo", label: "PonyXL 6 Turbo ⚡", desc: "Anime/cartoon turbo", cat: "XL Lightning" },
  // --- SDXL ---
  { id: "sdxl__sdxl_1024px", label: "SDXL Base", desc: "Modello base XL", cat: "SDXL" },
  { id: "sdxl__juggernautxl_1024px", label: "JuggernautXL 5.0", desc: "Fotorealistico SDXL", cat: "SDXL" },
  { id: "sdxl__juggernautxl_rundiffusion_8_1024px", label: "JuggernautXL RD v8", desc: "Fotorealistico XL v8", cat: "SDXL" },
  { id: "sdxl__dreamshaperxl_1024px", label: "DreamShaperXL", desc: "Versatile XL", cat: "SDXL" },
  { id: "sdxl__bluepencilxl_1024px", label: "BluePencilXL", desc: "Stile illustrazione XL", cat: "SDXL" },
  { id: "sdxl__ponyxl_6", label: "PonyXL 6", desc: "Anime/cartoon XL", cat: "SDXL" },
  { id: "sdxl__tshirtdesignredmond_1024px", label: "T-Shirt Design XL", desc: "Design per t-shirt", cat: "SDXL" },
  // --- SD1 Realistici ---
  { id: "sd1__realdream_12", label: "RealDream 12", desc: "Ritratti luce naturale", cat: "SD1 Realistici" },
  { id: "sd1__realistic_vision_5_1", label: "Realistic Vision 5.1", desc: "Ultra realistico", cat: "SD1 Realistici" },
  { id: "sd1__realistic_vision_1_3", label: "Realistic Vision 1.3", desc: "Realistico classico", cat: "SD1 Realistici" },
  { id: "sd1__cyberrealistic_3_3", label: "CyberRealistic 3.3", desc: "Nitido, fotorealistico", cat: "SD1 Realistici" },
  { id: "sd1__cyberrealistic_3_1", label: "CyberRealistic 3.1", desc: "Fotorealistico v3.1", cat: "SD1 Realistici" },
  { id: "sd1__cyberrealistic_1_3", label: "CyberRealistic 1.3", desc: "Fotorealistico v1.3", cat: "SD1 Realistici" },
  { id: "sd1__absolute_reality_1_8_1", label: "AbsoluteReality 1.8.1", desc: "Ritratti realistici", cat: "SD1 Realistici" },
  { id: "sd1__absolute_reality_1_6", label: "AbsoluteReality 1.6", desc: "Realistico v1.6", cat: "SD1 Realistici" },
  { id: "sd1__absolute_reality_1", label: "AbsoluteReality 1.0", desc: "Realistico v1.0", cat: "SD1 Realistici" },
  { id: "sd1__icbinp_seco", label: "ICBINP SECO", desc: "Volti stabili", cat: "SD1 Realistici" },
  { id: "sd1__icbinp", label: "ICBINP", desc: "Fotorealistico classico", cat: "SD1 Realistici" },
  { id: "sd1__0001softrealistic_v187", label: "SoftRealistic v187", desc: "Pelle morbida, luce delicata", cat: "SD1 Realistici" },
  { id: "sd1__juggernaut_reborn", label: "Juggernaut Reborn", desc: "Fotorealistico versatile", cat: "SD1 Realistici" },
  { id: "sd1__analogmadness_7", label: "AnalogMadness 7", desc: "Stile analogico realistico", cat: "SD1 Realistici" },
  { id: "sd1__analog_diffusion", label: "Analog Diffusion", desc: "Stile foto analogica", cat: "SD1 Realistici" },
  { id: "sd1__foto_assisted_diffusion", label: "Foto Assisted Diffusion", desc: "Fotografia assistita AI", cat: "SD1 Realistici" },
  { id: "sd1__portrait_plus", label: "Portrait Plus", desc: "Specializzato ritratti", cat: "SD1 Realistici" },
  { id: "sd1__hasdx", label: "HASDX", desc: "Fotorealistico dettagliato", cat: "SD1 Realistici" },
  // --- SD1 DreamShaper ---
  { id: "sd1__dreamshaper_8", label: "DreamShaper 8", desc: "Ultimo DreamShaper", cat: "SD1 DreamShaper" },
  { id: "sd1__dreamshaper_7", label: "DreamShaper 7", desc: "DreamShaper v7", cat: "SD1 DreamShaper" },
  { id: "sd1__dreamshaper_6", label: "DreamShaper 6", desc: "DreamShaper v6", cat: "SD1 DreamShaper" },
  { id: "sd1__dreamshaper_5", label: "DreamShaper 5", desc: "DreamShaper v5", cat: "SD1 DreamShaper" },
  { id: "sd1__dreamshaper", label: "DreamShaper", desc: "DreamShaper originale", cat: "SD1 DreamShaper" },
  { id: "sd1__dreamix_1", label: "Dreamix 1", desc: "Stile onirico", cat: "SD1 DreamShaper" },
  // --- SD1 Anime ---
  { id: "sd1__anything_5_0", label: "Anything 5.0", desc: "Anime versatile", cat: "SD1 Anime" },
  { id: "sd1__anything_4_0", label: "Anything 4.0", desc: "Anime v4", cat: "SD1 Anime" },
  { id: "sd1__anything_3_0", label: "Anything 3.0", desc: "Anime v3", cat: "SD1 Anime" },
  { id: "sd1__ghostmix_v2", label: "GhostMix v2", desc: "Anime dark style", cat: "SD1 Anime" },
  { id: "sd1__pastel_mix", label: "Pastel Mix", desc: "Anime pastello", cat: "SD1 Anime" },
  { id: "sd1__ely_orange_mix", label: "Ely Orange Mix", desc: "Anime mix arancione", cat: "SD1 Anime" },
  { id: "sd1__abyss_orange_mix_2", label: "Abyss Orange Mix 2", desc: "Anime mix profondo", cat: "SD1 Anime" },
  { id: "sd1__blood_orange_mix", label: "Blood Orange Mix", desc: "Anime mix intenso", cat: "SD1 Anime" },
  { id: "sd1__basil_mix", label: "Basil Mix", desc: "Anime mix morbido", cat: "SD1 Anime" },
  { id: "sd1__waifudiffusion_1_4", label: "Waifu Diffusion 1.4", desc: "Anime waifu v1.4", cat: "SD1 Anime" },
  { id: "sd1__waifudiffusion_1_3", label: "Waifu Diffusion 1.3", desc: "Anime waifu v1.3", cat: "SD1 Anime" },
  { id: "sd1__eimis_anime_diffusion_1", label: "Eimis Anime", desc: "Anime dettagliato", cat: "SD1 Anime" },
  { id: "sd1__dh_classicanime", label: "Classic Anime", desc: "Anime classico", cat: "SD1 Anime" },
  { id: "sd1__openniji", label: "OpenNiji", desc: "Anime stile Niji", cat: "SD1 Anime" },
  { id: "sd1__duchaiten_anime", label: "Duchaiten Anime", desc: "Anime Duchaiten", cat: "SD1 Anime" },
  { id: "sd1__anylora", label: "AnyLoRA", desc: "Base per LoRA anime", cat: "SD1 Anime" },
  { id: "sd1__yesmix_4", label: "YesMix 4", desc: "Mix anime versatile", cat: "SD1 Anime" },
  // --- SD1 Cartoon/3D ---
  { id: "sd1__realcartoon3d_13", label: "RealCartoon3D 1.3", desc: "Cartoon 3D realistico", cat: "SD1 Cartoon" },
  { id: "sd1__realcartoonanime_10", label: "RealCartoonAnime 1.0", desc: "Cartoon anime blend", cat: "SD1 Cartoon" },
  { id: "sd1__kidsmix", label: "KidsMix", desc: "Stile bambini cartoon", cat: "SD1 Cartoon" },
  { id: "sd1__toonify_2", label: "Toonify 2", desc: "Cartoonizza immagini", cat: "SD1 Cartoon" },
  { id: "sd1__furrytoonmix", label: "FurryToonMix", desc: "Furry/cartoon mix", cat: "SD1 Cartoon" },
  // --- SD1 Artistici ---
  { id: "sd1__deliberate_2", label: "Deliberate 2", desc: "Arte dettagliata v2", cat: "SD1 Artistici" },
  { id: "sd1__deliberate", label: "Deliberate", desc: "Arte dettagliata", cat: "SD1 Artistici" },
  { id: "sd1__openjourney_2", label: "OpenJourney 2", desc: "Stile Midjourney v2", cat: "SD1 Artistici" },
  { id: "sd1__openjourney", label: "OpenJourney", desc: "Stile Midjourney", cat: "SD1 Artistici" },
  { id: "sd1__art_universe_v8", label: "Art Universe v8", desc: "Arte universale v8", cat: "SD1 Artistici" },
  { id: "sd1__arthemy_comics_gt_beta", label: "Arthemy Comics", desc: "Stile fumetto", cat: "SD1 Artistici" },
  { id: "sd1__rpg_5", label: "RPG 5", desc: "Stile RPG fantasy", cat: "SD1 Artistici" },
  { id: "sd1__nightmareshaper", label: "NightmareShaper", desc: "Dark/horror style", cat: "SD1 Artistici" },
  { id: "sd1__epic_diffusion_1_1", label: "Epic Diffusion 1.1", desc: "Stile epico v1.1", cat: "SD1 Artistici" },
  { id: "sd1__epic_diffusion_1", label: "Epic Diffusion 1", desc: "Stile epico v1", cat: "SD1 Artistici" },
  { id: "sd1__vintedois_diffusion_v0_1", label: "22h Diffusion", desc: "Stile artistico", cat: "SD1 Artistici" },
  // --- SD1 Stili speciali ---
  { id: "sd1__steampunk_diffusion", label: "Steampunk", desc: "Stile steampunk", cat: "SD1 Stili" },
  { id: "sd1__synthwavepunk_v2", label: "Synthwave Punk v2", desc: "Stile synthwave", cat: "SD1 Stili" },
  { id: "sd1__inkpunk_diffusion", label: "Inkpunk", desc: "Stile ink punk", cat: "SD1 Stili" },
  { id: "sd1__redshift_diffusion_768px", label: "Redshift 768", desc: "Cinema 3D 768px", cat: "SD1 Stili" },
  { id: "sd1__redshift_diffusion", label: "Redshift", desc: "Cinema 3D", cat: "SD1 Stili" },
  { id: "sd1__future_diffusion", label: "Future Diffusion", desc: "Stile futuristico", cat: "SD1 Stili" },
  { id: "sd1__disco_diffusion_style", label: "Disco Diffusion", desc: "Stile disco", cat: "SD1 Stili" },
  { id: "sd1__double_exposure_diffusion", label: "Double Exposure", desc: "Doppia esposizione", cat: "SD1 Stili" },
  { id: "sd1__duchaiten_darkside", label: "Duchaiten Darkside", desc: "Stile dark", cat: "SD1 Stili" },
  { id: "sd1__duchaiten_dreamworld", label: "Duchaiten Dreamworld", desc: "Stile onirico", cat: "SD1 Stili" },
  { id: "sd1__paint_journey_2_768px", label: "Paint Journey 2", desc: "Stile pittura", cat: "SD1 Stili" },
  { id: "sd1__something_2", label: "Something 2", desc: "Mix sperimentale", cat: "SD1 Stili" },
  // --- SD1 Speciali ---
  { id: "sd1__lowpoly_world", label: "LowPoly World", desc: "Stile low poly", cat: "SD1 Speciali" },
  { id: "sd1__stable_diffusion_voxelart", label: "Voxel Art", desc: "Stile voxel", cat: "SD1 Speciali" },
  { id: "sd1__vox_2", label: "Vox 2", desc: "Stile voxel v2", cat: "SD1 Speciali" },
  { id: "sd1__papercut", label: "Papercut", desc: "Stile ritaglio carta", cat: "SD1 Speciali" },
  { id: "sd1__stable_diffusion_papercut", label: "SD Papercut", desc: "Papercut variante", cat: "SD1 Speciali" },
  { id: "sd1__stable_diffusion_fluidart", label: "Fluid Art", desc: "Arte fluida", cat: "SD1 Speciali" },
  { id: "sd1__texture_diffusion", label: "Texture Diffusion", desc: "Generazione texture", cat: "SD1 Speciali" },
  { id: "sd1__emoji_diffusion", label: "Emoji Diffusion", desc: "Stile emoji", cat: "SD1 Speciali" },
  { id: "sd1__tshirt_diffusion", label: "T-Shirt Diffusion", desc: "Design per t-shirt", cat: "SD1 Speciali" },
  { id: "sd1__vectorartz_diffusion", label: "VectorArtz", desc: "Stile vettoriale", cat: "SD1 Speciali" },
  { id: "sd1__trinart_2_0", label: "TrinArt 2.0", desc: "Arte trinità", cat: "SD1 Speciali" },
  { id: "sd1__iconsmi_appiconsmodelforsd", label: "App Icons", desc: "Icone app", cat: "SD1 Speciali" },
  { id: "sd1__indigo_furry_mix_v120_hybrid", label: "Indigo Furry Mix", desc: "Furry hybrid v120", cat: "SD1 Speciali" },
  // --- SD1 Base ---
  { id: "sd1__stablediffusion_1_5", label: "SD 1.5", desc: "Base SD 1.5", cat: "SD1 Base" },
  { id: "sd1__stablediffusion_1_4", label: "SD 1.4", desc: "Base SD 1.4", cat: "SD1 Base" },
  { id: "sd1__stablediffusion_2_1_768px", label: "SD 2.1 768px", desc: "Base SD 2.1 alta ris.", cat: "SD1 Base" },
  { id: "sd1__stablediffusion_2_1_512px", label: "SD 2.1 512px", desc: "Base SD 2.1", cat: "SD1 Base" },
  { id: "sd1__stablediffusion_2_0_768px", label: "SD 2.0 768px", desc: "Base SD 2.0 alta ris.", cat: "SD1 Base" },
  { id: "sd1__stablediffusion_2_0_512px", label: "SD 2.0 512px", desc: "Base SD 2.0", cat: "SD1 Base" },
];

const SIZES = [
  { label: "1:1", width: 1024, height: 1024 },
  { label: "16:9", width: 1344, height: 768 },
  { label: "9:16", width: 768, height: 1344 },
  { label: "4:3", width: 1152, height: 896 },
];

const DezgoGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState(0);
  const [selectedModel, setSelectedModel] = useState("xl_light__juggernautxl_9_lightning_1024px");
  const { containerRef: pinchRef, style: pinchStyle, scale, reset: resetZoom, zoomIn, zoomOut } = usePinchZoom();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Inserisci un prompt per generare l'immagine");
      return;
    }

    setLoading(true);
    try {
      const { width, height } = SIZES[selectedSize];
      const data = await invokeFunction("generate-image-dezgo", {
        prompt, width, height, model: selectedModel,
      });

      if (data?.error) throw new Error(data.error);

      const base64 = `data:image/png;base64,${data.image}`;
      setImageData(base64);
      toast.success("Immagine generata con Dezgo!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Errore nella generazione Dezgo");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageData) return;
    const link = document.createElement("a");
    link.href = imageData;
    link.download = `dezgo-${Date.now()}.png`;
    link.click();
  };

  // Group models by category for the dropdown
  const categories = DEZGO_MODELS.reduce((acc, m) => {
    if (!acc[m.cat]) acc[m.cat] = [];
    acc[m.cat].push(m);
    return acc;
  }, {} as Record<string, typeof DEZGO_MODELS>);

  return (
    <div className="glass rounded-xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
          <span className="text-accent-foreground text-sm font-bold">D</span>
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Dezgo AI</h2>
          <p className="text-xs text-muted-foreground">api.dezgo.com · {DEZGO_MODELS.length} modelli</p>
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
          <SelectTrigger className="w-[220px] bg-muted border-border text-foreground text-sm">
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
            <p className="text-xs">L'immagine Dezgo apparirà qui</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DezgoGenerator;
