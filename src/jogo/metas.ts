// Metas do ano (Etapa 8c): o progresso é calculado a partir do que já se registra,
// sempre no ano da meta, e nunca guardado (a exceção é a meta manual).
import type { Area, BlocoFoco, Dia, RegistroRotina } from "./tipos";
import { diaLocal, diasEntre, somarDias } from "./datas";

export type Contagem = "manual" | "rotina_dias" | "rotina_soma" | "foco_horas" | "dinheiro" | "projetos";

export interface Meta {
  id: string; ano: number; area: Area; titulo: string; contagem: Contagem;
  rotina_id?: string | null; alvo: number | string; unidade?: string | null; progresso_manual: number | string; arquivada?: boolean;
}

export interface FontesMeta {
  registros: RegistroRotina[];
  blocos: BlocoFoco[];
  dinheiro: Array<{ mes: string; guardado: number | string }>;
  projetos: Array<{ id: string; status: string; meta_id?: string | null; concluido_em?: string | null }>;
}

export const DIAS_PARA_PROJECAO = 28;

/** Os eventos que a meta conta, como (dia, valor), dentro do ano da meta e até hoje. */
function eventos(m: Meta, f: FontesMeta, hoje: Dia): Array<{ dia: Dia; valor: number }> {
  const ano = String(m.ano);
  const noAno = (dia: Dia) => dia.startsWith(ano) && dia <= hoje;
  switch (m.contagem) {
    case "rotina_dias": {
      const dias = new Set(f.registros.filter((g) => g.rotina_id === m.rotina_id && g.versao && noAno(g.data)).map((g) => g.data));
      return [...dias].map((dia) => ({ dia, valor: 1 }));
    }
    case "rotina_soma":
      return f.registros.filter((g) => g.rotina_id === m.rotina_id && noAno(g.data)).map((g) => ({ dia: g.data, valor: g.quantidade ?? 0 }));
    case "foco_horas":
      return f.blocos.filter((b) => b.concluido && b.area === m.area && noAno(diaLocal(b.inicio)))
        .map((b) => ({ dia: diaLocal(b.inicio), valor: (b.minutos_validos ?? 0) / 60 }));
    case "dinheiro":
      return f.dinheiro.filter((x) => noAno(x.mes.slice(0, 10))).map((x) => ({ dia: x.mes.slice(0, 10), valor: Number(x.guardado) || 0 }));
    case "projetos":
      return f.projetos.filter((p) => p.meta_id === m.id && p.status === "concluido" && p.concluido_em && noAno(diaLocal(p.concluido_em)))
        .map((p) => ({ dia: diaLocal(p.concluido_em!), valor: 1 }));
    default:
      return [];
  }
}

export function progressoDaMeta(m: Meta, f: FontesMeta, hoje: Dia): number {
  if (m.contagem === "manual") return Number(m.progresso_manual) || 0;
  return eventos(m, f, hoje).reduce((s, e) => s + e.valor, 0);
}

/** 0 a 100: min(100, progresso ÷ alvo). */
export function porcentagemDaMeta(progresso: number, alvo: number | string) {
  const a = Number(alvo);
  return a > 0 ? Math.min(100, (progresso / a) * 100) : 0;
}

/** O anel da área: média das porcentagens das metas não arquivadas do ano (null sem metas). */
export function anelDaArea(metas: Meta[], area: Area, ano: number, f: FontesMeta, hoje: Dia): number | null {
  const daqui = metas.filter((m) => m.area === area && m.ano === ano && !m.arquivada);
  if (daqui.length === 0) return null;
  return daqui.reduce((s, m) => s + porcentagemDaMeta(progressoDaMeta(m, f, hoje), m.alvo), 0) / daqui.length;
}

/**
 * Projeção pelo ritmo: progresso atual + ritmo dos últimos 28 dias × dias que faltam no ano.
 * Só existe com 28 dias ou mais de dados no ano (contados do primeiro registro da fonte).
 * Meta manual não tem histórico: sem projeção.
 */
export function projecaoDaMeta(m: Meta, f: FontesMeta, hoje: Dia): number | null {
  if (m.contagem === "manual" || !hoje.startsWith(String(m.ano))) return null;
  const ev = eventos(m, f, hoje);
  if (ev.length === 0) return null;
  const primeiro = ev.reduce((a, e) => (e.dia < a ? e.dia : a), hoje);
  if (diasEntre(primeiro, hoje) + 1 < DIAS_PARA_PROJECAO) return null;
  const desde = somarDias(hoje, -(DIAS_PARA_PROJECAO - 1));
  const ritmo = ev.filter((e) => e.dia >= desde).reduce((s, e) => s + e.valor, 0) / DIAS_PARA_PROJECAO;
  const faltam = diasEntre(hoje, `${m.ano}-12-31`);
  return ev.reduce((s, e) => s + e.valor, 0) + ritmo * faltam;
}

/** Quantos dias faltam até 31/12 do ano da meta (sem contar hoje). */
export const diasQueFaltam = (m: Meta, hoje: Dia) => Math.max(0, diasEntre(hoje, `${m.ano}-12-31`));

/** Onde o ano está (o risco branco), de 0 a 100: dia do ano ÷ dias do ano. */
export function riscoDoAno(hoje: Dia): number {
  const ano = hoje.slice(0, 4);
  const total = diasEntre(`${ano}-01-01`, `${ano}-12-31`) + 1;
  return ((diasEntre(`${ano}-01-01`, hoje) + 1) / total) * 100;
}

/** "no ritmo" se a % da meta alcança o risco; senão, "um pouco atrás". */
export const noRitmo = (pct: number, hoje: Dia) => pct >= riscoDoAno(hoje);

/** Título do Meu 2027. */
export function tituloDoAno(pcts: number[], hoje: Dia): string {
  if (pcts.length === 0) return `Crie sua primeira meta de ${hoje.slice(0, 4)}.`;
  const n = pcts.filter((p) => noRitmo(p, hoje)).length;
  return `${n} de ${pcts.length} ${pcts.length === 1 ? "meta" : "metas"} no ritmo.`;
}
