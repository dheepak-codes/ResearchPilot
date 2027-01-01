import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// GitHub Pages serves the site from /ResearchPilot/. Local dev stays at /.
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/ResearchPilot/" : "/",
  plugins: [react(), tailwindcss()],
}));
