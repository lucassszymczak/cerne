// "Como o jogo conta" (Etapa 7b): as regras lidas das constantes do motor, nunca
// escritas à mão. Mudar um peso em src/jogo/ muda este texto sozinho.
import {
  CORINGAS_POR_MES, OURO, OURO_DO_MARCO, OURO_DO_PREMIO, RODADAS_POR_TEMPORADA, TETO_XP_DIA, XP,
  custoDoNivel, custoDoNivelDaArea, ITENS_PARA_VENCER, NIVEL_DA_AREA, faseDaArvore, marcosDoPasse, metaDaRodada, rodadasPremioCompleto, type FaseArvore,
} from "../jogo";
import { MARCOS_PADRAO } from "./padroes";

export interface BlocoRegra { id: string; titulo: string; itens: string[] }

const mais = (n: number, unidade: string) => `+${n} ${unidade}`;

/** Faixas de dias vencidos de cada fase, a partir de `faseDaArvore`: "broto com 1 a 2". */
function faixasDasFases(leve: boolean, meta: number) {
  const faixas = new Map<FaseArvore, number[]>();
  for (let n = 0; n < meta; n++) {
    const f = faseDaArvore({ diasVencidos: n, leve, status: "em_andamento" });
    faixas.set(f, [...(faixas.get(f) ?? []), n]);
  }
  const nome: Record<FaseArvore, string> = { semente: "semente", broto: "broto", muda: "muda", arvore: "árvore" };
  const partes = [...faixas].map(([f, ns]) => {
    const de = ns[0], ate = ns[ns.length - 1];
    return `${nome[f]} com ${de === ate ? de : `${de} a ${ate}`}`;
  });
  return `${partes.join(", ")} e ${nome[faseDaArvore({ diasVencidos: meta, leve, status: "vencida" })]} com a rodada vencida (${meta})`;
}

/** Custo dos primeiros níveis: "do 1 para o 2: 120 XP; do 2 para o 3: 140 XP…" */
export function custosDosNiveis(quantos = 5, custo = custoDoNivel) {
  return Array.from({ length: quantos }, (_, i) => `do ${i + 1} para o ${i + 2}: ${custo(i + 1)} XP`).join("; ");
}

export function regrasDoJogo(total = RODADAS_POR_TEMPORADA): BlocoRegra[] {
  const metaNormal = metaDaRodada({ numero: 0, inicio: "", fim: "", semanas_leves: [] }, 1);
  const metaLeve = metaDaRodada({ numero: 0, inicio: "", fim: "", semanas_leves: [1] }, 1);
  const marcos = marcosDoPasse(MARCOS_PADRAO, 0, total);
  const passo = custoDoNivel(2) - custoDoNivel(1);
  return [
    {
      id: "xp", titulo: "XP",
      itens: [
        `Rotina feita, completa ou mínima: ${mais(XP.rotina, "XP")}.`,
        `Missão concluída: ${mais(XP.missao, "XP")}. A missão principal: ${mais(XP.missaoPrincipal, "XP")}.`,
        `Foco: ${mais(XP.focoPor10Min, "XP")} a cada 10 minutos inteiros.`,
        `Escrita: ${mais(XP.escritaPor100Palavras, "XP")} a cada 100 palavras da página.`,
        `Fase de projeto concluída: ${mais(XP.fase, "XP")}. Projeto concluído: ${mais(XP.projeto, "XP")}.`,
        `Combo completo no dia: +${Math.round(XP.comboBonus * 100)}% sobre o XP das rotinas do combo, arredondado para cima.`,
        `Teto: ${TETO_XP_DIA} XP por dia, na ordem em que o XP entra. O que passa do teto não conta.`,
      ],
    },
    {
      id: "dia", titulo: "Dia vencido",
      itens: [
        `Um dia é vencido com ${ITENS_PARA_VENCER} itens da sua lista, quaisquer que sejam.`,
        "A lista tem a missão principal e as rotinas que você marcar, quantas quiser. Você muda em Ajustes › O que vence o dia.",
        "A versão mínima de uma rotina vale o mesmo que a completa para vencer o dia.",
      ],
    },
    {
      id: "rodada", titulo: "Rodada e coringa",
      itens: [
        `A rodada é a semana, de domingo a sábado. Ela é vencida com ${metaNormal} dias vencidos, ou ${metaLeve} nas semanas leves.`,
        `Coringa: ${CORINGAS_POR_MES} por mês. Cobre um dia não vencido, de hoje ou de ontem, e o dia conta como vencido.`,
      ],
    },
    {
      id: "ouro", titulo: "Ouro",
      itens: [
        `Dia vencido: ${mais(OURO.diaVencido, "ouro")}.`,
        `Rodada vencida: ${mais(OURO.rodadaVencida, "ouro")}.`,
        `Projeto concluído: ${mais(OURO.projetoConcluido, "ouro")}.`,
        `Marcos do passe: ${mais(OURO_DO_MARCO[4], "ouro")} no primeiro e ${mais(OURO_DO_MARCO[8], "ouro")} no segundo.`,
        `Baú da rodada vencida: ${mais(OURO_DO_PREMIO.ouro20, "ouro")}, ${mais(OURO_DO_PREMIO.ouro40, "ouro")} ou um cupom de metade do preço na loja.`,
        "O saldo nunca fica negativo, e nada tira o ouro que você ganhou.",
      ],
    },
    {
      id: "niveis", titulo: "Níveis",
      itens: [
        `Custo de cada nível: ${custosDosNiveis()}. Depois, +${passo} XP a cada nível.`,
        "O nível geral soma o XP da temporada.",
        `Cada área tem o seu nível: ${custosDosNiveis(4, custoDoNivelDaArea)}. Depois, +${NIVEL_DA_AREA.aMais} XP a cada nível.`,
      ],
    },
    {
      id: "passe", titulo: "Passe, baú e floresta",
      itens: [
        `Nesta temporada de ${total} rodadas: marcos nas semanas ${marcos.map((m) => m.semanaReal).join(", ")}, com ${marcos.map((m) => m.rodadas_necessarias).join(", ")} rodadas vencidas.`,
        `Prêmio da temporada: versão completa com ${rodadasPremioCompleto(total)} rodadas vencidas ou mais; com menos, a versão mínima.`,
        "Cada rodada vencida abre um baú, com o prêmio sorteado para aquela semana.",
        `Árvore da rodada: ${faixasDasFases(false, metaNormal)}.`,
        `Na semana leve: ${faixasDasFases(true, metaLeve)}.`,
        "Rodada que não vence fica como muda, para sempre. Nada murcha nem some.",
      ],
    },
  ];
}

export const ULTIMO_PARAGRAFO_REGRAS = "Estas regras só mudam numa nova versão do app, com a sua decisão.";
