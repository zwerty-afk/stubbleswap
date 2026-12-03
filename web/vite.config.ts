import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => ({
  define: { __MAPTILER_KEY__: JSON.stringify(process.env.NEXT_PUBLIC_MAPTILER_KEY ?? loadEnv(mode, "..", "NEXT_PUBLIC_").NEXT_PUBLIC_MAPTILER_KEY ?? "") },
  base: "/ui/",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true, routeTreeFileHeader: [], addExtensions: false }),
    tailwind(),
  ],
  build: { outDir: "../public/ui", emptyOutDir: true },
}));
