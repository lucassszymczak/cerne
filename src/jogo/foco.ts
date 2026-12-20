// Bloco de foco: o tempo sai do horário de término gravado, não de um contador.

export const DURACOES = [45, 90] as const;
export type Duracao = (typeof DURACOES)[number];

export interface BlocoAberto {
  inicio: string;
  termino_previsto: string;
  duracao: number;
  concluido: boolean;
  minutos_validos?: number | null;
}

/** Bloco ainda sem resultado gravado. */
export const blocoEmAberto = (b: BlocoAberto) => !b.concluido && b.minutos_validos == null;

/** Quanto falta, em ms (nunca negativo). Pausado: o que faltava na pausa. */
export function restanteMs(b: BlocoAberto, agora: Date, pausadoRestante?: number | null) {
  if (pausadoRestante != null) return Math.max(0, pausadoRestante);
  return Math.max(0, Date.parse(b.termino_previsto) - agora.getTime());
}

/** Minutos inteiros focados, de 0 à duração. */
export function minutosFocados(duracao: number, restante: number) {
  const feitos = duracao * 60_000 - restante;
  return Math.max(0, Math.min(duracao, Math.floor(feitos / 60_000)));
}

/** "37:46" */
export function relogio(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Ângulo do timer de cozinha: 4 graus por minuto, 0 no topo. */
export const anguloDoTempo = (minutos: number) => Math.max(0, Math.min(90, minutos)) * 4;

/** O botão girado encaixa só em 45 ou 90. */
export const encaixar = (minutos: number): Duracao => (minutos < 67.5 ? 45 : 90);

