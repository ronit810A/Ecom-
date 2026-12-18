import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        store: fileURLToPath(new URL("./index.html", import.meta.url)),
        adminPreview: fileURLToPath(new URL("./admin-preview.html", import.meta.url)),
      },
    },
  },
});
