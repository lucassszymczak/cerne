// Busca de livros na Open Library (gratuita e sem chave). Só o que o Lucas digitou no campo sai
// do app. No máximo 1 consulta por segundo; a anterior é cancelada quando ele continua digitando.
// Sem internet, sem resposta em 4 s ou com erro: nenhuma sugestão, sem mensagem.
export interface Sugestao { titulo: string; autor: string; paginas: number | null }

export const ENDERECO_BUSCA = "https://openlibrary.org/search.json";
export const ESPERA_DIGITAR_MS = 600;
export const MIN_LETRAS = 3;
const LIMITE_MS = 4000;
const INTERVALO_MS = 1000;

export const urlDaBusca = (q: string) =>
  `${ENDERECO_BUSCA}?${new URLSearchParams({ q, lang: "pt", limit: "5", fields: "key,title,author_name,number_of_pages_median" })}`;

/** Até 4 opções, sem repetir título e autor. */
/** O catálogo às vezes traz marcas invisíveis no título (ex.: "\u0098A \u009cpeste"): saem, e os espaços repetidos viram um. */
export const limparTexto = (t: unknown) =>
  typeof t === "string" ? t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, 200) : "";

export function lerResposta(json: unknown): Sugestao[] {
  const docs = (json as { docs?: unknown })?.docs;
  if (!Array.isArray(docs)) return [];
  const saida: Sugestao[] = [];
  const vistos = new Set<string>();
  for (const d of docs as Record<string, unknown>[]) {
    const titulo = limparTexto(d.title);
    if (!titulo) continue;
    const autor = Array.isArray(d.author_name) ? limparTexto(d.author_name[0]) : "";
    const n = typeof d.number_of_pages_median === "number" ? Math.round(d.number_of_pages_median) : NaN;
    const k = `${titulo.toLowerCase()}|${autor.toLowerCase()}`;
    if (vistos.has(k)) continue;
    vistos.add(k);
    saida.push({ titulo, autor, paginas: n >= 1 && n <= 20000 ? n : null });
    if (saida.length === 4) break;
  }
  return saida;
}

/** Um buscador com o próprio relógio: espaça as consultas em 1 s e corta em 4 s. */
export function criarBusca(buscar: typeof fetch = (...a) => fetch(...a), agora = () => Date.now()) {
  let ultima = -Infinity;
  return async (q: string, sinal: AbortSignal): Promise<Sugestao[]> => {
    const espera = Math.max(0, ultima + INTERVALO_MS - agora());
    if (espera) await new Promise((ok) => setTimeout(ok, espera));
    if (sinal.aborted) return [];
    ultima = agora();
    const corte = new AbortController();
    const tempo = setTimeout(() => corte.abort(), LIMITE_MS);
    const parar = () => corte.abort();
    sinal.addEventListener("abort", parar);
    try {
      const r = await buscar(urlDaBusca(q), { signal: corte.signal, headers: { Accept: "application/json" } });
      if (!r.ok) return [];
      return lerResposta(await r.json());
    } catch {
      return [];
    } finally {
      clearTimeout(tempo);
      sinal.removeEventListener("abort", parar);
    }
  };
}
