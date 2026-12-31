// Revisão do mês (Etapa 8e, tela 08): aberta nos 2 últimos dias do mês e nos 5 primeiros
// do seguinte. Três perguntas em campos de papel e a nota do mês; salva sozinha.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconChevronLeft } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import type { Jogo } from "../app/dados";
import { gravarRevisao } from "../app/acoes";
import { consistenciaDoMes, janelaDaRevisao, revisaoEditavel, unidadeDe, type Dia, type NotasRevisao } from "../jogo";
import { numero } from "../ui/textos";
import { useCartoes } from "./Cartoes";
import { pctTexto } from "./Metas";
import { reais } from "./Dinheiro";
import "./dinheiro.css";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (d: Dia) => MESES[Number(d.slice(5, 7)) - 1];
const Maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const ddmm = (d: Dia) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export const PERGUNTAS: Array<{ chave: "deu_certo" | "travou" | "repetir"; titulo: string; dica: string }> = [
  { chave: "deu_certo", titulo: "O que deu certo?", dica: "O que andou bem este mês" },
  { chave: "travou", titulo: "O que travou?", dica: "Sem culpa, só para entender" },
  { chave: "repetir", titulo: "Uma coisa que eu quero repetir", dica: "Algo que funcionou e vale manter" },
];

export function Revisao({ jogo }: { jogo: Jogo }) {
  const navegar = useNavigate();
  const janela = janelaDaRevisao(jogo.hoje);
  const salvas = jogo.rituais.filter((r) => r.tipo === "mes");
  const meses = [...new Set([...salvas.map((r) => r.chave), ...(janela.aberta ? [janela.mes] : [])])].sort().slice(-12);
  const [escolhido, setEscolhido] = useState<Dia | null>(null);
  const mes = escolhido && meses.includes(escolhido) ? escolhido : (janela.aberta ? janela.mes : meses[meses.length - 1]);
  const notaDe = (m: Dia) => (salvas.find((r) => r.chave === m)?.notas as NotasRevisao | undefined)?.nota;
  const abre = janela.aberta ? null : janela.abreEm;
  return (
    <main className="conteudo estreito t-duas t-revisao" aria-labelledby="t-revisao">
      <div className="agenda-topo">
        <button type="button" className="redondo" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar("/"))}>
          <IconChevronLeft size={22} stroke={1.8} aria-hidden="true" />
        </button>
      </div>
      <div>
        <h1 id="t-revisao">Revisão do mês</h1>
        <span className="apoio">4 perguntas, 5 minutos. Salva sozinha.</span>
      </div>
      {meses.length > 0 && (
        <div className="chips-quebra" role="radiogroup" aria-label="Mês da revisão">
          {meses.map((m) => {
            const n = notaDe(m);
            return (
              <button key={m} type="button" role="radio" aria-checked={m === mes} className={`pilula${m === mes ? " ativa" : ""}`} onClick={() => setEscolhido(m)}
                aria-label={`${nomeMes(m)} de ${m.slice(0, 4)}${n ? `, nota ${n}` : ""}`}>
                {nomeMes(m)}{n ? ` · ${n}` : ""}
              </button>
            );
          })}
        </div>
      )}
      {mes ? <Mes key={mes} jogo={jogo} mes={mes} /> : (
        <section className="cartao"><span className="apoio">A revisão de {nomeMes(janela.mes)} abre em {ddmm(janela.abreEm)}.</span></section>
      )}
      <span className="apoio">
        {janela.aberta
          ? `Fica aberta de ${ddmm(somar(janela.mes, "abre"))} a ${ddmm(somar(janela.mes, "fecha"))}. As respostas ficam guardadas por mês, nas abas acima.`
          : `A próxima abre em ${ddmm(abre!)}. As respostas ficam guardadas por mês, nas abas acima.`}
      </span>
    </main>
  );
}

/** Penúltimo dia do mês revisado (abre) e dia 5 do seguinte (fecha). */
function somar(mes: Dia, qual: "abre" | "fecha"): Dia {
  const a = +mes.slice(0, 4), m = +mes.slice(5, 7);
  const ult = new Date(Date.UTC(a, m, 0)).getUTCDate();
  if (qual === "abre") return `${mes.slice(0, 8)}${String(ult - 1).padStart(2, "0")}`;
  const proximo = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return `${proximo}-05`;
}

