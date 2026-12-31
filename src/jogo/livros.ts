// Biblioteca do Novo Cerne (docs/novo-cerne-biblioteca.md): o modelo de cada livro, a espessura,
// a divisão entre estante e mesa e o que muda ao começar, ler e terminar. Sem XP e sem ouro.
import type { Dia } from "./tipos";

export type StatusLivro = "quero" | "lendo" | "lido";
export interface Livro {
  id: string;
  titulo: string;
  autor: string;
  paginas: number | null;
  pagina_atual: number;
  status: StatusLivro;
  modelo: ModeloLivro;
  comecado_em: Dia | null;
  terminado_em: Dia | null;
  criado_em?: string;
  atualizado_em?: string;
}

/**
 * Os 12 modelos das imagens em public/biblioteca: onde o título começa e termina na lombada
 * (fração da altura, de cima e de baixo), a cor do título na lombada, a cor da capa e a do texto da capa.
 */
export const MODELOS = {
  vinho: { ini: 0.228, fim: 0.302, titulo: "#F2DDA0", capa: "#652327", textoCapa: "#F2DDA0" },
  marinho: { ini: 0.066, fim: 0.069, titulo: "#F2DDA0", capa: "#2b374a", textoCapa: "#F2DDA0" },
  conhaque: { ini: 0.227, fim: 0.294, titulo: "#FFF1CC", capa: "#74391d", textoCapa: "#FFF1CC" },
  musgo: { ini: 0.045, fim: 0.052, titulo: "#F2DDA0", capa: "#494d32", textoCapa: "#F2DDA0" },
  areia: { ini: 0.081, fim: 0.082, titulo: "#24120A", capa: "#bb9f80", textoCapa: "#24120A" },
  preto: { ini: 0.417, fim: 0.034, titulo: "#F2DDA0", capa: "#1f1f1f", textoCapa: "#F2DDA0" },
  terracota: { ini: 0.224, fim: 0.287, titulo: "#FFF1CC", capa: "#7f3720", textoCapa: "#FFF1CC" },
  petroleo: { ini: 0.066, fim: 0.069, titulo: "#FFF1CC", capa: "#2f575b", textoCapa: "#FFF1CC" },
  grafite: { ini: 0.045, fim: 0.052, titulo: "#F2DDA0", capa: "#454545", textoCapa: "#F2DDA0" },
  ocre: { ini: 0.257, fim: 0.313, titulo: "#F2DDA0", capa: "#7d4c1c", textoCapa: "#F2DDA0" },
  ameixa: { ini: 0.053, fim: 0.053, titulo: "#F2DDA0", capa: "#362329", textoCapa: "#F2DDA0" },
  marmore: { ini: 0.229, fim: 0.265, titulo: "#F2DDA0", capa: "#4f3225", textoCapa: "#F2DDA0" },
} as const;
export type ModeloLivro = keyof typeof MODELOS;
export const NOMES_MODELOS = Object.keys(MODELOS) as ModeloLivro[];

export const PAGINAS_SEM_NUMERO = 240;
export const PAGINAS_MAX = 20000;
export const TITULO_MAX = 200;

/** Hash estável do texto: o mesmo título dá sempre o mesmo giro e o mesmo desempate. */
export function hashTexto(s: string) {
  let x = 7;
  for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return x;
}

/** Lombada lisa: o título ocupa quase a altura toda (sem faixas de enfeite). */
export const lombadaLisa = (m: ModeloLivro) => MODELOS[m].ini + MODELOS[m].fim < 0.2;
/** Largura aproximada do título em EB Garamond 600 a 15 px. */
export const larguraDoTitulo = (t: string) => t.length * 7.3;
const ALTURA_BASE = 142;

/** O título cabe numa linha na lombada deste modelo (altura de referência). */
export const cabeNaLombada = (titulo: string, m: ModeloLivro) => (1 - MODELOS[m].ini - MODELOS[m].fim) * ALTURA_BASE >= larguraDoTitulo(titulo);

/**
 * Modelo de um livro novo: entre os modelos em que o título cabe na lombada, o menos usado,
 * evitando os 3 últimos escolhidos; empate, pelo hash do título. Título longo só vai para lombada lisa.
 * `existentes` vem na ordem em que os livros entraram (o mais antigo primeiro).
 */
export function escolherModelo(titulo: string, existentes: readonly ModeloLivro[]): ModeloLivro {
  let opcoes = NOMES_MODELOS.filter((m) => cabeNaLombada(titulo, m));
  if (!opcoes.length) opcoes = NOMES_MODELOS.filter(lombadaLisa);
  const uso = (m: ModeloLivro) => existentes.filter((x) => x === m).length;
  const ultimos = existentes.slice(-3);
  const nota = (m: ModeloLivro) => [ultimos.includes(m) ? 1 : 0, uso(m), hashTexto(titulo + m) % 1000];
  return [...opcoes].sort((a, b) => {
    const x = nota(a), y = nota(b);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  })[0];
}

