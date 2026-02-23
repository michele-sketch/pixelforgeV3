// Vercel Serverless Function: /api/generate-image-dezgo
// Replaces Supabase Edge Function for Dezgo

function resolveModel(frontendId) {
  if (frontendId === "text2image_flux") {
    return { endpoint: "https://api.dezgo.com/text2image_flux" };
  }
  if (frontendId === "text2image_flux_2") {
    return { endpoint: "https://api.dezgo.com/text2image_flux_2" };
  }
  if (frontendId.startsWith("xl_light__")) {
    return {
      endpoint: "https://api.dezgo.com/text2image_sdxl_lightning",
      modelParam: frontendId.replace("xl_light__", ""),
      noSteps: true,
      guidanceMax: 2,
    };
  }
  if (frontendId.startsWith("sdxl__")) {
    return {
      endpoint: "https://api.dezgo.com/text2image_sdxl",
      modelParam: frontendId.replace("sdxl__", ""),
    };
  }
  if (frontendId.startsWith("sd1__")) {
    return {
      endpoint: "https://api.dezgo.com/text2image",
      modelParam: frontendId.replace("sd1__", ""),
    };
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const DEZGO_API_KEY = process.env.DEZGO_API_KEY;
    if (!DEZGO_API_KEY) throw new Error("DEZGO_API_KEY not configured");

    const { prompt, width = 1024, height = 1024, model = "xl_light__juggernautxl_9_lightning_1024px", steps = 30, guidance = 7 } = req.body;

    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    const config = resolveModel(model);
    if (!config) return res.status(400).json({ error: `Unknown model: ${model}` });

    const isSD1 = config.endpoint === "https://api.dezgo.com/text2image";
    const clampedWidth = isSD1 ? Math.min(Number(width), 768) : Number(width);
    const clampedHeight = isSD1 ? Math.min(Number(height), 768) : Number(height);

    const payload = { prompt, width: clampedWidth, height: clampedHeight };

    if (config.modelParam) payload.model = config.modelParam;

    const isFlux = config.endpoint.includes("flux");
    if (config.noSteps) {
      payload.guidance = Math.min(Math.max(Number(guidance), 1), config.guidanceMax || 2);
    } else if (isFlux) {
      payload.steps = Math.min(Math.max(Number(steps), 2), 20);
    } else {
      payload.steps = Math.min(Math.max(Number(steps), 10), 150);
      payload.guidance = Number(guidance);
    }

    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "X-Dezgo-Key": DEZGO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Dezgo API error [${response.status}]: ${errorText}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString("base64");

    return res.json({ image: base64 });
  } catch (error) {
    console.error("Error (Dezgo):", error);
    return res.status(500).json({ error: error.message || "Unknown error" });
  }
}
