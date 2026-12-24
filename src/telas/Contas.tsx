// Janela 1 · J1c: Contas do mês em Dinheiro (design/janela1/03) e Nova conta / editar conta (04).
// Nada de "atrasada" nem de cobrança; valores em --tx, nunca em dourado.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconCheck, IconChevronLeft, IconMinus, IconPlus } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { novoId, pagarConta, salvarConta } from "../app/acoes";
import { AVISAR_DIAS, contasDoMes, diaLocal, diaDoAviso, horaDoAviso, proximosAvisos, rotuloAvisarDias, type Conta } from "../jogo";
import { useConfirmar } from "../ui/Confirmar";
import { lerReais, reais } from "./Dinheiro";
import { numero } from "../ui/textos";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MES3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const contasDe = (jogo: Jogo) => (jogo.tabelas.contas ?? []) as unknown as Conta[];
const reaisCentavos = (n: number) => (Number.isInteger(n) ? reais(n) : `R$ ${n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`);

// ---------- Contas do mês (em Dinheiro) ----------

export function ContasDoMes({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const contas = contasDe(jogo);
  const mes = contasDoMes(contas, jogo.missoes, jogo.agora);
  const nome = MESES[Number(mes.competencia.slice(5, 7)) - 1];
  if (contas.length === 0) {
    return (
      <section className="cartao" aria-labelledby="t-contas">
        <h2 id="t-contas">Contas do mês</h2>
        <span className="apoio">Cada conta vira a missão "Pagar …" no dia do aviso, em Finanças. Pagar é concluir a missão.</span>
        <Link to="/dinheiro/contas/nova" className="botao"><IconPlus size={18} stroke={1.9} aria-hidden="true" />Nova conta</Link>
      </section>
    );
  }
  return (
    <section className="cartao" aria-labelledby="t-contas">
      <div className="cartao-cab">
        <div><h2 id="t-contas">Contas de {nome}</h2></div>
        <span className="pilula estatica">{mes.pagas} de {mes.linhas.length} {mes.linhas.length === 1 ? "paga" : "pagas"}</span>
      </div>
      {mes.total > 0 && (
        <div>
          <div className="contas-total"><b>{reaisCentavos(mes.total)}</b><span className="apoio">no mês</span></div>
          <span className="apoio">{reaisCentavos(mes.pago)} {mes.pago === 1 ? "pago" : "pagos"} · {reaisCentavos(mes.aPagar)} a pagar</span>
        </div>
      )}
      <ul className="contas-lista">
        {mes.linhas.map((l) => {
          const paga = l.estado === "paga";
          // o passado não muda: conta paga num dia que já passou não se desmarca daqui
          const travada = paga && !!l.missao?.feita_em && diaLocal(l.missao.feita_em) < jogo.hoje;
          return (
            <li key={l.conta.id} className={`conta-linha${paga ? " paga" : ""}`}>
              <button type="button" role="checkbox" aria-checked={paga} className="conta-circulo" disabled={!sync || travada || (l.estado === "pausada")}
                aria-label={`${paga ? "Desmarcar" : "Pagar"} ${l.conta.nome}`}
                onClick={() => sync && pagarConta(sync, l.conta, mes.competencia, jogo.missoes, !paga)}>
                {paga && <IconCheck size={18} stroke={2.4} aria-hidden="true" />}
              </button>
              <Link to={`/dinheiro/contas/${l.conta.id}`} className="conta-txt">
                <span className="conta-nome">{l.conta.nome}</span>
                <span className="apoio">{l.texto}</span>
              </Link>
              {l.valor != null && <span className="conta-valor">{reaisCentavos(l.valor)}</span>}
            </li>
          );
        })}
      </ul>
      {mes.pausadas.length > 0 && (
        <span className="legenda">Pausadas: {mes.pausadas.map((c, i) => <span key={c.id}>{i > 0 ? ", " : ""}<Link to={`/dinheiro/contas/${c.id}`}>{c.nome}</Link></span>)}.</span>
      )}
      <span className="legenda">Cada conta vira a missão "Pagar …" no dia do aviso, em Finanças. Pagar é concluir a missão. Toque numa conta para editar ou pausar.</span>
      <Link to="/dinheiro/contas/nova" className="botao"><IconPlus size={18} stroke={1.9} aria-hidden="true" />Nova conta</Link>
    </section>
  );
}

// ---------- Nova conta e editar conta ----------

export function TelaConta({ jogo }: { jogo: Jogo }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const { sync } = useSessao();
  const confirmar = useConfirmar();
  const existente = id && id !== "nova" ? contasDe(jogo).find((c) => c.id === id) : undefined;
  const [nome, setNome] = useState(existente?.nome ?? "");
  const [dia, setDia] = useState(existente?.dia_vencimento ?? 10);
  const [valorTexto, setValorTexto] = useState(existente?.valor != null ? numero(Number(existente.valor)) : "");
  const [avisar, setAvisar] = useState(existente?.avisar_dias ?? 2);
  const [hora, setHora] = useState(existente ? horaDoAviso(existente) : "09:00");
  const valor = valorTexto.trim() === "" ? null : lerReais(valorTexto);
  const invalido = valor != null && Number.isNaN(valor);
  const voltar = () => navegar("/dinheiro");
  if (id && id !== "nova" && !existente) {
    return <main className="conteudo estreito"><div className="cartao vazio">Conta não encontrada. <Link to="/dinheiro">Voltar a Dinheiro</Link></div></main>;
  }
  const paga = !!existente && jogo.missoes.some((m) => (m as { conta_id?: string | null }).conta_id === existente.id && m.status === "feita");
  const previa = { dia_vencimento: dia, avisar_dias: avisar };
  const datas = proximosAvisos(previa, jogo.hoje, 3);
  const diaAviso = datas[0] ? Number(datas[0].slice(8)) : Number(diaDoAviso(previa, jogo.hoje.slice(0, 8) + "01").slice(8));
  const titulo = nome.trim() || "…";
  const salvar = async () => {
    if (!sync || !nome.trim() || invalido) return;
    const conta: Conta = {
      id: existente?.id ?? novoId(), nome: nome.trim().slice(0, 60), dia_vencimento: dia, valor: valor == null ? null : Math.round(valor * 100) / 100,
      avisar_dias: avisar, hora_aviso: hora || "09:00", ativa: existente?.ativa ?? true,
    };
    await salvarConta(sync, conta, jogo.missoes as never, jogo.agora);
    voltar();
  };
  return (
    <main className="conteudo estreito" aria-labelledby="t-conta">
      <div className="agenda-topo">
        <button type="button" className="redondo" aria-label="Voltar" onClick={voltar}><IconChevronLeft size={22} stroke={1.8} aria-hidden="true" /></button>
      </div>
      <div>
        <h1 id="t-conta">{existente ? existente.nome : "Nova conta"}</h1>
        <span className="apoio">{existente && !existente.ativa ? "Pausada: não cria missões novas." : "Vira uma missão todo mês, com aviso."}</span>
      </div>
      <form className="cartao" onSubmit={(e) => { e.preventDefault(); void salvar(); }} id="f-conta">
        <div><label className="rotulo" htmlFor="ct-nome">Nome</label>
          <input id="ct-nome" className="campo" value={nome} maxLength={60} autoComplete="off" onChange={(e) => setNome(e.target.value)} /></div>
        <div>
          <span className="rotulo" id="ct-dia">Dia do vencimento</span>
          <div className="conta-passo" role="group" aria-labelledby="ct-dia">
            <button type="button" className="redondo" aria-label="Um dia antes" disabled={dia <= 1} onClick={() => setDia(dia - 1)}><IconMinus size={20} stroke={1.9} /></button>
            <output aria-live="polite">dia {dia}</output>
            <button type="button" className="redondo" aria-label="Um dia depois" disabled={dia >= 31} onClick={() => setDia(dia + 1)}><IconPlus size={20} stroke={1.9} /></button>
          </div>
        </div>
        <div>
          <label className="rotulo" htmlFor="ct-valor">Valor (opcional)</label>
          <div className="din-campo">
            <span aria-hidden="true">R$</span>
            <input id="ct-valor" className="campo" inputMode="decimal" autoComplete="off" value={valorTexto} placeholder="0" aria-invalid={invalido}
              onChange={(e) => setValorTexto(e.target.value)} />
          </div>
          {invalido && <span className="legenda" role="alert">Escreva só o valor, por exemplo 120 ou 89,90.</span>}
        </div>
        <div className="nb-grupo">
          <span className="rotulo" id="ct-avisar">Avisar</span>
          <div className="chips-quebra" role="radiogroup" aria-labelledby="ct-avisar">
            {AVISAR_DIAS.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={avisar === n} className={`pilula${avisar === n ? " ativa" : ""}`} onClick={() => setAvisar(n)}>{rotuloAvisarDias(n)}</button>
            ))}
          </div>
        </div>
        <div><label className="rotulo" htmlFor="ct-hora">Hora do aviso</label>
          <input id="ct-hora" type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
      </form>
      <section className="cartao" aria-labelledby="t-como-fica">
        <span className="apoio" id="t-como-fica">Como fica</span>
        <p className="conta-como">
          Todo mês, no dia {diaAviso}, nasce a missão <b>Pagar {titulo}</b> em Finanças, com aviso às {hora || "09:00"}.
          {avisar === 0 ? " Ela vence no mesmo dia." : ` Ela vence no dia ${dia}.`}
        </p>
        <div className="chips-quebra" aria-label="Próximos avisos">
          {datas.map((d) => <span key={d} className="pilula estatica">{Number(d.slice(8))} {MES3[Number(d.slice(5, 7)) - 1]}</span>)}
          <span className="pilula estatica" aria-hidden="true">…</span>
        </div>
      </section>
      <div className="conta-notas legenda">
        <span>Vencimento no dia 29, 30 ou 31: em mês mais curto, vale o último dia.</span>
        <span>O aviso mostra só o nome da conta, nunca o valor.</span>
        <span>Pausar a conta interrompe as próximas missões; as já pagas ficam como estão.</span>
      </div>
      {existente && (
        <div className="botoes">
          <button type="button" className="botao" onClick={async () => {
            if (!sync) return;
            await sync.gravar("contas", { id: existente.id, ativa: !existente.ativa } as never);
            voltar();
          }}>{existente.ativa ? "Pausar a conta" : "Retomar a conta"}</button>
          {!paga && (
            <button type="button" className="botao" onClick={async () => {
              if (!sync) return;
              const ok = await confirmar({ titulo: "Apagar esta conta?", texto: "Ela sai da lista. Missões já criadas ficam como estão.", acao: "Apagar" });
              if (ok) { await sync.apagar("contas", existente.id); voltar(); }
            }}>Apagar</button>
          )}
        </div>
      )}
      {existente && paga && <span className="legenda">Esta conta já foi paga alguma vez: ela pode ser pausada, não apagada.</span>}
      <button type="submit" form="f-conta" className="botao botao-principal" disabled={!sync || !nome.trim() || invalido}>{existente ? "Salvar conta" : "Criar conta"}</button>
    </main>
  );
}
