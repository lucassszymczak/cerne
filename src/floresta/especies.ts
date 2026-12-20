// Catálogo das 6 espécies livres. Só a araucária tem arte no lançamento (decisão de 18/12).
import type { Estacao, FaseArvore } from "../jogo";

export interface Especie {
  slug: string;
  nome: string;
  cientifico: string;
  /** Escala da espécie na cena (CLAUDE.md, Floresta arte realista). */
  escala: number;
  /** A arte existe em public/floresta/<slug>/. Sem arte, não pode ser escolhida. */
  arte: boolean;
  /** Variante da árvore adulta em cada estação (null = imagem base). */
  variantes: Partial<Record<Estacao, string>>;
  /** Como a árvore adulta fica em cada estação, em uma linha. */
  estacoes: Record<Estacao, string>;
  ano: string;
}

export const ESPECIES: readonly Especie[] = [
  {
    slug: "araucaria", nome: "Araucária", cientifico: "Araucaria angustifolia", escala: 1, arte: true,
    variantes: { outono: "pinhas", inverno: "pinhas" },
    estacoes: {
      verao: "copa verde-escura em taça, galhos abertos no alto.",
      outono: "as pinhas aparecem no alto da copa.",
      inverno: "continua com as pinhas, verde mesmo no frio.",
      primavera: "volta à copa limpa, sem pinhas.",
    },
    ano: "Sempre verde. As pinhas chegam no outono e ficam até o fim do inverno.",
  },
  {
    slug: "ipe-amarelo", nome: "Ipê-amarelo", cientifico: "Handroanthus albus", escala: 0.9, arte: false,
    variantes: { inverno: "florido" },
    estacoes: { verao: "copa verde.", outono: "copa verde.", inverno: "florido, sem folhas.", primavera: "copa verde." },
    ano: "Perde as folhas e floresce de amarelo no inverno.",
  },
  {
    slug: "jabuticabeira", nome: "Jabuticabeira", cientifico: "Plinia cauliflora", escala: 0.7, arte: false,
    variantes: { verao: "frutos", inverno: "flores", primavera: "frutos" },
    estacoes: { verao: "com frutos, safra menor.", outono: "copa verde.", inverno: "flores brancas no tronco.", primavera: "com frutos." },
    ano: "Flores brancas no tronco no inverno, frutos na primavera e no verão.",
  },
  {
    slug: "oliveira", nome: "Oliveira", cientifico: "Olea europaea", escala: 0.75, arte: false,
    variantes: { verao: "azeitonas" },
    estacoes: { verao: "com azeitonas.", outono: "copa prateada.", inverno: "copa prateada.", primavera: "copa prateada." },
    ano: "Folhas prateadas o ano todo; azeitonas no verão.",
  },
  {
    slug: "jequitiba-rosa", nome: "Jequitibá-rosa", cientifico: "Cariniana legalis", escala: 1.3, arte: false,
    variantes: {},
    estacoes: { verao: "copa larga e alta.", outono: "copa larga e alta.", inverno: "copa larga e alta.", primavera: "copa larga e alta." },
    ano: "A maior da floresta. Muda pouco ao longo do ano.",
  },
  {
    slug: "pau-brasil", nome: "Pau-brasil", cientifico: "Paubrasilia echinata", escala: 0.85, arte: false,
    variantes: { primavera: "florido" },
    estacoes: { verao: "copa verde.", outono: "copa verde.", inverno: "copa verde.", primavera: "florido de amarelo." },
    ano: "Floresce de amarelo na primavera.",
  },
];

export const ESPECIE_PADRAO = "araucaria";

export const especiePorSlug = (slug: string | null | undefined): Especie =>
  ESPECIES.find((e) => e.slug === slug) ?? ESPECIES[0];

/** Fator da fase na altura da árvore. */
export const FATOR_FASE: Record<FaseArvore, number> = { arvore: 1, muda: 0.45, broto: 0.21, semente: 0.12 };

/** Largura ÷ altura das imagens de cena (iguais para todas as espécies). */
export const PROPORCAO_FASE: Record<FaseArvore, number> = { arvore: 0.729, muda: 0.646, broto: 0.793, semente: 1.41 };

export const NOME_FASE: Record<FaseArvore, string> = { semente: "semente", broto: "broto", muda: "muda", arvore: "árvore" };

const BASE = import.meta.env.BASE_URL;

/**
 * Imagens a tentar, em ordem: a variante da estação, a fase base e, se a
 * espécie não tiver arte, a mesma fase da araucária. O app nunca quebra por
 * falta de imagem: a tela avança para a próxima da lista.
 */
export function imagensDaArvore(slug: string, fase: FaseArvore, estacao: Estacao, tipo: "cena" | "canteiro" = "cena"): string[] {
  const e = especiePorSlug(slug);
  const lista: string[] = [];
  const variante = fase === "arvore" ? e.variantes[estacao] : undefined;
  if (variante) lista.push(`${BASE}floresta/${e.slug}/arvore-${variante}-${tipo}.webp`);
  lista.push(`${BASE}floresta/${e.slug}/${fase}-${tipo}.webp`);
  if (e.slug !== ESPECIE_PADRAO) lista.push(`${BASE}floresta/${ESPECIE_PADRAO}/${fase}-${tipo}.webp`);
  // só tenta caminhos de espécies com arte, mais o substituto
  return e.arte ? lista : lista.slice(-1);
}
