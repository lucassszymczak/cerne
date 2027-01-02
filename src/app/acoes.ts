// Ações que gravam: sempre pelo Sync (aparelho primeiro, depois o servidor).
import type { Sync } from "../dados/sync";
import type { Area, Dia, Missao, Projeto, RegistroRotina, Rotina, VersaoRotina, NotasRevisao } from "../jogo";
import { instanteDaCorrecao, minutosDeSono, mudouOQueConta, versaoDeHoje, podeLancar, contasDevidas, missaoDaConta, type Conta } from "../jogo";
import type { Linha } from "../dados/tabelas";
import { idDe } from "./ids";
import { contarPalavras } from "../ui/maquina";
import { lerLeituraDoDia, moverLeitura, type Livro } from "../jogo/livros";
export { contarPalavras };

export const novoId = () => crypto.randomUUID();
const agoraIso = () => new Date().toISOString();

export function anotar(sync: Sync, titulo: string, origem: "manual" | "atalho" = "manual") {
  const t = titulo.trim();
  if (!t) return null;
  return sync.gravar("missoes", { id: novoId(), titulo: t, status: "entrada", origem });
}

/**
 * Põe a missão na posição do Top 3 do dia (ou tira, com posição null).
 * Se outra missão ocupa a posição, as duas trocam de lugar. A missão que sai
 * passa primeiro por "sem posição", para o banco nunca ver duas missões na
 * mesma posição.
 */
export async function moverNoTop3(sync: Sync, missoes: Missao[], missaoId: string, dia: Dia, posicao: number | null) {
  const m = missoes.find((x) => x.id === missaoId);
  if (!m) return;
  const anterior = m.data_planejada === dia ? (m.posicao_top3 ?? null) : null;
  if (anterior === posicao && m.data_planejada === dia) return;
  const ocupante = posicao
    ? missoes.find((x) => x.id !== missaoId && x.data_planejada === dia && x.posicao_top3 === posicao && x.status !== "arquivada")
    : undefined;

  if (ocupante) {
    // a missão que se move sai da posição antiga primeiro
    if (anterior) await sync.gravar("missoes", { id: m.id, posicao_top3: null }, { passoIntermediario: true });
    await sync.gravar("missoes", { id: ocupante.id, posicao_top3: anterior });
  }
  await sync.gravar("missoes", {
    id: m.id,
    data_planejada: dia,
    posicao_top3: posicao,
    status: m.status === "entrada" ? "aberta" : m.status,
  });
}

/** Primeira posição livre do Top 3 no dia (ou null se está cheio). */
export function posicaoLivre(missoes: Missao[], dia: Dia): number | null {
  const usadas = new Set(missoes.filter((x) => x.data_planejada === dia && x.status !== "arquivada").map((x) => x.posicao_top3));
  return [1, 2, 3].find((p) => !usadas.has(p)) ?? null;
}

/**
 * Conclui ou reabre. `dia` (prazo de correção): concluir a missão de ontem grava
 * `feita_em` às 21:00 de ontem, para contar no dia certo e no teto daquele dia.
 */
export function concluirMissao(sync: Sync, id: string, feita: boolean, dia?: Dia, hoje?: Dia) {
  const feita_em = dia && hoje ? instanteDaCorrecao(dia, hoje) : agoraIso();
  return sync.gravar("missoes", feita ? { id, status: "feita", feita_em } : { id, status: "aberta", feita_em: null });
}

/** Arquiva uma missão não feita: sai das listas e do Top 3. */
export const arquivarMissao = (sync: Sync, id: string) => sync.gravar("missoes", { id, status: "arquivada", posicao_top3: null });

/** Restaurar devolve a missão arquivada para Abertas, fora do Top 3. */
export const restaurarMissao = (sync: Sync, id: string) => sync.gravar("missoes", { id, status: "aberta", posicao_top3: null });

// ---------- Rotinas (Etapa 7: os campos que contam valem a partir de hoje) ----------

