// Contas da máquina de escrever, sem React: linha visual, sino, tempo escrevendo e medidas.

export interface Efeitos {
  som: boolean;
  sino: boolean;
  batida: boolean;
  cursor: boolean;
  textura: boolean;
  telaCheia: boolean;
}

export const EFEITOS_PADRAO: Efeitos = { som: true, sino: true, batida: true, cursor: true, textura: true, telaCheia: true };

export const efeitosDe = (v: unknown): Efeitos => ({ ...EFEITOS_PADRAO, ...((v && typeof v === "object" ? v : {}) as Partial<Efeitos>) });

export const META_PADRAO = 300;
/** Intervalo máximo entre duas teclas que ainda conta como "escrevendo". */
export const PAUSA_MAX_MS = 60_000;
/** O sino toca quando faltam cerca de 5 caracteres para o fim da linha visível. */
export const SINO_ANTES = 5;

export const contarPalavras = (texto: string) => {
  const t = texto.trim();
  return t ? t.split(/\s+/).length : 0;
};

/**
 * Linha e coluna visuais do cursor dentro de um parágrafo, com quebra por palavra
 * como a do navegador (pre-wrap + quebra de palavra longa). `cols` = caracteres por linha.
 */
export function posicaoVisual(paragrafoAteCursor: string, cols: number): { linha: number; col: number } {
  if (cols < 1) return { linha: 0, col: paragrafoAteCursor.length };
  let linha = 0;
  let col = 0;
  for (const parte of paragrafoAteCursor.match(/\s+|\S+/g) ?? []) {
    if (/^\s/.test(parte)) {
      col += parte.length; // espaços ficam pendurados no fim da linha
      continue;
    }
    let w = parte.length;
    if (col > 0 && col + w > cols) { linha++; col = 0; }
    while (w > cols) { w -= cols; linha++; }
    col += w;
  }
  return { linha, col };
}

/** O sino toca ao cruzar a marca de "faltam 5" na linha visual em que o cursor está. */
export function deveTocarSino(antes: { linha: number; col: number } | null, depois: { linha: number; col: number }, cols: number) {
  const marca = Math.max(1, cols - SINO_ANTES);
  if (depois.col < marca || depois.col > cols) return false;
  if (!antes || antes.linha !== depois.linha) return depois.col === marca;
  return antes.col < marca;
}

/** Soma o intervalo desde a última tecla, se for de até 60 s. */
export function somarTempo(totalMs: number, ultimaTecla: number | null, agora: number) {
  if (ultimaTecla === null) return totalMs;
  const d = agora - ultimaTecla;
  return d > 0 && d <= PAUSA_MAX_MS ? totalMs + d : totalMs;
}

/** O que foi inserido entre dois textos (para a batida só das letras novas). */
export function insercao(antes: string, depois: string): { inicio: number; texto: string } | null {
  let a = 0;
  const max = Math.min(antes.length, depois.length);
  while (a < max && antes[a] === depois[a]) a++;
  let b = 0;
  while (b < max - a && antes[antes.length - 1 - b] === depois[depois.length - 1 - b]) b++;
  const texto = depois.slice(a, depois.length - b);
  return texto && antes.length - a - b === 0 ? { inicio: a, texto } : null;
}

/** Linhas do fechamento: o que tem conteúdo além do começo já escrito. */
export const COMECO_FECHAMENTO = ["Funcionou: ", "Travou: ", "Amanhã começo por "];
export const textoFechamentoInicial = () => COMECO_FECHAMENTO.join("\n");
export function linhasDoFechamento(texto: string) {
  return texto.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim() && !COMECO_FECHAMENTO.some((c) => c.trim() === l.trim()));
}
