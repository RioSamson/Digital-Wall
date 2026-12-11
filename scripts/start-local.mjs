import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const children = [];
let closing = false;
function run(command, args, env = {}, cwd = root) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: "inherit" });
  children.push(child);
  child.on("exit", code => { if (!closing && code) { console.error("A local service stopped"); stop(); } });
  return child;
}
function stop() { closing = true; for (const child of children) child.kill("SIGINT"); }
process.on("SIGINT", stop); process.on("SIGTERM", stop);
const saved = path.join(root, ".local/emulators");
run(process.execPath, ["node_modules/firebase-tools/lib/bin/firebase.js", "emulators:start", "--project", "demo-digital-wall", "--only", "auth,firestore,storage", "--export-on-exit", saved, ...(existsSync(saved) ? ["--import", saved] : [])]);
const deadline = Date.now() + 60_000;
while (true) {
  if (closing) process.exit(1);
  try {
    await Promise.all([9099, 8081, 9199].map(port => fetch(`http://127.0.0.1:${port}`, { signal: AbortSignal.timeout(1000) })));
    break;
  } catch { if (Date.now() > deadline) { stop(); throw new Error("Local Firebase startup timed out"); } await new Promise(resolve => setTimeout(resolve, 500)); }
}
await new Promise((resolve, reject) => {
  const seed = run(process.execPath, ["scripts/seed-local.mjs"], { FIRESTORE_EMULATOR_HOST: "127.0.0.1:8081", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" });
  seed.on("exit", code => code === 0 ? resolve() : reject(new Error("Local seed failed")));
});
run(process.execPath, ["server.mjs"], { FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099", GOOGLE_CLOUD_PROJECT: "demo-digital-wall", AI_ENABLED: "false", APP_ORIGIN: "http://127.0.0.1:3001" }, path.join(root, "backend"));
run(process.execPath, ["node_modules/vite/bin/vite.js"], { VITE_USE_EMULATORS: "true" }, path.join(root, "app"));

run(process.execPath, ["node_modules/vite/bin/vite.js"], { VITE_USE_EMULATORS: "true" }, path.join(root, "admin"));
