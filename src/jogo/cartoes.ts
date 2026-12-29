// Cartões do seu dia (Etapa 8b): cada cartão é uma rotina (ou o Foco) e cada dia
// conta pela versão da rotina naquele dia. Nada aqui calcula dias seguidos.
import { diaLocal, diasEntre, domingoDe, somarDias } from "./datas";
import { registroDoDia, versaoFeita } from "./dia";
import type { Dia, Missao, RegistroRotina, Registros, Rotina } from "./tipos";
import { rotinaNoDia, type VersaoRotina } from "./versoes";

export type TipoCartao = "quantidade" | "simnao" | "evitar" | "sono" | "foco";
export const ID_FOCO = "foco";

export interface RotinaCartao extends Rotina {
  nome: string;
  tipo?: "fazer" | "evitar" | null;
  criado_em?: string | null;
}

export interface Cartao {
  /** id da rotina, ou "foco". */
  id: string;
  nome: string;
  tipo: TipoCartao;
  rotina?: RotinaCartao;
}

/** O que o cartão precisa ler. */
export interface DadosCartao {
  registros: Registros;
  /** Meta diária do Foco, em minutos (preferencias.meta_foco_min). */
  metaFocoMin: number;
}

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** O Sono é a rotina de minutos chamada "Sono": tem "Deitei" e "Acordei". */
export const ehSono = (r: Pick<RotinaCartao, "nome" | "unidade">) => r.unidade === "min" && normalizar(r.nome).startsWith("sono");

export function tipoDaRotina(r: RotinaCartao): TipoCartao {
  if (r.tipo === "evitar") return "evitar";
  if (ehSono(r)) return "sono";
  if (r.unidade && r.quantidade_completa != null) return "quantidade";
  return "simnao";
}

export const cartaoDaRotina = (r: RotinaCartao): Cartao => ({ id: r.id, nome: r.nome, tipo: tipoDaRotina(r), rotina: r });
export const CARTAO_FOCO: Cartao = { id: ID_FOCO, nome: "Foco", tipo: "foco" };

/**
 * Os cartões do Hoje, na ordem escolhida em Ajustes. Lista vazia: todas as rotinas
 * ativas, na ordem em que estão, e o Foco depois das 3 primeiras.
 */
export function cartoesDoHoje(rotinas: RotinaCartao[], escolha: readonly string[] | null | undefined): Cartao[] {
  // as mais antigas primeiro, para um cartão novo não passar na frente dos que já existiam
  const ativas = rotinas.filter((r) => r.ativa).sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
  if (!escolha || escolha.length === 0) {
    const lista = ativas.map(cartaoDaRotina);
    lista.splice(Math.min(3, lista.length), 0, CARTAO_FOCO);
    return lista;
  }
  const porId = new Map(ativas.map((r) => [r.id, r]));
  return escolha.flatMap((id) => (id === ID_FOCO ? [CARTAO_FOCO] : porId.has(id) ? [cartaoDaRotina(porId.get(id)!)] : []));
}

// ---------- Sono ----------

const emMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

/** Minutos dormidos, atravessando a meia-noite: 23:20 → 06:30 = 430. */
export function minutosDeSono(deitou: string, acordou: string) {
  let m = emMinutos(acordou) - emMinutos(deitou);
  if (m <= 0) m += 24 * 60;
  return m;
}

/** "7h10", "6h", "45 min". */
export function horasEMinutos(min: number) {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`;
}

/** Sono sempre em horas, nunca em minutos: 0 = "0h", 45 = "0h45", 450 = "7h30", 480 = "8h". */
export function horasDoSono(min: number) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`;
}

// ---------- Valor de cada dia ----------

