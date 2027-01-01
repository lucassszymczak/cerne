// Cartões do seu dia (Etapa 8b): a grade do Hoje, cada cartão aberto (tela 03) e a
// oferta dos cartões novos (Sono, Água e Dias sem), que só nascem com o OK do Lucas.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  IconArrowBackUp, IconArrowDown, IconArrowUp, IconChevronLeft, IconCopy, IconPencil, IconPlayerPlayFilled, IconPlus, IconTrendingUp,
} from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import type { Jogo, RotinaApp } from "../app/dados";
import {
  escorreguei, fiqueiSem, gravarRotina, incluirNoHoje, gravarSono, marcarRotina, novoId, rotinaDoCartaoNovo, somarQuantidade, type CartaoNovo,
} from "../app/acoes";
import {
  AREAS, cartaoDaRotina, ehSono, cartoesDoHoje, CARTAO_FOCO, diasFeitosNoAno, diasSemNoMes, ehSemanaLeve, focoNaSemana, habitoDoDiasSem,
  horasDoSono, horasEMinutos, leituraDosDados, registroDoDia, resumoParaClaude, semanaDoCartao, somaNoAno, unidadeDe, valorNoDia,
  type Area, type Cartao, type DadosCartao,
} from "../jogo";
import { IconeBrilho, type NomeIcone } from "../ui/Icones";
import { Check } from "../ui/Jogo";
import { Interruptor } from "../ui/Foco";
import { NOME_AREA, nomeDoMes } from "../ui/textos";
import { iconeDaRotina } from "./Rotinas";
import { EditarRotina } from "./EditarRotina";
import { numerosEscolhidos, opcoesDeNumeros } from "./numeros";
import "./cartoes.css";

const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Os cartões e o que eles leem, calculados uma vez por mudança de dados. */
export function useCartoes(jogo: Jogo) {
  return useMemo(() => {
    const rotinas = jogo.rotinas as RotinaApp[];
    const dados: DadosCartao = { registros: jogo.registros, metaFocoMin: jogo.preferencias.meta_foco_min ?? 90 };
    const todos = [...rotinas.map(cartaoDaRotina), CARTAO_FOCO];
    const doHoje = cartoesDoHoje(rotinas, jogo.preferencias.cartoes_hoje);
    return { dados, todos, doHoje };
  }, [jogo.rotinas, jogo.registros, jogo.preferencias.meta_foco_min, jogo.preferencias.cartoes_hoje]);
}

export function iconeDoCartao(c: Cartao): NomeIcone {
  if (c.tipo === "foco") return "cronometro";
  if (c.tipo === "sono") return "lua";
  if (c.tipo === "evitar") return "proibido";
  if (c.rotina?.unidade === "copos") return "gota";
  return iconeDaRotina(c.rotina as RotinaApp);
}

const minutosDoBloco = (min: number) => (min >= 90 ? 90 : 45);

// ---------- Grade do Hoje ----------

export function GradeCartoes({ jogo }: { jogo: Jogo }) {
  const { dados, doHoje } = useCartoes(jogo);
  if (doHoje.length === 0) return null;
  return (
    <section className="cartao" aria-labelledby="t-cartoes">
      <div className="cartao-cab">
        <h2 id="t-cartoes">Cartões do seu dia</h2>
        <Link to="/ajustes/cartoes" className="pilula" aria-label="Editar os cartões do seu dia"><IconPencil size={14} stroke={1.9} aria-hidden="true" />Editar</Link>
      </div>
      <div className="cartoes-grade">
        {doHoje.map((c) => <CartaoMini key={c.id} jogo={jogo} c={c} d={dados} />)}
      </div>
      <span className="legenda">Toque num cartão para abrir os detalhes.</span>
    </section>
  );
}

function Segmentos({ valor, meta, rotulo }: { valor: number; meta: number; rotulo: string }) {
  const n = Math.max(1, Math.min(meta, 20));
  const acesos = meta > 0 ? Math.min(n, Math.round((valor / meta) * n)) : 0;
  return (
    <div className="segmentos" role="img" aria-label={rotulo} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {Array.from({ length: n }, (_, i) => <span key={i} className={i < acesos ? "aceso" : undefined} />)}
    </div>
  );
}

function Barra({ valor, meta, rotulo }: { valor: number; meta: number; rotulo: string }) {
  const pct = meta > 0 ? Math.min(100, (valor / meta) * 100) : 0;
  return <div className="barra-xp fina" role="img" aria-label={rotulo}><div style={{ width: `${pct}%` }} /></div>;
}

