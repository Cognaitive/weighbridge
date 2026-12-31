import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/auth": "http://localhost:3100",
      "/tickets": { target: "http://localhost:3100", changeOrigin: true },
      "/masters": "http://localhost:3100",
      "/health": "http://localhost:3100",
      "/dashboard": "http://localhost:3100",
      "/shifts": "http://localhost:3100",
      "/payments": "http://localhost:3100",
    },
  },
});