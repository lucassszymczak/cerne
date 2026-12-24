// Avisos no celular (Janela 1): permissão, inscrição do aparelho e o "Testar".
// O pedido de permissão só sai num toque (regra do iPhone). A chave pública VAPID vem
// da função `avisos`; a privada nunca sai do servidor.
import { SUPABASE_URL, supabase } from "../dados/supabase";
import type { Sync } from "../dados/sync";
import { idDe } from "./ids";

export const ENDERECO_AVISOS = `${SUPABASE_URL}/functions/v1/avisos`;
const CHAVE_LOCAL = "cerne.avisos.vapid";
const ENDPOINT_LOCAL = "cerne.avisos.endpoint";

export type EstadoAvisos = "sem-suporte" | "instalar" | "negado" | "pedir" | "ligado";

export const ehIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Aberto pela Tela de Início (app instalado). */
export const instalado = () =>
  !!window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const temSuporte = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Onde este aparelho está: sem o app instalado, no iPhone não há como pedir. */
export async function estadoDoAparelho(): Promise<EstadoAvisos> {
  if (ehIOS() && !instalado()) return "instalar";
  if (!temSuporte()) return "sem-suporte";
  if (Notification.permission === "denied") return "negado";
  if (Notification.permission !== "granted") return "pedir";
  const reg = await navigator.serviceWorker.getRegistration();
  const inscricao = await reg?.pushManager.getSubscription();
  return inscricao ? "ligado" : "pedir";
}

/** Nome curto do aparelho, para a lista "Aparelhos que recebem". */
export function nomeDoAparelho(ua = navigator.userAgent): string {
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  const nav = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "navegador";
  return `Computador · ${nav}`;
}

/** O endpoint deste aparelho, para marcar "este aparelho" na lista. */
export const endpointDesteAparelho = () => localStorage.getItem(ENDPOINT_LOCAL);

/** A chave pública VAPID (guardada no aparelho depois da primeira vez). */
export async function chavePublica(): Promise<string> {
  const guardada = localStorage.getItem(CHAVE_LOCAL);
  if (guardada) return guardada;
  const r = await fetch(ENDERECO_AVISOS);
  if (!r.ok) throw new Error("sem chave");
  const { chave } = (await r.json()) as { chave: string };
  localStorage.setItem(CHAVE_LOCAL, chave);
  return chave;
}

function bytesDaChave(b64url: string) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
const b64url = (buf: ArrayBuffer | null) =>
  buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "";

/**
 * Prepara o que o toque precisa (o service worker pronto e a chave pública), para o
 * pedido sair direto no toque, sem esperar a rede no meio.
 */
export async function prepararAvisos(): Promise<{ reg: ServiceWorkerRegistration; chave: string } | null> {
  if (!temSuporte()) return null;
  try {
    const [reg, chave] = await Promise.all([navigator.serviceWorker.ready, chavePublica()]);
    return { reg, chave };
  } catch {
    return null;
  }
}

/**
 * Chamada direto no toque em "Permitir avisos" (ou no primeiro "Avisar no celular").
 * Inscreve o aparelho e grava em push_inscricoes pela sincronização de sempre.
 */
export async function permitirAvisos(sync: Sync, pronto: { reg: ServiceWorkerRegistration; chave: string }): Promise<EstadoAvisos> {
  try {
    const inscricao = await pronto.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDaChave(pronto.chave) });
    const endpoint = inscricao.endpoint;
    await sync.gravar("push_inscricoes", {
      id: idDe(sync.userId, "push", endpoint),
      endpoint,
      p256dh: b64url(inscricao.getKey("p256dh")),
      auth: b64url(inscricao.getKey("auth")),
      aparelho: nomeDoAparelho(),
      falhas: 0,
    });
    localStorage.setItem(ENDPOINT_LOCAL, endpoint);
    return "ligado";
  } catch {
    return Notification.permission === "denied" ? "negado" : "pedir";
  }
}

/** Tira um aparelho da lista. Se for este, cancela também a inscrição no navegador. */
export async function removerAparelho(sync: Sync, linha: { id: string; endpoint: string }) {
  if (linha.endpoint === endpointDesteAparelho()) {
    const reg = await navigator.serviceWorker?.getRegistration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe().catch(() => undefined);
    localStorage.removeItem(ENDPOINT_LOCAL);
  }
  await sync.apagar("push_inscricoes", linha.id);
}

export type ResultadoTeste = "enviado" | "limite" | "sem-aparelho" | "falhou";

/** "Testar": um aviso para os aparelhos do Lucas, no máximo 5 por hora. */
export async function testarAvisos(): Promise<ResultadoTeste> {
  if (!supabase) return "falhou";
  const { data, error } = await supabase.functions.invoke("avisos", { body: { acao: "testar" } });
  if (!error) return (data as { enviados?: number })?.enviados ? "enviado" : "falhou";
  const status = (error as { context?: Response }).context?.status;
  return status === 429 ? "limite" : status === 404 ? "sem-aparelho" : "falhou";
}
