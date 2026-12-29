// Novo Cerne: os 10 fundos e as cenas do cartão grande (docs/novo-cerne-fundos.md).
// A cena é só a forma de mostrar a rodada: não muda XP, ouro, dia vencido nem a árvore.
import type { Tema } from "../floresta/cena";

export const FUNDOS = ["campos", "bruma", "cidade", "janela", "cachoeira", "lago", "mar", "estrada", "mesa", "sala"] as const;
export type Fundo = (typeof FUNDOS)[number];
export const ehFundo = (f: unknown): f is Fundo => FUNDOS.includes(f as Fundo);

export interface InfoFundo { nome: string; tema: Tema | null; linha: string; falta1: string; vencida: string; complemento: string }

export const INFO_FUNDO: Record<Fundo, InfoFundo> = {
  campos: { nome: "Campos de araucárias", tema: "brasa", linha: "araucária", falta1: "Vença hoje e a muda vira árvore.", vencida: "Virou árvore.", complemento: "Ela fica na sua floresta." },
  bruma: { nome: "Serra com bruma", tema: "ametista", linha: "trilha do refúgio", falta1: "Vença hoje e chegue ao refúgio.", vencida: "Chegou ao refúgio.", complemento: "A luz da casa está acesa." },
  cidade: { nome: "Cidade vista do alto", tema: "meianoite", linha: "a torre", falta1: "Vença hoje e acenda o último andar.", vencida: "Torre acesa.", complemento: "Os cinco andares estão acesos." },
  janela: { nome: "Janela com chuva", tema: "grafite", linha: "a chuva passando", falta1: "Vença hoje e o sol abre.", vencida: "O sol abriu.", complemento: "E a planta cresceu na janela." },
  cachoeira: { nome: "Mata e cachoeira", tema: "petroleo", linha: "travessia do rio", falta1: "Vença hoje e chegue à cachoeira.", vencida: "Chegou à cachoeira.", complemento: "As cinco pedras ficaram para trás." },
  lago: { nome: "Lago na serra", tema: null, linha: "rumo ao cume", falta1: "Vença hoje e chegue ao cume.", vencida: "Chegou ao cume.", complemento: "A bandeira está lá em cima." },
  mar: { nome: "Mar calmo", tema: null, linha: "rumo ao farol", falta1: "Vença hoje e chegue ao farol.", vencida: "O farol acendeu.", complemento: "Travessia completa." },
  estrada: { nome: "Estrada na serra", tema: null, linha: "5 km até a chegada", falta1: "Vença hoje e cruze a chegada.", vencida: "Cruzou a chegada.", complemento: "Cinco quilômetros, cinco dias." },
  mesa: { nome: "Mesa de trabalho", tema: null, linha: "o caderno da semana", falta1: "Vença hoje e feche a página.", vencida: "Página fechada.", complemento: "Cinco vistos à caneta." },
  sala: { nome: "Sala no alto do prédio", tema: null, linha: "as luzes da sala", falta1: "Vença hoje e acenda a última luz.", vencida: "Sala acesa.", complemento: "As cinco luzes estão acesas." },
};

/** Como a cena é desenhada (vem do cena.json de cada fundo). */
export const MODO_PADRAO: Record<Fundo, "arvore" | "trilha" | "revela"> = {
  campos: "arvore", lago: "trilha", bruma: "trilha", mar: "trilha", cachoeira: "trilha", estrada: "trilha", mesa: "trilha",
  cidade: "revela", janela: "revela", sala: "revela",
};

export const fundoDoTema = (t: Tema): Fundo => (FUNDOS.find((f) => INFO_FUNDO[f].tema === t) ?? "campos");

/**
 * O fundo que vale: o escolhido à mão, senão o do tema. Sem arte, cai nos campos
 * (com a cor do tema), para a tela nunca ficar sem imagem.
 */
export function fundoEmUso(tema: Tema, escolhido: string | null | undefined, temArte: (f: Fundo) => boolean): Fundo {
  const f = ehFundo(escolhido) ? escolhido : fundoDoTema(tema);
  return f === "campos" || temArte(f) ? f : "campos";
}

/**
 * Passo da cena (0 a 5). Semana normal: um passo por dia vencido. Semana leve (meta 3):
 * os dias 1, 2 e 3 mostram os passos 2, 3 e 5. Nunca volta dentro da rodada.
 */
export function passoDaCena(diasVencidos: number, meta: number): number {
  const d = Math.max(0, diasVencidos);
  if (meta === 3) return [0, 2, 3, 5][Math.min(3, d)];
  return Math.min(5, d);
}

export interface TextosCena { linha: string; titulo: string; frase: string }

/** Linha de cima, título e frase do cartão grande. */
export function textosDaCena(f: Fundo, r: { rodada: number; diasVencidos: number; meta: number; faltam: number; vencida: boolean }): TextosCena {
  const i = INFO_FUNDO[f], leve = r.meta === 3;
  const linha = `Rodada ${r.rodada} · ${leve && f === "estrada" ? "até a chegada" : i.linha}`;
  if (r.vencida) {
    const fala5 = /cinco/i.test(i.complemento);
    return { linha, titulo: i.vencida, frase: `Rodada vencida. ${leve && fala5 ? "Semana leve completa." : i.complemento}` };
  }
  const titulo = `${Math.min(r.diasVencidos, r.meta)} de ${r.meta} dias`;
  if (r.faltam === 1) return { linha, titulo, frase: `${i.falta1} Se não der, você fica onde está.` };
  return { linha, titulo, frase: `Faltam ${r.faltam} dias. Um dia que não der não apaga nada.` };
}

/** Descrição da imagem para o leitor de tela: "Trilha da montanha, 4 de 5 luzes acesas". */
const ALT: Record<Fundo, (n: number) => string> = {
  campos: () => "Campo de araucárias com a árvore da rodada",
  lago: (n) => `Trilha da montanha, ${n} de 5 luzes acesas`,
  bruma: (n) => `Crista até o refúgio, ${n} de 5 lanternas acesas`,
  mar: (n) => `Veleiro rumo ao farol, ${n} de 5 boias passadas`,
  cachoeira: (n) => `Travessia do rio, ${n} de 5 pedras acesas`,
  estrada: (n) => `Estrada até a chegada, ${n} de 5 quilômetros`,
  cidade: (n) => `Torre da cidade, ${n} de 5 andares acesos`,
  janela: (n) => `Janela com chuva, ${n} de 5 passos até o sol`,
  mesa: (n) => `Caderno da semana, ${n} de 5 vistos`,
  sala: (n) => `Sala no alto do prédio, ${n} de 5 luzes acesas`,
};
export const altDaCena = (f: Fundo, passo: number) => ALT[f](passo);