function Mes({ jogo, mes }: { jogo: Jogo; mes: Dia }) {
  const { sync } = useSessao();
  const editavel = revisaoEditavel(mes, jogo.hoje);
  const salva = jogo.rituais.find((r) => r.tipo === "mes" && r.chave === mes)?.notas as NotasRevisao | undefined;
  const [notas, setNotas] = useState<NotasRevisao>(() => ({ deu_certo: "", travou: "", repetir: "", nota: null, ...(salva ?? {}) }));
  const [estado, setEstado] = useState<"" | "salvando" | "salvo">("");
  const pendente = useRef<number | null>(null);
  const atual = useRef(notas);
  atual.current = notas;
  const salvar = (agora = false) => {
    if (!sync || !editavel) return;
    if (pendente.current) window.clearTimeout(pendente.current);
    setEstado("salvando");
    const ir = async () => { pendente.current = null; await gravarRevisao(sync, mes, atual.current); setEstado("salvo"); };
    if (agora) void ir(); else pendente.current = window.setTimeout(ir, 700);
  };
  // ao sair da tela, o que estiver pendente é salvo
  useEffect(() => () => { if (pendente.current && sync) { window.clearTimeout(pendente.current); void gravarRevisao(sync, mes, atual.current); } }, [sync, mes]);
  return (
    <>
      <Numeros jogo={jogo} mes={mes} />
      <section className="cartao" aria-label={`Revisão de ${nomeMes(mes)}`}>
        {!editavel && <span className="apoio">Esta revisão já fechou. Fica aqui para ler.</span>}
        {PERGUNTAS.map((p) => (
          <div key={p.chave} className="rev-campo">
            <label htmlFor={`rev-${p.chave}`}>{p.titulo}</label>
            <textarea id={`rev-${p.chave}`} className="papel-campo" rows={3} maxLength={2000} placeholder={editavel ? p.dica : ""} readOnly={!editavel}
              value={notas[p.chave] ?? ""} onChange={(e) => { setNotas((n) => ({ ...n, [p.chave]: e.target.value })); salvar(); }} />
          </div>
        ))}
        <div className="rev-campo">
          <span id="rev-nota" style={{ fontWeight: 500 }}>Nota do mês</span>
          <div className="rev-notas" role="radiogroup" aria-labelledby="rev-nota">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={notas.nota === n} disabled={!editavel}
                onClick={() => { atual.current = { ...notas, nota: n }; setNotas(atual.current); salvar(true); }}>{n}</button>
            ))}
          </div>
        </div>
        <span className="legenda" role="status">{estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo neste aparelho." : ""}</span>
      </section>
    </>
  );
}

function Numeros({ jogo, mes }: { jogo: Jogo; mes: Dia }) {
  const { dados, doHoje } = useCartoes(jogo);
  const m7 = mes.slice(0, 7);
  const cons = useMemo(() => consistenciaDoMes(doHoje, dados, m7, jogo.hoje), [doHoje, dados, m7, jogo.hoje]);
  const somas = doHoje.filter((c) => c.tipo === "quantidade" && c.rotina?.unidade).slice(0, 2).map((c) => {
    const total = jogo.registros.registros.filter((g) => g.rotina_id === c.id && g.data.startsWith(m7) && g.data <= jogo.hoje).reduce((s, g) => s + (g.quantidade ?? 0), 0);
    return { id: c.id, valor: numero(Math.round(total)), rotulo: `${unidadeDe(c.rotina!.unidade, total)} de ${c.nome}` };
  });
  const temMetaDinheiro = jogo.metas.some((x) => !x.arquivada && x.contagem === "dinheiro" && Number(x.ano) === Number(mes.slice(0, 4)));
  const guardado = jogo.dinheiro.find((x) => x.mes.slice(0, 7) === m7);
  return (
    <section className="cartao" aria-labelledby="t-rev-num">
      <h2 id="t-rev-num">{Maiuscula(nomeMes(mes))} em números</h2>
      <div className="rev-numeros">
        <div><span className="nd-valor">{cons.media != null ? `${pctTexto(cons.media)}%` : "—"}</span><span className="legenda">consistência média</span></div>
        {somas.map((s) => <div key={s.id}><span className="nd-valor">{s.valor}</span><span className="legenda">{s.rotulo}</span></div>)}
        {temMetaDinheiro && <div><span className="nd-valor">{guardado ? reais(Number(guardado.guardado)) : "—"}</span><span className="legenda">{guardado ? "guardados" : "guardado: sem lançamento"}</span></div>}
      </div>
    </section>
  );
}