/**
 * Grava a rotina (o estado atual, que as telas usam) e, se algum campo que conta
 * mudou (ou é rotina nova), a versão com `vale_de = hoje`, reaproveitando a de
 * hoje se já existe.
 */
export async function gravarRotina(sync: Sync, todas: Rotina[], versoes: VersaoRotina[], dados: Partial<Rotina> & { id: string } & Record<string, unknown>, hoje: Dia) {
  const antes = todas.find((r) => r.id === dados.id);
  const depois = { ...antes, ...dados } as Rotina;
  await sync.gravar("rotinas", dados as Linha);
  const semVersao = !versoes.some((v) => v.rotina_id === dados.id);
  if (!antes || semVersao || mudouOQueConta(antes, depois)) {
    await sync.gravar("rotinas_versoes", versaoDeHoje(depois, versoes, hoje, novoId) as unknown as Linha);
  }
}

/** Uma rotina com dias registrados não se apaga: desativa a partir de hoje. */
export const rotinaTemRegistros = (registros: RegistroRotina[], rotinaId: string) => registros.some((g) => g.rotina_id === rotinaId);

/** Apaga só rotina sem registro (as versões dela vão junto). */
export async function apagarRotina(sync: Sync, registros: RegistroRotina[], versoes: VersaoRotina[], rotinaId: string) {
  if (rotinaTemRegistros(registros, rotinaId)) return false;
  for (const v of versoes.filter((x) => x.rotina_id === rotinaId)) await sync.apagar("rotinas_versoes", v.id);
  await sync.apagar("rotinas", rotinaId);
  return true;
}

export type Destino =
  | { tipo: "top3"; dia: Dia }
  | { tipo: "dia"; dia: Dia }
  | { tipo: "projeto"; projetoId: string }
  | { tipo: "fila" }
  | { tipo: "apagar" };

/** Triagem da caixa de entrada: a área e o destino. */
export async function triar(sync: Sync, missoes: Missao[], projetos: Projeto[], m: Missao, area: Area | null, destino: Destino) {
  switch (destino.tipo) {
    case "apagar":
      return sync.apagar("missoes", m.id);
    case "fila":
      // ideia sem largada: vira um projeto na fila de ideias
      await sync.gravar("projetos", { id: novoId(), nome: m.titulo, area, status: "fila" });
      return sync.apagar("missoes", m.id);
    case "projeto": {
      const p = projetos.find((x) => x.id === destino.projetoId);
      return sync.gravar("missoes", { id: m.id, status: "aberta", projeto_id: destino.projetoId, area: p?.area ?? area });
    }
    case "dia":
      return sync.gravar("missoes", { id: m.id, status: "aberta", area, data_planejada: destino.dia, posicao_top3: null });
    case "top3": {
      await sync.gravar("missoes", { id: m.id, area });
      const pos = posicaoLivre(missoes, destino.dia);
      return moverNoTop3(sync, [...missoes.filter((x) => x.id !== m.id), { ...m, area }], m.id, destino.dia, pos);
    }
  }
}

export interface Largada {
  nome: string;
  area: Area;
  objetivo: string;
  dataFim: Dia;
  entregaMinima: string;
  fases: string[];
  /** Meta do ano (opcional, Etapa 8c). */
  metaId?: string | null;
  primeiraAcao: string;
}

/**
 * Ritual de largada: o projeto nasce ativo com as fases, e a primeira ação vira
 * missão de hoje. Se vier da fila de ideias, a ideia é promovida.
 */
export async function largar(sync: Sync, l: Largada, hoje: Dia, ideiaId?: string) {
  const id = ideiaId ?? novoId();
  await sync.gravar("projetos", {
    id, nome: l.nome.trim(), area: l.area, objetivo: l.objetivo.trim(), data_fim: l.dataFim,
    entrega_minima: l.entregaMinima.trim(), primeira_acao: l.primeiraAcao.trim(), status: "ativo",
    ...(l.metaId ? { meta_id: l.metaId } : {}),
  });
  const fases = l.fases.map((t) => t.trim()).filter(Boolean);
  for (const [i, titulo] of fases.entries()) {
    await sync.gravar("fases", { id: novoId(), projeto_id: id, ordem: i + 1, titulo });
  }
  await sync.gravar("missoes", {
    id: novoId(), titulo: l.primeiraAcao.trim(), area: l.area, status: "aberta", data_planejada: hoje, projeto_id: id, origem: "manual",
  });
  return id;
}