/** Botões rápidos de um cartão de quantidade. */
function rapidos(unidade: string | null | undefined, aberto: boolean): Array<{ delta: number; texto: string; rotulo: string }> {
  if (unidade === "copos") return [{ delta: 1, texto: "+1 copo", rotulo: "Somar 1 copo" }, ...(aberto ? [{ delta: 2, texto: "+2 · garrafa", rotulo: "Somar 2 copos (garrafa)" }] : [])];
  if (unidade === "paginas") return aberto
    ? [{ delta: 1, texto: "+1 página", rotulo: "Somar 1 página" }, { delta: 5, texto: "+5", rotulo: "Somar 5 páginas" }, { delta: 10, texto: "+10", rotulo: "Somar 10 páginas" }]
    : [{ delta: 5, texto: "+5", rotulo: "Somar 5 páginas" }];
  const un = (n: number) => unidadeDe(unidade, n);
  return aberto
    ? [{ delta: 1, texto: `+1 ${un(1)}`, rotulo: `Somar 1 ${un(1)}` }, { delta: 5, texto: `+5 ${un(5)}`, rotulo: `Somar 5 ${un(5)}` }]
    : [{ delta: 1, texto: `+1 ${un(1)}`, rotulo: `Somar 1 ${un(1)}` }];
}

function CartaoMini({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const { sync } = useSessao();
  const { hoje } = jogo;
  const v = valorNoDia(c, d, hoje);
  const r = c.rotina as RotinaApp | undefined;
  const reg = r ? registroDoDia(jogo.registros.registros, r.id, hoje) : undefined;
  const leve = jogo.rodada != null && ehSemanaLeve(jogo.temporada, jogo.rodada);
  let numero: React.ReactNode, sub: string, extra: React.ReactNode = null, acoes: React.ReactNode = null;
  if (c.tipo === "foco") {
    numero = <><span className="mini-num">{v.valor}</span><span className="mini-de"> min</span></>;
    sub = `de ${horasEMinutos(d.metaFocoMin)} hoje`;
    extra = <Barra valor={v.valor} meta={d.metaFocoMin} rotulo={`${v.valor} de ${d.metaFocoMin} minutos de foco hoje`} />;
  } else if (c.tipo === "sono") {
    const det = (reg as { detalhe?: { deitou?: string } } | undefined)?.detalhe;
    numero = <span className="mini-num">{v.valor ? horasDoSono(v.valor) : "—"}</span>;
    sub = `meta ${horasDoSono(v.meta ?? 0)}${det?.deitou ? ` · deitou ${det.deitou}` : v.valor ? "" : " · registre a noite"}`;
    extra = <Barra valor={v.valor} meta={v.meta ?? 1} rotulo={`${horasDoSono(v.valor)} de ${horasDoSono(v.meta ?? 0)} de sono`} />;
  } else if (c.tipo === "quantidade") {
    numero = <><span className="mini-num">{v.valor}</span><span className="mini-de"> de {v.meta}</span></>;
    sub = `${unidadeDe(r!.unidade, 2)}${r!.unidade === "paginas" ? " hoje" : ""}`;
    extra = <Segmentos valor={v.valor} meta={v.meta ?? 0} rotulo={`${v.valor} de ${v.meta} ${unidadeDe(r!.unidade, v.meta ?? 0)}`} />;
    acoes = r!.unidade === "min"
      ? <Link to={`/foco?rotina=${r!.id}&min=${minutosDoBloco(v.meta ?? 45)}`} className="pilula mini-acao" aria-label={`Começar ${c.nome} no foco`}><IconPlayerPlayFilled size={12} aria-hidden="true" />{v.meta} min</Link>
      : rapidos(r!.unidade, false).map((b) => (
        <button key={b.delta} type="button" className="pilula mini-acao" aria-label={`${b.rotulo} em ${c.nome}`} onClick={() => sync && somarQuantidade(sync, r!, hoje, reg, b.delta)}>{b.texto}</button>
      ));
  } else if (c.tipo === "evitar") {
    const m = diasSemNoMes(c, d, hoje);
    numero = <><span className="mini-num">{m.feitos}</span><span className="mini-de"> de {m.total}</span></>;
    sub = `dias em ${nomeDoMes(hoje)}${v.feito ? " · hoje: fiquei sem" : ""}`;
    if (!v.feito) acoes = <button type="button" className="pilula mini-acao" onClick={() => sync && fiqueiSem(sync, r!, hoje)}>Hoje fiquei sem</button>;
  } else {
    const semana = semanaDoCartao(c, d, hoje).filter((x) => x.feito).length;
    numero = <><span className="mini-num">{semana}</span><span className="mini-de"> de 7</span></>;
    sub = `na semana${v.feito ? ` · hoje: ${v.feito === "completa" ? "feito" : "mínima"}` : ""}`;
    if (!v.feito) acoes = (
      <button type="button" className="pilula mini-acao" aria-label={`Marcar ${c.nome} de hoje (${leve ? "mínima" : "completa"})`}
        onClick={() => sync && marcarRotina(sync, r!, hoje, leve ? "minima" : "completa")}>Marcar</button>
    );
  }
  return (
    <div className={`cartao-mini${v.feito ? " feito" : ""}`}>
      <div className="mini-cab">
        <IconeBrilho nome={iconeDoCartao(c)} tamanho={22} />
        <Link to={`/cartoes/${c.id}`} className="mini-link">{c.nome}<span className="so-leitor">: abrir o cartão</span></Link>
      </div>
      <div>{numero}</div>
      <span className="legenda">{sub}</span>
      {extra}
      {acoes && <div className="mini-acoes">{acoes}</div>}
    </div>
  );
}

// ---------- Cartões abertos (tela 03) ----------

export function TelaCartoes({ jogo }: { jogo: Jogo }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const { dados, todos } = useCartoes(jogo);
  const ordem = useMemo(() => {
    const doHoje = cartoesDoHoje(jogo.rotinas as RotinaApp[], jogo.preferencias.cartoes_hoje).map((c) => c.id);
    return [...todos].sort((a, b) => (doHoje.indexOf(a.id) + 1 || 99) - (doHoje.indexOf(b.id) + 1 || 99));
  }, [todos, jogo.rotinas, jogo.preferencias.cartoes_hoje]);
  useEffect(() => {
    if (!id) return;
    const el = document.getElementById(`cartao-${id}`);
    el?.scrollIntoView?.({ block: "start" });
    el?.focus({ preventScroll: true });
  }, [id]);
  return (
    <main className="conteudo estreito t-cartoes" aria-labelledby="t-tela-cartoes">
      <button type="button" className="redondo" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar("/"))}>
        <IconChevronLeft size={22} stroke={1.8} aria-hidden="true" />
      </button>
      <div>
        <h1 id="t-tela-cartoes">Cartões do seu dia</h1>
        <span className="apoio">Cada cartão aberto, com tudo o que ele mostra. No Hoje eles aparecem resumidos.</span>
      </div>
      {ordem.map((c) => <CartaoAberto key={c.id} jogo={jogo} c={c} d={dados} todos={todos} />)}
    </main>
  );
}

