import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  base: "/aiagent/", // <-- Ye add hua hai
  plugins: [react(), tailwindcss()],
});
