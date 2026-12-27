import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import sharp from "sharp";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";
config({ path: fileURLToPath(new URL(".env", import.meta.url)), quiet: true });
if (process.env.NODE_ENV === "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error("Emulator auth is forbidden in production");
if (!getApps().length) initializeApp({ projectId: process.env.GOOGLE_CLOUD_PROJECT });
export const app = express();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", "blob:", "data:", "https://firebasestorage.googleapis.com", ...(process.env.FIREBASE_AUTH_EMULATOR_HOST ? ["http://127.0.0.1:9199"] : [])],
  connectSrc: ["'self'", "https://*.googleapis.com", "https://*.firebaseio.com", "wss://*.firebaseio.com", ...(process.env.FIREBASE_AUTH_EMULATOR_HOST ? ["http://127.0.0.1:9099", "http://127.0.0.1:8081", "http://127.0.0.1:9199", "ws://127.0.0.1:8081"] : [])],
  frameAncestors: ["'none'"], objectSrc: ["'none'"], upgradeInsecureRequests: null,
} }, crossOriginEmbedderPolicy: false }));
const enabled = process.env.AI_ENABLED === "true";
app.use("/api", rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api", (req, res, next) => {
  if (req.headers.origin && req.headers.origin !== (process.env.APP_ORIGIN || "http://127.0.0.1:3001")) return res.status(403).json({ error: "Origin not allowed" });
  res.set("Cache-Control", "no-store"); next();
});
app.get("/api/status", (req, res) => res.json({ aiEnabled: enabled }));
app.post("/api/enhance", async (req, res, next) => {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return res.status(401).json({ error: "Sign in required" });
    try { await getAuth().verifyIdToken(token, true); } catch { return res.status(401).json({ error: "Invalid session" }); }
    next();
  } catch { return res.status(503).json({ error: "Authentication unavailable" }); }
}, rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false }),
(req, res, next) => req.is("application/json") ? next() : res.status(415).json({ error: "JSON required" }),
express.json({ limit: "7mb", strict: true }), async (req, res) => {
  const { base64Img, prompt } = req.body || {};
  if (typeof prompt !== "string" || prompt.length > 1000 || typeof base64Img !== "string" || base64Img.length > 7_000_000) return res.status(400).json({ error: "Invalid request" });
  const match = base64Img.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return res.status(400).json({ error: "PNG or JPEG required" });
  try {
    const input = Buffer.from(match[2], "base64");
    if (input.toString("base64") !== match[2]) return res.status(400).json({ error: "Invalid image" });
    const image = sharp(input, { limitInputPixels: 4_194_304 });
    const metadata = await image.metadata();
    if (!["png", "jpeg"].includes(metadata.format)) return res.status(400).json({ error: "Invalid image" });
    const safeImage = await image.resize(512, 512, { fit: "contain", background: "white" }).png().toBuffer();
    if (!enabled) return res.status(503).json({ error: "AI enhancement is unavailable. You can save your original drawing." });
    const url = new URL(process.env.BASETEN_API_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".baseten.co") || url.username || url.password || !process.env.BASETEN_API_KEY) return res.status(503).json({ error: "AI service is not configured" });
    const response = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(60_000), headers: { Authorization: `Api-Key ${process.env.BASETEN_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt, images_data: safeImage.toString("base64"), guidance_scale: 8, lcm_steps: 50, seed: 2159232, num_inference_steps: 4, strength: 0.7, width: 512, height: 512 }) });
    if (!response.ok) { await response.body?.cancel(); return res.status(502).json({ error: "AI service unavailable" }); }
    const reader = response.body.getReader(); let size = 0; const chunks = [];
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 8_000_000) { await reader.cancel(); throw new Error(); } chunks.push(value); }
    const output = JSON.parse(Buffer.concat(chunks).toString()).model_output?.image;
    if (typeof output !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(output)) throw new Error();
    const clean = await sharp(Buffer.from(output, "base64"), { limitInputPixels: 4_194_304 }).png().toBuffer();
    res.json({ enhancedImage: `data:image/png;base64,${clean.toString("base64")}` });
  } catch { res.status(502).json({ error: "Unable to process image" }); }
});
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
const dist = fileURLToPath(new URL("../app/dist", import.meta.url));
app.use(express.static(dist, { dotfiles: "deny" }));
app.get("/{*path}", (req, res, next) => req.accepts("html") && !path.extname(req.path) ? res.sendFile(path.join(dist, "index.html")) : next());
app.use((err, req, res, next) => res.status(err.type === "entity.too.large" ? 413 : 400).json({ error: "Invalid request" }));
if (process.env.NODE_ENV !== "test") app.listen(Number(process.env.PORT || 8080), process.env.HOST || "127.0.0.1", () => console.log("Digital Wall server ready"));