/** Largura (espessura) e altura da lombada em px. Sem número de páginas, conta como 240. */
export function medidaDaLombada(titulo: string, paginas: number | null) {
  const n = larguraDoTitulo(titulo);
  const w = Math.round(Math.min(56, Math.max(n > 122 ? 40 : 26, 22 + (paginas || PAGINAS_SEM_NUMERO) / 22)));
  const a = (n > 200 ? 160 : 142) + (hashTexto(titulo) % (n > 200 ? 10 : 28));
  return { w, a };
}

/** Como o título fica na lombada: em duas linhas (só nas lisas) e se o sobrenome do autor cabe embaixo. */
export function textoDaLombada(titulo: string, autor: string, m: ModeloLivro, altura: number) {
  const z = altura * (1 - MODELOS[m].ini - MODELOS[m].fim);
  const n = larguraDoTitulo(titulo);
  const duasLinhas = n > z - 8;
  const sobrenome = autor.trim().split(/\s+/).pop() ?? "";
  const comAutor = lombadaLisa(m) && !duasLinhas && !!sobrenome && n + sobrenome.length * 6.2 + 18 < z;
  return { duasLinhas, sobrenome: comAutor ? sobrenome : null };
}

/** Sem acento e sem maiúscula, para comparar títulos e autores. */
export const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export const mesmoLivro = (a: { titulo: string; autor: string }, b: { titulo: string; autor: string }) =>
  semAcento(a.titulo) === semAcento(b.titulo) && semAcento(a.autor) === semAcento(b.autor);

/** "Moby Dick, Herman Melville": o que vem depois da primeira vírgula vira o autor. */
export function lerDigitado(texto: string) {
  const i = texto.indexOf(",");
  const titulo = (i < 0 ? texto : texto.slice(0, i)).trim().slice(0, TITULO_MAX);
  const autor = (i < 0 ? "" : texto.slice(i + 1)).trim().slice(0, TITULO_MAX);
  return { titulo, autor };
}

/** Número de páginas digitado: só algarismos, de 1 a 20.000; vazio ou fora disso, sem número. */
export function lerPaginas(texto: string): number | null {
  const d = texto.replace(/\D/g, "");
  if (!d) return null;
  const n = Number(d);
  return n >= 1 && n <= PAGINAS_MAX ? n : null;
}

// ---------- estante e mesa ----------

export const POR_PILHA = 6;

/** Ordem da estante: "Quero ler" do mais novo; "Lidos" do terminado mais recente. */
export function ordenarBiblioteca<L extends Livro>(livros: readonly L[]) {
  const quero = livros.filter((l) => l.status === "quero").sort((a, b) => (b.criado_em ?? "").localeCompare(a.criado_em ?? "") || a.id.localeCompare(b.id));
  const lidos = livros.filter((l) => l.status === "lido").sort((a, b) => (b.terminado_em ?? "").localeCompare(a.terminado_em ?? "") || (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? "") || a.id.localeCompare(b.id));
  const lendo = livros.find((l) => l.status === "lendo") ?? null;
  return { quero, lidos, lendo };
}

/** Enche até `max` prateleiras de largura útil `largura`; devolve as fileiras e o que sobrou. */
export function encherPrateleiras<L extends Livro>(livros: readonly L[], largura: number, max: number) {
  const fileiras: L[][] = [];
  let w = 0, i = 0;
  for (; i < livros.length; i++) {
    const m = medidaDaLombada(livros[i].titulo, livros[i].paginas).w + 1;
    if (!fileiras.length || w + m > largura) {
      if (fileiras.length === max) break;
      fileiras.push([]);
      w = 0;
    }
    fileiras[fileiras.length - 1].push(livros[i]);
    w += m;
  }
  return { fileiras, sobra: livros.slice(i) };
}

/** Pilhas na mesa: até 6 livros cada; 2 no celular e até 5 no computador. O resto fica guardado. */
export function montarPilhas<L extends Livro>(sobra: readonly L[], computador: boolean) {
  if (!sobra.length) return { pilhas: [] as L[][], guardados: 0 };
  const n = Math.min(computador ? 5 : 2, Math.ceil(sobra.length / POR_PILHA));
  const leva = sobra.slice(0, n * POR_PILHA);
  const pilhas = Array.from({ length: n }, (_, p) => leva.filter((_, k) => k % n === p));
  return { pilhas, guardados: sobra.length - leva.length };
}

/** Giro do livro na pilha, em graus: sai do título, então a pilha não muda sozinha. */
export const giroNaPilha = (titulo: string) => -27 + (hashTexto(titulo + "g") % 19) - 9;

// ---------- leitura ----------

/** Título do alto da Biblioteca: singular só com um livro. */
export const tituloLidos = (n: number, ano: number) => `${n === 1 ? "livro lido" : "livros lidos"} em ${ano}`;

