// "Escritos por mim" (docs/novo-cerne-biblioteca.md, item 8): o livro que o Lucas escreve, com as
// páginas do diário marcadas (paginas.no_livro), e o volume da temporada, montado na hora com o que
// já existe, sem gravar nada. Regras puras: a tela mede as folhas e entrega a medida (cabe).
import type { Dia, ResultadoRodada, Temporada } from "./index";
import { faseDaArvore } from "./rodada";

export const TITULO_LIVRO_PADRAO = "O livro que estou escrevendo";
export const TITULO_LIVRO_MAX = 80;
export const SEM_PAGINA = "Escolha uma página do diário para começar o livro.";

/** Nome do livro: o que ele escreveu (até 80 letras) ou o padrão. */
export const tituloDoLivro = (t: string | null | undefined) => (t ?? "").trim() || TITULO_LIVRO_PADRAO;
/** O que gravar em preferencias.livro_titulo: vazio ou igual ao padrão volta a null. */
export function gravarTitulo(t: string): string | null {
  const limpo = t.replace(/\s+/g, " ").trim().slice(0, TITULO_LIVRO_MAX);
  return !limpo || limpo === TITULO_LIVRO_PADRAO ? null : limpo;
}

export interface PaginaDiario { id: string; data: Dia; texto: string; palavras: number; no_livro?: boolean | null }

/** As páginas do livro: marcadas e com texto, por data. */
export const paginasDoLivro = <P extends PaginaDiario>(paginas: readonly P[]) =>
  paginas.filter((p) => p.no_livro && p.texto.trim()).sort((a, b) => a.data.localeCompare(b.data));

// ---------- folhas ----------

/** Um trecho de uma folha: rótulo opcional (data curta) e texto; "nota" é a linha de fonte, em itálico. */
export interface Entrada { rotulo?: string; texto: string; nota?: boolean }
/** Uma parte do livro antes de virar folhas: título (data ou seção) e os trechos. */
export interface Secao { tipo: "diario" | "impresso"; titulo?: string; entradas: Entrada[]; chave: string }
/** Uma folha pronta: o título só na primeira folha da seção; "segue" quando vem de uma folha anterior. */
export interface Folha { tipo: Secao["tipo"]; titulo?: string; entradas: Entrada[]; segue: boolean; chave: string }

const palavras = (t: string) => t.match(/\s*\S+/g) ?? [];

/**
 * Quebra as seções em folhas sem cortar texto: o que não cabe segue na folha seguinte, sempre entre
 * palavras. `cabe` é a medida da tela (no teste, uma conta de letras). Uma palavra maior que a folha
 * vai sozinha (a folha quebra a palavra ao meio, sem esconder nada).
 */
export function emFolhas(secoes: readonly Secao[], cabe: (f: Folha) => boolean): Folha[] {
  const folhas: Folha[] = [];
  for (const s of secoes) {
    let atual: Folha = { tipo: s.tipo, titulo: s.titulo, entradas: [], segue: false, chave: `${s.chave}:0` };
    const fechar = () => {
      folhas.push(atual);
      atual = { tipo: s.tipo, entradas: [], segue: true, chave: `${s.chave}:${folhas.length}` };
    };
    if (!s.entradas.length) { folhas.push(atual); continue; }
    const fila = s.entradas.map((e) => ({ ...e }));
    while (fila.length) {
      const e = fila[0];
      const inteira = { ...atual, entradas: [...atual.entradas, e] };
      if (cabe(inteira)) { atual = inteira; fila.shift(); continue; }
      // no volume, um trecho curto passa inteiro para a folha seguinte; o diário enche a folha até o fim
      if (s.tipo === "impresso" && atual.entradas.length && cabe({ tipo: s.tipo, entradas: [e], segue: true, chave: atual.chave })) { fechar(); continue; }
      // não coube inteira: o maior começo que cabe, entre palavras
      const ps = palavras(e.texto);
      let lo = 0, hi = ps.length - 1;
      while (lo < hi) {
        const m = Math.ceil((lo + hi) / 2);
        if (cabe({ ...atual, entradas: [...atual.entradas, { ...e, texto: ps.slice(0, m).join("") }] })) lo = m; else hi = m - 1;
      }
      if (lo === 0 && atual.entradas.length) { fechar(); continue; }
      const n = Math.max(1, lo);
      atual = { ...atual, entradas: [...atual.entradas, { ...e, texto: ps.slice(0, n).join("") }] };
      const resto = ps.slice(n).join("").replace(/^[ \t]*\n?/, "");
      if (resto.trim()) fila[0] = { texto: resto, nota: e.nota }; else fila.shift();
      fechar();
    }
    if (atual.entradas.length) folhas.push(atual);
  }
  return folhas;
}