function descricaoDoCartao(c: Cartao, v: ReturnType<typeof valorNoDia>, metaFoco: number) {
  if (c.tipo === "foco") return `Quantidade · meta ${horasEMinutos(metaFoco)} por dia`;
  if (c.tipo === "sono") return `Quantidade · meta ${horasDoSono(v.meta ?? 0)} por noite`;
  if (c.tipo === "quantidade") return `Quantidade · meta ${v.meta} ${unidadeDe(c.rotina!.unidade, v.meta ?? 0)} por dia`;
  if (c.tipo === "evitar") return "Dias sem · o hábito é você quem escolhe";
  return `Sim ou não${c.rotina!.conta_para_o_dia ? " · conta para o dia" : ""}`;
}

function CartaoAberto({ jogo, c, d, todos }: { jogo: Jogo; c: Cartao; d: DadosCartao; todos: Cartao[] }) {
  const [editando, setEditando] = useState(false);
  const v = valorNoDia(c, d, jogo.hoje);
  const leitura = leituraDosDados(c, todos, d, jogo.hoje);
  const tid = `t-cartao-${c.id}`;
  return (
    <section className="cartao cartao-aberto" id={`cartao-${c.id}`} tabIndex={-1} aria-labelledby={tid}>
      <div className="cartao-cab">
        <div>
          <IconeBrilho nome={iconeDoCartao(c)} tamanho={30} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <h2 id={tid}>{c.nome}</h2>
            <span className="legenda">{descricaoDoCartao(c, v, d.metaFocoMin)}</span>
          </div>
        </div>
        {c.tipo === "foco"
          ? <Link to="/ajustes/foco" className="redondo" aria-label="Editar a meta do Foco"><IconPencil size={18} stroke={1.8} aria-hidden="true" /></Link>
          : <button type="button" className="redondo" aria-label={`Editar ${c.nome}`} onClick={() => setEditando(true)}><IconPencil size={18} stroke={1.8} aria-hidden="true" /></button>}
      </div>
      {c.tipo === "quantidade" && <CorpoQuantidade jogo={jogo} c={c} d={d} />}
      {c.tipo === "sono" && <CorpoSono jogo={jogo} c={c} d={d} />}
      {c.tipo === "evitar" && <CorpoDiasSem jogo={jogo} c={c} d={d} />}
      {c.tipo === "simnao" && <CorpoSimNao jogo={jogo} c={c} d={d} />}
      {c.tipo === "foco" && <CorpoFoco jogo={jogo} c={c} d={d} />}
      {leitura && (
        <div className="leitura-dados">
          <IconTrendingUp size={16} stroke={1.9} aria-hidden="true" />
          <div><span className="legenda">Leitura dos seus dados</span><p>{leitura}</p></div>
        </div>
      )}
      <LevarAoClaude texto={resumoParaClaude(c, d, jogo.hoje)} nome={c.nome} />
      {editando && c.rotina && <EditarRotina jogo={jogo} rotina={c.rotina as RotinaApp} fechar={() => setEditando(false)} />}
    </section>
  );
}

