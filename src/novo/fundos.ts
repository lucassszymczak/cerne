// Arte dos fundos: um fundo só "existe" quando o estúdio entrega o cena.json dele.
// Assim, quando os arquivos chegam, o fundo passa a valer sozinho, sem mudar código.
import { useEffect, useState } from "react";
import { FUNDOS, MODO_PADRAO, type Fundo } from "../jogo";

export interface CenaJson {
  modo: "trilha" | "revela" | "passos" | "arvore";
  /** Pontos de 0 a 1 sobre a imagem: um por passo. */
  pontos?: [number, number][];
  /** Áreas que a máscara revela (modo revela): [x, y, largura, altura] de 0 a 1. */
  areas?: [number, number, number, number][];
  /** Largura ÷ altura da imagem do cartão. */
  proporcao?: number;
  /** Desenho do passo: luz (padrão) ou visto à caneta. */
  marca?: "luz" | "visto";
  /** O que aparece quando a rodada é vencida (bandeira, farol, refúgio…). */
  final?: { ponto?: [number, number]; brilho?: boolean };
  /** Veleiro em imagem à parte (barco.webp). */
  barco?: boolean;
  /** Altura do fundo da tela no object-position (0 a 1; padrão 0,27). */
  alturaDoFundo?: number;
  /** Reforço de leitura fixo para a arte já tratada (0 a 1); sem ele, vale a conta padrão. */
  reforco?: number;
  /** Gotas no vidro por cima (janela). */
  gotas?: boolean;
}

const BASE = import.meta.env.BASE_URL;
export const arquivoDoFundo = (f: Fundo, nome: string) => `${BASE}fundos/${f}/${nome}`;

const CAMPOS: CenaJson = { modo: "arvore" };
const cache = new Map<Fundo, CenaJson | null>();
const pedidos = new Map<Fundo, Promise<CenaJson | null>>();
const ouvintes = new Set<() => void>();
cache.set("campos", CAMPOS);

export function buscarArte(f: Fundo): Promise<CenaJson | null> {
  if (cache.has(f)) return Promise.resolve(cache.get(f)!);
  let p = pedidos.get(f);
  if (!p) {
    p = fetch(arquivoDoFundo(f, "cena.json"))
      .then(async (r) => {
        if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) return null;
        const j = (await r.json()) as CenaJson;
        return { ...j, modo: j.modo ?? MODO_PADRAO[f] };
      })
      .catch(() => null)
      .then((v) => { cache.set(f, v); pedidos.delete(f); ouvintes.forEach((o) => o()); return v; });
    pedidos.set(f, p);
  }
  return p;
}

export const temArte = (f: Fundo) => f === "campos" || !!cache.get(f);
/** Só para os testes. */
export const esquecerArte = () => { cache.clear(); cache.set("campos", CAMPOS); };

/** Quais fundos têm arte. Pergunta só pelos fundos pedidos (o cena.json é pequeno). */
export function useArte(fundos: readonly Fundo[] = FUNDOS) {
  const [, setN] = useState(0);
  const chave = fundos.join(",");
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    ouvintes.add(f);
    fundos.forEach((x) => { if (!cache.has(x)) void buscarArte(x); });
    return () => { ouvintes.delete(f); };
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  return { temArte, cena: (f: Fundo) => cache.get(f) ?? null, sabido: (f: Fundo) => cache.has(f) };
}
