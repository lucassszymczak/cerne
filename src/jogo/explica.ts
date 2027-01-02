// Os textos dos botões de informação do Novo Cerne (01/01/2027). Saem das constantes do motor: mudar um
// peso muda a explicação. Com o modo jogo desligado, nenhuma linha fala de XP, ouro, nível ou dia vencido.
import { AREAS, type Area, type Rotina } from "./tipos";
import { ITENS_PARA_VENCER } from "./dia";
import { nivelDaArea } from "./nivel";
import { OURO } from "./ouro";
import { META_LEVE, META_NORMAL } from "./temporada";
import { TETO_XP_DIA, XP } from "./xp";

export type TemaInfo = "dia" | "rotina" | "habitos" | "top3" | "rodada" | "agenda" | "escrever" | "biblioteca" | "ano"
  | "vida" | "metas" | "temporada" | "loja" | "foco" | "missoes" | "diario" | "dinheiro";
export type RotinaInfo = Rotina & { nome: string; versao_completa?: string; versao_minima?: string; tipo?: string };
export interface DadosInfo {
  ligado: boolean;
  nomeDaArea: (a: Area) => string;
  xpPorArea: Record<Area, number>;
  rotina?: RotinaInfo;
  rotinas?: RotinaInfo[];
  /** Nome do combo de cada rotina, quando há. */
  combo?: (r: RotinaInfo) => string | undefined;
  lista?: { feitos: number; precisa: number };
}
export interface LinhaInfo { t: string; x: string }
export interface Info { titulo: string; linhas: LinhaInfo[]; niveis?: Array<{ area: Area; nivel: number; faltam: number; parte: number }>; itens?: LinhaInfo[] }

const mais = (n: number) => `+${n} XP`;
const ONDE = "Ajustes › O que vence o dia";

/** "Corpo está no nível 3. Faltam 12 XP para o 4." */
export function fraseDoNivel(xp: number, nome: string) {
  const n = nivelDaArea(xp);
  return `${nome} está no nível ${n.nivel}. ${n.faltam === 1 ? "Falta" : "Faltam"} ${n.faltam} XP para o ${n.nivel + 1}.`;
}
export const niveisDasAreas = (xp: Record<Area, number>) => AREAS.map((area) => { const n = nivelDaArea(xp[area] ?? 0); return { area, nivel: n.nivel, faltam: n.faltam, parte: n.xpNoNivel / n.custo }; });

function daRotina(r: RotinaInfo, d: DadosInfo): Info {
  const area = d.nomeDaArea(r.area), combo = d.combo?.(r);
  const evitar = r.tipo === "evitar";
  const linhas: LinhaInfo[] = [];
  if (!evitar && r.versao_completa && r.versao_minima) linhas.push({ t: "O que conta como feito", x: `Completa: ${r.versao_completa}. Mínima: ${r.versao_minima}. ${d.ligado ? "As duas valem o mesmo." : ""}`.trim() });
  if (evitar) linhas.push({ t: "O que conta como feito", x: "Marcar “Hoje fiquei sem”. Conta os dias no mês, nunca dias seguidos." });
  if (d.ligado) {
    linhas.push({ t: "Quanto vale", x: `${mais(XP.rotina)} em ${area} por dia.${combo ? ` No combo ${combo}, fazer todas no mesmo dia dá ${Math.round(XP.comboBonus * 100)}% a mais.` : ""}` });
    linhas.push({ t: "Vence o dia?", x: r.conta_para_o_dia ? `Sim. É um dos itens da sua lista; ${ITENS_PARA_VENCER} deles vencem o dia.` : `Não está na sua lista, mas dá XP. Para incluir: ${ONDE}.` });
    linhas.push({ t: `Nível de ${area}`, x: fraseDoNivel(d.xpPorArea[r.area] ?? 0, area) });
  } else linhas.push({ t: "Área", x: area });
  return { titulo: r.nome, linhas };
}

