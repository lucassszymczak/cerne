// Versões das rotinas (Etapa 7): cada dia conta pela regra que valia naquele dia.
// O nome e os textos das versões são só texto e mudam em todo o histórico; os
// campos que contam no placar mudam a partir do dia em que mudam.
import { diaLocal } from "./datas";
import type { Dia, RegistroRotina, Rotina } from "./tipos";

/** Os campos da rotina que contam no placar e por isso têm versão. */
export const CAMPOS_QUE_CONTAM = [
  "area", "quantidade_completa", "quantidade_minima", "unidade",
  "conta_para_o_dia", "combo_id", "ordem_no_combo", "ativa",
] as const;

export type CamposQueContam = Pick<Rotina, (typeof CAMPOS_QUE_CONTAM)[number]>;

export interface VersaoRotina extends CamposQueContam {
  id: string;
  rotina_id: string;
  /** A partir deste dia (inclusive) a rotina conta por esta versão. */
  vale_de: Dia;
}

const indices = new WeakMap<VersaoRotina[], Map<string, VersaoRotina[]>>();

/** Versões de cada rotina, da mais recente para a mais antiga (calculado uma vez por lista). */
function porRotina(versoes: VersaoRotina[]) {
  let m = indices.get(versoes);
  if (!m) {
    m = new Map();
    for (const v of versoes) m.set(v.rotina_id, [...(m.get(v.rotina_id) ?? []), v]);
    for (const lista of m.values()) lista.sort((a, b) => (a.vale_de < b.vale_de ? 1 : a.vale_de > b.vale_de ? -1 : 0));
    indices.set(versoes, m);
  }
  return m;
}

/** Os campos que contam, copiados de uma rotina ou versão. */
export function camposQueContam(x: Partial<CamposQueContam>): CamposQueContam {
  return {
    area: x.area!, quantidade_completa: x.quantidade_completa ?? null, quantidade_minima: x.quantidade_minima ?? null,
    unidade: x.unidade ?? null, conta_para_o_dia: !!x.conta_para_o_dia, combo_id: x.combo_id ?? null,
    ordem_no_combo: x.ordem_no_combo ?? null, ativa: x.ativa ?? true,
  };
}

/**
 * As rotinas como eram em `dia`: para cada rotina, os campos da versão mais
 * recente com `vale_de ≤ dia`. Sem versão até aquele dia, a rotina não existia e
 * fica de fora. Uma rotina sem nenhuma versão (dado de antes da Etapa 7 que ainda
 * não ganhou a versão inicial) conta pelo estado atual. Sem a lista de versões,
 * vale o estado atual de todas.
 */
export function rotinasNoDia<R extends Rotina>(rotinas: R[], versoes: VersaoRotina[] | undefined, dia: Dia): R[] {
  if (!versoes) return rotinas;
  const idx = porRotina(versoes);
  const out: R[] = [];
  for (const r of rotinas) {
    const lista = idx.get(r.id);
    if (!lista) { out.push(r); continue; }
    const v = lista.find((x) => x.vale_de <= dia);
    if (v) out.push({ ...r, ...camposQueContam(v) });
  }
  return out;
}

/** A rotina como era em `dia`, ou null se ainda não existia. */
export const rotinaNoDia = <R extends Rotina>(rotina: R, versoes: VersaoRotina[] | undefined, dia: Dia): R | null =>
  rotinasNoDia([rotina], versoes, dia)[0] ?? null;

/** Algum campo que conta mudou? */
export const mudouOQueConta = (antes: Partial<CamposQueContam>, depois: Partial<CamposQueContam>) => {
  const a = camposQueContam(antes), b = camposQueContam(depois);
  return CAMPOS_QUE_CONTAM.some((c) => (a[c] ?? null) !== (b[c] ?? null));
};

/**
 * A versão a gravar quando os campos que contam mudam hoje: com `vale_de = hoje`,
 * reaproveitando o id da versão de hoje, se já existe (editar duas vezes no mesmo
 * dia não duplica).
 */
export function versaoDeHoje(rotina: Rotina, versoes: VersaoRotina[], hoje: Dia, novoId: () => string): VersaoRotina {
  const deHoje = versoes.find((v) => v.rotina_id === rotina.id && v.vale_de === hoje);
  return { id: deHoje?.id ?? novoId(), rotina_id: rotina.id, vale_de: hoje, ...camposQueContam(rotina) };
}

/**
 * Versão inicial de uma rotina que ainda não tem nenhuma (backup antigo): vale
 * desde o dia em que ela foi criada, ou desde o primeiro registro, se for mais
 * antigo. Mesmo critério da migração.
 */
export function versaoInicial(rotina: Rotina & { criado_em?: string }, registros: RegistroRotina[], novoId: () => string, hoje: Dia): VersaoRotina {
  const datas = registros.filter((g) => g.rotina_id === rotina.id).map((g) => g.data);
  if (rotina.criado_em) datas.push(diaLocal(rotina.criado_em));
  const vale_de = datas.length ? datas.sort()[0] : hoje;
  return { id: novoId(), rotina_id: rotina.id, vale_de, ...camposQueContam(rotina) };
}

/** Versões iniciais das rotinas que ainda não têm nenhuma (importar backup antigo). */
export function versoesQueFaltam(rotinas: Array<Rotina & { criado_em?: string }>, versoes: VersaoRotina[], registros: RegistroRotina[], novoId: () => string, hoje: Dia) {
  const tem = new Set(versoes.map((v) => v.rotina_id));
  return rotinas.filter((r) => !tem.has(r.id)).map((r) => versaoInicial(r, registros, novoId, hoje));
}