function NumeroGrande({ valor, resto }: { valor: string | number; resto: string }) {
  return <div className="aberto-num"><span className="num">{valor}</span><span className="apoio">{resto}</span></div>;
}

/** Barras dos 7 dias da semana, de domingo a sábado, com hoje destacado (e a lista para leitor de tela). */
function Barras7({ jogo, c, d, formatar }: { jogo: Jogo; c: Cartao; d: DadosCartao; formatar: (x: number) => string }) {
  const dias = semanaDoCartao(c, d, jogo.hoje);
  const maior = Math.max(1, ...dias.map((x) => Math.max(x.valor, x.meta ?? 0)));
  return (
    <div className="barras7">
      <div className="barras7-colunas" aria-hidden="true">
        {dias.map((x, i) => (
          <div key={x.dia} className={`b7${x.dia === jogo.hoje ? " hoje" : ""}`}>
            <span className="b7-barra" style={{ height: `${x.futuro ? 0 : Math.max(x.valor > 0 ? 6 : 2, Math.round((x.valor / maior) * 85))}px` }} />
            <span className="b7-letra">{LETRAS[i]}</span>
          </div>
        ))}
      </div>
      <ul className="so-leitor">
        {dias.filter((x) => !x.futuro).map((x, i) => <li key={x.dia}>{SEMANA_LONGA[i]}{x.dia === jogo.hoje ? " (hoje)" : ""}: {formatar(x.valor)}</li>)}
      </ul>
    </div>
  );
}

