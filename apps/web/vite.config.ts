import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The browser talks to ONE origin (localhost:5173). Vite forwards /api to the API server,
// so there is no CORS and the session cookie works without any special settings.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:3000" },
  },
});
