// O que aparece na agenda nova: compromissos (missões com dia e hora) e, só para ver,
// blocos de foco e bilhetes com hora. Tudo vem dos dados que já existem.
import { diaLocal, duracaoDe, emMin, temAnotacao, type Area, type Dia } from "../../jogo";
import type { Jogo } from "../../app/dados";

export type MissaoAg = Jogo["missoes"][number] & { hora?: string | null; duracao_min?: number | null; antecedencia_min?: number | null };
export interface ItemAg {
  id: string; tipo: "missao" | "bloco" | "bilhete"; titulo: string; dia: Dia;
  ini: number; fim: number; area: Area | null; feito: boolean; para?: string; missao?: MissaoAg;
}

const HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false });
type Nota = { id: string; titulo: string; data?: string | null; hora?: string | null; area?: Area | null; missao_id?: string | null; arquivada?: boolean };

/** Itens de um conjunto de dias, por dia. */
export function itensDosDias(jogo: Jogo, dias: readonly Dia[]): Map<Dia, ItemAg[]> {
  const quer = new Set(dias);
  const r = new Map<Dia, ItemAg[]>(dias.map((d) => [d, []]));
  for (const m of jogo.missoes as MissaoAg[]) {
    if (!m.data_planejada || !m.hora || m.status === "arquivada" || !quer.has(m.data_planejada)) continue;
    const ini = emMin(m.hora);
    r.get(m.data_planejada)!.push({ id: m.id, tipo: "missao", titulo: m.titulo, dia: m.data_planejada, ini, fim: ini + duracaoDe(m), area: m.area ?? null, feito: m.status === "feita", missao: m });
  }
  for (const b of jogo.blocos) {
    const dia = diaLocal(b.inicio);
    if (!quer.has(dia) || b.minutos_validos === 0) continue;
    const ini = emMin(HORA.format(new Date(b.inicio)));
    const m = jogo.missoes.find((x) => x.id === b.missao_id);
    r.get(dia)!.push({ id: b.id, tipo: "bloco", titulo: `Bloco de foco${m ? ` · ${m.titulo}` : ""}`, dia, ini, fim: ini + Math.max(15, b.minutos_validos || b.duracao), area: b.area as Area, feito: !!b.concluido, para: "/foco" });
  }
  for (const n of (jogo.tabelas.notas ?? []) as unknown as Nota[]) {
    if (!n.data || !n.hora || n.arquivada || n.missao_id || !quer.has(n.data)) continue;
    const ini = emMin(n.hora);
    r.get(n.data)!.push({ id: n.id, tipo: "bilhete", titulo: `Bilhete · ${n.titulo}`, dia: n.data, ini, fim: ini + 30, area: n.area ?? null, feito: false, para: "/agenda/mural" });
  }
  for (const l of r.values()) l.sort((a, b) => a.ini - b.ini);
  return r;
}

/** Compromisso com anotação: ganha o ícone na agenda e "com anotação" para o leitor de tela. */
export const comNota = (e: ItemAg) => e.tipo === "missao" && temAnotacao(e.missao?.notas);

export const itensDoDia = (jogo: Jogo, dia: Dia) => itensDosDias(jogo, [dia]).get(dia)!;