// ---------- o livro dele ----------

export const secoesDoLivro = (paginas: readonly PaginaDiario[], dataDaFolha: (d: Dia) => string): Secao[] =>
  paginasDoLivro(paginas).map((p) => ({ tipo: "diario", titulo: dataDaFolha(p.data), entradas: [{ texto: p.texto.replace(/\s+$/, "") }], chave: p.id }));

// ---------- volume da temporada ----------

const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MES_LONGO = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const fmt = (n: number) => n.toLocaleString("pt-BR");

/** "jan a mai 2027" (ou "nov 2026 a mar 2027"). */
export function periodoDaTemporada(t: Pick<Temporada, "inicio" | "fim">) {
  const [ai, mi] = t.inicio.split("-").map(Number), [af, mf] = t.fim.split("-").map(Number);
  return ai === af ? `${MES[mi - 1]} a ${MES[mf - 1]} ${af}` : `${MES[mi - 1]} ${ai} a ${MES[mf - 1]} ${af}`;
}

/** A primeira frase da página: até o primeiro ponto, ou a primeira linha. Nunca corta no meio. */
export function primeiraFrase(texto: string) {
  const linha = texto.trim().split(/\n/)[0].trim();
  const m = linha.match(/^.*?[.!?…]+(?=\s|$)/);
  return (m ? m[0] : linha).trim();
}

export interface DadosDoVolume {
  temporada: Temporada;
  hoje: Dia;
  modoJogo: boolean;
  resultados: readonly ResultadoRodada[];
  vencidas: number;
  paginas: readonly PaginaDiario[];
  livros: readonly { status: string; terminado_em?: string | null }[];
  rituais: readonly { tipo: string; chave: string; notas?: unknown }[];
  dataCurta: (d: Dia) => string;
}

