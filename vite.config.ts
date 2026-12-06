import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@core": resolve(import.meta.dirname, "src/core"),
      "@web": resolve(import.meta.dirname, "src/web"),
    },
  },
});