/** Dia em que o cartão passou a existir: a primeira versão, a criação ou o primeiro registro. */
export function desdeDoCartao(c: Cartao, r: Registros): Dia | null {
  if (c.tipo === "foco") {
    const dias = r.blocos.map((b) => diaLocal(b.inicio)).sort();
    return dias[0] ?? null;
  }
  const rot = c.rotina!;
  const datas: Dia[] = [];
  for (const v of r.versoes ?? []) if (v.rotina_id === rot.id) datas.push(v.vale_de);
  if (rot.criado_em) datas.push(diaLocal(rot.criado_em));
  if (datas.length === 0) for (const g of r.registros) if (g.rotina_id === rot.id) datas.push(g.data);
  return datas.sort()[0] ?? null;
}

export interface ValorDoDia {
  /** O cartão existia neste dia. */
  existe: boolean;
  /** Quantidade (páginas, copos, minutos) ou 1/0 nos cartões de sim ou não. */
  valor: number;
  feito: "completa" | "minima" | null;
  meta: number | null;
  minima: number | null;
}

export const minutosDeFoco = (blocos: Registros["blocos"], dia: Dia) =>
  blocos.filter((b) => diaLocal(b.inicio) === dia).reduce((s, b) => s + (b.minutos_validos ?? 0), 0);

export const blocosConcluidos = (blocos: Registros["blocos"], dia: Dia) =>
  blocos.filter((b) => b.concluido && diaLocal(b.inicio) === dia).length;

export function valorNoDia(c: Cartao, d: DadosCartao, dia: Dia): ValorDoDia {
  const r = d.registros;
  if (c.tipo === "foco") {
    const valor = minutosDeFoco(r.blocos, dia);
    const feito = valor >= d.metaFocoMin ? "completa" : blocosConcluidos(r.blocos, dia) > 0 ? "minima" : null;
    return { existe: true, valor, feito, meta: d.metaFocoMin, minima: null };
  }
  const v = rotinaNoDia(c.rotina!, r.versoes as VersaoRotina[] | undefined, dia);
  if (!v || !v.ativa) return { existe: false, valor: 0, feito: null, meta: null, minima: null };
  const reg = registroDoDia(r.registros, v.id, dia);
  const feito = versaoFeita(v, reg);
  const quantidade = c.tipo === "quantidade" || c.tipo === "sono";
  return {
    existe: true,
    valor: quantidade ? reg?.quantidade ?? 0 : feito ? 1 : 0,
    feito,
    meta: v.quantidade_completa ?? null,
    minima: v.quantidade_minima ?? null,
  };
}

/** Os 7 dias da semana (domingo a sábado) do dia dado. */
export const semanaDoCartao = (c: Cartao, d: DadosCartao, hoje: Dia) =>
  Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(domingoDe(hoje), i);
    return { dia, ...valorNoDia(c, d, dia), futuro: dia > hoje };
  });

// ---------- Feitos hoje ----------

/**
 * "4 de 10 feitos hoje": os cartões do Hoje mais as missões do Top 3. A mínima já
 * vale; no Foco, um bloco concluído. É só informação, nunca condição.
 */
export function feitosHoje(cartoes: Cartao[], d: DadosCartao, top3: Array<Missao | null>, hoje: Dia) {
  let feitos = 0, total = 0;
  for (const c of cartoes) {
    const v = valorNoDia(c, d, hoje);
    if (!v.existe) continue;
    total++;
    if (v.feito) feitos++;
  }
  for (const m of top3) {
    if (!m) continue;
    total++;
    if (m.status === "feita") feitos++;
  }
  return { feitos, total };
}

// ---------- Dias sem ----------

export const MARCOS_DIAS_SEM = [7, 15, 21, 30] as const;

/**
 * "17 de 20 dias em janeiro": dias marcados no mês, entre os que já passaram (a
 * partir da criação do cartão). Escorregar não zera nada.
 */
