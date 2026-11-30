import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// The app shell is cached by a service worker, so the practice keeps working without a connection
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "Talenzi Offline Coach",
        short_name: "Talenzi Coach",
        description: "Practice and feedback on your own computer with Gemini Nano; the cloud only when needed.",
        theme_color: "#0b1220",
        background_color: "#0b1220",
        display: "standalone",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"] },
    }),
  ],
});
