// O papel de cada folha (do modelo): cor, ruído fino desenhado uma vez em canvas e, conforme a folha,
// fibras, bordas gastas ou a borda listrada da carta aérea. Mais a tinta, a margem e a pauta.
import { COR_PAPEL, corDaTinta, FAMILIA, type OpcoesMaquina } from "./opcoes";

const ruidos = new Map<string, string>();
function ruido(cor: [number, number, number], forca: number, fibra: number) {
  const k = `${cor}|${forca}|${fibra}`;
  const pronto = ruidos.get(k);
  if (pronto) return pronto;
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const x = c.getContext("2d");
  if (!x) return "none";
  const d = x.createImageData(192, 192);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = cor[0]; d.data[i + 1] = cor[1]; d.data[i + 2] = cor[2]; d.data[i + 3] = (Math.random() * 255) * forca;
  }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < fibra; i++) {
    x.strokeStyle = `rgba(${i % 2 ? "70,45,20" : "255,240,215"},${0.1 + Math.random() * 0.18})`;
    x.lineWidth = 0.6;
    x.beginPath();
    const a = Math.random() * 192, b = Math.random() * 192;
    x.moveTo(a, b);
    x.quadraticCurveTo(a + 8, b + Math.random() * 8 - 4, a + Math.random() * 22, b + Math.random() * 10 - 5);
    x.stroke();
  }
  let url = "none";
  try { url = `url(${c.toDataURL()})`; } catch { /* sem canvas (testes) */ }
  ruidos.set(k, url);
  return url;
}

/** Veste o papel e a raiz com as cores e a letra da escolha. */
export function vestirPapel(papel: HTMLElement, raiz: HTMLElement, o: OpcoesMaquina) {
  const p = o.papel, noite = p === "noite";
  const camadas: Record<OpcoesMaquina["papel"], () => string[]> = {
    creme: () => [ruido([120, 90, 40], 0.08, 0)],
    oficio: () => [ruido([80, 80, 90], 0.035, 0)],
    antiga: () => ["radial-gradient(60% 90px at 84% 120px,rgba(140,92,34,.18),transparent)", "linear-gradient(90deg,rgba(122,78,28,.3),transparent 9%,transparent 90%,rgba(122,78,28,.32))",
      "linear-gradient(180deg,rgba(122,78,28,.26),transparent 64px)", ruido([110, 70, 25], 0.15, 0)],
    kraft: () => [ruido([95, 62, 28], 0.13, 110)],
    aviao: () => ["repeating-linear-gradient(115deg,#B23A34 0 16px,transparent 16px 24px,#2F5590 24px 40px,transparent 40px 48px) 0 0/100% 8px no-repeat", ruido([60, 80, 100], 0.04, 0)],
    noite: () => [ruido([255, 240, 220], 0.04, 0)],
  };
  papel.style.background = camadas[p]().map((x) => (x.startsWith("repeating") || x === "none" ? x : `${x} 0 0`)).join(",") + "," + COR_PAPEL[p];
  raiz.style.setProperty("--nm-tinta", corDaTinta(o));
  raiz.style.setProperty("--nm-mg", p === "creme" ? "rgba(163,69,42,.45)" : noite ? "rgba(244,162,126,.3)" : "transparent");
  raiz.style.setProperty("--nm-pauta", noite ? "rgba(255,255,255,.14)" : p === "kraft" ? "rgba(80,50,20,.28)" : "rgba(43,76,126,.24)");
  papel.style.fontFamily = `${FAMILIA[o.letra]},"Courier New",monospace`;
  papel.style.setProperty("-webkit-text-stroke", o.letra === "cutive" ? ".45px" : "");
}

/** Só a letra escolhida é baixada. */
const FONTES: Record<OpcoesMaquina["letra"], () => Promise<unknown>> = {
  elite: () => import("@fontsource/special-elite/latin-400.css"),
  prime: () => import("@fontsource/courier-prime/latin-400.css"),
  cutive: () => import("@fontsource/cutive-mono/latin-400.css"),
  plex: () => import("@fontsource/ibm-plex-mono/latin-400.css"),
};
export const carregarLetra = (l: OpcoesMaquina["letra"]) => FONTES[l]().catch(() => undefined);
