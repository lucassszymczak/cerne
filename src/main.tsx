import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import "./ui/base.css";
// Courier Prime (papel: Agenda, Revisão, máquina e cupom): 400 no texto, 700 só nos títulos
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/courier-prime/latin-700.css";

registerSW({ immediate: true });

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
