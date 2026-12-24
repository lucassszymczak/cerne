import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import "./ui/base.css";
// Courier Prime (papel: Agenda, Revisão, máquina e cupom): 400 no texto, 700 só nos títulos
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/courier-prime/latin-700.css";

registerSW({ immediate: true });

// Janela 1: o toque num aviso abre a tela certa (quando o navegador não navega sozinho).
navigator.serviceWorker?.addEventListener("message", (e: MessageEvent) => {
  if (e.data?.tipo === "abrir" && typeof e.data.caminho === "string" && e.data.caminho.startsWith("/")) window.location.hash = e.data.caminho;
});

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