export const concluirFase = (sync: Sync, faseId: string, feita: boolean) =>
  sync.gravar("fases", { id: faseId, concluida_em: feita ? agoraIso() : null });

export const concluirProjeto = (sync: Sync, projetoId: string, aprendizado: string) =>
  sync.gravar("projetos", { id: projetoId, status: "concluido", aprendizado: aprendizado.trim(), concluido_em: agoraIso() });

/** Arquivar libera a vaga, sem XP. */
export const arquivarProjeto = (sync: Sync, projetoId: string) => sync.gravar("projetos", { id: projetoId, status: "arquivado" });

export const LIMITE_ATIVOS = 3;
export const vagasLivres = (projetos: Projeto[]) => Math.max(0, LIMITE_ATIVOS - projetos.filter((p) => p.status === "ativo").length);

// ---------- Rotinas ----------

export const idRegistro = (sync: Sync, rotinaId: string, dia: Dia) => idDe(sync.userId, "registro", rotinaId, dia);

/**
 * Biblioteca (Etapa 4b): no hábito contado em páginas, o livro em leitura anda junto. O registro do dia guarda
 * quanto cada livro andou (detalhe.livros); desfazer devolve essas páginas ao livro certo, antes de apagar o
 * registro. As outras rotinas não mudam. Devolve o detalhe a gravar e o livro que chegou à última página.
 */
async function levarAoLivro(sync: Sync, registroId: string, depois: number) {
  const reg = await sync.obter<Linha & { quantidade?: number | null; detalhe?: Record<string, unknown> | null }>("rotinas_registro", registroId);
  const antes = reg?.quantidade ?? 0;
  const livros = await sync.listar<Linha & Livro>("livros");
  const r = moverLeitura(antes, depois, lerLeituraDoDia(reg?.detalhe), livros);
  for (const m of r.mudancas) await sync.gravar("livros", m);
  const resto = { ...(reg?.detalhe ?? {}) };
  delete resto.livros;
  const detalhe = Object.keys(r.leitura).length ? { ...resto, livros: r.leitura } : Object.keys(resto).length ? resto : null;
  return { detalhe, chegouAoFim: r.chegouAoFim };
}
const contaPaginas = (rotina: Rotina) => rotina.unidade === "paginas";

/** Marca a rotina no dia (completa ou mínima) ou desmarca (null). */
export async function marcarRotina(sync: Sync, rotina: Rotina, dia: Dia, versao: "completa" | "minima" | null) {
  const id = idRegistro(sync, rotina.id, dia);
  const quantidade = rotina.unidade ? (versao === "completa" ? rotina.quantidade_completa : rotina.quantidade_minima) ?? null : null;
  const leitura = contaPaginas(rotina) ? await levarAoLivro(sync, id, versao ? quantidade ?? 0 : 0) : null;
  if (!versao) return sync.apagar("rotinas_registro", id);
  return sync.gravar("rotinas_registro", { id, rotina_id: rotina.id, data: dia, versao, quantidade, ...(leitura ? { detalhe: leitura.detalhe } : {}) });
}

/** Soma (ou tira) quantidade numa rotina com meta: "+1 página", "+5 páginas", minutos do foco. */
export async function somarQuantidade(sync: Sync, rotina: Rotina, dia: Dia, atual: RegistroRotina | undefined, delta: number) {
  const q = Math.max(0, (atual?.quantidade ?? 0) + delta);
  const id = idRegistro(sync, rotina.id, dia);
  const leitura = contaPaginas(rotina) ? await levarAoLivro(sync, id, q) : null;
  if (q === 0) { await sync.apagar("rotinas_registro", id); return leitura; }
  const versao = rotina.quantidade_completa != null && q >= rotina.quantidade_completa ? "completa" : "minima";
  await sync.gravar("rotinas_registro", { id, rotina_id: rotina.id, data: dia, versao, quantidade: q, ...(leitura ? { detalhe: leitura.detalhe } : {}) });
  return leitura;
}

