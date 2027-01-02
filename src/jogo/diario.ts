// Diário (01/01/2027): as linhas do fechamento e o texto livre do dia. Mora nas notas do ritual de
// fechamento, sem tabela nova. Não tem área, não entra no livro e não dá XP.
import type { Dia } from "./tipos";
import { mesDe } from "./datas";

export interface NotaDiario { funcionou: string; travou: string; amanha: string; livre: string }
export const COMECOS_DIARIO = [["funcionou", "Funcionou: "], ["travou", "Travou: "], ["amanha", "Amanhã começo por "]] as const;
const VAZIA: NotaDiario = { funcionou: "", travou: "", amanha: "", livre: "" };

/** As notas guardadas, sempre completas (um ritual antigo, sem notas, vem vazio). */
export function notaDoRitual(notas: unknown): NotaDiario {
  const n = (notas && typeof notas === "object" ? notas : {}) as Partial<Record<keyof NotaDiario, unknown>>;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return { funcionou: s(n.funcionou), travou: s(n.travou), amanha: s(n.amanha), livre: s(n.livre) };
}

/** O texto da máquina no fechamento: as três linhas e, embaixo, o que mais houver. */
export const textoDaNota = (n: NotaDiario) =>
  [...COMECOS_DIARIO.map(([k, c]) => (n[k] ? `${c.trimEnd()} ${n[k]}` : c)), ...(n.livre ? [n.livre] : [])].join("\n");

/** Cada linha vai para o seu lugar pelo começo; o resto é texto livre. */
export function notaDoTexto(texto: string): NotaDiario {
  const n = { ...VAZIA }, livre: string[] = [];
  for (const linha of texto.split("\n")) {
    const c = COMECOS_DIARIO.find(([k, c]) => !n[k] && linha.trimStart().toLowerCase().startsWith(c.trimEnd().toLowerCase()));
    if (c) n[c[0]] = linha.trimStart().slice(c[1].trimEnd().length).trim();
    else livre.push(linha.trimEnd());
  }
  n.livre = livre.join("\n").trim();
  return n;
}

export const temNota = (n: NotaDiario) => !!(n.funcionou.trim() || n.travou.trim() || n.amanha.trim() || n.livre.trim());

/** Os dias do mês que têm diário (texto, humor ou energia). */
export function diasComDiario(rituais: readonly { tipo: string; chave: string; notas?: unknown }[], checkins: readonly { data: Dia; humor?: number | null; energia?: number | null }[], mes: string) {
  const dias = new Set<Dia>();
  for (const r of rituais) if (r.tipo === "fechamento" && mesDe(r.chave) === mes && temNota(notaDoRitual(r.notas))) dias.add(r.chave);
  for (const c of checkins) if (mesDe(c.data) === mes && (c.humor || c.energia)) dias.add(c.data);
  return dias;
}
