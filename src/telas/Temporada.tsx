// Temporada: Floresta no topo, Esta rodada, passe, rodadas, consistência,
// Roda da vida e coringas. A Loja é a outra aba.
import { lazy, Suspense } from "react";
import { Link, NavLink } from "react-router-dom";
import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { useAnotar } from "../app/Casca";
import { usarCoringa } from "../app/acoes";
import { useAparencia } from "../app/tema";
import { AREAS, OURO, coringasDisponiveis, mesDe, nivelDaArea, podeUsarCoringa, somarDias, versaoDoPremio, rodadasPremioCompleto } from "../jogo";
import { Floresta, GotasNoCartao, descreverFloresta } from "../floresta/Floresta";
import { NOME_FASE, especiePorSlug } from "../floresta/especies";
import { TEMAS, luzDoTema } from "../floresta/cena";
import { Consistencia } from "./Hoje";
import { Explica } from "../ui/Jogo";
import { NOME_AREA, dataCurta, diaMes, nomeDoMes, numero, plural } from "../ui/textos";
import "./temporada.css";

const Loja = lazy(() => import("./Loja"));

export const NOME_ESTACAO = { verao: "verão", outono: "outono", inverno: "inverno", primavera: "primavera" } as const;

export function Temporada({ jogo, aba }: { jogo: Jogo; aba: "temporada" | "loja" }) {
  const t = jogo.temporada;
  const { tema } = useAparencia();
  const luz = luzDoTema(tema);
  const nomeLuz = TEMAS.find((x) => x.tema === tema)!.nomeLuz;
  const estacao = NOME_ESTACAO[jogo.estacao];
  const abrirAnotar = useAnotar();
  const sub = `${diaMes(t.inicio)} a ${diaMes(t.fim)} · ${jogo.rodada ? `rodada ${jogo.rodada} de ${jogo.rodadasTotal} · ${estacao}` : "pré-temporada"}`;
  return (
    <main className={`conteudo temporada${aba === "temporada" ? " com-cena" : " t-loja"}`} aria-labelledby="t-temporada">
      {aba === "temporada" && (
        <Floresta className="tp-cena" arvores={jogo.arvores} luz={luz} estacao={jogo.estacao} alvoHorizonte={0.36}
          descricao={descreverFloresta(jogo.arvores, estacao, nomeLuz)} />
      )}
      <div className="tp-cab">
        <div>
          <h1 id="t-temporada">Temporada {t.numero}</h1>
          <span className="apoio">{sub}</span>
        </div>
        <button type="button" className="redondo so-celular" aria-label="Anotar rápido" onClick={abrirAnotar}><IconPlus size={20} stroke={2} /></button>
      </div>
      <nav className="abas" aria-label="Temporada e Loja">
        <NavLink to="/temporada" aria-current={aba === "temporada" ? "page" : undefined}>Temporada</NavLink>
        <NavLink to="/loja" aria-current={aba === "loja" ? "page" : undefined}>Loja ·&nbsp;<span className="ouro-txt">{numero(jogo.ouro.saldo)} ouro</span></NavLink>
      </nav>
      {aba === "temporada" ? (
        <>
          <div className="tp-espaco" aria-hidden="true" />
          <div className="tp-grade">
            <div className="col">
              <EstaRodada jogo={jogo} link />
              <Passe jogo={jogo} />
              <Rodadas jogo={jogo} />
            </div>
            <div className="col">
              <Consistencia jogo={jogo} />
              <RodaDaVida jogo={jogo} />
              <Coringas jogo={jogo} />
            </div>
          </div>
        </>
      ) : (
        <Suspense fallback={<div className="cartao" aria-busy="true" />}><Loja jogo={jogo} /></Suspense>
      )}
    </main>
  );
}

