// Montagem da cena da Floresta: luzes, grade de 12 posições e tamanho das árvores.
// Funções puras; o componente Floresta só desenha o que sai daqui.
import {
  domingoDaRodada, especieDaRodada, estacaoDaRodada, faseDaArvore,
  type Dia, type Estacao, type FaseArvore, type Plantio, type ResultadoRodada,
} from "../jogo";
import { FATOR_FASE, PROPORCAO_FASE, especiePorSlug } from "./especies";

export type Luz = "por" | "amanhecer" | "noite" | "neblina" | "chuva";
export type Tema = "brasa" | "ametista" | "meianoite" | "petroleo" | "grafite";

export const TEMAS: ReadonlyArray<{ tema: Tema; luz: Luz; nomeTema: string; nomeLuz: string; descricao: string; bg0: string }> = [
  { tema: "brasa", luz: "por", nomeTema: "Brasa", nomeLuz: "pôr do sol", descricao: "Luz quente e baixa, sombras compridas.", bg0: "#120807" },
  { tema: "ametista", luz: "amanhecer", nomeTema: "Ametista", nomeLuz: "amanhecer", descricao: "Rosa e lilás, luz suave do começo do dia.", bg0: "#0E0820" },
  { tema: "meianoite", luz: "noite", nomeTema: "Meia-noite", nomeLuz: "noite", descricao: "Azul profundo, luar frio.", bg0: "#060B19" },
  { tema: "petroleo", luz: "neblina", nomeTema: "Petróleo", nomeLuz: "neblina", descricao: "Verde-água e bruma, sem sombras longas.", bg0: "#03110F" },
  { tema: "grafite", luz: "chuva", nomeTema: "Grafite", nomeLuz: "chuva", descricao: "Cinza e âmbar, gotas finas caindo.", bg0: "#0A0A0C" },
];

export const luzDoTema = (tema: string | null | undefined): Luz => TEMAS.find((t) => t.tema === tema)?.luz ?? "por";
export const temaDaLuz = (luz: Luz): Tema => TEMAS.find((t) => t.luz === luz)!.tema;

export interface ParametrosLuz {
  filtro: string;
  /** Camada soft-light com a cor da luz. */
  luz: string;
  /** Camada screen com o brilho da borda do lado do sol (null = sem). */
  brilho: string | null;
  bruma: string;
  /** Força da bruma (1 = padrão; neblina é forte). */
  brumaForca: number;
  /** Sombra comprida: opacidade e comprimento relativo (null = só a de contato). */
  sombra: { opacidade: number; comprimento: number } | null;
}

export const LUZES: Record<Luz, ParametrosLuz> = {
  por: {
    filtro: "brightness(.86) saturate(.84) sepia(.2) contrast(1.05)",
    luz: "linear-gradient(90deg, rgba(25,8,20,.7) 0%, rgba(25,8,20,.1) 45%, rgba(255,160,90,.75) 100%)",
    brilho: "linear-gradient(90deg, rgba(255,180,110,0) 60%, rgba(255,180,110,.3) 100%)",
    bruma: "rgb(214,160,112)", brumaForca: 1,
    sombra: { opacidade: 0.5, comprimento: 1 },
  },
  amanhecer: {
    filtro: "brightness(.92) saturate(.78)",
    luz: "linear-gradient(180deg, rgba(255,180,205,.55) 0%, rgba(90,60,120,.55) 100%)",
    brilho: "linear-gradient(90deg, rgba(255,200,220,0) 60%, rgba(255,200,220,.22) 100%)",
    bruma: "rgb(214,182,200)", brumaForca: 1,
    sombra: { opacidade: 0.28, comprimento: 0.55 },
  },
  noite: {
    filtro: "brightness(.5) saturate(.5) contrast(1.05)",
    luz: "linear-gradient(90deg, rgba(10,20,50,.85) 0%, rgba(150,180,255,.55) 100%)",
    brilho: "linear-gradient(90deg, rgba(170,195,255,0) 65%, rgba(170,195,255,.2) 100%)",
    bruma: "rgb(60,78,112)", brumaForca: 1,
    sombra: { opacidade: 0.3, comprimento: 0.8 },
  },
  neblina: {
    filtro: "brightness(.98) saturate(.62) contrast(.84)",
    luz: "linear-gradient(180deg, rgba(220,225,230,.5) 0%, rgba(150,155,160,.4) 100%)",
    brilho: null,
    bruma: "rgb(212,215,219)", brumaForca: 1.7,
    sombra: null,
  },
  chuva: {
    // Etapa 6b: árvores molhadas (brilho −4% e contraste +5%) e o brilho frio de folha molhada
    filtro: "brightness(.71) saturate(.56) contrast(1)",
    luz: "linear-gradient(180deg, rgba(150,160,175,.55) 0%, rgba(60,65,75,.5) 100%)",
    brilho: "linear-gradient(135deg, rgba(200,215,235,.15) 0%, rgba(200,215,235,0) 60%)",
    bruma: "rgb(150,156,165)", brumaForca: 1.2,
    sombra: null,
  },
};

