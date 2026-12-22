import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import agents from "agents/vite";
import { defineConfig } from "vite";
import { wranglerConfigPath } from "./config/merge-wrangler.ts";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig(({ command }) => ({
  define: { __APP_VERSION__: JSON.stringify(version) },
  // An alias, not a plugin, so the dev server's dependency optimizer uses the
  // stub too; config/just-bash-stub.ts says why it is stubbed.
  resolve: { alias: { "just-bash": fileURLToPath(new URL("./config/just-bash-stub.ts", import.meta.url)) } },
  plugins: [
    agents(),
    react(),
    cloudflare({ configPath: wranglerConfigPath(import.meta.dirname, { dev: command === "serve" }) }),
  ],
}));