/** Cartão "Esta rodada" (topo da Temporada e tela cheia). */
export function EstaRodada({ jogo, link, cheia }: { jogo: Jogo; link?: boolean; cheia?: boolean }) {
  const res = jogo.rodada ? jogo.resultados[jogo.rodada - 1] : null;
  const atual = jogo.arvores.find((a) => a.atual);
  const adultas = jogo.arvores.filter((a) => a.fase === "arvore").length;
  const crescendo = jogo.arvores.length - adultas;
  const estacao = NOME_ESTACAO[jogo.estacao];
  const { tema } = useAparencia();
  const nomeLuz = TEMAS.find((x) => x.tema === tema)!.nomeLuz;
  const fim = jogo.hoje > jogo.temporada.fim;

  if (!res || !atual) {
    return (
      <section className={`cartao${cheia || link ? " sobre-cena" : ""}`} aria-labelledby="t-esta">
        {(cheia || link) && luzDoTema(tema) === "chuva" && <GotasNoCartao />}
        <div className="cartao-cab"><span className="legenda caixa" id="t-esta">Esta rodada</span><span className="pilula">{estacao} · {nomeLuz}</span></div>
        <h2>{jogo.preTemporada ? "A floresta começa em 3 jan" : "Sem árvore nesta rodada"}</h2>
        <span className="apoio">
          {jogo.preTemporada
            ? `A primeira árvore é escolhida na abertura da temporada, em ${diaMes(jogo.temporada.inicio)}. Na pré-temporada não se planta.`
            : "A espécie é escolhida no fim de rodada ou na abertura de domingo."}
        </span>
        {link && <Link to="/floresta" className="linha-link">Ver a floresta <IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></Link>}
      </section>
    );
  }
  if (fim && cheia) {
    const perdidas = jogo.arvores.filter((a) => a.fase === "muda").length;
    return (
      <section className={`cartao${cheia || link ? " sobre-cena" : ""}`} aria-labelledby="t-esta">
        {(cheia || link) && luzDoTema(tema) === "chuva" && <GotasNoCartao />}
        <span className="legenda caixa" id="t-esta">Fim da temporada</span>
        <h2>{plural(adultas, "árvore", "árvores")} e {plural(perdidas, "muda", "mudas")}</h2>
        <span className="apoio">Prêmio da temporada liberado, na versão {versaoDoPremio(jogo.vencidas, jogo.rodadasTotal) === "completa" ? "completa" : "mínima"}. A Temporada 2 recomeça no verão, com esta floresta ao fundo.</span>
      </section>
    );
  }
  const esp = especiePorSlug(atual.especie);
  const segs = Array.from({ length: res.meta }, (_, i) => i < res.diasVencidos);
  return (
    <section className={`cartao${cheia || link ? " sobre-cena" : ""}`} aria-labelledby="t-esta">
        {(cheia || link) && luzDoTema(tema) === "chuva" && <GotasNoCartao />}
      <div className="cartao-cab">
        <span className="legenda caixa" id="t-esta">Esta rodada</span>
        <span className="pilula">{cheia ? `rodada ${res.rodada} de ${jogo.rodadasTotal}` : `${estacao} · ${nomeLuz}`}</span>
      </div>
      <h2 className="tp-especie">{esp.nome} · {NOME_FASE[atual.fase]}</h2>
      <div className="status-linha">
        <span className="apoio">{Math.min(res.diasVencidos, res.meta)} de {res.meta} dias vencidos{res.diasVencidos > res.meta ? ` (${res.diasVencidos} no total)` : ""}</span>
        <span className="apoio">{res.status === "vencida" ? "virou árvore" : `faltam ${res.faltam} para virar árvore`}</span>
      </div>
      <div className="segmentos" style={{ gridTemplateColumns: `repeat(${res.meta}, minmax(0, 1fr))` }} role="img"
        aria-label={`${res.diasVencidos} de ${res.meta} dias vencidos`}>
        {segs.map((s, i) => <span key={i} className={s ? "aceso-acc" : undefined} />)}
      </div>
      <div className="status-linha">
        <span className="apoio">
          {cheia
            ? `${plural(adultas, "árvore adulta", "árvores adultas")} · ${crescendo} crescendo · ${plural(12 - res.rodada, "rodada", "rodadas")} pela frente`
            : plural(adultas, "árvore adulta", "árvores adultas")}
        </span>
        {link && <Link to="/floresta" className="linha-link">Ver a floresta <IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></Link>}
      </div>
    </section>
  );
}

