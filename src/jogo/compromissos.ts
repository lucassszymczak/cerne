// Novo Cerne: regras puras da agenda nova (docs/novo-cerne.md, seção 9).
// Compromisso = missão com dia e hora; sem duração, aparece com 30 minutos.
import type { Dia } from "./tipos";

export const DURACAO_SEM_DADO = 30;
export const DURACAO_NOVO = 60;
export const DURACOES_COMPROMISSO = [30, 60, 90, 120] as const;
export const GRADE_INICIO = 6, GRADE_FIM = 22;

export const emMin = (hhmm: string) => { const [h, m] = hhmm.slice(0, 5).split(":").map(Number); return h * 60 + m; };
export const emHora = (min: number) => { const t = Math.max(0, Math.min(1439, Math.round(min))); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
export const duracaoDe = (m: { duracao_min?: number | null }) => m.duracao_min ?? DURACAO_SEM_DADO;

/** "30 min", "1 h", "1h30", "2 h" */
export const rotuloDuracao = (min: number) => min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min / 60} h`;

// ---------- Editor ----------

export interface FormCompromisso { titulo: string; dia: Dia | ""; comeco: string; fim: string; duracao: number }

/** Mudar o começo mantém a duração. */
export function mudarComeco(f: FormCompromisso, comeco: string): FormCompromisso {
  if (!comeco) return { ...f, comeco };
  return { ...f, comeco, fim: emHora(emMin(comeco) + f.duracao) };
}
/** Mudar a duração ajusta o fim. */
export function mudarDuracao(f: FormCompromisso, duracao: number): FormCompromisso {
  return { ...f, duracao, fim: f.comeco ? emHora(emMin(f.comeco) + duracao) : f.fim };
}
/** Mudar o fim recalcula a duração (se o fim vier antes do começo, a duração fica e o erro aparece ao salvar). */
export function mudarFim(f: FormCompromisso, fim: string): FormCompromisso {
  if (!fim || !f.comeco) return { ...f, fim };
  const d = emMin(fim) - emMin(f.comeco);
  return d > 0 ? { ...f, fim, duracao: d } : { ...f, fim };
}

/** O erro que aparece ao lado do botão; null = pode salvar. */
export function erroDoCompromisso(f: FormCompromisso): string | null {
  if (!f.titulo.trim()) return "Diga o que é o compromisso.";
  if (!f.dia) return "Escolha o dia.";
  if (!f.comeco) return "Escolha a hora em que começa.";
  if (!f.fim || emMin(f.fim) <= emMin(f.comeco)) return "O fim precisa ser depois do começo.";
  return null;
}

export interface ItemDoDia { id: string; titulo: string; ini: number; fim: number }

/** Horário ocupado não impede: só avisa. "Você já tem Reunião da equipe às 09:00." */
export function avisoDeConflito(itens: readonly ItemDoDia[], ini: number, fim: number, ignorar?: string): string | null {
  const c = itens.find((e) => e.id !== ignorar && e.ini < fim && ini < e.fim);
  return c ? `Você já tem ${c.titulo} às ${emHora(c.ini)}.` : null;
}

/** "O Cerne avisa às 13:50." (null = não avisar) */
export function fraseDoAviso(comeco: string, antecedencia: number | null): string | null {
  if (!comeco || antecedencia == null) return null;
  return `O Cerne avisa às ${emHora(((emMin(comeco) - antecedencia) % 1440 + 1440) % 1440)}.`;
}

// ---------- Grade ----------

/** Das 6h às 22h; abre mais cedo ou mais tarde se houver compromisso fora disso. */
export function horasDaGrade(itens: readonly ItemDoDia[]): [number, number] {
  const ini = Math.min(GRADE_INICIO, ...itens.map((e) => Math.floor(e.ini / 60)));
  const fim = Math.max(GRADE_FIM, ...itens.map((e) => Math.ceil(e.fim / 60)));
  return [Math.max(0, ini), Math.min(24, fim)];
}

/** Compromissos no mesmo horário dividem a largura: coluna e total de colunas do grupo. */
export function dividirLargura<T extends ItemDoDia>(itens: readonly T[]): (T & { col: number; cols: number })[] {
  const ord = [...itens].sort((a, b) => a.ini - b.ini || b.fim - a.fim);
  const saida: (T & { col: number; cols: number })[] = [];
  let grupo: (T & { col: number; cols: number })[] = [], fimGrupo = -1;
  const fechar = () => { const n = Math.max(1, ...grupo.map((g) => g.col + 1)); grupo.forEach((g) => (g.cols = n)); saida.push(...grupo); grupo = []; };
  for (const e of ord) {
    if (grupo.length && e.ini >= fimGrupo) fechar();
    const ocupadas = new Set(grupo.filter((g) => g.fim > e.ini).map((g) => g.col));
    let col = 0; while (ocupadas.has(col)) col++;
    grupo.push({ ...e, col, cols: 1 });
    fimGrupo = Math.max(fimGrupo, e.fim);
  }
  if (grupo.length) fechar();
  return saida;
}

/**
 * O próximo horário livre para "Definir horário": de 30 em 30 min, a partir de agora
 * (hoje) ou das 8h (outro dia), até as 22h. Sem vaga, às 8h (ou logo depois de agora).
 */
export function proximoHorarioLivre(itens: readonly ItemDoDia[], dia: Dia, hoje: Dia, agoraMin: number, duracao = DURACAO_NOVO): string {
  const inicio = dia === hoje ? Math.ceil((agoraMin + 1) / 30) * 30 : 8 * 60;
  for (let t = inicio; t + duracao <= GRADE_FIM * 60; t += 30) {
    if (!itens.some((e) => e.ini < t + duracao && t < e.fim)) return emHora(t);
  }
  return emHora(Math.min(inicio, 23 * 60 + 30));
}

/** Arrastar com o mouse: de 15 em 15 min, mantendo a duração, sem sair do dia. */
export function horaArrastada(iniMin: number, deltaMin: number, duracao: number): number {
  const t = Math.round((iniMin + deltaMin) / 15) * 15;
  return Math.max(0, Math.min(24 * 60 - duracao, t));
}

/** Quando começa o próximo compromisso, para o "A seguir" do Hoje: "agora", "em 20 min", "em 1 hora", "em 4 horas". */
export function quandoComeca(ini: number, fim: number, agora: number): string {
  if (ini <= agora && agora < fim) return "agora";
  const d = Math.max(0, ini - agora);
  if (d < 60) return d <= 1 ? "em 1 min" : `em ${Math.round(d)} min`;
  // de 1 hora em diante, os minutos aparecem quando houver: "em 3h30"; hora cheia fica "em 4 horas"
  let h = Math.floor(d / 60), m = Math.round(d - h * 60);
  if (m === 60) { h += 1; m = 0; }
  if (m) return `em ${h}h${String(m).padStart(2, "0")}`;
  return h === 1 ? "em 1 hora" : `em ${h} horas`;
}
