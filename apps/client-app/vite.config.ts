import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteHepSyncPlugin } from "../../scripts/viteHepSyncPlugin.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    viteHepSyncPlugin(path.resolve(__dirname, "../../.dev-shared-db.json")),
  ],
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    fs: {
      allow: ["../.."],
    },
    watch: {
      ignored: ["**/.dev-shared-db.json*"],
    },
  },
});