export const lidosNoAno = (livros: readonly Livro[], ano: number) => livros.filter((l) => l.status === "lido" && l.terminado_em?.startsWith(`${ano}-`)).length;

/** Começar um livro: o que estava em leitura volta para "Quero ler" guardando a página. */
export function comecarLivro(livros: readonly Livro[], id: string, hoje: Dia): Partial<Livro>[] {
  const mudancas: Partial<Livro>[] = [];
  for (const l of livros) if (l.status === "lendo" && l.id !== id) mudancas.push({ id: l.id, status: "quero" });
  const alvo = livros.find((l) => l.id === id);
  if (alvo) mudancas.push({ id, status: "lendo", terminado_em: null, comecado_em: alvo.comecado_em ?? hoje });
  return mudancas;
}

/** Página nova: nunca passa da última (nem de 20.000), nunca fica abaixo de zero. */
export function paginaValida(livro: Pick<Livro, "paginas">, pagina: number) {
  return Math.max(0, Math.min(livro.paginas ?? PAGINAS_MAX, Math.round(pagina)));
}

export const somarPaginas = (livro: Pick<Livro, "paginas" | "pagina_atual">, n: number) => paginaValida(livro, livro.pagina_atual + n);

/** Terminar: grava hoje, vai para "Lidos" e, com número de páginas, fica na última. */
export function terminarLivro(livro: Livro, hoje: Dia): Partial<Livro> {
  return { id: livro.id, status: "lido", terminado_em: hoje, pagina_atual: livro.paginas ?? livro.pagina_atual };
}

/** Quanto falta, ou null sem número de páginas. */
export const faltam = (livro: Pick<Livro, "paginas" | "pagina_atual">) => (livro.paginas == null ? null : Math.max(0, livro.paginas - livro.pagina_atual));

/** Chave da conquista "Terminou <título>": uma por livro. */
export const chaveConquistaLivro = (id: string) => `livro-${id}`;

// ---------- o hábito Leitura avança o livro (Etapa 4b) ----------

/** Quanto cada livro andou no dia, guardado no próprio registro: rotinas_registro.detalhe.livros. */
export type LeituraDoDia = Record<string, number>;

export function lerLeituraDoDia(detalhe: unknown): LeituraDoDia {
  const l = (detalhe as { livros?: unknown } | null | undefined)?.livros;
  if (!l || typeof l !== "object") return {};
  const saida: LeituraDoDia = {};
  for (const [id, n] of Object.entries(l as Record<string, unknown>)) if (typeof n === "number" && n > 0) saida[id] = Math.round(n);
  return saida;
}

export const totalLido = (l: LeituraDoDia) => Object.values(l).reduce((s, n) => s + n, 0);

/**
 * A quantidade do hábito vai de `antes` para `depois`. O livro em leitura recebe a diferença (até a última
 * página); quando a quantidade cai, as páginas voltam aos livros que as receberam, do último para o primeiro,
 * mesmo que já não estejam em leitura. Nunca conta duas vezes: o livro só guarda o que o registro diz.
 */
export function moverLeitura(antes: number, depois: number, leitura: LeituraDoDia, livros: readonly Livro[]) {
  const nova: LeituraDoDia = { ...leitura };
  const paginas = new Map<string, number>();
  const pagina = (l: Livro) => paginas.get(l.id) ?? l.pagina_atual;
  let chegouAoFim: Livro | null = null;
  if (depois > antes) {
    const lendo = livros.find((l) => l.status === "lendo");
    if (lendo) {
      const cabe = lendo.paginas == null ? Infinity : Math.max(0, lendo.paginas - pagina(lendo));
      const anda = Math.min(depois - antes, cabe);
      if (anda > 0) {
        const ja = nova[lendo.id] ?? 0;
        delete nova[lendo.id]; // vai para o fim: é o último a devolver
        nova[lendo.id] = ja + anda;
        paginas.set(lendo.id, pagina(lendo) + anda);
        if (lendo.paginas != null && pagina(lendo) === lendo.paginas) chegouAoFim = lendo;
      }
    }
  }
  let sobra = totalLido(nova) - Math.max(0, depois);
  for (const id of Object.keys(nova).reverse()) {
    if (sobra <= 0) break;
    const tira = Math.min(sobra, nova[id]);
    nova[id] -= tira;
    sobra -= tira;
    if (!nova[id]) delete nova[id];
    const l = livros.find((x) => x.id === id);
    if (l) paginas.set(id, Math.max(0, pagina(l) - tira)); // livro tirado da biblioteca: as páginas só saem do registro
  }
  return { leitura: nova, mudancas: [...paginas].map(([id, pagina_atual]) => ({ id, pagina_atual })), chegouAoFim };
}

/** O hábito que anda com o livro: a rotina ativa contada em páginas. */
export const rotinaDeLeitura = <R extends { ativa: boolean; unidade?: string | null }>(rotinas: readonly R[]) =>
  rotinas.find((r) => r.ativa && r.unidade === "paginas") ?? null;
