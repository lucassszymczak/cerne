// Links nas anotações de um compromisso (02/01/2027): o app acha sozinho os endereços do texto.
// Nada sai do app: só monta o endereço e o nome do site para um botão que o Lucas toca.

export interface LinkAchado {
  /** Endereço completo, sempre http ou https ("www." vira https). */
  url: string;
  /** O site, sem o "www." do começo: "meet.google.com". */
  site: string;
  /** Texto do botão: "Abrir meet.google.com"; com dois do mesmo site, também o começo do caminho. */
  rotulo: string;
}

/** Anotação com algum texto (espaços não contam). */
export const temAnotacao = (notas: string | null | undefined) => !!notas && notas.trim() !== "";

// começa no início do texto ou depois de espaço ou de um sinal de abertura; http://, https:// ou www.
const ACHAR = /(^|[\s([{<"'“‘«])((?:https?:\/\/|www\.)[^\s<>"'`“”‘’«»]+)/gi;
const FIM = /[.,;:!?…*_~]$/;
const PARES: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const MAX_CAMINHO = 16;

/** Tira do fim a pontuação e o fecho que não fazem parte do endereço ("(veja www.x.com)." → "www.x.com"). */
function limpar(bruto: string) {
  let s = bruto;
  for (;;) {
    const u = s.slice(-1);
    if (FIM.test(u)) { s = s.slice(0, -1); continue; }
    const abre = PARES[u];
    if (abre && s.split(u).length > s.split(abre).length) { s = s.slice(0, -1); continue; }
    return s;
  }
}

function validar(texto: string): URL | null {
  try {
    const u = new URL(/^www\./i.test(texto) ? `https://${texto}` : texto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (!u.hostname.includes(".") || u.hostname.startsWith(".") || u.hostname.endsWith(".")) return null;
    return u;
  } catch { return null; }
}

const caminhoCurto = (u: URL) => {
  const c = `${u.pathname}${u.search}`.replace(/\/$/, "");
  if (!c) return "";
  return c.length > MAX_CAMINHO ? `${c.slice(0, MAX_CAMINHO)}…` : c;
};

/** Os links do texto, na ordem em que aparecem, sem repetir. */
export function linksDoTexto(texto: string | null | undefined, max = 10): LinkAchado[] {
  if (!texto) return [];
  const achados: URL[] = [];
  for (const m of texto.matchAll(ACHAR)) {
    const u = validar(limpar(m[2]));
    if (u && !achados.some((x) => x.href === u.href)) achados.push(u);
    if (achados.length >= max) break;
  }
  const site = (u: URL) => u.hostname.replace(/^www\./i, "").toLowerCase();
  return achados.map((u) => {
    const s = site(u);
    const repetido = achados.filter((x) => site(x) === s).length > 1;
    return { url: u.href, site: s, rotulo: `Abrir ${s}${repetido ? caminhoCurto(u) : ""}` };
  });
}