/** Sono (Etapa 8b): a noite fica no dia em que você acorda; a quantidade é a diferença. */
export function gravarSono(sync: Sync, rotina: Rotina, dia: Dia, deitou: string, acordou: string) {
  const quantidade = minutosDeSono(deitou, acordou);
  const versao = rotina.quantidade_completa != null && quantidade >= rotina.quantidade_completa ? "completa" : "minima";
  return sync.gravar("rotinas_registro", { id: idRegistro(sync, rotina.id, dia), rotina_id: rotina.id, data: dia, versao, quantidade, detalhe: { deitou, acordou } });
}

/** Dias sem: "Hoje fiquei sem" marca o dia; "Escorreguei" só tira a marca de hoje. Nada zera. */
export const fiqueiSem = (sync: Sync, rotina: Rotina, dia: Dia) => marcarRotina(sync, rotina, dia, "completa");
export const escorreguei = (sync: Sync, rotina: Rotina, dia: Dia) => marcarRotina(sync, rotina, dia, null);

/** Os cartões novos da Etapa 8 (Sono, Água e Dias sem), criados só quando o Lucas confirma. */
export type CartaoNovo = { tipo: "sono" | "agua" | "diasSem"; area: Area; habito?: string };
export function rotinaDoCartaoNovo(c: CartaoNovo, id: string): Partial<Rotina> & { id: string } & Record<string, unknown> {
  const comum = { id, area: c.area, conta_para_o_dia: false, combo_id: null, ordem_no_combo: null, ativa: true };
  if (c.tipo === "sono") return { ...comum, nome: "Sono", tipo: "fazer", unidade: "min", quantidade_completa: 450, quantidade_minima: 360, versao_completa: "7h30 de sono", versao_minima: "6h de sono" };
  if (c.tipo === "agua") return { ...comum, nome: "Água", tipo: "fazer", unidade: "copos", quantidade_completa: 8, quantidade_minima: 4, versao_completa: "8 copos", versao_minima: "4 copos" };
  const habito = (c.habito ?? "").trim();
  return { ...comum, nome: `Dias sem ${habito}`, tipo: "evitar", unidade: null, quantidade_completa: null, quantidade_minima: null, versao_completa: `Um dia sem ${habito}`, versao_minima: `Um dia sem ${habito}` };
}

// ---------- Foco ----------
export interface NovoBloco {
  duracao: 45 | 90;
  area: Area;
  missao_id?: string | null;
  projeto_id?: string | null;
  rotina_id?: string | null;
}

export async function iniciarBloco(sync: Sync, b: NovoBloco, agora = new Date()) {
  const id = novoId();
  await sync.gravar("blocos_foco", {
    id, ...b, inicio: agora.toISOString(), termino_previsto: new Date(agora.getTime() + b.duracao * 60_000).toISOString(),
    concluido: false, minutos_validos: null,
  });
  return id;
}

/** Continuar depois da pausa: o término passa a ser agora + o que faltava. */
export const continuarBloco = (sync: Sync, id: string, restante: number, agora = new Date()) =>
  sync.gravar("blocos_foco", { id, termino_previsto: new Date(agora.getTime() + restante).toISOString() });

/** Fecha o bloco com os minutos válidos; na rotina em minutos, soma na rotina. */
export async function fecharBloco(sync: Sync, id: string, minutos: number, concluido: boolean,
  rotina?: { rotina: Rotina; dia: Dia; registro?: RegistroRotina }) {
  await sync.gravar("blocos_foco", { id, minutos_validos: minutos, concluido });
  if (rotina && rotina.rotina.unidade === "min" && minutos > 0) await somarQuantidade(sync, rotina.rotina, rotina.dia, rotina.registro, minutos);
}

