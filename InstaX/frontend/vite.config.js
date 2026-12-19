import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(({ mode }) => {
  const target =
    loadEnv(mode, process.cwd(), "").API_TARGET || "http://localhost:8800";
  const proxy = { "/api": { target, changeOrigin: true } };
  return {
    plugins: [tailwindcss()],
    server: { port: 5173, strictPort: true, proxy },
    preview: { proxy },
  };
});