function CorpoQuantidade({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const { sync } = useSessao();
  const [desfazer, setDesfazer] = useState<number[]>([]);
  const r = c.rotina as RotinaApp;
  const reg = registroDoDia(jogo.registros.registros, r.id, jogo.hoje);
  const v = valorNoDia(c, d, jogo.hoje);
  const un = (n: number) => unidadeDe(r.unidade, n);
  const somar = async (delta: number) => {
    if (!sync) return;
    const real = Math.max(-v.valor, delta);
    await somarQuantidade(sync, r, jogo.hoje, reg, real);
    if (delta > 0) setDesfazer((s) => [...s, real]);
  };
  const extra = r.unidade === "copos" ? ` · ${String((v.valor * 0.25).toFixed(2)).replace(".", ",")} L` : r.unidade === "paginas" ? ` · ${somaNoAno(c, jogo.registros.registros, jogo.hoje)} no ano` : "";
  return (
    <>
      <NumeroGrande valor={v.valor} resto={`de ${v.meta} ${un(v.meta ?? 0)}${extra}`} />
      <Segmentos valor={v.valor} meta={v.meta ?? 0} rotulo={`${v.valor} de ${v.meta} ${un(v.meta ?? 0)}`} />
      <div className="botoes">
        {r.unidade === "min" && (
          <Link to={`/foco?rotina=${r.id}&min=${minutosDoBloco(v.meta ?? 45)}`} className="pilula"><IconPlayerPlayFilled size={12} aria-hidden="true" />Começar no foco</Link>
        )}
        {rapidos(r.unidade, true).map((b) => <button key={b.delta} type="button" className="pilula" aria-label={b.rotulo} onClick={() => somar(b.delta)}>{b.texto}</button>)}
        <button type="button" className="pilula" disabled={desfazer.length === 0} onClick={async () => {
          const ult = desfazer.at(-1)!;
          setDesfazer((s) => s.slice(0, -1));
          if (sync) await somarQuantidade(sync, r, jogo.hoje, reg, -ult);
        }}><IconArrowBackUp size={14} stroke={1.9} aria-hidden="true" />Desfazer</button>
      </div>
      <span className="legenda">{r.unidade === "copos" ? "Copo de 250 ml. " : ""}Mínima: {v.minima} {un(v.minima ?? 0)} · completa: {v.meta} {un(v.meta ?? 0)}</span>
      <Barras7 jogo={jogo} c={c} d={d} formatar={(x) => `${x} ${un(x)}`} />
    </>
  );
}

function CorpoSono({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const { sync } = useSessao();
  const r = c.rotina as RotinaApp;
  const reg = registroDoDia(jogo.registros.registros, r.id, jogo.hoje) as ({ detalhe?: { deitou?: string; acordou?: string } } & object) | undefined;
  const v = valorNoDia(c, d, jogo.hoje);
  const [deitou, setDeitou] = useState(reg?.detalhe?.deitou ?? "");
  const [acordou, setAcordou] = useState(reg?.detalhe?.acordou ?? "");
  const ontem = SEMANA_LONGA[new Date(jogo.hoje + "T12:00:00Z").getUTCDay() === 0 ? 6 : new Date(jogo.hoje + "T12:00:00Z").getUTCDay() - 1];
  const gravar = (a: string, b: string) => { if (sync && /^\d\d:\d\d$/.test(a) && /^\d\d:\d\d$/.test(b)) void gravarSono(sync, r, jogo.hoje, a, b); };
  return (
    <>
      <NumeroGrande valor={v.valor ? horasDoSono(v.valor) : "—"} resto={`de ${horasDoSono(v.meta ?? 0)} · noite de ${ontem}`} />
      <Barra valor={v.valor} meta={v.meta ?? 1} rotulo={`${horasDoSono(v.valor)} de ${horasDoSono(v.meta ?? 0)} de sono`} />
      <div className="dois">
        <div className="campo-hora"><label className="rotulo" htmlFor={`deitou-${c.id}`}>Deitei</label>
          <input id={`deitou-${c.id}`} type="time" className="campo" value={deitou} onChange={(e) => { setDeitou(e.target.value); gravar(e.target.value, acordou); }} /></div>
        <div className="campo-hora"><label className="rotulo" htmlFor={`acordou-${c.id}`}>Acordei</label>
          <input id={`acordou-${c.id}`} type="time" className="campo" value={acordou} onChange={(e) => { setAcordou(e.target.value); gravar(deitou, e.target.value); }} /></div>
      </div>
      <span className="legenda">Marcado pela manhã, uma vez por dia: a noite fica no dia em que você acorda. Mínima: {horasDoSono(v.minima ?? 0)} · completa: {horasDoSono(v.meta ?? 0)}</span>
      <Barras7 jogo={jogo} c={c} d={d} formatar={(x) => (x ? horasDoSono(x) : "sem registro")} />
    </>
  );
}

function CorpoDiasSem({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const { sync } = useSessao();
  const r = c.rotina as RotinaApp;
  const m = diasSemNoMes(c, d, jogo.hoje);
  const hojeFeito = m.dias.find((x) => x.dia === jogo.hoje)?.estado === "feito";
  const h = habitoDoDiasSem(c.nome).toLowerCase();
  const palavra = { feito: `sem ${h}`, nao: "não marcado", hoje: "hoje, não marcado", futuro: "por vir", antes: "antes do cartão" } as const;
  return (
    <>
      <NumeroGrande valor={m.feitos} resto={`de ${m.total} dias em ${nomeDoMes(jogo.hoje)}`} />
      <div className="mes-grade" role="list" aria-label={`Dias de ${nomeDoMes(jogo.hoje)}`}>
        {m.dias.map((x) => (
          <span key={x.dia} role="listitem" className={`q ${x.estado}`} aria-label={`${+x.dia.slice(8)}: ${palavra[x.estado]}`} />
        ))}
      </div>
      <div className="etiquetas">
        {m.marcos.map((x) => (
          <span key={x.dias} className={`pilula${x.alcancado ? " ativa" : ""}`}>{x.alcancado && <Check tamanho={13} />}{x.dias} dias<span className="so-leitor">{x.alcancado ? ": alcançado" : ""}</span></span>
        ))}
      </div>
      <div className="botoes">
        <button type="button" className={`botao crescer${hojeFeito ? " ativo" : ""}`} aria-pressed={hojeFeito} onClick={() => sync && !hojeFeito && fiqueiSem(sync, r, jogo.hoje)}>
          {hojeFeito && <Check tamanho={15} />}Hoje fiquei sem
        </button>
        <button type="button" className="botao" disabled={!hojeFeito} onClick={() => sync && escorreguei(sync, r, jogo.hoje)}>Escorreguei</button>
      </div>
      <span className="legenda">Conta os dias no mês. Escorregar só desfaz a marca de hoje; nada zera.</span>
    </>
  );
}

function CorpoSimNao({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const { sync } = useSessao();
  const r = c.rotina as RotinaApp;
  const dias = semanaDoCartao(c, d, jogo.hoje);
  const v = valorNoDia(c, d, jogo.hoje);
  const feitos = dias.filter((x) => x.feito).length;
  const marcar = (versao: "completa" | "minima") => sync && marcarRotina(sync, r, jogo.hoje, v.feito === versao ? null : versao);
  return (
    <>
      <NumeroGrande valor={feitos} resto={`de 7 na semana · ${diasFeitosNoAno(c, d, jogo.hoje)} no ano`} />
      <div className="circulos7">
        {dias.map((x, i) => (
          <div key={x.dia} className={x.dia === jogo.hoje ? "hoje" : undefined}>
            <span className={`c ${x.feito ?? ""}`} role="img" aria-label={`${SEMANA_LONGA[i]}: ${x.feito === "completa" ? "completa" : x.feito === "minima" ? "mínima" : x.futuro ? "por vir" : "não feito"}`}>
              {x.feito === "completa" ? <Check tamanho={15} /> : x.feito === "minima" ? "M" : null}
            </span>
            <span aria-hidden="true">{LETRAS[i]}</span>
          </div>
        ))}
      </div>
      <span className="legenda">Cheio: versão completa · M: versão mínima</span>
      <div className="botoes">
        <button type="button" className={`botao crescer${v.feito === "completa" ? " ativo" : ""}`} aria-pressed={v.feito === "completa"} onClick={() => marcar("completa")}>Completa · {r.versao_completa}</button>
        <button type="button" className={`botao crescer${v.feito === "minima" ? " ativo" : ""}`} aria-pressed={v.feito === "minima"} onClick={() => marcar("minima")}>Mínima · {r.versao_minima}</button>
      </div>
    </>
  );
}

function CorpoFoco({ jogo, c, d }: { jogo: Jogo; c: Cartao; d: DadosCartao }) {
  const v = valorNoDia(c, d, jogo.hoje);
  const semana = focoNaSemana(jogo.registros.blocos, jogo.hoje);
  return (
    <>
      <NumeroGrande valor={v.valor} resto={`min de ${horasEMinutos(d.metaFocoMin)} hoje · ${semana ? horasEMinutos(semana) : "0h"} na semana`} />
      <Barra valor={v.valor} meta={d.metaFocoMin} rotulo={`${v.valor} de ${d.metaFocoMin} minutos de foco hoje`} />
      <div className="botoes">
        <Link to="/foco?min=45" className="pilula">Bloco de 45 min</Link>
        <Link to="/foco?min=90" className="pilula">Bloco de 90 min</Link>
      </div>
      <span className="legenda">Conta os blocos de foco concluídos. A meta do dia muda em Ajustes.</span>
      <Barras7 jogo={jogo} c={c} d={d} formatar={(x) => `${x} min`} />
    </>
  );
}

/** Copia o resumo e abre o Claude; se a área de transferência falhar, mostra o texto para copiar à mão. */
export function LevarAoClaude({ texto, nome, oQue = "o cartão" }: { texto: string; nome: string; oQue?: string }) {
  const [manual, setManual] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const caixa = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (manual) caixa.current?.select(); }, [manual]);
  return (
    <>
      <div className="levar">
        <button type="button" className="pilula" aria-label={`Levar ${oQue} ${nome} ao Claude`} onClick={async () => {
          try {
            await navigator.clipboard.writeText(texto);
            setCopiado(true);
            window.open("https://claude.ai/new", "_blank", "noopener");
          } catch {
            setManual(true);
          }
        }}><IconCopy size={14} stroke={1.9} aria-hidden="true" />Levar ao Claude</button>
        <span className="legenda" role="status">{copiado ? "Resumo copiado. Cole no Claude." : "copia o resumo e abre o claude.ai"}</span>
      </div>
      {manual && (
        <div>
          <label className="rotulo" htmlFor={`resumo-${nome}`}>Não deu para copiar sozinho. Selecione e copie:</label>
          <textarea id={`resumo-${nome}`} ref={caixa} className="campo campo-area" readOnly value={texto} />
          <a className="link" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Abrir o claude.ai</a>
        </div>
      )}
    </>
  );
}

// ---------- Cartões novos (uma vez) ----------

const CHAVE_NOVOS = "cerne.novos-cartoes";

export function NovosCartoes({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const [visto, setVisto] = useState(() => localStorage.getItem(CHAVE_NOVOS) === "visto");
  const todas = jogo.tabelas.rotinas as unknown as RotinaApp[];
  const tem = {
    sono: todas.some((r) => cartaoDaRotina(r).tipo === "sono"),
    agua: todas.some((r) => r.unidade === "copos"),
    diasSem: todas.some((r) => r.tipo === "evitar"),
  };
  const [escolha, setEscolha] = useState({ sono: false, agua: false, diasSem: false });
  const [areas, setAreas] = useState<Record<keyof typeof escolha, Area>>({ sono: "corpo", agua: "corpo", diasSem: "corpo" });
  const [habito, setHabito] = useState("");
  if (visto || (tem.sono && tem.agua && tem.diasSem)) return null;
  const fechar = () => { localStorage.setItem(CHAVE_NOVOS, "visto"); setVisto(true); };
  const itens = ([
    ["sono", "Sono", "Deitei e acordei; a noite fica no dia em que você acorda. Meta 7h30, mínima 6h."],
    ["agua", "Água", "Copos de 250 ml. Meta 8, mínima 4."],
    ["diasSem", "Dias sem", "Um hábito que você quer largar. Conta os dias no mês; escorregar não zera."],
  ] as const).filter(([k]) => !tem[k]);
  const algum = itens.some(([k]) => escolha[k]);
  const falta = escolha.diasSem && !habito.trim();
  return (
    <section className="cartao" aria-labelledby="t-novos">
      <h2 id="t-novos">Novos cartões: {itens.map(([, n]) => n).join(", ").replace(/, ([^,]*)$/, " e $1")}</h2>
      <span className="apoio">Escolha os que quer no Hoje. Nada é criado sem você confirmar.</span>
      {itens.map(([k, nome, desc]) => (
        <div key={k} className="novo-cartao">
          <Interruptor rotulo={nome} descricao={desc} ligado={escolha[k]} mudar={(x) => setEscolha((s) => ({ ...s, [k]: x }))} />
          {escolha[k] && (
            <div className="dois">
              {k === "diasSem" && (
                <div><label className="rotulo" htmlFor="novo-habito">Dias sem ___</label>
                  <input id="novo-habito" className="campo" value={habito} maxLength={50} placeholder="doce" onChange={(e) => setHabito(e.target.value)} /></div>
              )}
              <div><label className="rotulo" htmlFor={`novo-area-${k}`}>Área</label>
                <select id={`novo-area-${k}`} className="campo" value={areas[k]} onChange={(e) => setAreas((s) => ({ ...s, [k]: e.target.value as Area }))}>
                  {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
                </select></div>
            </div>
          )}
        </div>
      ))}
      <div className="botoes">
        <button type="button" className="botao crescer" disabled={!algum || falta || !sync} onClick={async () => {
          if (!sync) return;
          const versoes = jogo.registros.versoes ?? [];
          const criados: string[] = [];
          for (const [k] of itens) {
            if (!escolha[k]) continue;
            const novo: CartaoNovo = { tipo: k, area: areas[k], habito };
            const nova = rotinaDoCartaoNovo(novo, novoId());
            await gravarRotina(sync, todas, versoes, nova, jogo.hoje);
            criados.push(nova.id);
          }
          await incluirNoHoje(sync, jogo.preferencias.cartoes_hoje, criados);
          fechar();
        }}>Adicionar ao Hoje</button>
        <button type="button" className="botao" onClick={fechar}>Agora não</button>
      </div>
    </section>
  );
}

// ---------- Ajustes › Cartões do seu dia e Números do Hoje (tela 11) ----------

function resumoDoCartao(c: Cartao, metaFoco: number, combos: Jogo["combos"]) {
  if (c.tipo === "foco") return `${horasEMinutos(metaFoco)} por dia`;
  const r = c.rotina!;
  const partes: string[] = [];
  if (c.tipo === "sono") partes.push(`${horasDoSono(r.quantidade_completa ?? 0)} por noite`);
  else if (c.tipo === "quantidade") partes.push(r.unidade === "min" ? `${r.quantidade_completa} min` : `${r.quantidade_completa} ${unidadeDe(r.unidade, r.quantidade_completa ?? 0)}`);
  else if (c.tipo === "evitar") partes.push("dias no mês");
  else partes.push("sim ou não");
  if (r.conta_para_o_dia) partes.push("conta para o dia");
  const combo = combos.find((x) => x.id === r.combo_id);
  if (combo) partes.push(`combo da ${combo.periodo === "manha" ? "manhã" : "noite"}`);
  return partes.join(" · ");
}

export function AjustesCartoes({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const { todos, doHoje } = useCartoes(jogo);
  const [editando, setEditando] = useState<{ rotina: RotinaApp | null; tipo?: "quantidade" | "simnao" | "evitar" | "sono" } | null>(null);
  const ligados = doHoje.map((c) => c.id);
  const desligados = todos.filter((c) => !ligados.includes(c.id));
  // "Sono" em Novo cartão só aparece enquanto não existe um cartão Sono
  const temSono = (jogo.tabelas.rotinas as unknown as RotinaApp[]).some((r) => ehSono(r));
  const gravar = (ids: string[]) => sync && void sync.gravar("preferencias", { id: sync.userId, cartoes_hoje: ids });
  const mover = (i: number, d: -1 | 1) => {
    const ids = [...ligados];
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    gravar(ids);
  };
  const linha = (c: Cartao, i: number | null) => {
    const ligado = i !== null;
    return (
      <li key={c.id}>
        <IconeBrilho nome={iconeDoCartao(c)} tamanho={26} />
        <span className="oc-txt">
          {c.rotina
            ? <button type="button" className="link-texto" aria-label={`Editar ${c.nome}`} onClick={() => setEditando({ rotina: c.rotina as RotinaApp })}>{c.nome}</button>
            : <Link to="/ajustes/foco" className="link-texto" aria-label="Editar a meta do Foco">{c.nome}</Link>}
          <span className="legenda">{resumoDoCartao(c, jogo.preferencias.meta_foco_min ?? 90, jogo.combos)}</span>
        </span>
        {ligado && (
          <span className="oc-setas">
            <button type="button" className="redondo" aria-label={`Subir ${c.nome}`} disabled={i === 0} onClick={() => mover(i!, -1)}><IconArrowUp size={18} stroke={1.8} aria-hidden="true" /></button>
            <button type="button" className="redondo" aria-label={`Descer ${c.nome}`} disabled={i === ligados.length - 1} onClick={() => mover(i!, 1)}><IconArrowDown size={18} stroke={1.8} aria-hidden="true" /></button>
          </span>
        )}
        <button type="button" role="switch" aria-checked={ligado} aria-label={`Mostrar ${c.nome} no Hoje`} className="interruptor"
          disabled={ligado && ligados.length === 1}
          onClick={() => gravar(ligado ? ligados.filter((x) => x !== c.id) : [...ligados, c.id])}><span /></button>
      </li>
    );
  };
  return (
    <>
      <section className="cartao" aria-labelledby="t-subtela">
        <ul className="ordem-cartoes" aria-label="Cartões do Hoje, em ordem">
          {doHoje.map((c, i) => linha(c, i))}
          {desligados.map((c) => linha(c, null))}
        </ul>
        <span className="legenda">O interruptor mostra o cartão no Hoje. As setas mudam a ordem.</span>
      </section>
      <section className="cartao" aria-labelledby="t-novo-cartao">
        <h2 id="t-novo-cartao">Novo cartão</h2>
        <span className="apoio">Cada cartão é uma rotina. Escolha o tipo:</span>
        {([
          ["quantidade", "Quantidade", "páginas, copos, minutos ou km, com meta"],
          ["simnao", "Sim ou não", "com versão completa e mínima"],
          ["evitar", "Dias sem", "um hábito que você quer largar; conta os dias no mês"],
        ] as const).map(([tipo, nome, desc]) => (
          <button key={tipo} type="button" className="novo-tipo" onClick={() => setEditando({ rotina: null, tipo })}>
            <span><b style={{ fontWeight: 500 }}>{nome}</b><span className="legenda">{desc}</span></span>
            <IconPlus size={20} stroke={1.8} aria-hidden="true" />
          </button>
        ))}
        {!temSono && (
          <button type="button" className="novo-tipo" onClick={() => setEditando({ rotina: null, tipo: "sono" })}>
            <span><b style={{ fontWeight: 500 }}>Sono</b><span className="legenda">horas por noite, com a lua no Hoje</span></span>
            <IconPlus size={20} stroke={1.8} aria-hidden="true" />
          </button>
        )}
      </section>
      <AjustesNumeros jogo={jogo} />
      {editando && <EditarRotina jogo={jogo} rotina={editando.rotina} tipoNovo={editando.tipo} fechar={() => setEditando(null)} />}
    </>
  );
}

export function AjustesNumeros({ jogo, titulo = true }: { jogo: Jogo; titulo?: boolean }) {
  const { sync } = useSessao();
  const { dados, todos } = useCartoes(jogo);
  const opcoes = opcoesDeNumeros(jogo, todos, dados);
  const atuais = numerosEscolhidos(opcoes, jogo.preferencias.numeros_hoje).map((o) => o.chave);
  const [sel, setSel] = useState<string[]>(atuais);
  const escolher = (k: string) => {
    const novo = sel.includes(k) ? sel.filter((x) => x !== k) : sel.length >= 2 ? [sel[1], k] : [...sel, k];
    setSel(novo);
    if (novo.length === 2 && sync) void sync.gravar("preferencias", { id: sync.userId, numeros_hoje: novo });
  };
  return (
    <section className="cartao" aria-labelledby="t-numeros">
      {titulo ? <h2 id="t-numeros">Números do Hoje</h2> : <span id="t-numeros" className="so-leitor">Números do Hoje</span>}
      <span className="apoio">Dois números ao lado de "feitos hoje" e "dia do ano".</span>
      <div className="chips-quebra" role="group" aria-labelledby="t-numeros">
        {opcoes.map((o) => (
          <button key={o.chave} type="button" aria-pressed={sel.includes(o.chave)} className={`pilula${sel.includes(o.chave) ? " ativa" : ""}`} onClick={() => escolher(o.chave)}>{o.rotulo}</button>
        ))}
      </div>
      <span className="legenda" role="status">{sel.length === 2 ? "Escolha 2. Tocar num terceiro troca o mais antigo." : `Escolha mais ${2 - sel.length}.`}</span>
    </section>
  );
}