/** O texto de um botão de informação. */
export function explica(tema: TemaInfo, d: DadosInfo): Info {
  const so = (...l: Array<LinhaInfo | false>) => l.filter(Boolean) as LinhaInfo[];
  const j = d.ligado;
  const nv = j ? niveisDasAreas(d.xpPorArea) : undefined;
  switch (tema) {
    case "rotina": return daRotina(d.rotina!, d);
    case "dia": return j ? {
      titulo: "Vencer o dia",
      linhas: so(
        { t: "Como vencer", x: `Faça ${ITENS_PARA_VENCER} itens da sua lista, quaisquer que sejam. A lista tem a missão principal e as rotinas que você ligar em ${ONDE}.` },
        { t: "O que você ganha", x: `+${OURO.diaVencido} ouro, e a árvore da rodada cresce. Com ${META_NORMAL} dias vencidos na semana, você vence a rodada.` },
        { t: "O anel", x: "Mostra quanto do seu dia já foi feito: todos os cartões do Hoje e as missões do Top 3. É só informação." },
        { t: "Teto", x: `${TETO_XP_DIA} XP por dia. O que passar disso não conta.` }),
    } : { titulo: "O anel do dia", linhas: [{ t: "O que mostra", x: "Quanto do seu dia já foi feito: todos os cartões do Hoje e as missões do Top 3, com o mesmo peso. Água, sono e foco contam em parte." }] };
    case "habitos": return {
      titulo: "Hábitos", linhas: so(
        { t: "Como marcar", x: "Toque no círculo. No dia difícil, a versão mínima conta como feita." },
        j && { t: "Quanto vale", x: `${mais(XP.rotina)} por hábito, na área dele. Combo completo no dia dá ${Math.round(XP.comboBonus * 100)}% a mais.` }),
      itens: (d.rotinas ?? []).map((r) => ({ t: r.nome, x: `${d.nomeDaArea(r.area)}${j ? (r.conta_para_o_dia ? " · na sua lista" : " · só XP") : ""}` })),
    };
    case "top3": return { titulo: "Top 3", linhas: so(
      { t: "O que é", x: "As 3 missões do dia. A número 1 é a principal; as outras são opcionais." },
      j && { t: "Quanto vale", x: `Principal: ${mais(XP.missaoPrincipal)}. As outras: ${mais(XP.missao)} cada. O XP vai para a área da missão.` },
      j && { t: "Vence o dia?", x: `A principal é um dos itens da sua lista; ${ITENS_PARA_VENCER} itens vencem o dia.` }) };
    case "missoes": return { titulo: "Missões e projetos", linhas: so(
      { t: "Missão", x: "Algo que você precisa fazer. Sem área, fica na Caixa de entrada até você triar." },
      { t: "Projeto", x: "Um objetivo com fases. São até 3 ativos; o resto espera na fila." },
      j && { t: "Quanto vale", x: `Missão: ${mais(XP.missao)}. Principal do dia: ${mais(XP.missaoPrincipal)}. Fase de projeto: ${mais(XP.fase)}. Projeto concluído: ${mais(XP.projeto)} e +${OURO.projetoConcluido} ouro.` },
      j && { t: "Dica", x: "É o que mais faz uma área subir. Para melhorar uma área parada, crie uma missão nela." }) };
    case "foco": return { titulo: "Foco", linhas: so(
      { t: "O que é", x: "Um bloco de 45 ou 90 minutos numa coisa só." },
      j && { t: "Quanto vale", x: `${mais(XP.focoPor10Min)} a cada 10 minutos: 45 min dão ${Math.floor(45 / 10) * XP.focoPor10Min}, 90 min dão ${9 * XP.focoPor10Min}. Vai para a área do que você escolheu.` }) };
    case "escrever": return { titulo: "Escrever", linhas: so(
      { t: "O que é", x: "A sua escrita: crônicas, contos, o livro. O que aconteceu no dia vai no Diário." },
      j && { t: "Quanto vale", x: `${mais(XP.escritaPor100Palavras)} a cada 100 palavras, na área que você escolher ao fechar a página.` },
      { t: "Anel do dia", x: "Não entra: é só um atalho." }) };
    case "diario": return { titulo: "Diário", linhas: so(
      { t: "O que é", x: "O que você anota no fechamento do dia, com humor, energia e o que foi feito. Dá para escrever mais quando quiser." },
      { t: "Separado do Escrever", x: "Não pede área e não entra no seu livro." },
      j && { t: "Quanto vale", x: "Não dá XP. O diário é para lembrar, não para pontuar." }) };
    case "biblioteca": return { titulo: "Biblioteca", linhas: so(
      { t: "O que é", x: "Seus livros. As páginas marcadas na Leitura avançam o livro que você está lendo." },
      j && { t: "Quanto vale", x: `O XP vem do hábito Leitura (${mais(XP.rotina)} por dia), não do livro. Terminar um livro vira conquista.` }) };
    case "agenda": return { titulo: "Agenda", linhas: so(
      { t: "Compromisso", x: "É uma missão com dia e hora." },
      j && { t: "Quanto vale", x: `Concluir dá ${mais(XP.missao)} na área dele. Sem área, não dá XP.` }) };
    case "rodada": return { titulo: "Rodada", linhas: so(
      { t: "O que é", x: `A semana, de domingo a sábado. Você vence com ${META_NORMAL} dias vencidos; na semana leve, com ${META_LEVE}.` },
      { t: "O que você ganha", x: `+${OURO.rodadaVencida} ouro, um baú e uma árvore adulta na floresta. Se não der, a árvore fica como muda. Nada se perde.` }) };
    case "temporada": return { titulo: "Temporada e níveis", linhas: so(
      { t: "Roda de XP", x: "Mostra o que você fez em cada área na temporada. É diferente da roda da tela Vida, que é a nota que você dá." },
      { t: "Como uma área sobe", x: `Hábito: ${mais(XP.rotina)}. Missão: ${mais(XP.missao)}, principal ${mais(XP.missaoPrincipal)}. Foco: ${mais(XP.focoPor10Min)} a cada 10 min. Fase de projeto: ${mais(XP.fase)}.` }), niveis: nv };
    case "vida": return { titulo: "Vida", linhas: so(
      { t: "As notas", x: "Uma vez por mês, você dá de 1 a 10 para cada área. É a sua opinião; o app não calcula." },
      j && { t: "Notas e níveis", x: "O nível mostra o que você fez; a nota, como você sente. Nível alto com nota baixa pede uma conversa com você mesmo." }), niveis: nv };
    case "metas": return { titulo: "Metas do ano", linhas: so(
      { t: "Como avançam", x: "Sozinhas, pelos hábitos, foco, projetos ou dinheiro ligados a cada uma. Só a manual você atualiza." },
      { t: "Risco branco", x: "Onde o ano está hoje. Barra depois do risco: adiantado." },
      j && { t: "Quanto vale", x: "A meta não dá XP. O que dá é o que você faz por ela." }) };
    case "ano": return { titulo: "O ano", linhas: [{ t: "O que mostra", x: "Cada risco é um dia. Quanto mais alto, mais do seu dia foi feito." }] };
    case "loja": return { titulo: "Loja", linhas: [
      { t: "Como ganhar ouro", x: `Dia vencido: +${OURO.diaVencido}. Rodada vencida: +${OURO.rodadaVencida}. Projeto concluído: +${OURO.projetoConcluido}. O baú de cada rodada também pode dar ouro.` },
      { t: "Como gastar", x: "Resgate uma recompensa sua. Dá para desfazer em até 24 h." }] };
    case "dinheiro": return { titulo: "Dinheiro", linhas: so(
      { t: "Como funciona", x: "Uma vez por mês, anote quanto guardou. A tela mostra quanto falta e o ritmo." },
      j && { t: "Quanto vale", x: `Pagar uma conta é uma missão: ${mais(XP.missao)} em ${d.nomeDaArea("financas")}.` }) };
  }
}
