import type { Express } from "express";
import type { Server } from "http";
import multer from "multer";
import fs from "fs";
import path from "path";
import { storage } from "./storage";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Lazy-load Python image generation
async function generateImagePython(
  prompt: string,
  referenceImages: { data: string; mediaType: string }[],
  aspectRatio: string = "1:1"
): Promise<string> {
  const { execFile } = await import("child_process");
  const { promisify } = await import("util");
  const execFileAsync = promisify(execFile);

  // Write a temp Python script
  const tmpScript = `/tmp/gen_${Date.now()}.py`;
  const imagesJson = JSON.stringify(referenceImages);
  const safePrompt = prompt.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");

  const script = `
import asyncio, base64, json, sys
sys.path.insert(0, '/home/user/workspace/jason-studio')
from generate_image import generate_image

async def main():
    images = json.loads(${JSON.stringify(imagesJson)})
    img_bytes = None
    img_type = None
    if images:
        img_bytes = base64.b64decode(images[0]['data'].split(',')[1] if ',' in images[0]['data'] else images[0]['data'])
        img_type = images[0]['mediaType']
    
    result = await generate_image(
        "${safePrompt}",
        image_bytes=img_bytes,
        image_media_type=img_type,
        aspect_ratio="${aspectRatio}",
        model="nano_banana_2"
    )
    print(base64.b64encode(result).decode())

asyncio.run(main())
`;
  fs.writeFileSync(tmpScript, script);
  try {
    const { stdout } = await execFileAsync("python3", [tmpScript], { maxBuffer: 50 * 1024 * 1024 });
    fs.unlinkSync(tmpScript);
    return `data:image/png;base64,${stdout.trim()}`;
  } catch (e) {
    if (fs.existsSync(tmpScript)) fs.unlinkSync(tmpScript);
    throw e;
  }
}

// Enhance prompt using Claude
async function enhancePrompt(userPrompt: string, referenceNames: string[]): Promise<string> {
  const Anthropic = (await import("@anthropic-ai/sdk")).default;
  const client = new Anthropic();

  const refStr = referenceNames.length > 0 ? `Reference subjects: ${referenceNames.join(", ")}. ` : "";

  const msg = await client.messages.create({
    model: "claude_sonnet_4_6",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: `You are an expert at writing image generation prompts. Given a short user input, expand it into a vivid, detailed image generation prompt. Keep it under 120 words. Focus on: lighting, atmosphere, style, pose details, environment, cinematic quality. Do NOT add new people — only enhance the scene and visual details.

${refStr}User input: "${userPrompt}"

Return ONLY the enhanced prompt text, nothing else.`,
      },
    ],
  });

  return (msg.content[0] as { type: string; text: string }).text.trim();
}

export function registerRoutes(httpServer: Server, app: Express) {
  // GET all references
  app.get("/api/references", async (req, res) => {
    const refs = await storage.getReferences();
    res.json(refs);
  });

  // POST upload new reference
  app.post("/api/references", upload.single("image"), async (req, res) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: "No image provided" });

      const b64 = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
      const name = req.body.name || "Reference";
      const label = req.body.label || name;
      const isDefault = req.body.isDefault === "true";

      const ref = await storage.createReference({
        name,
        label,
        imagePath: `upload_${Date.now()}`,
        imageData: b64,
        isDefault,
      });

      if (isDefault) await storage.setDefaultReference(ref.id);
      res.json(ref);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // DELETE reference
  app.delete("/api/references/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteReference(id);
    res.json({ success: true });
  });

  // PATCH set default
  app.patch("/api/references/:id/default", async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.setDefaultReference(id);
    res.json({ success: true });
  });

  // GET all generations
  app.get("/api/generations", async (req, res) => {
    const gens = await storage.getGenerations();
    res.json(gens);
  });

  // POST generate image
  app.post("/api/generate", async (req, res) => {
    try {
      const { prompt, referenceIds, aspectRatio = "1:1" } = req.body;
      if (!prompt) return res.status(400).json({ error: "Prompt required" });

      // Load selected references (or all defaults if none specified)
      let refs: any[] = [];
      if (referenceIds && referenceIds.length > 0) {
        for (const id of referenceIds) {
          const ref = await storage.getReference(parseInt(id));
          if (ref) refs.push(ref);
        }
      } else {
        // Auto-use default references
        const allRefs = await storage.getReferences();
        refs = allRefs.filter((r) => r.isDefault);
      }

      const refNames = refs.map((r) => r.label);

      // Enhance the prompt
      const enhancedPrompt = await enhancePrompt(prompt, refNames);

      // Build reference images array for generation
      const refImages = refs.map((r) => ({
        data: r.imageData,
        mediaType: r.imageData.startsWith("data:") ? r.imageData.split(";")[0].replace("data:", "") : "image/jpeg",
      }));

      // Generate
      const imageData = await generateImagePython(enhancedPrompt, refImages, aspectRatio);

      // Save to gallery
      const gen = await storage.createGeneration({
        prompt,
        enhancedPrompt,
        imageData,
        referenceIds: refs.map((r) => r.id).join(","),
        aspectRatio,
      });

      res.json(gen);
    } catch (e: any) {
      console.error("Generation error:", e);
      res.status(500).json({ error: e.message || "Generation failed" });
    }
  });

  // DELETE generation
  app.delete("/api/generations/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteGeneration(id);
    res.json({ success: true });
  });
}
