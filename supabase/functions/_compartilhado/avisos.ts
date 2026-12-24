// Regras dos avisos no celular (Janela 1). Um único arquivo, sem dependências,
// usado pelo app (src/jogo/avisos.ts) e pela função `avisos` (Deno).
// Fuso: America/Sao_Paulo. Nada aqui lê banco, rede ou relógio: tudo entra por parâmetro.

export const FUSO_AVISOS = "America/Sao_Paulo";
/** O que ficou mais de 30 minutos para trás não sai mais. */
export const JANELA_MIN = 30;
export const ANTECEDENCIAS = [0, 5, 10, 30, 60] as const;

const pad = (n: number) => String(n).padStart(2, "0");

const formatoPartes = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSO_AVISOS, hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

/** Data e hora de parede em São Paulo de um instante. */
export function partesLocais(instante: Date): { dia: string; hora: string; minutos: number; dow: number } {
  const p = Object.fromEntries(formatoPartes.formatToParts(instante).map((x) => [x.type, x.value]));
  const dia = `${p.year}-${p.month}-${p.day}`;
  const h = +p.hour % 24, m = +p.minute;
  return { dia, hora: `${pad(h)}:${pad(m)}`, minutos: h * 60 + m, dow: new Date(dia + "T12:00:00Z").getUTCDay() };
}

/** Diferença, em minutos, entre a hora de São Paulo e a UTC nesse instante (−180 hoje). */
function deslocamento(instante: Date): number {
  const p = partesLocais(instante);
  const comoUtc = Date.parse(`${p.dia}T${p.hora}:00Z`);
  return Math.round((comoUtc - Math.floor(instante.getTime() / 60000) * 60000) / 60000);
}

/** O instante (UTC) em que o relógio de São Paulo marca `dia` às `hora`. */
export function instanteLocal(dia: string, hora: string): Date {
  const parede = Date.parse(`${dia}T${hora.slice(0, 5)}:00Z`);
  let t = parede - deslocamento(new Date(parede)) * 60000;
  t = parede - deslocamento(new Date(t)) * 60000; // segunda volta: acerta perto de uma troca de fuso
  return new Date(t);
}

/**
 * A hora exata do aviso: data + hora − antecedência, em São Paulo.
 * Sem data, sem hora ou sem antecedência (aviso desligado), não há aviso.
 */
export function lembrarEm(data: string | null | undefined, hora: string | null | undefined, antecedenciaMin: number | null | undefined): string | null {
  if (!data || !hora || antecedenciaMin == null) return null;
  return new Date(instanteLocal(data, hora).getTime() - antecedenciaMin * 60000).toISOString();
}

/** Venceu agora: entre 30 minutos atrás e este instante. */
export function venceu(lembrar: string | null | undefined, agora: Date): boolean {
  if (!lembrar) return false;
  const t = Date.parse(lembrar), a = agora.getTime();
  return t <= a && t > a - JANELA_MIN * 60000;
}

// ---------- Avisos fixos ----------

export type TipoFixo = "abertura" | "fechamento" | "rodada" | "mes";
export interface AvisoFixoPref { ligado: boolean; hora: string }
export type PrefsAvisos = Record<TipoFixo, AvisoFixoPref>;

export const AVISOS_PADRAO: PrefsAvisos = {
  abertura: { ligado: true, hora: "07:00" },
  fechamento: { ligado: true, hora: "19:00" },
  rodada: { ligado: true, hora: "12:00" },
  mes: { ligado: true, hora: "12:00" },
};

/** Faixa de horário permitida de cada aviso fixo (o fechamento só abre às 19h). */
export const FAIXA_FIXO: Record<TipoFixo, { de: string; ate: string }> = {
  abertura: { de: "05:00", ate: "11:00" },
  fechamento: { de: "19:00", ate: "23:00" },
  rodada: { de: "12:00", ate: "23:00" },
  mes: { de: "06:00", ate: "22:00" },
};