export interface Numero { valor: string; rotulo: string }
export interface Volume {
  titulo: string;
  periodo: string;
  emConstrucao: boolean;
  numeros: Numero[];
  secoes: Secao[];
}

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** O volume da temporada, montado na hora. Com o modo jogo desligado, saem rodadas e árvores. */
export function volumeDaTemporada(d: DadosDoVolume): Volume {
  const { temporada: t } = d;
  const ate = d.hoje < t.fim ? d.hoje : t.fim;
  const naTemporada = (dia: string) => dia >= t.inicio && dia <= ate;
  const escritas = d.paginas.filter((p) => naTemporada(p.data) && (p.palavras > 0 || p.texto.trim())).sort((a, b) => a.data.localeCompare(b.data));
  const comecadas = d.resultados.filter((r) => r.status !== "futura").length;
  const numeros: Numero[] = [
    ...(d.modoJogo ? [{ valor: fmt(d.vencidas), rotulo: `${d.vencidas === 1 ? "rodada vencida" : "rodadas vencidas"}, de ${comecadas}` }] : []),
    { valor: fmt(escritas.length), rotulo: escritas.length === 1 ? "página escrita" : "páginas escritas" },
    { valor: fmt(escritas.reduce((s, p) => s + (p.palavras || 0), 0)), rotulo: "palavras" },
    ...(() => { const n = d.livros.filter((l) => l.status === "lido" && l.terminado_em && naTemporada(l.terminado_em.slice(0, 10))).length; return [{ valor: fmt(n), rotulo: n === 1 ? "livro lido" : "livros lidos" }]; })(),
    // cada rodada vencida dá uma árvore adulta (a fase da árvore sai da rodada, com ou sem espécie escolhida)
    ...(d.modoJogo ? (() => { const n = d.resultados.filter((r) => r.status !== "futura" && r.domingo <= ate && faseDaArvore(r) === "arvore").length; return [{ valor: fmt(n), rotulo: n === 1 ? "árvore adulta" : "árvores adultas" }]; })() : []),
  ];

  // respostas do fim de rodada (chave = domingo) e da Revisão do mês (chave = 1º dia do mês, "aaaa-mm-01")
  const rodadaDe = (dom: string) => d.resultados.find((r) => r.domingo === dom)?.rodada;
  const doMes = (m: string) => m >= t.inicio.slice(0, 7) && m <= ate.slice(0, 7);
  const respostas = (campoRodada: string, campoMes: string): Entrada[] => {
    const lista: Array<{ quando: string; rotulo: string; texto: string }> = [];
    for (const r of d.rituais) {
      const n = (r.notas ?? {}) as Record<string, unknown>;
      if (r.tipo === "rodada" && naTemporada(r.chave) && texto(n[campoRodada])) {
        const num = rodadaDe(r.chave);
        lista.push({ quando: r.chave, rotulo: num ? `Rodada ${num}.` : `${d.dataCurta(r.chave)}.`, texto: texto(n[campoRodada]) });
      }
      if (r.tipo === "mes" && doMes(r.chave.slice(0, 7)) && texto(n[campoMes]))
        lista.push({ quando: `${r.chave.slice(0, 7)}-99`, rotulo: `${MES_LONGO[Number(r.chave.slice(5, 7)) - 1]}.`, texto: texto(n[campoMes]) });
    }
    return lista.sort((a, b) => a.quando.localeCompare(b.quando)).map(({ rotulo, texto: x }) => ({ rotulo, texto: x }));
  };
  const FONTE = "Das suas respostas no fim de cada rodada e na Revisão do mês.";
  const bloco = (titulo: string, chave: string, itens: Entrada[], vazio: string): Secao =>
    ({ tipo: "impresso", titulo, chave, entradas: itens.length ? [...itens, { texto: FONTE, nota: true }] : [{ texto: vazio, nota: true }] });
  const frases = escritas.map((p) => ({ rotulo: `${d.dataCurta(p.data)}.`, texto: primeiraFrase(p.texto) })).filter((e) => e.texto);

  return {
    titulo: `Temporada ${t.numero}`,
    periodo: periodoDaTemporada(t),
    emConstrucao: d.hoje <= t.fim,
    numeros,
    secoes: [
      bloco("O que funcionou", "funcionou", respostas("funcionou", "deu_certo"), "Ainda sem respostas. Elas vêm do fim de cada rodada e da Revisão do mês."),
      bloco("O que travou", "travou", respostas("travou", "travou"), "Ainda sem respostas. Elas vêm do fim de cada rodada e da Revisão do mês."),
      { tipo: "impresso", titulo: "O que você escreveu", chave: "frases",
        entradas: frases.length ? [...frases, { texto: "A primeira frase de cada página.", nota: true }] : [{ texto: "As páginas do diário desta temporada aparecem aqui.", nota: true }] },
    ],
  };
}

/** "5 jan", para a primeira frase e as respostas no volume da temporada. */
export const diaEMes = (dia: Dia) => `${Number(dia.slice(8, 10))} ${MES[Number(dia.slice(5, 7)) - 1]}`;
/** Data no alto da folha, como na máquina: "12 jan 2027". */
export const dataNaFolha = (dia: Dia) => { const [a, m, d] = dia.split("-"); return `${Number(d)} ${MES[Number(m) - 1]} ${a}`; };
