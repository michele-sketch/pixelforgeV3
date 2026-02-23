// Vercel Serverless Function: /api/generate-image-runpod
// Proxy per RunPod ComfyUI - supporta FLUX e SD1.5/SDXL + LoRA

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const RUNPOD_API_KEY = process.env.RUNPOD_API_KEY;
    if (!RUNPOD_API_KEY) throw new Error("RUNPOD_API_KEY not configured");

    const {
      prompt,
      negative_prompt = "ugly, blurry, bad anatomy, worst quality, low quality, deformed",
      width = 1024,
      height = 1024,
      steps = 20,
      cfg = 3.5,
      seed = -1,
      model = "flux1-dev-fp8.safetensors",
      lora_name = "",
      lora_strength = 0.8,
      endpoint_id,
    } = req.body;

    if (!prompt) return res.status(400).json({ error: "Prompt is required" });
    if (!endpoint_id) return res.status(400).json({ error: "endpoint_id is required" });

    const finalSeed = seed === -1 ? Math.floor(Math.random() * 999999999) : seed;
    const isFlux = model.toLowerCase().includes("flux");

    let workflow;

    if (isFlux) {
      // FLUX workflow
      workflow = {
        "1": { class_type: "UNETLoader", inputs: { unet_name: model, weight_dtype: "fp8_e4m3fn" } },
        "2": { class_type: "DualCLIPLoader", inputs: { clip_name1: "t5xxl_fp8_e4m3fn.safetensors", clip_name2: "clip_l.safetensors", type: "flux" } },
        "3": { class_type: "VAELoader", inputs: { vae_name: "ae.safetensors" } },
        "4": { class_type: "CLIPTextEncode", inputs: { clip: ["2", 0], text: prompt } },
        "5": { class_type: "EmptySD3LatentImage", inputs: { width: Number(width), height: Number(height), batch_size: 1 } },
        "6": { class_type: "BasicGuider", inputs: { model: ["1", 0], conditioning: ["4", 0] } },
        "7": { class_type: "RandomNoise", inputs: { noise_seed: finalSeed } },
        "8": { class_type: "BasicScheduler", inputs: { model: ["1", 0], scheduler: "simple", steps: Number(steps), denoise: 1.0 } },
        "9": { class_type: "SamplerCustomAdvanced", inputs: { noise: ["7", 0], guider: ["6", 0], sampler: ["10", 0], sigmas: ["8", 0], latent_image: ["5", 0] } },
        "10": { class_type: "KSamplerSelect", inputs: { sampler_name: "euler" } },
        "11": { class_type: "VAEDecode", inputs: { samples: ["9", 0], vae: ["3", 0] } },
        "12": { class_type: "SaveImage", inputs: { filename_prefix: "output", images: ["11", 0] } },
      };
    } else {
      // SD1.5 / SDXL workflow
      workflow = {
        "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: model } },
        "2": { class_type: "CLIPTextEncode", inputs: { clip: lora_name ? ["6", 1] : ["1", 1], text: prompt } },
        "3": { class_type: "CLIPTextEncode", inputs: { clip: lora_name ? ["6", 1] : ["1", 1], text: negative_prompt } },
        "4": { class_type: "EmptyLatentImage", inputs: { width: Number(width), height: Number(height), batch_size: 1 } },
        "5": { class_type: "KSampler", inputs: { model: lora_name ? ["6", 0] : ["1", 0], positive: ["2", 0], negative: ["3", 0], latent_image: ["4", 0], seed: finalSeed, steps: Number(steps), cfg: Number(cfg), sampler_name: "euler", scheduler: "normal", denoise: 1.0 } },
        "7": { class_type: "VAEDecode", inputs: { samples: ["5", 0], vae: ["1", 2] } },
        "8": { class_type: "SaveImage", inputs: { filename_prefix: "output", images: ["7", 0] } },
      };
      if (lora_name) {
        workflow["6"] = { class_type: "LoraLoader", inputs: { model: ["1", 0], clip: ["1", 1], lora_name, strength_model: Number(lora_strength), strength_clip: Number(lora_strength) } };
      }
    }

    // Lancia job su RunPod
    const runRes = await fetch(`https://api.runpod.ai/v2/${endpoint_id}/run`, {
      method: "POST",
      headers: { Authorization: `Bearer ${RUNPOD_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input: { workflow } }),
    });

    if (!runRes.ok) throw new Error(`RunPod run error [${runRes.status}]: ${await runRes.text()}`);
    const { id: jobId } = await runRes.json();

    // Polling
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const statusRes = await fetch(`https://api.runpod.ai/v2/${endpoint_id}/status/${jobId}`, {
        headers: { Authorization: `Bearer ${RUNPOD_API_KEY}` },
      });
      const statusData = await statusRes.json();

      if (statusData.status === "COMPLETED") {
        const output = statusData.output;
        let image = output?.images?.[0];
        if (image) image = typeof image === "string" ? image : image.url;
        else if (typeof output === "string") image = output;
        else if (output?.image) image = output.image;
        if (!image) throw new Error("Immagine non trovata nell'output RunPod");
        return res.json({ image });
      }
      if (statusData.status === "FAILED") throw new Error(statusData.error || "Job RunPod fallito");
    }

    throw new Error("Timeout: generazione RunPod ha impiegato troppo");
  } catch (error) {
    console.error("Error (RunPod):", error);
    return res.status(500).json({ error: error.message || "Unknown error" });
  }
}
