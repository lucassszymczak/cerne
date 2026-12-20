/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Publicado em https://lucassszymczak.github.io/cerne/
export default defineConfig({
  base: "/cerne/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/favicon-32.png", "icons/apple-touch-icon.png"],
      manifest: {
        name: "Cerne",
        short_name: "Cerne",
        description: "Temporadas de 12 semanas. Cada rodada planta uma árvore.",
        lang: "pt-BR",
        start_url: "/cerne/",
        scope: "/cerne/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#120807",
        theme_color: "#120807",
        icons: [
          { src: "icons/icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icone-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // A arte da floresta não entra no pacote inicial: é baixada quando usada.
        globPatterns: ["**/*.{js,css,html,woff2,svg,png}"],
        globIgnores: ["floresta/**"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/floresta/"),
            handler: "CacheFirst",
            options: { cacheName: "floresta", expiration: { maxEntries: 80 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    testTimeout: 30_000,
  },
});
