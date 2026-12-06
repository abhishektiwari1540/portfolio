import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "gsap/ScrambleTextPlugin": path.resolve(
        __dirname,
        "./src/lib/_ScrambleTextPluginShim.js",
      ),
    },
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["./src/test/setup.js"],
    include: ["src/test/**/*.test.{js,jsx,ts,tsx}"],
  },
});