export function diasSemNoMes(c: Cartao, d: DadosCartao, hoje: Dia) {
  const inicioMes = hoje.slice(0, 8) + "01";
  const desde = desdeDoCartao(c, d.registros) ?? hoje;
  const ultimo = somarDias(somarDias(inicioMes, 32).slice(0, 8) + "01", -1);
  const dias: Array<{ dia: Dia; estado: "feito" | "nao" | "hoje" | "futuro" | "antes" }> = [];
  let feitos = 0, total = 0;
  for (let dia = inicioMes; dia <= ultimo; dia = somarDias(dia, 1)) {
    if (dia > hoje) { dias.push({ dia, estado: "futuro" }); continue; }
    if (dia < desde) { dias.push({ dia, estado: "antes" }); continue; }
    total++;
    const f = !!valorNoDia(c, d, dia).feito;
    if (f) feitos++;
    dias.push({ dia, estado: f ? "feito" : dia === hoje ? "hoje" : "nao" });
  }
  return { feitos, total, dias, marcos: MARCOS_DIAS_SEM.map((m) => ({ dias: m, alcancado: feitos >= m })) };
}

/** "doce", de "Dias sem doce". */
export const habitoDoDiasSem = (nome: string) => nome.replace(/^dias\s+sem\s+/i, "").trim() || nome;

// ---------- Números do ano e da semana ----------

export function somaNoAno(c: Cartao, registros: RegistroRotina[], hoje: Dia) {
  const ano = hoje.slice(0, 4);
  return registros.filter((g) => g.rotina_id === c.id && g.data.startsWith(ano) && g.data <= hoje).reduce((s, g) => s + (g.quantidade ?? 0), 0);
}

export function diasFeitosNoAno(c: Cartao, d: DadosCartao, hoje: Dia) {
  let n = 0;
  for (let dia = hoje.slice(0, 4) + "-01-01"; dia <= hoje; dia = somarDias(dia, 1)) if (valorNoDia(c, d, dia).feito) n++;
  return n;
}

/** Minutos de foco de domingo até hoje. */
export function focoNaSemana(blocos: Registros["blocos"], hoje: Dia) {
  let m = 0;
  for (let dia = domingoDe(hoje); dia <= hoje; dia = somarDias(dia, 1)) m += minutosDeFoco(blocos, dia);
  return m;
}

/** Média de sono nas noites registradas dos últimos 7 dias (hoje incluído), ou null. */
export function mediaDeSono(c: Cartao, registros: RegistroRotina[], hoje: Dia) {
  const de = somarDias(hoje, -6);
  const q = registros.filter((g) => g.rotina_id === c.id && g.data >= de && g.data <= hoje && (g.quantidade ?? 0) > 0).map((g) => g.quantidade!);
  return q.length ? q.reduce((a, b) => a + b, 0) / q.length : null;
}

export const guardadoNoAno = (meses: Array<{ mes: Dia; guardado: number | string }>, hoje: Dia) =>
  meses.filter((m) => m.mes.startsWith(hoje.slice(0, 4)) && m.mes <= hoje).reduce((s, m) => s + Number(m.guardado), 0);

export const diaDoAno = (hoje: Dia) => diasEntre(hoje.slice(0, 4) + "-01-01", hoje) + 1;
export const diasNoAno = (hoje: Dia) => diasEntre(hoje.slice(0, 4) + "-01-01", `${+hoje.slice(0, 4) + 1}-01-01`);

// ---------- Leitura dos seus dados ----------

export const FRASE_POUCOS_DADOS = "Com mais uns dias de registro, aparece aqui o que os seus dados mostram.";
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const UNIDADES: Record<string, [string, string]> = {
  paginas: ["página", "páginas"], copos: ["copo", "copos"], min: ["min", "min"], km: ["km", "km"], vezes: ["vez", "vezes"],
};
export const unidadeDe = (u: string | null | undefined, n: number) => (u ? UNIDADES[u]?.[Math.round(n) === 1 ? 0 : 1] ?? u : "");
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (x: number) => Math.round(x * 100);
/** "a leitura", "o treino". */
const comArtigo = (nome: string) => {
  const n = nome.toLowerCase();
  return `${/a$/.test(n) || /ção$/.test(n) ? "a" : "o"} ${n}`;
};

interface Ponto { dia: Dia; valor: number; feito: boolean }

/** Os dias em que o cartão existia, de `de` a `ate`. */
function serie(c: Cartao, d: DadosCartao, de: Dia, ate: Dia): Ponto[] {
  const out: Ponto[] = [];
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    const v = valorNoDia(c, d, dia);
    if (v.existe) out.push({ dia, valor: v.valor, feito: !!v.feito });
  }
  return out;
}

