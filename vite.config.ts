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
      // a moeda de 24 a 64 px aparece no Hoje desde a primeira abertura: vai no pacote inicial
      includeAssets: ["icons/favicon-32.png", "icons/apple-touch-icon.png", "objetos/moeda-128.webp"],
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
        // Janela 1: os eventos dos avisos (push e toque no aviso) ficam num arquivo à parte.
        importScripts: ["sw-avisos.js"],
        // A arte da floresta e os objetos do jogo (baú, moedas e cupom) não entram
        // no pacote inicial: são baixados quando usados e guardados para usar sem internet.
        globPatterns: ["**/*.{js,css,html,woff2,svg,png}"],
        globIgnores: ["floresta/**", "objetos/**", "fundos/**", "maquina/**", "biblioteca/**"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/floresta/") || url.pathname.includes("/objetos/"),
            handler: "CacheFirst",
            options: { cacheName: "floresta", expiration: { maxEntries: 120 } },
          },
          // Novo Cerne: só o fundo em uso é baixado, e guardado ao usar. O cena.json
          // pergunta à rede primeiro, para o fundo passar a valer quando a arte chegar.
          {
            urlPattern: ({ url }) => url.pathname.includes("/fundos/") && url.pathname.endsWith(".json"),
            handler: "NetworkFirst",
            options: { cacheName: "fundos-cena", networkTimeoutSeconds: 4 },
          },
          // Novo Cerne, Etapa 4: prateleira, mesa, lombadas e capas, guardadas quando a Biblioteca abre
          {
            urlPattern: ({ url }) => url.pathname.includes("/biblioteca/"),
            handler: "CacheFirst",
            options: { cacheName: "biblioteca", expiration: { maxEntries: 60 } },
          },
          // Novo Cerne, Etapa 3: as camadas e o som da máquina, baixados na primeira abertura de Escrever
          {
            urlPattern: ({ url }) => url.pathname.includes("/maquina/"),
            handler: "CacheFirst",
            options: { cacheName: "maquina", expiration: { maxEntries: 20 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes("/fundos/"),
            handler: "CacheFirst",
            options: { cacheName: "fundos", expiration: { maxEntries: 60 } },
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
