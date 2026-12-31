// Foco: blocos de 90 ou 45 min no timer de cozinha. O tempo sai do término gravado.
import { useEffect, useRef, useState } from "react";
import { useModoJogo } from "../app/modoJogo";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSessao } from "../app/sessao";
import { concluirMissao, continuarBloco, fecharBloco, iniciarBloco } from "../app/acoes";
import type { BlocoApp, Jogo } from "../app/dados";
import { AREAS, blocoEmAberto, domingoDe, diaLocal, minutosFocados, relogio, restanteMs, somarDias, xpDoFoco, type Area, type Duracao } from "../jogo";
import { Interruptor, TimerCozinha } from "../ui/Foco";
import { NOME_AREA, dataCurta } from "../ui/textos";
import { prepararAudio, sinoDoFim } from "../ui/som";

const CHAVE_PAUSA = "cerne.foco.pausa";
type Pausa = { id: string; restante: number };
const lerPausa = (): Pausa | null => { try { return JSON.parse(localStorage.getItem(CHAVE_PAUSA) ?? "null"); } catch { return null; } };
const horaDe = (iso: string | Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

type Ligacao = { tipo: "missao" | "rotina" | "projeto" | "livre"; id?: string };

function descrever(jogo: Jogo, b: Pick<BlocoApp, "missao_id" | "rotina_id" | "projeto_id" | "area">) {
  const m = jogo.missoes.find((x) => x.id === b.missao_id);
  const r = jogo.rotinas.find((x) => x.id === b.rotina_id);
  const p = jogo.projetos.find((x) => x.id === (b.projeto_id ?? m?.projeto_id));
  const titulo = m?.titulo ?? r?.nome ?? p?.nome ?? "Foco livre";
  return { titulo, sub: [NOME_AREA[b.area], m && p ? p.nome : null].filter(Boolean).join(" · "), missao: m, rotina: r };
}

export function Foco({ jogo }: { jogo: Jogo }) {
  const ligado = useModoJogo();
  const { sync } = useSessao();
  const [agora, setAgora] = useState(() => new Date());
  const [pausa, setPausa] = useState<Pausa | null>(lerPausa);
  const [resultado, setResultado] = useState<{ blocoId: string; minutos: number; quando: string; tarde: boolean; concluido: boolean } | null>(null);
  const prefs = jogo.preferencias;
  const telaAcesa = prefs.tela_acesa_foco ?? true;
  const somFim = prefs.som_fim_foco ?? true;
  const aberto = [...jogo.blocos].filter(blocoEmAberto).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
  const pausaDoBloco = pausa && aberto && pausa.id === aberto.id ? pausa.restante : null;
  const restante = aberto ? restanteMs(aberto, agora, pausaDoBloco) : 0;
  const fechando = useRef<string | null>(null);

  // relógio
  useEffect(() => {
    if (!aberto) return;
    const t = setInterval(() => setAgora(new Date()), 250);
    const vis = () => setAgora(new Date());
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [aberto?.id]);

  // durante o foco, a navegação some
  useEffect(() => {
    document.body.dataset.foco = aberto ? "sim" : "";
    return () => { document.body.dataset.foco = ""; };
  }, [!!aberto]);

  // tela acesa (Wake Lock), só enquanto o bloco corre
  useEffect(() => {
    if (!aberto || pausaDoBloco != null || !telaAcesa || !("wakeLock" in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let vivo = true;
    const pedir = async () => {
      try { if (document.visibilityState === "visible") trava = await navigator.wakeLock.request("screen"); } catch { /* sem permissão: segue sem */ }
      if (!vivo) void trava?.release();
    };
    void pedir();
    const vis = () => document.visibilityState === "visible" && void pedir();
    document.addEventListener("visibilitychange", vis);
    return () => { vivo = false; document.removeEventListener("visibilitychange", vis); void trava?.release(); };
  }, [aberto?.id, pausaDoBloco != null, telaAcesa]);

  // chegou ao fim: grava o bloco completo
  useEffect(() => {
    if (!sync || !aberto || pausaDoBloco != null || restante > 0 || fechando.current === aberto.id) return;
    fechando.current = aberto.id;
    const tarde = agora.getTime() - Date.parse(aberto.termino_previsto) > 5000;
    const r = jogo.rotinas.find((x) => x.id === aberto.rotina_id);
    const dia = diaLocal(aberto.termino_previsto);
    void fecharBloco(sync, aberto.id, aberto.duracao, true, r ? { rotina: r, dia, registro: jogo.registros.registros.find((x) => x.rotina_id === r.id && x.data === dia) } : undefined);
    if (!tarde && somFim) sinoDoFim();
    setResultado({ blocoId: aberto.id, minutos: aberto.duracao, quando: aberto.termino_previsto, tarde, concluido: true });
  }, [restante, aberto?.id, pausaDoBloco]);

  const prefsGravar = (dados: Record<string, unknown>) => sync && sync.gravar("preferencias", { id: sync.userId, ...dados });
  const interruptores = (
    <section className="cartao t-pref" style={{ gap: 0 }} aria-label="Preferências do foco">
      {"wakeLock" in navigator
        ? <Interruptor rotulo="Manter a tela acesa" ligado={telaAcesa} mudar={(v) => prefsGravar({ tela_acesa_foco: v })} />
        : <span className="legenda" style={{ padding: "8px 0" }}>Manter a tela acesa: este navegador não deixa. No iPhone, funciona a partir do iOS 16.4 com o app instalado.</span>}
      <div style={{ borderTop: "1px solid rgba(255,255,255,.09)" }} />
      <Interruptor rotulo="Som no fim" ligado={somFim} mudar={(v) => prefsGravar({ som_fim_foco: v })} />
    </section>
  );

  if (resultado) return <Resultado jogo={jogo} r={resultado} fechar={() => setResultado(null)} />;
  if (aberto && sync) {
    const d = descrever(jogo, aberto);
    const feitos = minutosFocados(aberto.duracao, restante);
    const pausar = () => {
      const p = { id: aberto.id, restante };
      localStorage.setItem(CHAVE_PAUSA, JSON.stringify(p));
      setPausa(p);
    };
    const continuar = async () => {
      if (pausaDoBloco == null) return;
      await continuarBloco(sync, aberto.id, pausaDoBloco);
      localStorage.removeItem(CHAVE_PAUSA);
      setPausa(null);
      setAgora(new Date());
    };
    const encerrar = async () => {
      fechando.current = aberto.id;
      const r = d.rotina;
      const dia = diaLocal(agora);
      await fecharBloco(sync, aberto.id, feitos, false, r ? { rotina: r, dia, registro: jogo.registros.registros.find((x) => x.rotina_id === r.id && x.data === dia) } : undefined);
      localStorage.removeItem(CHAVE_PAUSA);
      setPausa(null);
      setResultado({ blocoId: aberto.id, minutos: feitos, quando: agora.toISOString(), tarde: false, concluido: false });
    };
    const termino = pausaDoBloco != null ? null : aberto.termino_previsto;
    const minutosRest = Math.ceil(restante / 60_000);
    return (
      <main className="conteudo estreito t-aberta t-foco-corre" aria-labelledby="t-foco">
        <div className="foco-cab">
          <span className="pilula">Bloco de foco · {aberto.duracao} min</span>
          <Link to="/" className="link">Sair do foco</Link>
        </div>
        <div className="t-foco-tit" style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 4 }}>
          <h1 id="t-foco" style={{ fontSize: 22, lineHeight: "28px" }}>{d.titulo}</h1>
          <span className="apoio">{d.sub}</span>
        </div>
        <TimerCozinha minutos={restante / 60_000} rotulo={`Timer: faltam ${minutosRest} minutos de ${aberto.duracao}`} />
        <div className="foco-tempo">
          <span className="dot" aria-hidden="true">{relogio(restante)}</span>
          <span className="apoio" aria-live="polite">{pausaDoBloco != null ? `Pausado · faltam ${minutosRest} min` : `termina às ${horaDe(termino!)}`}</span>
          <span className="so-leitor" aria-live="polite">{`Faltam ${minutosRest} minutos`}</span>
        </div>
        <div className="dois">
          {ligado ? <>
            <div className="mini"><span className="legenda">Até agora</span><b>+{xpDoFoco(feitos)} XP</b><span className="legenda">{feitos} minutos</span></div>
            <div className="mini"><span className="legenda">Ao concluir</span><b>+{xpDoFoco(aberto.duracao)} XP</b><span className="legenda">+1 a cada 10 min</span></div>
          </> : <>
            <div className="mini"><span className="legenda">Até agora</span><b>{feitos} min</b><span className="legenda">de foco</span></div>
            <div className="mini"><span className="legenda">Ao concluir</span><b>{aberto.duracao} min</b><span className="legenda">o bloco inteiro</span></div>
          </>}
        </div>
        <div className="botoes">
          {pausaDoBloco != null
            ? <button type="button" className="botao botao-principal crescer" onClick={continuar}>Continuar</button>
            : <button type="button" className="botao botao-principal crescer" onClick={pausar}>Pausar</button>}
          <button type="button" className="botao crescer" onClick={encerrar}>Encerrar</button>
        </div>
        {interruptores}
        <Sessoes jogo={jogo} />
        <span className="legenda" style={{ textAlign: "center" }}>Durante o foco, a navegação some. Encerrar antes conta os minutos de 10 em 10.</span>
      </main>
    );
  }
  return <Escolha jogo={jogo} interruptores={interruptores} />;
}

function Escolha({ jogo, interruptores }: { jogo: Jogo; interruptores: React.ReactNode }) {
  const ligado = useModoJogo();
  const { sync } = useSessao();
  const [params] = useSearchParams();
  const inicial: Ligacao = params.get("missao") ? { tipo: "missao", id: params.get("missao")! }
    : params.get("rotina") ? { tipo: "rotina", id: params.get("rotina")! }
    : params.get("projeto") ? { tipo: "projeto", id: params.get("projeto")! }
    : { tipo: "missao", id: jogo.missoes.find((m) => m.data_planejada === jogo.hoje && m.posicao_top3 === 1 && m.status !== "feita")?.id };
  const [lig, setLig] = useState<Ligacao>(inicial);
  const [duracao, setDuracao] = useState<Duracao>(params.get("min") === "45" ? 45 : params.get("min") === "90" ? 90 : (jogo.preferencias.duracao_foco ?? 90));
  const [areaLivre, setAreaLivre] = useState<Area | null>(null);

  const missoes = jogo.missoes.filter((m) => m.status === "aberta")
    .sort((a, b) => Number(b.data_planejada === jogo.hoje) - Number(a.data_planejada === jogo.hoje) || (a.posicao_top3 ?? 9) - (b.posicao_top3 ?? 9));
  const projetos = jogo.projetos.filter((p) => p.status === "ativo");
  const m = lig.tipo === "missao" ? jogo.missoes.find((x) => x.id === lig.id) : undefined;
  const r = lig.tipo === "rotina" ? jogo.rotinas.find((x) => x.id === lig.id) : undefined;
  const p = lig.tipo === "projeto" ? jogo.projetos.find((x) => x.id === lig.id) : undefined;
  const areaSugerida: Area | null = m ? (m.area ?? jogo.projetos.find((x) => x.id === m.projeto_id)?.area ?? null) : r ? r.area : p ? (p.area ?? null) : null;
  const area = areaSugerida ?? areaLivre;
  const pronto = !!area && (lig.tipo === "livre" || !!lig.id);

  const iniciar = async () => {
    if (!sync || !area) return;
    prepararAudio();
    await iniciarBloco(sync, { duracao, area, missao_id: m?.id ?? null, rotina_id: r?.id ?? null, projeto_id: p?.id ?? m?.projeto_id ?? null });
  };
  const tipos: Array<[Ligacao["tipo"], string]> = [["missao", "Missão"], ["rotina", "Rotina"], ["projeto", "Projeto"], ["livre", "Foco livre"]];
  return (
    <main className="conteudo estreito t-aberta t-foco-escolha" aria-labelledby="t-foco">
      <div className="saudacao"><h1 id="t-foco">Foco</h1><span className="linha">{ligado ? `Um bloco de ${duracao} min vale +${xpDoFoco(duracao)} XP.` : `Um bloco de ${duracao} min, sem interrupção.`}</span></div>
      <section className="cartao t-timer">
        <TimerCozinha minutos={duracao} escolher={setDuracao} rotulo={`Duração escolhida: ${duracao} minutos`} />
        <div className="botoes" style={{ justifyContent: "center" }} role="radiogroup" aria-label="Duração do bloco">
          {([45, 90] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={duracao === d} className={`pilula${duracao === d ? " ativa" : ""}`} onClick={() => setDuracao(d)}>{d} min</button>
          ))}
        </div>
        <span className="legenda" style={{ textAlign: "center" }}>Gire o botão até encaixar em 45 ou 90. Ele volta girando até o zero.</span>
      </section>
      <section className="cartao t-ligado" aria-labelledby="t-ligado">
        <h2 id="t-ligado">Ligado a</h2>
        <div className="chips-quebra" role="radiogroup" aria-labelledby="t-ligado">
          {tipos.map(([t, nome]) => (
            <button key={t} type="button" role="radio" aria-checked={lig.tipo === t} className={`pilula${lig.tipo === t ? " ativa" : ""}`} onClick={() => setLig({ tipo: t })}>{nome}</button>
          ))}
        </div>
        {lig.tipo === "missao" && (
          <div><label className="rotulo" htmlFor="f-missao">Missão</label>
            <select id="f-missao" className="campo" value={lig.id ?? ""} onChange={(e) => setLig({ tipo: "missao", id: e.target.value || undefined })}>
              <option value="">Escolha</option>
              {missoes.map((x) => <option key={x.id} value={x.id}>{x.titulo}{x.data_planejada === jogo.hoje ? (x.posicao_top3 ? ` · Top 3 · ${x.posicao_top3}` : " · hoje") : ""}</option>)}
            </select></div>
        )}
        {lig.tipo === "rotina" && (
          <div><label className="rotulo" htmlFor="f-rotina">Rotina</label>
            <select id="f-rotina" className="campo" value={lig.id ?? ""} onChange={(e) => setLig({ tipo: "rotina", id: e.target.value || undefined })}>
              <option value="">Escolha</option>
              {jogo.rotinas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
            {r?.unidade === "min" && <span className="legenda">Os minutos do bloco somam na rotina.</span>}</div>
        )}
        {lig.tipo === "projeto" && (
          <div><label className="rotulo" htmlFor="f-proj">Projeto</label>
            <select id="f-proj" className="campo" value={lig.id ?? ""} onChange={(e) => setLig({ tipo: "projeto", id: e.target.value || undefined })}>
              <option value="">Escolha</option>
              {projetos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select></div>
        )}
        {(lig.tipo === "livre" || (!areaSugerida && lig.id)) && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="rotulo" id="f-area">Área</span>
            <div className="chips-quebra" role="radiogroup" aria-labelledby="f-area">
              {AREAS.map((a) => <button key={a} type="button" role="radio" aria-checked={areaLivre === a} className={`pilula${areaLivre === a ? " ativa" : ""}`} onClick={() => setAreaLivre(a)}>{NOME_AREA[a]}</button>)}
            </div>
          </div>
        )}
        {areaSugerida && <span className="legenda">{ligado ? `O XP vai para ${NOME_AREA[areaSugerida]}.` : `Área: ${NOME_AREA[areaSugerida]}.`}</span>}
      </section>
      <button type="button" className="botao botao-principal t-iniciar" disabled={!pronto} onClick={iniciar}>Iniciar bloco · {duracao} min</button>
      {interruptores}
      <Sessoes jogo={jogo} />
    </main>
  );
}

function Sessoes({ jogo }: { jogo: Jogo }) {
  const ligado = useModoJogo();
  const domingo = domingoDe(jogo.hoje);
  const sabado = somarDias(domingo, 6);
  const da = jogo.blocos
    .filter((b) => (b.minutos_validos ?? 0) > 0)
    .map((b) => ({ b, dia: diaLocal(Date.parse(b.atualizado_em) < Date.parse(b.termino_previsto) ? b.atualizado_em : b.termino_previsto) }))
    .filter((x) => x.dia >= domingo && x.dia <= sabado)
    .sort((a, b) => b.b.inicio.localeCompare(a.b.inicio));
  return (
    <section className="cartao t-sessoes" aria-labelledby="t-sessoes">
      <h2 id="t-sessoes">Sessões da semana</h2>
      {da.length === 0 ? <span className="apoio">Nenhum bloco nesta semana ainda.</span> : (
        <div className="lista">
          {da.map(({ b, dia }) => (
            <div key={b.id} className="item-missao">
              <span className="abrir" style={{ cursor: "default" }}><span>{descrever(jogo, b).titulo}</span><span className="sub">{dataCurta(dia)} · {b.minutos_validos} min</span></span>
              {ligado && <span className="pilula">+{xpDoFoco(b.minutos_validos ?? 0)} XP</span>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Resultado({ jogo, r, fechar }: { jogo: Jogo; r: { blocoId: string; minutos: number; quando: string; tarde: boolean; concluido: boolean }; fechar: () => void }) {
  const ligado = useModoJogo();
  const { sync } = useSessao();
  const navegar = useNavigate();
  const b = jogo.blocos.find((x) => x.id === r.blocoId);
  const d = b ? descrever(jogo, b) : null;
  const xp = xpDoFoco(r.minutos);
  const [mostrado, setMostrado] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setMostrado(xp);
    if (mostrado >= xp) return;
    const t = setTimeout(() => setMostrado((n) => n + 1), Math.max(30, 400 / Math.max(1, xp)));
    return () => clearTimeout(t);
  }, [mostrado, xp]);
  const missao = d?.missao;
  return (
    <main className="conteudo estreito t-aberta t-foco-fim" aria-labelledby="t-res">
      <section className="cartao" style={{ alignItems: "center", textAlign: "center" }}>
        <span className="pilula">{r.concluido ? (r.tarde ? `Bloco concluído às ${horaDe(r.quando)}` : "Bloco concluído") : `Bloco encerrado · ${r.minutos} min`}</span>
        <h1 id="t-res" style={{ fontSize: 22, lineHeight: "28px" }}>{d?.titulo ?? "Foco"}</h1>
        {ligado ? <>
          <span className="dot" style={{ fontSize: 56, lineHeight: "58px", color: "var(--dot)", textShadow: "0 0 16px var(--dot)" }} aria-label={`+${xp} XP`}>+{mostrado}</span>
          <span className="apoio">XP ganho{xp > 0 ? ", dentro do teto do dia" : ". Menos de 10 minutos não soma XP."}</span>
        </> : <>
          <span className="dot" style={{ fontSize: 56, lineHeight: "58px", color: "var(--dot)", textShadow: "0 0 16px var(--dot)" }}>{r.minutos}</span>
          <span className="apoio">minutos de foco{r.minutos < 10 ? ". Blocos com menos de 10 minutos não entram na conta." : "."}</span>
        </>}
        {d?.rotina?.unidade === "min" && r.minutos > 0 && <span className="apoio">+{r.minutos} min em {d.rotina.nome}.</span>}
      </section>
      {missao && missao.status !== "feita" && sync && (
        <section className="cartao" aria-labelledby="t-concluir-m">
          <h2 id="t-concluir-m">Concluir missão?</h2>
          <span className="apoio">{missao.titulo}</span>
          <button type="button" className="botao" onClick={() => concluirMissao(sync, missao.id, true)}>Concluir missão</button>
        </section>
      )}
      <div className="botoes">
        <button type="button" className="botao botao-principal crescer" onClick={fechar}>Próximo bloco</button>
        <button type="button" className="botao crescer" onClick={() => navegar("/")}>Voltar ao Hoje</button>
      </div>
    </main>
  );
}