const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const quantitativo = (c: Cartao) => c.tipo === "quantidade" || c.tipo === "sono" || c.tipo === "foco";

/** O que "feito" quer dizer no outro cartão da relação (no Sono: dormir a meta). */
function condicao(b: Cartao, d: DadosCartao, dia: Dia): boolean | null {
  const v = valorNoDia(b, d, dia);
  if (!v.existe) return null;
  if (b.tipo === "sono") return v.meta != null && v.valor > 0 ? v.valor >= v.meta : v.valor > 0 ? false : null;
  return !!v.feito;
}

/** Regra 1: relação entre dois cartões (10 dias de cada lado, 20 pontos ou mais). */
function relacao(a: Cartao, outros: Cartao[], d: DadosCartao, de: Dia, ate: Dia): string | null {
  const pa = serie(a, d, de, ate);
  let melhor: { b: Cartao; p1: number; p2: number; meta: number | null } | null = null;
  for (const b of outros) {
    if (b.id === a.id) continue;
    const com: boolean[] = [], sem: boolean[] = [];
    let meta: number | null = null;
    for (const p of pa) {
      const cnd = condicao(b, d, p.dia);
      if (cnd === null) continue;
      if (b.tipo === "sono") meta = valorNoDia(b, d, p.dia).meta;
      (cnd ? com : sem).push(p.feito);
    }
    if (com.length < 10 || sem.length < 10) continue;
    const p1 = com.filter(Boolean).length / com.length, p2 = sem.filter(Boolean).length / sem.length;
    if (Math.abs(p1 - p2) < 0.2) continue;
    if (!melhor || Math.abs(p1 - p2) > Math.abs(melhor.p1 - melhor.p2)) melhor = { b, p1, p2, meta };
  }
  if (!melhor) return null;
  const { b, p1, p2, meta } = melhor;
  const sujeito = a.tipo === "evitar" ? `Você ficou sem ${habitoDoDiasSem(a.nome).toLowerCase()}` : `${a.nome} entrou`;
  if (b.tipo === "sono" && meta != null)
    return `${sujeito} em ${pct(p1)}% das manhãs depois de dormir ${horasDoSono(meta)} ou mais, contra ${pct(p2)}% nas outras.`;
  return `${sujeito} em ${pct(p1)}% dos dias com ${b.nome.toLowerCase()}, contra ${pct(p2)}% nos outros.`;
}

/** Regra 2: dia da semana mais fraco nas últimas 8 semanas (4 ocorrências, 25 pontos abaixo). */
function diaMaisFraco(a: Cartao, d: DadosCartao, ate: Dia): string | null {
  const pa = serie(a, d, somarDias(ate, -55), ate);
  if (pa.length === 0) return null;
  const geral = pa.filter((p) => p.feito).length / pa.length;
  let pior: { dow: number; taxa: number } | null = null;
  for (let dow = 0; dow < 7; dow++) {
    const doDia = pa.filter((p) => new Date(p.dia + "T12:00:00Z").getUTCDay() === dow);
    if (doDia.length < 4) continue;
    const taxa = doDia.filter((p) => p.feito).length / doDia.length;
    if (geral - taxa >= 0.25 && (!pior || taxa < pior.taxa)) pior = { dow, taxa };
  }
  if (!pior) return null;
  const dia = maiuscula(SEMANA[pior.dow]);
  if (a.tipo === "evitar") return `${dia} é o dia em que ${habitoDoDiasSem(a.nome).toLowerCase()} mais aparece.`;
  return `${dia} é o dia em que ${comArtigo(a.nome)} mais fica de fora.`;
}

const formatar = (c: Cartao, x: number) => (c.tipo === "sono" ? horasDoSono(x) : `${Math.round(x)}`);
const porDia = (c: Cartao, x: number) =>
  c.tipo === "sono" ? "por noite" : c.tipo === "foco" ? "min por dia" : `${unidadeDe(c.rotina?.unidade, x)} por dia`;