const emMinutos = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

/** Horários que a tela oferece para cada aviso fixo, de meia em meia hora. */
export function horariosDoFixo(tipo: TipoFixo): string[] {
  const { de, ate } = FAIXA_FIXO[tipo];
  const lista: string[] = [];
  for (let m = emMinutos(de); m <= emMinutos(ate); m += 30) lista.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return lista;
}

/** Junta o que está salvo com o padrão e prende cada hora na faixa permitida. */
export function prefsAvisos(salvo: unknown): PrefsAvisos {
  const s = (salvo && typeof salvo === "object" ? salvo : {}) as Partial<Record<TipoFixo, Partial<AvisoFixoPref>>>;
  const r = {} as PrefsAvisos;
  for (const t of Object.keys(AVISOS_PADRAO) as TipoFixo[]) {
    const p = s[t] ?? {};
    let hora = typeof p.hora === "string" && /^\d\d:\d\d$/.test(p.hora) ? p.hora : AVISOS_PADRAO[t].hora;
    const { de, ate } = FAIXA_FIXO[t];
    if (emMinutos(hora) < emMinutos(de)) hora = de;
    if (emMinutos(hora) > emMinutos(ate)) hora = ate;
    r[t] = { ligado: typeof p.ligado === "boolean" ? p.ligado : AVISOS_PADRAO[t].ligado, hora };
  }
  return r;
}

export interface RitualAviso { tipo: string; chave: string; concluido_em?: string | null; notas?: unknown }
export interface TemporadaAviso { inicio: string; fim: string }

export interface Aviso {
  /** Chave em avisos_enviados: a mesma chave nunca envia duas vezes. */
  chave: string;
  titulo: string;
  corpo: string;
  /** Caminho dentro do app (HashRouter), por exemplo "/missoes/<id>". */
  url: string;
}

export const TEXTO_FIXO: Record<TipoFixo, { titulo: string; corpo: string; url: string }> = {
  abertura: { titulo: "Abertura", corpo: "Montar o Top 3 do dia. Leva 2 minutos.", url: "/ritual/abertura" },
  fechamento: { titulo: "Fechamento do dia", corpo: "Humor, energia e três linhas. Leva 3 minutos.", url: "/ritual/fechamento" },
  rodada: { titulo: "Fim de rodada", corpo: "Placar, rotinas da semana e o domingo.", url: "/ritual/rodada" },
  mes: { titulo: "Revisão do mês", corpo: "4 perguntas, 5 minutos.", url: "/revisao" },
};
export const TEXTO_REVISAO_SEMANA = { titulo: "Revisão da semana", corpo: "Cada rotina, o que funcionou e o domingo.", url: "/ritual/rodada" };