function Passe({ jogo }: { jogo: Jogo }) {
  const t = jogo.temporada;
  const marcos = jogo.passe;
  const textos = (sem: number) => jogo.marcos.find((m) => m.semana === sem);
  const prox = marcos.find((m) => !m.liberado);
  return (
    <section className="cartao" aria-labelledby="t-passe">
      <div className="cartao-cab"><h2 id="t-passe">Passe</h2><span className="pilula">semanas {t.semanas_leves.join(" e ")} são leves</span></div>
      <Explica termo="passe" />
      <ol className="passe" aria-label="Rodadas do passe">
        {jogo.resultados.map((r) => {
          const marco = marcos.some((m) => m.semanaReal === r.rodada);
          const estado = r.status === "vencida" ? "vencida" : r.rodada === jogo.rodada ? "atual" : r.status === "perdida" ? "perdida" : "futura";
          const palavra = { vencida: "vencida", atual: "em andamento", perdida: "não vencida", futura: "pela frente" }[estado];
          return (
            <li key={r.rodada} className={`${estado}${marco ? " marco" : ""}${r.leve ? " leve" : ""}`}>
              <span className="bloco" aria-hidden="true" />
              <span className="num">{r.rodada}</span>
              <span className="so-leitor">Rodada {r.rodada}: {palavra}{marco ? ", marco" : ""}{r.leve ? ", semana leve" : ""}</span>
            </li>
          );
        })}
      </ol>
      <div className="lista">
        {marcos.map((m) => {
          const txt = textos(m.semana);
          const premio = m.semana === 12;
          return (
            <div key={m.semana} className="linha-marco">
              <div>
                <span className={premio ? "ouro-txt titulo-marco" : "titulo-marco"}>{premio ? "Prêmio da temporada" : `Semana ${m.semanaReal}`}</span>
                <span className="apoio">
                  {premio
                    ? [txt?.recompensa, txt?.recompensa_minima && `com menos de ${rodadasPremioCompleto(jogo.rodadasTotal)} rodadas: ${txt.recompensa_minima}`].filter(Boolean).join(" · ") || "Definido em Ajustes"
                    : txt?.recompensa || `+${m.semana === 4 ? 100 : 150} ouro e uma conquista`}
                </span>
              </div>
              {m.liberado
                ? <span className="pilula ativa">liberado</span>
                : m === prox
                  ? <span className="pilula ativa">{m.faltam === 1 ? "falta 1 rodada" : `faltam ${m.faltam} rodadas`}</span>
                  : <span className="apoio lado">{premio ? `completa com ${m.rodadas_necessarias} rodadas` : `com ${m.rodadas_necessarias} rodadas`}</span>}
            </div>
          );
        })}
      </div>
      <span className="legenda">
        {prox ? `Faltam ${plural(prox.faltam, "rodada vencida", "rodadas vencidas")} para o marco da semana ${prox.semanaReal}.` : "Todos os marcos liberados."} Cheio: vencida. Tracejado: rodada atual. Borda dourada: marcos.
      </span>
    </section>
  );
}

function Rodadas({ jogo }: { jogo: Jogo }) {
  const atual = jogo.rodada ?? 0;
  const lista = jogo.resultados.filter((r) => r.rodada <= atual + 1);
  return (
    <section className="cartao" aria-labelledby="t-rodadas">
      <div className="cartao-cab"><h2 id="t-rodadas">Rodadas</h2><span className="legenda">ouro ganho</span></div>
      <Explica termo="rodada" />
      {jogo.preTemporada && <span className="apoio">A rodada 1 começa no domingo, {dataCurta(jogo.temporada.inicio)}.</span>}
      <div className="lista">
        {lista.map((r) => {
          const ouro = r.status === "futura" ? null : r.diasVencidos * OURO.diaVencido + (r.status === "vencida" ? OURO.rodadaVencida : 0);
          const resultado = { vencida: "Vencida", em_andamento: "Em andamento", perdida: "Não vencida · ficou como muda", futura: r.leve ? "Semana leve" : "Próxima" }[r.status];
          return (
            <div key={r.rodada} className="linha-rodada">
              <span className={`num-circulo${r.status === "vencida" ? " cheio" : ""}`}>{r.rodada}</span>
              <div>
                <span>{r.status === "futura" ? `Meta: ${r.meta} de 7` : r.status === "em_andamento" ? `${plural(r.diasVencidos, "dia", "dias")} até agora` : `${r.diasVencidos} de 7 dias`}</span>
                <span className={`legenda${r.status === "vencida" ? " acc-txt" : ""}`}>{resultado} · {dataCurta(r.domingo)}</span>
              </div>
              <span className="ouro-txt lado">{ouro === null ? "—" : `+${ouro}`}<span className="so-leitor"> ouro</span></span>
            </div>
          );
        })}
      </div>
      <span className="legenda">Ouro: {OURO.diaVencido} por dia vencido + {OURO.rodadaVencida} se a rodada for vencida, que também abre o baú.</span>
    </section>
  );
}

