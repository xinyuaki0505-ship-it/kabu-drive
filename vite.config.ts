import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base must match the GitHub Pages repo path: https://<user>.github.io/kabu-drive/
export default defineConfig({
  base: "/kabu-drive/",
  plugins: [react(), tailwindcss()],
});
