import { defineConfig } from "vite";
export default defineConfig({
  server: { host: "0.0.0.0", allowedHosts: ["terminal.local"] },
  build: { outDir: "dist/client", assetsInlineLimit: 8192 },
  test: { include: ["tests/*.test.ts"] },
});
