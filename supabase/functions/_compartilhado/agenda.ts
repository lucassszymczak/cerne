// Janela 1 · J1e: a Agenda no iPhone (assinatura .ics, RFC 5545). Regras puras,
// usadas pela função `agenda` (Deno) e pelos testes. Nada aqui lê banco, rede ou relógio.
// Entram só: blocos de foco (título da missão ou a área) e missões com data e hora (o título).
// Nunca: notas, texto de bilhete, diário, valores de conta ou dado do jogo.
import { NOME_AREA_AVISO, instanteLocal, partesLocais } from "./avisos.ts";

export const DIAS_ANTES = 30;
export const DIAS_DEPOIS = 60;
export const MINUTOS_MISSAO = 30;
export const LIMITE_POR_HORA = 120;

export interface MissaoAgenda { id: string; titulo: string; status: string; area?: string | null; data_planejada?: string | null; hora?: string | null }
export interface BlocoAgenda {
  id: string; inicio: string; termino_previsto: string; area: string; missao_id?: string | null;
  minutos_validos?: number | null; atualizado_em?: string | null;
}
export interface Evento { uid: string; inicio: Date; fim: Date; titulo: string }

const somarDias = (dia: string, n: number) => new Date(Date.parse(dia + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** O intervalo da assinatura: dos últimos 30 dias aos próximos 60, em dias de São Paulo. */
export function janelaDaAgenda(agora: Date) {
  const hoje = partesLocais(agora).dia;
  return { de: somarDias(hoje, -DIAS_ANTES), ate: somarDias(hoje, DIAS_DEPOIS), desde: instanteLocal(somarDias(hoje, -DIAS_ANTES), "00:00"), antes: instanteLocal(somarDias(hoje, DIAS_DEPOIS + 1), "00:00") };
}

/**
 * Os eventos: blocos de foco do início ao fim real (ou ao término previsto, se ainda corre)
 * e missões com data e hora, não arquivadas, com 30 minutos.
 */
export function eventosDaAgenda(missoes: readonly MissaoAgenda[], blocos: readonly BlocoAgenda[], agora: Date): Evento[] {
  const j = janelaDaAgenda(agora);
  const titulos = new Map(missoes.map((m) => [m.id, m.titulo]));
  const ev: Evento[] = [];
  for (const b of blocos) {
    const inicio = new Date(b.inicio);
    const previsto = new Date(b.termino_previsto);
    if (b.minutos_validos === 0) continue; // bloco cancelado sem minuto nenhum não aparece
    // fechado: termina quando foi fechado (nunca depois do previsto); correndo: no término previsto
    const fechadoEm = b.minutos_validos != null && b.atualizado_em ? new Date(b.atualizado_em) : null;
    const fim = fechadoEm && fechadoEm < previsto ? fechadoEm : previsto;
    if (!(fim > inicio) || inicio >= j.antes || fim <= j.desde) continue;
    const nome = (b.missao_id && titulos.get(b.missao_id)) || NOME_AREA_AVISO[b.area] || "Foco";
    ev.push({ uid: `bloco-${b.id}@cerne`, inicio, fim, titulo: `Bloco de foco · ${nome}` });
  }
  for (const m of missoes) {
    if (m.status === "arquivada" || !m.data_planejada || !m.hora) continue;
    if (m.data_planejada < j.de || m.data_planejada > j.ate) continue;
    const inicio = instanteLocal(m.data_planejada, m.hora);
    ev.push({ uid: `missao-${m.id}@cerne`, inicio, fim: new Date(inicio.getTime() + MINUTOS_MISSAO * 60000), titulo: m.titulo });
  }
  return ev.sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || a.uid.localeCompare(b.uid));
}

/** Data e hora em UTC no formato do iCalendar (20270120T095000Z). */
export const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Escapa texto: barra invertida, vírgula, ponto e vírgula e quebra de linha. */
export const escapar = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");

const bytes = (t: string) => new TextEncoder().encode(t).length;

/** Dobra a linha em 75 bytes (as seguintes começam com um espaço), sem partir um caractere. */
export function dobrar(linha: string): string {
  if (bytes(linha) <= 75) return linha;
  const partes: string[] = [];
  let atual = "", limite = 75;
  for (const ch of linha) {
    if (bytes(atual + ch) > limite) { partes.push(atual); atual = ""; limite = 74; }
    atual += ch;
  }
  partes.push(atual);
  return partes.join("\r\n ");
}

/** O arquivo .ics inteiro, com CRLF. `agora` entra no DTSTAMP. */
export function gerarIcs(eventos: readonly Evento[], agora: Date): string {
  const l = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cerne//Agenda//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Cerne", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of eventos) {
    l.push("BEGIN:VEVENT", `UID:${e.uid}`, `DTSTAMP:${utc(agora)}`, `DTSTART:${utc(e.inicio)}`, `DTEND:${utc(e.fim)}`,
      `SUMMARY:${escapar(e.titulo)}`, "TRANSP:OPAQUE", "END:VEVENT");
  }
  l.push("END:VCALENDAR");
  return l.map(dobrar).join("\r\n") + "\r\n";
}

/** Limite de chamadas: janela de 1 hora e contagem. Devolve o novo estado ou null se passou do limite. */
export function contarChamada(janelaInicio: string | null, contagem: number, agora: Date): { janela_inicio: string; contagem: number } | null {
  const inicio = janelaInicio ? Date.parse(janelaInicio) : NaN;
  if (Number.isNaN(inicio) || agora.getTime() - inicio >= 3600_000) return { janela_inicio: agora.toISOString(), contagem: 1 };
  if (contagem >= LIMITE_POR_HORA) return null;
  return { janela_inicio: janelaInicio!, contagem: contagem + 1 };
}