/** Sono: só as noites registradas entram na média (noite sem registro não é noite de 0 min). */
const MIN_NOITES = 7;
const noitesRegistradas = (pa: Ponto[]) => pa.filter((p) => p.valor > 0);

/** Regra 3: as 2 últimas semanas contra as 2 anteriores (15% ou mais). */
function tendencia(a: Cartao, d: DadosCartao, ate: Dia): string | null {
  const p2 = serie(a, d, somarDias(ate, -13), ate), p1 = serie(a, d, somarDias(ate, -27), somarDias(ate, -14));
  if (p1.length < 14 || p2.length < 14) return null;
  if (quantitativo(a)) {
    const v1 = a.tipo === "sono" ? noitesRegistradas(p1) : p1, v2 = a.tipo === "sono" ? noitesRegistradas(p2) : p2;
    if (a.tipo === "sono" && (v1.length < MIN_NOITES || v2.length < MIN_NOITES)) return null;
    const m1 = media(v1.map((p) => p.valor)), m2 = media(v2.map((p) => p.valor));
    if (m1 <= 0 || Math.abs(m2 - m1) / m1 < 0.15 || formatar(a, m1) === formatar(a, m2)) return null;
    const verbo = m2 > m1 ? "subiu" : "caiu";
    const sujeito = a.tipo === "sono" ? "o sono" : comArtigo(a.nome);
    return `Nas últimas 2 semanas, ${sujeito} ${verbo} de ${formatar(a, m1)} para ${formatar(a, m2)} ${porDia(a, m2)}.`;
  }
  const s1 = p1.filter((p) => p.feito).length / 2, s2 = p2.filter((p) => p.feito).length / 2;
  if (s1 <= 0 || Math.abs(s2 - s1) / s1 < 0.15) return null;
  const n = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
  if (n(s1) === n(s2)) return null;
  const verbo = s2 > s1 ? (a.tipo === "evitar" ? "subiram" : "subiu") : a.tipo === "evitar" ? "caíram" : "caiu";
  if (a.tipo === "evitar") return `Nas últimas 2 semanas, os dias sem ${habitoDoDiasSem(a.nome).toLowerCase()} ${verbo} de ${n(s1)} para ${n(s2)} por semana.`;
  return `Nas últimas 2 semanas, ${comArtigo(a.nome)} ${verbo} de ${n(s1)} para ${n(s2)} dias por semana.`;
}

/** Regra 4: média de 14 dias contra a meta. */
function contraAMeta(a: Cartao, d: DadosCartao, ate: Dia): string | null {
  const pa = serie(a, d, somarDias(ate, -13), ate);
  if (pa.length === 0) return null;
  if (!quantitativo(a)) {
    const n = pa.filter((p) => p.feito).length;
    if (a.tipo === "evitar") return `Sem ${habitoDoDiasSem(a.nome).toLowerCase()} em ${n} dos últimos ${pa.length} dias.`;
    return `Feito em ${n} dos últimos ${pa.length} dias.`;
  }
  const vale = a.tipo === "sono" ? noitesRegistradas(pa) : pa;
  if (a.tipo === "sono" && vale.length < MIN_NOITES) return FRASE_POUCOS_DADOS;
  const m = media(vale.map((p) => p.valor));
  const meta = valorNoDia(a, d, ate).meta;
  const un = a.tipo === "sono" ? " por noite" : a.tipo === "foco" ? " min por dia" : ` ${unidadeDe(a.rotina?.unidade, m)}`;
  const base = `Média de ${formatar(a, m)}${un} nas últimas 2 semanas`;
  if (meta == null) return `${base}.`;
  const dif = Math.round(m) - meta;
  if (Math.abs(dif) < 1) return `${base}, na meta.`;
  const quanto = a.tipo === "sono" || a.tipo === "foco" ? horasEMinutos(Math.abs(dif)) : `${Math.abs(dif)}`;
  return `${base}, ${quanto} ${dif < 0 ? "abaixo" : "acima"} da meta.`;
}

