// Vercel Serverless Function: /api/generate-image-prodia
// Replaces Supabase Edge Function for Prodia v2

const VALID_JOB_TYPES = new Set([
  "inference.flux-fast.schnell.txt2img.v2",
  "inference.flux-fast.dev.txt2img.v1",
  "inference.flux.schnell.txt2img.v1",
  "inference.flux.schnell.txt2img.v2",
  "inference.flux.dev.txt2img.v1",
  "inference.flux.dev.txt2img.v2",
  "inference.flux.pro.txt2img.v1",
  "inference.flux.pro11.txt2img.v1",
  "inference.flux-2.pro.txt2img.v1",
  "inference.flux-2.flex.txt2img.v1",
  "inference.sdxl.txt2img.v1",
  "inference.sdxl.mj52.txt2img.v1",
  "inference.sd15.txt2img.v1",
  "inference.recraft.txt2img.v1",
  "inference.seedream.txt2img.v1",
  "inference.seedream-4.txt2img.v1",
]);

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const PRODIA_API_KEY = process.env.PRODIA_API_KEY;
    if (!PRODIA_API_KEY) throw new Error("PRODIA_API_KEY not configured");

    const { prompt, width = 1024, height = 1024, jobType, steps, guidance_scale } = req.body;

    if (!prompt) return res.status(400).json({ error: "Prompt is required" });
    if (!jobType || !VALID_JOB_TYPES.has(jobType)) {
      return res.status(400).json({ error: `Unknown job type: ${jobType}` });
    }

    const config = { prompt };

    if (jobType.includes("recraft")) {
      config.size = `${width}x${height}`;
    } else {
      config.width = Number(width);
      config.height = Number(height);
    }

    if (steps && !jobType.includes("recraft") && !jobType.includes("seedream")) {
      config.steps = Number(steps);
    }

    if (guidance_scale !== undefined) {
      config.guidance_scale = Number(guidance_scale);
    }

    const response = await fetch("https://inference.prodia.com/v2/job", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PRODIA_API_KEY}`,
        "Content-Type": "application/json",
        Accept: "image/jpeg",
      },
      body: JSON.stringify({ type: jobType, config }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Prodia API error [${response.status}]: ${errorData}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString("base64");

    return res.json({ image: base64 });
  } catch (error) {
    console.error("Error (Prodia):", error);
    return res.status(500).json({ error: error.message || "Unknown error" });
  }
}