const somarDias = (dia: string, n: number) => new Date(Date.parse(dia + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const ultimoDia = (dia: string) => new Date(Date.UTC(+dia.slice(0, 4), +dia.slice(5, 7), 0)).getUTCDate();

/** O penúltimo dia do mês do dia dado ("2027-02-27" em fevereiro de 2027). */
export const penultimoDiaDoMes = (dia: string) => `${dia.slice(0, 8)}${pad(ultimoDia(dia) - 1)}`;

/** A chave do ritual que o aviso fixo lembra, no dia local `dia`. */
export function chaveDoRitual(tipo: TipoFixo, dia: string): string {
  if (tipo === "rodada") return somarDias(dia, -new Date(dia + "T12:00:00Z").getUTCDay()); // o domingo da rodada
  if (tipo === "mes") return dia.slice(0, 8) + "01"; // o mês revisado
  return dia;
}

function ritualFeito(tipo: TipoFixo, chave: string, rituais: RitualAviso[]) {
  return rituais.some((r) => r.tipo === tipo && r.chave === chave && (tipo === "mes"
    ? typeof (r.notas as { nota?: unknown } | null)?.nota === "number" // a revisão conta como feita com a nota
    : !!r.concluido_em));
}

/**
 * Os avisos fixos que saem neste minuto: o horário chegou (há no máximo 30 minutos),
 * o dia é o certo e o ritual ainda não foi feito.
 */
export function avisosFixos(agora: Date, salvo: unknown, rituais: RitualAviso[], temporadas: TemporadaAviso[], modoJogo: boolean): Aviso[] {
  const prefs = prefsAvisos(salvo);
  const { dia, minutos, dow } = partesLocais(agora);
  const saem: Aviso[] = [];
  for (const tipo of Object.keys(prefs) as TipoFixo[]) {
    const p = prefs[tipo];
    if (!p.ligado) continue;
    const desde = minutos - emMinutos(p.hora);
    if (desde < 0 || desde >= JANELA_MIN) continue;
    if (tipo === "rodada" && (dow !== 5 || !temporadas.some((t) => t.inicio <= dia && dia <= t.fim))) continue;
    if (tipo === "mes" && dia !== penultimoDiaDoMes(dia)) continue;
    if (ritualFeito(tipo, chaveDoRitual(tipo, dia), rituais)) continue;
    const texto = tipo === "rodada" && !modoJogo ? TEXTO_REVISAO_SEMANA : TEXTO_FIXO[tipo];
    saem.push({ chave: `fixo:${tipo}:${dia}`, ...texto });
  }
  return saem;
}

// ---------- Missões e bilhetes ----------

export const NOME_AREA_AVISO: Record<string, string> = {
  trabalho: "Trabalho", conhecimento: "Conhecimento", financas: "Finanças", corpo: "Corpo",
  marido: "Marido", pai: "Pai", fe: "Fé", lazer: "Lazer",
};

export interface MissaoAviso {
  id: string; titulo: string; status: string; area?: string | null; hora?: string | null;
  lembrar_em?: string | null; conta_id?: string | null;
}
export interface NotaAviso {
  id: string; titulo: string; area?: string | null; hora?: string | null; lembrar_em?: string | null;
  arquivada?: boolean; missao_id?: string | null;
  /** A nota do bilhete nunca entra no aviso: este campo existe só para provar isso nos testes. */
  texto?: string | null;
}

const corpoComHora = (hora: string | null | undefined, area: string | null | undefined) =>
  [hora ? `às ${hora.slice(0, 5)}` : null, area ? NOME_AREA_AVISO[area] ?? null : null].filter(Boolean).join(" · ");

/**
 * Aviso de uma missão que venceu. Conta do mês: "vence dia D", nunca o valor.
 * Missão feita ou arquivada não avisa.
 */
export function avisoDaMissao(m: MissaoAviso, agora: Date, diaVencimento?: number | null): Aviso | null {
  if (m.status === "feita" || m.status === "arquivada" || !venceu(m.lembrar_em, agora)) return null;
  const corpo = m.conta_id && diaVencimento ? `vence dia ${diaVencimento}` : corpoComHora(m.hora, m.area);
  return { chave: `missao:${m.id}:${m.lembrar_em}`, titulo: m.titulo, corpo, url: `/missoes/${m.id}` };
}

/** Aviso de um bilhete que venceu. Bilhete que virou tarefa avisa pela missão; arquivado não avisa. */
export function avisoDoBilhete(n: NotaAviso, agora: Date): Aviso | null {
  if (n.arquivada || n.missao_id || !venceu(n.lembrar_em, agora)) return null;
  return { chave: `nota:${n.id}:${n.lembrar_em}`, titulo: n.titulo, corpo: corpoComHora(n.hora, n.area), url: `/agenda/mural?nota=${n.id}` };
}

/** Limite do botão "Testar": 5 por hora. */
export const TESTES_POR_HORA = 5;
export const AVISO_TESTE = { titulo: "Cerne", corpo: "Os avisos estão funcionando neste aparelho.", url: "/ajustes/avisos" };