/**
 * Uma frase sobre os dados do cartão, ou null. Usa os dias até ontem, então é a
 * mesma o dia inteiro. Tenta, nesta ordem: relação com outro cartão, dia da semana
 * mais fraco, tendência e média contra a meta. Descreve, nunca cobra.
 */
export function leituraDosDados(c: Cartao, outros: Cartao[], d: DadosCartao, hoje: Dia): string | null {
  const desde = desdeDoCartao(c, d.registros);
  if (!desde || diasEntre(desde, hoje) < 14) return FRASE_POUCOS_DADOS;
  const ate = somarDias(hoje, -1);
  return relacao(c, outros, d, somarDias(ate, -55), ate) ?? diaMaisFraco(c, d, ate) ?? tendencia(c, d, ate) ?? contraAMeta(c, d, ate);
}

// ---------- Levar ao Claude ----------

/**
 * Resumo do cartão para colar no Claude: só números, metas e datas. Nunca texto
 * do diário, de missões ou de notas (nem os textos das versões da rotina).
 */
export function resumoParaClaude(c: Cartao, d: DadosCartao, hoje: Dia): string {
  const ate = somarDias(hoje, -1), de = somarDias(hoje, -30);
  const pa = serie(c, d, de, ate);
  const v = valorNoDia(c, d, hoje);
  const feitos = pa.filter((p) => p.feito).length;
  const taxa = (dow: number) => {
    const x = pa.filter((p) => new Date(p.dia + "T12:00:00Z").getUTCDay() === dow);
    return x.length ? x.filter((p) => p.feito).length / x.length : null;
  };
  const taxas = Array.from({ length: 7 }, (_, i) => ({ dow: i, t: taxa(i) })).filter((x) => x.t !== null) as Array<{ dow: number; t: number }>;
  const forte = taxas.length ? taxas.reduce((a, b) => (b.t > a.t ? b : a)) : null;
  const fraco = taxas.length ? taxas.reduce((a, b) => (b.t < a.t ? b : a)) : null;
  const dias = forte && fraco && forte.t !== fraco.t ? `, dia mais forte ${SEMANA[forte.dow]}, mais fraco ${SEMANA[fraco.dow]}` : "";
  let meta: string, mediaTxt = "";
  if (c.tipo === "sono") {
    meta = `meta de ${horasDoSono(v.meta ?? 0)} por noite${v.minima ? ` (mínima ${horasDoSono(v.minima)})` : ""}`;
    const noites = pa.filter((p) => p.valor > 0);
    if (noites.length) mediaTxt = `, média de ${horasDoSono(media(noites.map((p) => p.valor)))} por noite`;
  } else if (c.tipo === "foco") {
    meta = `meta de ${horasEMinutos(d.metaFocoMin)} de foco por dia`;
    mediaTxt = `, média de ${Math.round(media(pa.map((p) => p.valor)))} min por dia`;
  } else if (c.tipo === "quantidade") {
    const u = c.rotina?.unidade;
    meta = `meta de ${v.meta} ${unidadeDe(u, v.meta ?? 0)} por dia${v.minima != null ? ` (mínima ${v.minima})` : ""}`;
    mediaTxt = `, média de ${Math.round(media(pa.map((p) => p.valor)))} ${unidadeDe(u, 2)}`;
  } else if (c.tipo === "evitar") {
    const mes = diasSemNoMes(c, d, hoje);
    meta = `conto os dias sem ${habitoDoDiasSem(c.nome).toLowerCase()} no mês (${mes.feitos} de ${mes.total} até hoje)`;
  } else {
    meta = "fazer todo dia, com versão completa ou mínima";
  }
  const objetivo = c.tipo === "evitar" ? "ficar sem com mais frequência" : "ter mais constância";
  return `Meu cartão ${c.nome} no Cerne: ${meta}. Nos últimos ${pa.length} dias: feito em ${feitos} dias${mediaTxt}${dias}. Me ajude a montar um plano simples para ${objetivo}.`;
}