// ---------- Rituais, check-in, coringa ----------
export const idRitual = (sync: Sync, tipo: string, chave: string) => idDe(sync.userId, "ritual", tipo, chave);

export const concluirRitual = (sync: Sync, tipo: "abertura" | "fechamento" | "rodada" | "temporada", chave: string, notas?: unknown) =>
  sync.gravar("rituais", { id: idRitual(sync, tipo, chave), tipo, chave, concluido_em: agoraIso(), ...(notas !== undefined ? { notas } : {}) });

/** O diário do dia, nas notas do fechamento. Não conclui o ritual: isso só o "Concluir fechamento" faz. */
export const gravarDiario = (sync: Sync, dia: Dia, notas: unknown) =>
  sync.gravar("rituais", { id: idRitual(sync, "fechamento", dia), tipo: "fechamento", chave: dia, notas });

export const gravarCheckin = (sync: Sync, dia: Dia, dados: { humor?: number | null; energia?: number | null }) =>
  sync.gravar("checkins", { id: idDe(sync.userId, "checkin", dia), data: dia, ...dados });

export const usarCoringa = (sync: Sync, dia: Dia) =>
  sync.gravar("coringas", { id: idDe(sync.userId, "coringa", dia), data_coberta: dia, usado_em: agoraIso() });


/** As linhas do fechamento entram na página do dia (no fim do texto). */
export async function anexarNaPagina(sync: Sync, dia: Dia, linhas: string[]) {
  const id = idDe(sync.userId, "pagina", dia);
  const atual = await sync.obter("paginas", id);
  const novo = linhas.map((l) => l.trim()).filter(Boolean).join("\n");
  if (!novo) return;
  const texto = [String(atual?.texto ?? "").trimEnd(), novo].filter(Boolean).join("\n\n");
  await sync.gravar("paginas", { id, data: dia, texto, palavras: contarPalavras(texto) });
}

/** Missão principal de um dia (fim de rodada: a de domingo). */
export async function definirPrincipal(sync: Sync, missoes: Missao[], dia: Dia, missaoId: string | null, tituloNovo?: string, area?: Area | null) {
  let id = missaoId;
  if (!id && tituloNovo?.trim()) {
    id = novoId();
    await sync.gravar("missoes", { id, titulo: tituloNovo.trim(), status: "aberta", area: area ?? null, data_planejada: dia, origem: "manual" });
    missoes = [...missoes, { id, status: "aberta", data_planejada: dia, area: area ?? null }];
  }
  if (id) await moverNoTop3(sync, missoes, id, dia, 1);
}

// ---------- Floresta, baú e conquistas (Etapa 5) ----------

/** Planta a espécie na rodada do domingo. Replantar só troca a espécie; a variação fica. */
export async function plantar(sync: Sync, temporadaId: string | null, domingo: Dia, especie: string) {
  const id = idDe(sync.userId, "plantio", domingo);
  const atual = await sync.obter("plantios", id);
  return sync.gravar("plantios", {
    id, temporada_id: temporadaId, rodada: domingo, especie,
    variacao: (atual?.variacao as number | undefined) ?? Math.floor(Math.random() * 1000),
    escolhida_em: agoraIso(),
  });
}

/**
 * Abre o baú da rodada vencida. O prêmio é o sorteio fixo da semana; abrir de
 * novo não muda nada. O cupom vale até o fim da temporada.
 */
export async function abrirBau(sync: Sync, domingo: Dia, premio: "ouro20" | "ouro40" | "cupom", validoAte: Dia) {
  const id = idDe(sync.userId, "bau", domingo);
  const atual = await sync.obter("baus", id);
  if (!atual?.aberto_em) await sync.gravar("baus", { id, rodada: domingo, premio, aberto_em: agoraIso() });
  if (premio === "cupom") {
    const cid = idDe(sync.userId, "cupom", domingo);
    if (!(await sync.obter("cupons", cid))) await sync.gravar("cupons", { id: cid, bau_id: id, desconto: 50, valido_ate: validoAte });
    return cid;
  }
  return null;
}

