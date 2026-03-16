import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite } from "./vite";
import { serveStatic } from "./static";
import { createServer } from "http";
import { storage } from "./storage";
import fs from "fs";
import path from "path";

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: false, limit: "50mb" }));

app.use((req, res, next) => {
  const start = Date.now();
  const reqPath = req.path;
  let capturedJsonResponse: Record<string, unknown> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (reqPath.startsWith("/api")) {
      let logLine = `${req.method} ${reqPath} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }
      console.log(logLine);
    }
  });

  next();
});

(async () => {
  const server = createServer(app);
  registerRoutes(server, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });

  // Seed Jason's default reference photo on startup
  const jasonRefPath = path.join(process.cwd(), "client/src/assets/jason_reference.jpg");
  if (fs.existsSync(jasonRefPath)) {
    try {
      const existing = await storage.getReferences();
      const hasJason = existing.some((r) => r.label === "Jason");
      if (!hasJason) {
        const buf = fs.readFileSync(jasonRefPath);
        const b64 = `data:image/jpeg;base64,${buf.toString("base64")}`;
        const ref = await storage.createReference({
          name: "Jason McAdams",
          label: "Jason",
          imagePath: jasonRefPath,
          imageData: b64,
          isDefault: true,
        });
        await storage.setDefaultReference(ref.id);
        console.log("✓ Seeded Jason's reference photo as default");
      }
    } catch (e) {
      console.warn("Could not seed Jason reference:", e);
    }
  }

  if (app.get("env") === "development") {
    await setupVite(server, app);
  } else {
    serveStatic(app);
  }

  const port = 5000;
  server.listen({ port, host: "0.0.0.0" }, () => {
    console.log(`Server running on port ${port}`);
  });
})();
