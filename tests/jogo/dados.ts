// Conjunto de dados de teste do motor (documentado em docs/regras-dados-teste.md).
// T1 de verdade e a rotina mínima e os combos do Lucas; os dias são montados por
// funções pequenas, para cada teste mostrar só o que importa.
import type { Area, Dia, Missao, Registros, Rotina, Temporada } from "../../src/jogo";

export const T1: Temporada = { numero: 1, inicio: "2027-01-03", fim: "2027-03-27", semanas_leves: [4, 8] };

export const USUARIO = "00000000-0000-4000-8000-0000000000aa";

const rotina = (r: Partial<Rotina> & Pick<Rotina, "id" | "area">): Rotina => ({ conta_para_o_dia: false, ativa: true, ...r });

/** Rotina mínima da T1 ("base saudável") e combos da manhã e da noite. */
export const ROTINAS: Rotina[] = [
  rotina({ id: "treino", area: "corpo", conta_para_o_dia: true, combo_id: "manha", ordem_no_combo: 1 }),
  rotina({ id: "oracao", area: "fe", conta_para_o_dia: true, combo_id: "manha", ordem_no_combo: 2 }),
  rotina({
    id: "leitura", area: "conhecimento", conta_para_o_dia: true, combo_id: "manha", ordem_no_combo: 3,
    unidade: "paginas", quantidade_completa: 20, quantidade_minima: 2,
  }),
  rotina({ id: "conversa", area: "marido", combo_id: "noite", ordem_no_combo: 1, unidade: "min", quantidade_completa: 30, quantidade_minima: 10 }),
  rotina({ id: "brincar", area: "pai", combo_id: "noite", ordem_no_combo: 2, unidade: "min", quantidade_completa: 30, quantidade_minima: 10 }),
];

/** Instante em São Paulo: "2027-01-04", "07:30" → ISO com -03:00. */
export const as = (dia: Dia, hora = "12:00") => `${dia}T${hora}:00-03:00`;

export function vazio(): Registros {
  return { rotinas: ROTINAS.map((r) => ({ ...r })), registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] };
}

/** Marca uma rotina no dia (versão completa; Leitura e as de minutos com a quantidade completa). */
export function marcar(r: Registros, rotinaId: string, dia: Dia, opcoes: { versao?: "completa" | "minima"; quantidade?: number; hora?: string } = {}) {
  const rot = r.rotinas.find((x) => x.id === rotinaId)!;
  const versao = opcoes.versao ?? "completa";
  const quantidade = opcoes.quantidade ?? (rot.unidade ? (versao === "completa" ? rot.quantidade_completa : rot.quantidade_minima) : null);
  r.registros = r.registros.filter((x) => !(x.rotina_id === rotinaId && x.data === dia));
  r.registros.push({ rotina_id: rotinaId, data: dia, versao, quantidade, atualizado_em: as(dia, opcoes.hora ?? "07:00") });
}

let n = 0;
export function missao(r: Registros, m: Partial<Missao> & { area?: Area | null }) {
  const nova: Missao = { id: `m${++n}`, status: "aberta", ...m };
  r.missoes.push(nova);
  return nova;
}

/** Dia vencido completo: rotina mínima feita e missão principal concluída. */
export function vencer(r: Registros, dia: Dia) {
  for (const id of ["treino", "oracao", "leitura"]) marcar(r, id, dia);
  missao(r, { area: "trabalho", data_planejada: dia, posicao_top3: 1, status: "feita", feita_em: as(dia, "10:00") });
}

/** Vence os n primeiros dias da semana que começa no domingo dado. */
export function vencerDias(r: Registros, domingo: Dia, n: number) {
  for (let i = 0; i < n; i++) {
    const d = new Date(`${domingo}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    vencer(r, d.toISOString().slice(0, 10));
  }
}