/** Registra uma conquista (nome e data). Devolve true se é nova. */
export async function registrarConquista(sync: Sync, chave: string, nome: string) {
  const id = idDe(sync.userId, "conquista", chave);
  if (await sync.obter("conquistas", id)) return false;
  await sync.gravar("conquistas", { id, chave, nome, ganha_em: agoraIso() });
  return true;
}

// ---------- Loja ----------

export async function resgatar(sync: Sync, itemId: string, preco: number, cupomId: string | null) {
  const id = novoId();
  const quando = agoraIso();
  await sync.gravar("resgates", { id, item_id: itemId, preco_pago: preco, cupom_id: cupomId, resgatado_em: quando });
  if (cupomId) await sync.gravar("cupons", { id: cupomId, usado_em: quando, resgate_id: id });
  return id;
}

/** Desfaz em até 24 h: o ouro volta e o cupom usado também. */
export async function desfazerResgate(sync: Sync, resgateId: string, cupomId: string | null | undefined) {
  await sync.gravar("resgates", { id: resgateId, desfeito_em: agoraIso() });
  if (cupomId) await sync.gravar("cupons", { id: cupomId, usado_em: null, resgate_id: null });
}

export const salvarItemLoja = (sync: Sync, item: { id?: string; nome: string; preco: number; ativo: boolean }) =>
  sync.gravar("loja_itens", { id: item.id ?? novoId(), nome: item.nome.trim(), preco: Math.max(1, Math.round(item.preco)), ativo: item.ativo });

/** Cartão criado entra no fim da ordem do Hoje, se a ordem já foi escolhida (lista vazia = todos). */
export async function incluirNoHoje(sync: Sync, escolha: readonly string[] | null | undefined, ids: string[]) {
  if (!escolha || escolha.length === 0 || ids.length === 0) return;
  await sync.gravar("preferencias", { id: sync.userId, cartoes_hoje: [...escolha, ...ids.filter((x) => !escolha.includes(x))] });
}

// ---------- Metas do ano (Etapa 8c) ----------

export const LIMITE_FOCO_TEMPORADA = 3;

export type MetaNova = {
  id?: string; ano: number; area: Area; titulo: string; contagem: string; rotina_id?: string | null; alvo: number; unidade?: string | null;
};

export async function gravarMeta(sync: Sync, m: MetaNova) {
  const id = m.id ?? novoId();
  await sync.gravar("metas", { ...m, id, rotina_id: m.rotina_id ?? null, unidade: m.unidade ?? null });
  return id;
}

export const arquivarMeta = (sync: Sync, id: string, arquivada = true) => sync.gravar("metas", { id, arquivada });

/** Meta manual: +1, −1 ou um valor digitado (nunca abaixo de zero). */
export const progressoManual = (sync: Sync, id: string, valor: number) =>
  sync.gravar("metas", { id, progresso_manual: Math.max(0, Math.round(valor * 100) / 100) });

/** Liga ou desliga uma meta do foco da temporada; no máximo 3 (o banco também trava). */
export async function focoDaTemporada(
  sync: Sync, ligacoes: Array<{ id: string; temporada_id: string; meta_id: string }>, temporadaId: string, metaId: string, ligar: boolean,
) {
  const daTemporada = ligacoes.filter((x) => x.temporada_id === temporadaId);
  const atual = daTemporada.find((x) => x.meta_id === metaId);
  if (!ligar) { if (atual) await sync.apagar("metas_temporada", atual.id); return true; }
  if (atual) return true;
  if (daTemporada.length >= LIMITE_FOCO_TEMPORADA) return false;
  await sync.gravar("metas_temporada", { id: novoId(), temporada_id: temporadaId, meta_id: metaId });
  return true;
}

