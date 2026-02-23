// Vercel Serverless Function: /api/generate-image
// Replaces Supabase Edge Function - handles getimg.ai + Prodia

const PROPRIETARY_ENDPOINTS = {
  "flux-schnell": "https://api.getimg.ai/v1/flux-schnell/text-to-image",
  "flux-dev": "https://api.getimg.ai/v1/flux-dev/text-to-image",
  "sdxl": "https://api.getimg.ai/v1/stable-diffusion-xl/text-to-image",
  "sd15": "https://api.getimg.ai/v1/stable-diffusion/text-to-image",
  "essential-v2": "https://api.getimg.ai/v1/essential-v2/text-to-image",
  "seedream-v4": "https://api.getimg.ai/v1/seedream-v4/text-to-image",
};

const NO_STEPS_MODELS = ["flux-schnell", "seedream-v4"];

const SD15_COMMUNITY = [
  "absolute-reality-v1-8-1", "dream-shaper-v8", "realistic-vision-v5-1",
  "icbinp-seco", "dark-sushi-mix-v2-25", "absolute-reality-v1-6",
  "synthwave-punk-v2", "arcane-diffusion", "moonfilm-reality-v3",
  "moonfilm-utopia-v3", "moonfilm-film-grain-v1", "openjourney-v4",
  "realistic-vision-v3", "icbinp-final", "icbinp-relapse", "icbinp-afterburn",
  "xsarchitectural-interior-design", "mo-di-diffusion", "anashel-rpg",
  "eimis-anime-diffusion-v1-0", "something-v2-2", "icbinp",
  "analog-diffusion", "neverending-dream", "van-gogh-diffusion",
  "openjourney-v1-0", "realistic-vision-v1-3",
  "stable-diffusion-v2-1", "stable-diffusion-v1-5",
];

const SDXL_COMMUNITY = [
  "realvis-xl-v4", "juggernaut-xl-v10", "reproduction-v3-31",
  "real-cartoon-xl-v6", "sdvn7-niji-style-xl-v1", "counterfeit-xl-v2-5",
  "animagine-xl-v-3-1", "stable-diffusion-xl-v1-0",
];

const PRODIA_MODELS = {
  "prodia-flux-schnell": "inference.flux-fast.schnell.txt2img.v2",
  "prodia-flux-dev": "inference.flux.dev.txt2img.v2",
  "prodia-sdxl": "inference.sdxl.txt2img.v1",
};

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { prompt, width = 1024, height = 1024, steps = 30, model = "sdxl" } = req.body;

    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    const isProdia = model.startsWith("prodia-");

    if (isProdia) {
      // ─── PRODIA API ───
      const PRODIA_API_KEY = process.env.PRODIA_API_KEY;
      if (!PRODIA_API_KEY) throw new Error("PRODIA_API_KEY not configured");

      const jobType = PRODIA_MODELS[model];
      if (!jobType) return res.status(400).json({ error: `Unknown Prodia model: ${model}` });

      const response = await fetch("https://inference.prodia.com/v2/job", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PRODIA_API_KEY}`,
          "Content-Type": "application/json",
          Accept: "image/jpeg",
        },
        body: JSON.stringify({ type: jobType, config: { prompt, width: Number(width), height: Number(height) } }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Prodia API error [${response.status}]: ${errorData}`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      const base64 = buffer.toString("base64");
      return res.json({ image: base64 });

    } else {
      // ─── GETIMG.AI API ───
      const GETIMG_API_KEY = process.env.GETIMG_API_KEY;
      if (!GETIMG_API_KEY) throw new Error("GETIMG_API_KEY not configured");

      let endpoint;
      const payload = { prompt, width: Number(width), height: Number(height), output_format: "png" };

      if (SD15_COMMUNITY.includes(model)) {
        endpoint = "https://api.getimg.ai/v1/stable-diffusion/text-to-image";
        payload.model = model;
        payload.steps = Number(steps);
      } else if (SDXL_COMMUNITY.includes(model)) {
        endpoint = "https://api.getimg.ai/v1/stable-diffusion-xl/text-to-image";
        payload.model = model;
        payload.steps = Number(steps);
      } else if (PROPRIETARY_ENDPOINTS[model]) {
        endpoint = PROPRIETARY_ENDPOINTS[model];
        if (!NO_STEPS_MODELS.includes(model)) payload.steps = Number(steps);
      } else {
        return res.status(400).json({ error: `Unknown model: ${model}` });
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GETIMG_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`getimg.ai API error [${response.status}]: ${errorData}`);
      }

      const data = await response.json();
      return res.json({ image: data.image });
    }
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ error: error.message || "Unknown error" });
  }
}
