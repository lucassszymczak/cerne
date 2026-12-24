// Janela 1 · J1c: contas do mês (regras puras, usadas pelo app e pela função avisos).
// Cada conta vira a missão "Pagar <nome>" no dia do aviso, em Finanças. Pagar é concluir a missão.
// O valor nunca vai para o título nem para o aviso.
import { idDe } from "./ids.ts";
import { instanteLocal, lembrarEm, partesLocais } from "./avisos.ts";

export type Conta = {
  id: string; nome: string; dia_vencimento: number; valor?: number | string | null;
  avisar_dias: number; hora_aviso: string; ativa: boolean; criado_em?: string;
};
type MissaoConta = { id: string; status: string; conta_id?: string | null; competencia?: string | null; data_planejada?: string | null; feita_em?: string | null };

export const AVISAR_DIAS = [0, 1, 2, 3, 5];
export const rotuloAvisarDias = (n: number) => (n === 0 ? "No dia" : n === 1 ? "1 dia antes" : `${n} dias antes`);

const pad = (n: number) => String(n).padStart(2, "0");
const somarDias = (dia: string, n: number) => new Date(Date.parse(dia + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
/** Dia 1 do mês de um dia. */
export const competenciaDe = (dia: string) => dia.slice(0, 7) + "-01";
/** Dia 1 do mês seguinte (ou de n meses depois). */
export function somarMesesComp(comp: string, n: number) {
  const t = Number(comp.slice(0, 4)) * 12 + Number(comp.slice(5, 7)) - 1 + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}-01`;
}
const ultimoDia = (comp: string) => new Date(Date.UTC(Number(comp.slice(0, 4)), Number(comp.slice(5, 7)), 0)).getUTCDate();

/** O vencimento no mês: o dia da conta, ou o último dia se o mês for mais curto. */
export const vencimentoNoMes = (diaVenc: number, comp: string) => `${comp.slice(0, 8)}${pad(Math.min(diaVenc, ultimoDia(comp)))}`;
/** O dia do aviso: o vencimento menos `avisar_dias` (pode cair no mês anterior). */
export const diaDoAviso = (c: Pick<Conta, "dia_vencimento" | "avisar_dias">, comp: string) => somarDias(vencimentoNoMes(c.dia_vencimento, comp), -c.avisar_dias);
export const horaDoAviso = (c: Pick<Conta, "hora_aviso">) => String(c.hora_aviso).slice(0, 5);

/** O id da missão de uma conta num mês: o mesmo no app e no servidor. */
export const idMissaoConta = (userId: string, contaId: string, comp: string) => idDe(userId, "conta", contaId, comp);

/** A missão "Pagar <nome>" de um mês. */
export function missaoDaConta(c: Conta, comp: string, userId: string) {
  const dia = diaDoAviso(c, comp), hora = horaDoAviso(c);
  return {
    id: idMissaoConta(userId, c.id, comp), titulo: `Pagar ${c.nome}`.slice(0, 200), area: "financas", status: "aberta", origem: "recorrente",
    conta_id: c.id, competencia: comp, data_planejada: dia, hora, antecedencia_min: 0, lembrar_em: lembrarEm(dia, hora, 0),
    notas: `vence dia ${Number(vencimentoNoMes(c.dia_vencimento, comp).slice(8))}`,
  };
}

/**
 * As missões que já deviam existir agora: conta ativa, o aviso já chegou e o vencimento
 * ainda não passou. Olha o mês atual e o seguinte (o aviso pode cair no mês anterior).
 * Conta criada depois do aviso e antes do vencimento: nasce na hora; depois do vencimento:
 * começa no mês seguinte.
 */
export function contasDevidas(contas: readonly Conta[], agora: Date): { conta: Conta; competencia: string }[] {
  const hoje = partesLocais(agora).dia;
  const atual = competenciaDe(hoje);
  const saida: { conta: Conta; competencia: string }[] = [];
  for (const c of contas) {
    if (!c.ativa) continue;
    for (const comp of [atual, somarMesesComp(atual, 1)]) {
      if (hoje > vencimentoNoMes(c.dia_vencimento, comp)) continue;
      if (instanteLocal(diaDoAviso(c, comp), horaDoAviso(c)).getTime() > agora.getTime()) continue;
      saida.push({ conta: c, competencia: comp });
    }
  }
  return saida;
}

/** Os próximos dias de aviso a partir de hoje ("23 jan", "23 fev", "23 mar"). */
export function proximosAvisos(c: Pick<Conta, "dia_vencimento" | "avisar_dias">, hoje: string, n = 3): string[] {
  const out: string[] = [];
  let comp = competenciaDe(hoje);
  for (let i = 0; out.length < n && i < 24; i++, comp = somarMesesComp(comp, 1)) {
    const d = diaDoAviso(c, comp);
    if (d >= hoje) out.push(d);
  }
  return out;
}

export type EstadoConta = "paga" | "aberta" | "por-vir" | "pausada";

const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

/** A linha de uma conta no mês (Dinheiro): estado e o texto, sem cobrança. */
export function linhaDaConta(c: Conta, comp: string, missoes: readonly MissaoConta[], agora: Date) {
  const hoje = partesLocais(agora).dia;
  const venc = vencimentoNoMes(c.dia_vencimento, comp);
  const aviso = diaDoAviso(c, comp);
  const missao = missoes.find((m) => m.conta_id === c.id && m.competencia === comp);
  const dia = `dia ${Number(venc.slice(8))}`;
  let estado: EstadoConta, texto: string;
  if (missao?.status === "feita") {
    estado = "paga";
    texto = `${dia} · paga${missao.feita_em ? ` em ${ddmm(partesLocais(new Date(missao.feita_em)).dia)}` : ""}`;
  } else if (!c.ativa && !missao) {
    estado = "pausada"; texto = `${dia} · pausada`;
  } else if (missao || hoje > venc) {
    estado = "aberta";
    texto = hoje > venc ? `${dia} · ainda aberta`
      : [dia, hoje === venc ? "vence hoje" : null, `missão aberta desde ${ddmm(missao!.data_planejada ?? aviso)}`].filter(Boolean).join(" · ");
  } else {
    estado = "por-vir"; texto = `${dia} · aviso em ${ddmm(aviso)}, ${horaDoAviso(c)}`;
  }
  return { conta: c, venc, aviso, missao, estado, texto, valor: c.valor == null || c.valor === "" ? null : Number(c.valor) };
}

/** As contas do mês, pelo vencimento, com os totais (as pausadas sem missão ficam fora dos totais). */
export function contasDoMes(contas: readonly Conta[], missoes: readonly MissaoConta[], agora: Date) {
  const comp = competenciaDe(partesLocais(agora).dia);
  const linhas = contas
    .filter((c) => c.ativa || missoes.some((m) => m.conta_id === c.id && m.competencia === comp))
    .map((c) => linhaDaConta(c, comp, missoes, agora))
    .sort((a, b) => a.venc.localeCompare(b.venc) || a.conta.nome.localeCompare(b.conta.nome));
  const total = linhas.reduce((s, l) => s + (l.valor ?? 0), 0);
  const pago = linhas.filter((l) => l.estado === "paga").reduce((s, l) => s + (l.valor ?? 0), 0);
  return {
    competencia: comp, linhas, pausadas: contas.filter((c) => !c.ativa && !linhas.some((l) => l.conta.id === c.id)),
    total, pago, aPagar: total - pago, pagas: linhas.filter((l) => l.estado === "paga").length,
  };
}