/** Tamanho dos cenários (todos com o mesmo enquadramento). */
export const CENA_L = 756;
export const CENA_A = 1344;
/** O horizonte fica a 33,5% da altura da imagem. */
export const HORIZONTE = 0.335;
/** Chão útil: da linha do horizonte até a fileira da frente. */
const CHAO_FIM = 0.7;

/**
 * Grade de 12 posições da temporada (rodada n → posição n), em frações da
 * imagem do cenário. Vem das telas do canvas (07-floresta): 3 fileiras,
 * fundo (≈ 0,38), meio (≈ 0,49) e frente (≈ 0,69). As posições 13 a 26
 * (temporadas maiores, decisão de 22/12) preenchem os vãos das fileiras.
 */
export const POSICOES: ReadonlyArray<{ x: number; y: number }> = [
  [100, 566], [258, 418], [274, 580], [338, 432], [180, 412], [72, 395],
  [362, 328], [40, 322], [128, 316], [205, 326], [300, 320], [340, 590],
  [84, 320], [166, 321], [252, 323], [330, 322], [126, 408], [220, 420], [300, 425],
  [4, 330], [394, 326], [18, 404], [372, 418], [190, 578], [36, 588], [160, 470],
].map(([cx, base]) => ({ x: (cx + 42.4) / 474.8, y: base / 844 }));

export const ESTACOES: readonly Estacao[] = ["verao", "outono", "inverno", "primavera"];

/** Cenários a tentar: a estação da rodada e, se faltar, as anteriores. */
export function cenariosDaEstacao(estacao: Estacao, luz: Luz): string[] {
  const i = ESTACOES.indexOf(estacao);
  return ESTACOES.slice(0, i + 1).reverse().map((e) => `${import.meta.env.BASE_URL}floresta/${e}/cena-${luz}.webp`);
}

