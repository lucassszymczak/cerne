// Regras da máquina sem tela nem som: os dados da foto, o tempo do gancho, que ganchos cada
// letra usa, o sorteio das gravações e o sino pela posição real do cursor. Testadas à parte.
import M from "../../../design/novo-cerne/maquina/maquina.json";

type P = [number, number];
/** Os 38 ganchos, na ordem do leque: eixo, saída, cabeça e ponta, em pixels da foto (1152 × 864). */
export const GANCHOS = M.ganchos.medidas as unknown as [P, P, P, P][];
export const ORDEM = M.ganchos.ordem;
/** Centro de cada tecla na foto. */
export const TECLAS = M.teclas as unknown as Record<string, P>;
export const BATIDA = M.batida as P;
export const FOTO = M.foto as P;
export const TEMPO = { sobe: M.tempos_ms.sobe, fica: M.tempos_ms.fica, desce: M.tempos_ms.desce, acento: M.tempos_ms.entre_acento_e_letra };
/** Cortes do som: [início, duração, batida] em segundos, por tipo. */
export const CORTES = M.som.tipos as Record<"tecla" | "espaco" | "apagar" | "retorno" | "sino" | "papel", [number, number, number][]>;
/** Volta do carro: [quando começa a correr, quanto dura], por gravação do retorno. */
export const CARRO_S = M.som.carro_s as P[];
/** A batida está a 50 ms do começo do corte da letra. */
export const BATIDA_DO_SOM_S = CORTES.tecla[0][2];

/** Teclas sem gancho próprio usam o de uma vizinha (como no modelo). */
const ALIAS: Record<string, string> = { "1": "l", "0": "o", "~": "´", "-": "6", "=": "´", "[": "p", "/": "´", "?": ",", ":": ".", ";": ",", "!": ".",
  '"': "2", "“": "2", "”": "2", "—": "6", "–": "6", "(": "9", ")": "9" };
/** Marcas que a letra acentuada leva antes. */
const MARCA: Record<string, string> = { "\u0301": "´", "\u0300": "´", "\u0303": "~", "\u0302": "~" };

/** Ângulo do gancho (0 no descanso, π/2 na batida, −1 quando já voltou), t em ms desde o toque. */
export function anguloDoGancho(t: number) {
  const { sobe, fica, desce } = TEMPO;
  if (t < 0) return 0;
  if (t < sobe) return Math.pow(t / sobe, 1.7) * Math.PI / 2;
  if (t < sobe + fica) return Math.PI / 2;
  if (t < sobe + fica + desce) return (1 - Math.pow((t - sobe - fica) / desce, 0.8)) * Math.PI / 2;
  return -1;
}

export interface Batida {
  /** Teclas apertadas, na ordem (a marca do acento vem antes da letra). */
  teclas: string[];
  /** Índice no leque de cada tecla (−1 quando não tem gancho, como o espaço). */
  ganchos: number[];
  maiuscula: boolean;
  acento: boolean;
  /** Quando a letra aparece no papel, em ms desde o toque: na batida do último gancho. */
  esperaMs: number;
}

/** Que ganchos uma letra usa. Ç tem gancho próprio; letra com acento usa dois, com 46 ms entre eles. */
export function batidaDe(ch: string): Batida {
  const cedilha = /ç/i.test(ch);
  const d = ch.normalize("NFD").toLowerCase();
  const maiuscula = ch !== ch.toLowerCase();
  const marca = cedilha ? undefined : MARCA[d[1]];
  const teclas = [...(marca ? [marca] : []), cedilha ? "ç" : d[0]];
  const ganchos = teclas.map((c) => ORDEM.indexOf(ALIAS[c] ?? c));
  return { teclas, ganchos, maiuscula, acento: !!marca, esperaMs: TEMPO.sobe + (marca ? TEMPO.acento : 0) };
}

/** Sorteia uma de n gravações sem repetir a anterior. */
export function sortearSemRepetir(n: number, anterior: number | undefined, rnd: () => number = Math.random) {
  let v = Math.floor(rnd() * n) % n;
  if (n > 1 && v === anterior) v = (v + 1) % n;
  return v;
}

/** Faltam cerca de 5 letras para o fim da linha: o sino toca. */
export const SINO_FALTANDO = 5;
/**
 * O sino toca ao cruzar a marca de "faltam 5", medida pela posição real do cursor (a Special Elite
 * não tem largura fixa). x: posição do cursor desde a margem; larg: largura útil da linha;
 * letra: largura média de uma letra (0,6 da fonte). Só na mesma linha.
 */
export function deveTocarSino(antes: { linha: number; x: number }, depois: { linha: number; x: number }, larg: number, letra: number) {
  if (depois.linha !== antes.linha || letra <= 0) return false;
  const falta = (larg - depois.x) / letra, faltava = (larg - antes.x) / letra;
  return falta <= SINO_FALTANDO && faltava > SINO_FALTANDO;
}

/** O sino começa 90 ms depois do som da letra: tocando junto, a batida o encobre. */
export const SINO_DEPOIS_S = 0.09;

/** O que mudou entre dois textos: o que entrou (e onde termina), ou o que saiu. */
export function diferenca(antes: string, depois: string) {
  let a = 0;
  const max = Math.min(antes.length, depois.length);
  while (a < max && antes[a] === depois[a]) a++;
  let b = 0;
  while (b < max - a && antes[antes.length - 1 - b] === depois[depois.length - 1 - b]) b++;
  return { inicio: a, entrou: depois.slice(a, depois.length - b), saiu: antes.length - a - b };
}
