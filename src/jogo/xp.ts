// XP: eventos do dia, combo, teto de 40 e soma por área.
import { diaLocal } from "./datas";
import { registroDoDia, versaoFeita } from "./dia";
import { AREAS, type Area, type Dia, type Registros, type Rotina } from "./tipos";
import { rotinasNoDia } from "./versoes";

export const TETO_XP_DIA = 40;
export const XP = {
  rotina: 1,
  missao: 3,
  missaoPrincipal: 5,
  focoPor10Min: 1,
  escritaPor100Palavras: 1,
  fase: 10,
  projeto: 25,
  comboBonus: 0.5,
} as const;

export type OrigemXp = "rotina" | "combo" | "missao" | "missao_principal" | "foco" | "escrita" | "fase" | "projeto";

export interface EventoXp {
  origem: OrigemXp;
  area: Area;
  xp: number;
  /** Instante do evento: decide o que entra antes do teto. */
  em: string;
}

const porData = (a: EventoXp, b: EventoXp) => Date.parse(a.em) - Date.parse(b.em);

/** Foco: +1 a cada 10 minutos inteiros (90 = 9, 45 = 4, 34 = 3). */
export const xpDoFoco = (minutos: number) => Math.floor(Math.max(0, minutos) / 10) * XP.focoPor10Min;

/** Escrita: +1 a cada 100 palavras da página. */
export const xpDaEscrita = (palavras: number) => Math.floor(Math.max(0, palavras) / 100) * XP.escritaPor100Palavras;

/** Combo completo: +50% sobre o XP das rotinas do combo, arredondado para cima. */
export const bonusDoCombo = (xpDasRotinas: number) => Math.ceil(xpDasRotinas * XP.comboBonus);

/** Todos os eventos de XP do dia, antes do teto, em ordem de tempo. */
export function eventosDoDia(r: Registros, dia: Dia): EventoXp[] {
  const ev: EventoXp[] = [];
  const areaProjeto = new Map(r.projetos.map((p) => [p.id, p.area ?? null]));

  // Rotinas: +1 cada (completa ou mínima)
  // cada rotina pela versão que valia no dia (desativar hoje não apaga o XP de antes)
  const doDia = rotinasNoDia(r.rotinas, r.versoes, dia);
  const feitas = new Map<string, { rotina: Rotina; em: string }>();
  for (const rotina of doDia.filter((x) => x.ativa)) {
    const reg = registroDoDia(r.registros, rotina.id, dia);
    if (versaoFeita(rotina, reg) && reg) {
      feitas.set(rotina.id, { rotina, em: reg.atualizado_em });
      ev.push({ origem: "rotina", area: rotina.area, xp: XP.rotina, em: reg.atualizado_em });
    }
  }

  // Combos completos: bônus distribuído, 1 a 1, pelas áreas das rotinas na ordem do combo
  const combos = new Map<string, Rotina[]>();
  for (const rotina of doDia.filter((x) => x.ativa && x.combo_id)) {
    combos.set(rotina.combo_id!, [...(combos.get(rotina.combo_id!) ?? []), rotina]);
  }
  for (const membros of combos.values()) {
    if (!membros.every((m) => feitas.has(m.id))) continue;
    const ordem = [...membros].sort((a, b) => (a.ordem_no_combo ?? 0) - (b.ordem_no_combo ?? 0));
    const em = ordem.map((m) => feitas.get(m.id)!.em).sort().at(-1)!;
    const bonus = bonusDoCombo(ordem.length * XP.rotina);
    for (let i = 0; i < bonus; i++) ev.push({ origem: "combo", area: ordem[i % ordem.length].area, xp: 1, em });
  }

  // Missões concluídas no dia: +3, ou +5 a principal (posição 1)
  for (const m of r.missoes) {
    if (m.status !== "feita" || !m.feita_em || diaLocal(m.feita_em) !== dia) continue;
    const area = m.area ?? (m.projeto_id ? areaProjeto.get(m.projeto_id) : null);
    if (!area) continue; // sem área não há onde somar (a triagem dá a área)
    const principal = m.posicao_top3 === 1;
    ev.push({ origem: principal ? "missao_principal" : "missao", area, xp: principal ? XP.missaoPrincipal : XP.missao, em: m.feita_em });
  }

  // Foco: pelos minutos válidos, no dia em que o bloco terminou
  for (const b of r.blocos) {
    const fim = Date.parse(b.atualizado_em) < Date.parse(b.termino_previsto) ? b.atualizado_em : b.termino_previsto;
    const minutos = b.minutos_validos ?? 0;
    if (diaLocal(fim) !== dia || minutos <= 0) continue;
    const xp = xpDoFoco(minutos);
    if (xp > 0) ev.push({ origem: "foco", area: b.area, xp, em: fim });
  }

  // Escrita: a página do dia, na área escolhida ao fechar
  for (const p of r.paginas) {
    if (p.data !== dia || !p.area_xp) continue;
    const xp = xpDaEscrita(p.palavras);
    if (xp > 0) ev.push({ origem: "escrita", area: p.area_xp, xp, em: p.atualizado_em });
  }

  // Projetos e fases
  for (const f of r.fases) {
    const area = areaProjeto.get(f.projeto_id);
    if (f.concluida_em && area && diaLocal(f.concluida_em) === dia) ev.push({ origem: "fase", area, xp: XP.fase, em: f.concluida_em });
  }
  for (const p of r.projetos) {
    if (p.status === "concluido" && p.concluido_em && p.area && diaLocal(p.concluido_em) === dia)
      ev.push({ origem: "projeto", area: p.area, xp: XP.projeto, em: p.concluido_em });
  }

  return ev.sort(porData);
}

export interface XpDoDia {
  /** XP que conta, já com o teto. */
  xp: number;
  /** XP antes do teto. */
  bruto: number;
  tetoAtingido: boolean;
  porArea: Record<Area, number>;
  eventos: EventoXp[];
}

export const areasZeradas = () => Object.fromEntries(AREAS.map((a) => [a, 0])) as Record<Area, number>;

/** Aplica o teto de 40 na ordem em que o XP foi ganho: o excedente não conta. */
export function xpDoDia(r: Registros, dia: Dia): XpDoDia {
  const eventos = eventosDoDia(r, dia);
  const porArea = areasZeradas();
  let xp = 0;
  let bruto = 0;
  for (const e of eventos) {
    bruto += e.xp;
    const entra = Math.min(e.xp, TETO_XP_DIA - xp);
    if (entra > 0) {
      xp += entra;
      porArea[e.area] += entra;
    }
  }
  return { xp, bruto, tetoAtingido: xp >= TETO_XP_DIA, porArea, eventos };
}

/** Soma do XP de uma lista de dias, total e por área. */
export function xpDosDias(r: Registros, dias: Dia[]) {
  const porArea = areasZeradas();
  let total = 0;
  for (const dia of dias) {
    const d = xpDoDia(r, dia);
    total += d.xp;
    for (const a of AREAS) porArea[a] += d.porArea[a];
  }
  return { total, porArea };
}
