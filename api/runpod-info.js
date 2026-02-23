// Vercel Serverless Function: /api/runpod-info
// Interroga il worker RunPod per scoprire modelli, LoRA e VAE disponibili

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const RUNPOD_API_KEY = process.env.RUNPOD_API_KEY;
    if (!RUNPOD_API_KEY) throw new Error("RUNPOD_API_KEY not configured");

    const { endpoint_id } = req.body;
    if (!endpoint_id) return res.status(400).json({ error: "endpoint_id is required" });

    // Workflow che usa il nodo CheckpointLoaderSimple con valore invalido
    // ComfyUI risponde con l'errore che include la lista dei modelli disponibili
    const workflow = {
      "1": {
        class_type: "CheckpointLoaderSimple",
        inputs: { ckpt_name: "!!GET_MODEL_LIST!!" }
      }
    };

    const runRes = await fetch(`https://api.runpod.ai/v2/${endpoint_id}/run`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RUNPOD_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ input: { workflow } }),
    });

    if (!runRes.ok) throw new Error(`RunPod error [${runRes.status}]: ${await runRes.text()}`);
    const { id: jobId } = await runRes.json();

    // Polling
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 2000));

      const statusRes = await fetch(`https://api.runpod.ai/v2/${endpoint_id}/status/${jobId}`, {
        headers: { Authorization: `Bearer ${RUNPOD_API_KEY}` },
      });
      const statusData = await statusRes.json();

      if (statusData.status === "FAILED" || statusData.status === "COMPLETED") {
        const errorMsg = statusData.error || "";

        // Estrai lista modelli dall'errore
        const parseList = (text, keyword) => {
          const patterns = [
            new RegExp(`${keyword}[^\\[]*\\[([^\\]]+)\\]`, 'i'),
            new RegExp(`Available ${keyword}[^:]*:\\s*([\\w\\s,.'_\\-]+)`, 'i'),
          ];
          for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
              return match[1]
                .split(/[,'\s]+/)
                .map(s => s.trim().replace(/^['"]|['"]$/g, ''))
                .filter(s => s.length > 3 && s.includes('.'));
            }
          }
          return [];
        };

        const fullText = JSON.stringify(statusData);
        const checkpoints = parseList(fullText, "checkpoint");
        const loras = parseList(fullText, "lora");
        const vaes = parseList(fullText, "vae");

        // Determina tipo modello
        const modelTypes = checkpoints.map(m => ({
          name: m,
          type: m.toLowerCase().includes("flux") ? "FLUX" :
                m.toLowerCase().includes("xl") || m.toLowerCase().includes("sdxl") ? "SDXL" :
                "SD1.5"
        }));

        return res.json({
          checkpoints: modelTypes,
          loras,
          vaes,
          raw_error: errorMsg.substring(0, 500),
        });
      }
    }

    throw new Error("Timeout nel recupero info worker");
  } catch (error) {
    console.error("Error (runpod-info):", error);
    return res.status(500).json({ error: error.message });
  }
}