// ---------- Agenda (Etapa 8d) ----------

/** O "+" da Agenda e a linha vazia da Folha do dia: uma missão aberta com data (e hora, se houver). */
export function criarMissaoNoDia(sync: Sync, titulo: string, dia: Dia, hora?: string | null, area?: Area | null, antecedencia?: number | null) {
  return sync.gravar("missoes", {
    id: novoId(), titulo: titulo.trim(), status: "aberta", data_planejada: dia, hora: hora || null, area: area ?? null, origem: "manual",
    antecedencia_min: hora ? antecedencia ?? null : null, // Janela 1: lembrar_em sai daqui na gravação
  });
}

// ---------- Dinheiro e Revisão do mês (Etapa 8e) ----------

/** Um lançamento por mês (o id sai do mês). Fora do prazo de correção, não grava. */
export async function lancarDinheiro(sync: Sync, mes: Dia, guardado: number, hoje: Dia, existente?: { id: string }) {
  if (!podeLancar(mes, hoje) || !(guardado >= 0)) return false;
  await sync.gravar("dinheiro_meses", { id: existente?.id ?? idDe(sync.userId, "dinheiro", mes), mes, guardado: Math.round(guardado * 100) / 100 });
  return true;
}

/** Revisão do mês: salva sozinha (o mês é o dia 1 do mês revisado). */
export const gravarRevisao = (sync: Sync, mes: Dia, notas: NotasRevisao) =>
  sync.gravar("rituais", { id: idRitual(sync, "mes", mes), tipo: "mes", chave: mes, notas, concluido_em: agoraIso() });

// ---------- Contas do mês (Janela 1 · J1c) ----------

/**
 * Pagar é concluir a missão "Pagar <nome>" do mês. Se ela ainda não existe (pagou antes
 * do aviso), nasce e é concluída na hora, com o mesmo id que o servidor usaria.
 */
export async function pagarConta(sync: Sync, conta: Conta, competencia: string, missoes: readonly { id: string; conta_id?: string | null; competencia?: string | null }[], paga: boolean) {
  const existente = missoes.find((m) => m.conta_id === conta.id && m.competencia === competencia);
  if (existente) return concluirMissao(sync, existente.id, paga);
  if (!paga) return;
  const m = missaoDaConta(conta, competencia, sync.userId);
  await sync.gravar("missoes", m as unknown as Linha);
  return concluirMissao(sync, m.id, true);
}

/** Grava a conta. Se a missão do mês já devia existir (aviso passado, antes do vencimento), ela nasce na hora. */
export async function salvarConta(sync: Sync, conta: Conta, missoes: readonly { conta_id?: string | null; competencia?: string | null }[], agora: Date) {
  await sync.gravar("contas", conta as unknown as Linha);
  for (const d of contasDevidas([conta], agora)) {
    if (missoes.some((m) => m.conta_id === conta.id && m.competencia === d.competencia)) continue;
    await sync.gravar("missoes", missaoDaConta(conta, d.competencia, sync.userId) as unknown as Linha);
  }
}

// ---------- Vida (Novo Cerne, Etapa 3) ----------

/** A nota é do Lucas: uma por área no mês de hoje. Meses anteriores são só para ver. */
export async function avaliarArea(sync: Sync, mes: Dia, area: Area, nota: number, hoje: Dia) {
  if (mes !== `${hoje.slice(0, 7)}-01` || !(nota >= 1 && nota <= 10)) return false;
  await sync.gravar("avaliacoes_vida", { id: idDe(sync.userId, "vida", mes, area), mes, area, nota: Math.round(nota) });
  return true;
}

/** "Criar missão" da Vida: uma missão aberta na área, planejada para amanhã. */
export async function missaoNaArea(sync: Sync, titulo: string, area: Area, amanha: Dia) {
  const t = titulo.trim();
  if (!t) return null;
  const id = novoId();
  await sync.gravar("missoes", { id, titulo: t, area, status: "aberta", data_planejada: amanha, origem: "manual" });
  return id;
}