/** FNV-1a: variação estável para a rodada sem plantio gravado. */
function hash(texto: string) {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(texto)) {
    h ^= c;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export const variacaoDe = (semente: string) => hash(semente) % 1000;

/** A coluna variacao decide o espelho e um ajuste de ±8% no tamanho. */
export function efeitoDaVariacao(variacao: number) {
  const v = Math.max(0, Math.min(999, Math.round(variacao)));
  return { espelhada: v % 2 === 1, ajuste: 1 + ((Math.floor(v / 2) % 17) / 16 - 0.5) * 0.16 };
}

export interface ArvoreDaCena {
  rodada: number;
  domingo: Dia;
  especie: string;
  fase: FaseArvore;
  variacao: number;
  atual: boolean;
}

/**
 * Árvores da temporada: uma por rodada que já começou e tem espécie (a
 * escolhida ou, sem escolha, a última plantada). Na pré-temporada não se planta.
 */
export function arvoresDaTemporada(
  resultados: ResultadoRodada[],
  plantios: Array<Plantio & { variacao?: number | null }>,
  rodadaAtual: number | null,
): ArvoreDaCena[] {
  if (!rodadaAtual) return [];
  const lista: ArvoreDaCena[] = [];
  for (const res of resultados) {
    if (res.rodada > rodadaAtual) break;
    const especie = especieDaRodada(plantios, res.domingo);
    if (!especie) continue;
    const gravado = plantios.find((p) => p.rodada === res.domingo);
    lista.push({
      rodada: res.rodada,
      domingo: res.domingo,
      especie,
      fase: faseDaArvore(res),
      variacao: gravado?.variacao ?? variacaoDe(res.domingo),
      atual: res.rodada === rodadaAtual,
    });
  }
  return lista;
}

export interface Enquadramento {
  /** Cenário desenhado: largura, altura e deslocamentos (px). */
  iw: number; ih: number; esquerda: number; topo: number;
  /** Linha do horizonte na área (px). */
  horizonte: number;
  /** Compressão do chão quando a área é larga e baixa. */
  k: number;
  /** Largura da faixa onde ficam as árvores. */
  faixa: number;
}

/**
 * Cobre a área com o cenário (object-fit: cover). O horizonte fica perto de
 * `alvo` × altura; em áreas largas e baixas, o chão se comprime para todas as
 * fileiras caberem.
 */
/**
 * `desce`: px a mais para o horizonte descer (tela cheia, para a etiqueta da
 * rodada caber abaixo da fileira de luzes). A imagem amplia o mínimo para
 * continuar cobrindo a área inteira.
 */
export function enquadrar(L: number, A: number, alvo = HORIZONTE, desce = 0): Enquadramento {
  let escala = Math.max(L / CENA_L, A / CENA_A);
  if (desce > 0) {
    const h0 = Math.min(0, Math.max(A - CENA_A * escala, alvo * A - HORIZONTE * CENA_A * escala)) + HORIZONTE * CENA_A * escala;
    const h = h0 + desce;
    escala = Math.max(escala, h / (HORIZONTE * CENA_A), (A - h) / ((1 - HORIZONTE) * CENA_A));
    alvo = h / A;
  }
  const iw = CENA_L * escala;
  const ih = CENA_A * escala;
  const topo = Math.min(0, Math.max(A - ih, alvo * A - HORIZONTE * ih));
  const horizonte = topo + HORIZONTE * ih;
  const k = Math.min(1, (A * 0.96 - horizonte) / ((CHAO_FIM - HORIZONTE) * ih));
  return { iw, ih, esquerda: (L - iw) / 2, topo, horizonte, k: Math.max(0.3, k), faixa: Math.min(iw, A * 1.1) };
}

export interface ArvorePosta extends ArvoreDaCena {
  cx: number; base: number; altura: number; largura: number; espelhada: boolean;
  /** Bruma da distância (0 a 1). */
  bruma: number;
}

/** Posição e tamanho de cada árvore, já em px da área, de trás para a frente. */
export function porNaCena(arvores: ArvoreDaCena[], L: number, en: Enquadramento, brumaForca = 1): ArvorePosta[] {
  return arvores
    .map((a) => {
      const p = POSICOES[(a.rodada - 1) % POSICOES.length];
      const base = en.horizonte + (p.y - HORIZONTE) * en.ih * en.k;
      const cx = L / 2 + (p.x - 0.5) * en.faixa;
      const { espelhada, ajuste } = efeitoDaVariacao(a.variacao);
      const altura = 1.15 * (base - en.horizonte) * FATOR_FASE[a.fase] * especiePorSlug(a.especie).escala * ajuste;
      // na tela do canvas: base 322 → .52, 432 → .19, longe do horizonte → 0 (em px de uma cena de 844)
      const distancia = ((base - en.horizonte) / en.ih) * 844 / en.k;
      const bruma = Math.min(0.85, Math.max(0, (0.6 - 0.0028 * distancia) * brumaForca));
      return { ...a, cx, base, altura, largura: altura * PROPORCAO_FASE[a.fase], espelhada, bruma };
    })
    .sort((x, y) => x.base - y.base);
}

export const estacaoDaCena = (rodada: number | null, total?: number): Estacao => estacaoDaRodada(rodada ?? 1, total);
export { domingoDaRodada };