/** Roda da vida: o corte do tronco, uma fatia por área; cada anel são 40 XP. */
export function RodaDaVida({ jogo }: { jogo: Jogo }) {
  const xp = jogo.xpTemporada.porArea;
  const max = Math.max(...AREAS.map((a) => xp[a]), 0);
  const aneis = Math.max(4, Math.ceil(max / 40));
  const C = 150, R = 96, r0 = 12;
  const raio = (v: number) => r0 + ((R - r0) * Math.min(v, aneis * 40)) / (aneis * 40);
  const ang = (i: number) => -Math.PI / 2 + (i * Math.PI) / 4;
  const ponto = (a: number, r: number) => `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
  const fatias = AREAS.map((a, i) => {
    const a0 = ang(i) - Math.PI / 8, a1 = ang(i) + Math.PI / 8, r = raio(xp[a]);
    return xp[a] > 0 ? <path key={a} d={`M ${C} ${C} L ${ponto(a0, r)} A ${r} ${r} 0 0 1 ${ponto(a1, r)} Z`} className="rv-fatia" /> : null;
  });
  const tabela = [...AREAS].sort((a, b) => xp[b] - xp[a]);
  return (
    <section className="cartao" aria-labelledby="t-roda">
      <div className="cartao-cab"><h2 id="t-roda">Roda da vida</h2><span className="legenda">XP por área na temporada</span></div>
      <svg viewBox="0 0 300 300" className="roda" role="img" aria-label="Roda da vida: o XP de cada área está na tabela abaixo.">
        {Array.from({ length: aneis }, (_, i) => <circle key={i} cx={C} cy={C} r={raio((i + 1) * 40)} className="rv-anel" />)}
        {AREAS.map((a, i) => <line key={a} x1={C} y1={C} x2={C + R * Math.cos(ang(i) - Math.PI / 8)} y2={C + R * Math.sin(ang(i) - Math.PI / 8)} className="rv-raio" />)}
        {fatias}
        <circle cx={C} cy={C} r={R + 3} className="rv-casca" />
        <circle cx={C} cy={C} r={r0} className="rv-cerne" />
        {AREAS.map((a, i) => {
          const x = C + (R + 24) * Math.cos(ang(i)), y = C + (R + 24) * Math.sin(ang(i));
          return <text key={a} x={x} y={y} className="rv-nome" textAnchor={Math.abs(x - C) < 8 ? "middle" : x > C ? "start" : "end"} dominantBaseline="middle">{NOME_AREA[a]}</text>;
        })}
      </svg>
      <span className="apoio">O corte do tronco: cada fatia é uma área, cada anel são 40 XP e o miolo é o cerne. Fatia curta é a área que pede atenção.</span>
      <table className="tabela">
        <thead><tr><th scope="col">Área</th><th scope="col">XP</th><th scope="col">Nível</th></tr></thead>
        <tbody>
          {tabela.map((a) => <tr key={a}><th scope="row">{NOME_AREA[a]}</th><td>{numero(xp[a])}</td><td>nv {nivelDaArea(xp[a]).nivel}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}

function Coringas({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const hoje = jogo.hoje;
  const ontem = somarDias(hoje, -1);
  const usados = 2 - coringasDisponiveis(jogo.registros.coringas, mesDe(hoje));
  const opcoes = [hoje, ontem].map((d) => ({ dia: d, ...podeUsarCoringa(jogo.registros, d, hoje) })).filter((o) => o.pode);
  return (
    <section className="cartao" aria-labelledby="t-coringas">
      <h2 id="t-coringas">Coringas</h2>
      <Explica termo="coringa" />
      <span className="apoio">{usados} de 2 usados em {nomeDoMes(hoje)} · vale para hoje ou ontem, se o dia não foi vencido.</span>
      {opcoes.map((o) => (
        <div key={o.dia} className="cartao-cab">
          <span>{o.dia === hoje ? "Hoje" : "Ontem"}, {dataCurta(o.dia)}</span>
          <button type="button" className="botao" onClick={() => sync && usarCoringa(sync, o.dia)}>Usar coringa</button>
        </div>
      ))}
    </section>
  );
}
