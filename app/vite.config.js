import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
    host: "127.0.0.1",
    port: 3001,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8080" },
  },
  preview: { host: "127.0.0.1", port: 3001, strictPort: true },
});
