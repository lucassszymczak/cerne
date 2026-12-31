// Escrever: a página do dia na máquina de escrever, as medidas, "Fechar a página" e o histórico.
import { useCallback, useEffect, useRef, useState } from "react";
import { useModoJogo } from "../app/modoJogo";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { IconAdjustments, IconArrowLeft, IconChevronDown } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { idDe } from "../app/ids";
import type { Jogo, PaginaApp } from "../app/dados";
import { AREAS, xpDaEscrita, xpDoDia, type Area, type Pagina } from "../jogo";
import { MaquinaDeEscrever } from "../ui/MaquinaDeEscrever";
import { Interruptor } from "../ui/Foco";
import { contarPalavras, efeitosDe, META_PADRAO, type Efeitos } from "../ui/maquina";
import { NOME_AREA, dataCurta, plural } from "../ui/textos";

const SALVAR_A_CADA_MS = 5000;

/** A página de um dia: texto local, tempo escrevendo e salvamento a cada 5 s, ao sair e ao esconder o app. */
export function usePagina(jogo: Jogo, dia: string) {
  const { sync } = useSessao();
  const linha = jogo.paginas.find((p) => p.data === dia);
  const [texto, setTexto] = useState(linha?.texto ?? "");
  const [ms, setMs] = useState((linha?.minutos_escrevendo ?? 0) * 60_000);
  const atual = useRef({ texto, ms });
  const sujo = useRef(false);
  atual.current = { texto, ms };

  // Mudança vinda do outro aparelho (ou do fechamento) entra se não há nada por salvar aqui.
  useEffect(() => {
    if (!linha || sujo.current || linha.texto === atual.current.texto) return;
    setTexto(linha.texto);
    setMs(Math.max(atual.current.ms, (linha.minutos_escrevendo ?? 0) * 60_000));
  }, [linha]);

  const salvar = useCallback(async (extra?: Partial<PaginaApp>) => {
    if (!sync || (!sujo.current && !extra)) return;
    sujo.current = false;
    const { texto: t, ms: m } = atual.current;
    await sync.gravar("paginas", {
      id: idDe(sync.userId, "pagina", dia), data: dia, texto: t, palavras: contarPalavras(t), minutos_escrevendo: Math.floor(m / 60_000), ...extra,
    });
  }, [sync, dia]);

  useEffect(() => {
    const vez = window.setInterval(() => void salvar(), SALVAR_A_CADA_MS);
    const esconder = () => { if (document.visibilityState === "hidden") void salvar(); };
    const sair = () => void salvar();
    document.addEventListener("visibilitychange", esconder);
    window.addEventListener("pagehide", sair);
    return () => {
      window.clearInterval(vez);
      document.removeEventListener("visibilitychange", esconder);
      window.removeEventListener("pagehide", sair);
      void salvar();
    };
  }, [salvar]);

  const mudar = (t: string, delta: number) => {
    sujo.current = true;
    setTexto(t);
    if (delta) setMs((x) => x + delta);
  };
  return { linha, texto, ms, mudar, salvar };
}

/** XP que a página rende hoje, já dentro do teto do dia. */
export function xpDaPagina(jogo: Jogo, dia: string, palavras: number, area: Area | null | undefined) {
  const sem = { ...jogo.registros, paginas: jogo.registros.paginas.filter((p) => p.data !== dia) };
  if (!area) return { xp: 0, bruto: xpDaEscrita(palavras), teto: false };
  const pagina: Pagina = { data: dia, palavras, area_xp: area, atualizado_em: new Date().toISOString() };
  const antes = xpDoDia(sem, dia);
  const depois = xpDoDia({ ...sem, paginas: [...sem.paginas, pagina] }, dia);
  return { xp: depois.xp - antes.xp, bruto: xpDaEscrita(palavras), teto: depois.tetoAtingido && depois.xp - antes.xp < xpDaEscrita(palavras) };
}

function Medidas({ palavras, meta, ms, xp }: { palavras: number; meta: number; ms: number; xp: number }) {
  const ligado = useModoJogo();
  const acesos = Math.min(30, Math.floor((palavras / Math.max(1, meta)) * 30));
  const min = Math.floor(ms / 60_000);
  return (
    <div className="mq-medidas">
      <div className="mq-meta" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <span key={i} className={i < acesos ? "aceso" : undefined} />)}</div>
      <div className="mq-numeros">
        <span>{palavras} de {meta} palavras</span>
        <span className="apoio">{min < 1 ? "menos de 1 min" : `${min} min`}{ligado && <> · <span className="xp">+{xp} XP</span></>}</span>
      </div>
    </div>
  );
}

function FecharPagina({ jogo, dia, palavras, area, escolher, fechar }: {
  jogo: Jogo; dia: string; palavras: number; area: Area | null; escolher: (a: Area) => void; fechar: () => void;
}) {
  const r = xpDaPagina(jogo, dia, palavras, area);
  const ligado = useModoJogo();
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="fp-titulo">
        <div className="folha-cab"><h2 id="fp-titulo">Fechar a página</h2><span className="pilula">{plural(palavras, "palavra", "palavras")}</span></div>
        <span className="apoio">{ligado ? "Em que área entra o XP da página? +1 a cada 100 palavras." : "Em que área entra a página?"}</span>
        <div className="chips-quebra" role="radiogroup" aria-label={ligado ? "Área do XP" : "Área da página"}>
          {AREAS.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={area === a} className={`pilula${area === a ? " ativa" : ""}`} onClick={() => escolher(a)}>{NOME_AREA[a]}</button>
          ))}
        </div>
        {area && ligado && (
          <div className="fp-resultado" aria-live="polite">
            <span className="dot fp-xp">+{r.xp}</span>
            <span>XP em {NOME_AREA[area]}{r.teto ? " · Teto do dia atingido" : ""}</span>
            {palavras < 100 && <span className="legenda">A partir de 100 palavras a página rende XP.</span>}
            <span className="legenda">A página continua editável hoje. O XP acompanha as palavras.</span>
          </div>
        )}
        <button type="button" className="botao" onClick={fechar}>{area ? "Pronto" : "Agora não"}</button>
      </div>
    </div>,
    document.body,
  );
}

export function AjustesDaEscrita({ efeitos, meta, gravar, sempreAberto }: { efeitos: Efeitos; meta: number; gravar: (d: Record<string, unknown>) => void; sempreAberto?: boolean }) {
  const [abertoAqui, setAberto] = useState(false);
  const aberto = sempreAberto || abertoAqui;
  const [metaTxt, setMetaTxt] = useState(String(meta));
  const muda = (k: keyof Efeitos) => (v: boolean) => gravar({ escrever_efeitos: { ...efeitos, [k]: v } });
  return (
    <section className="cartao" aria-label="Efeitos e meta">
      {!sempreAberto && <button type="button" className="abrir-secao" aria-expanded={aberto} aria-controls="efeitos-lista" onClick={() => setAberto(!aberto)}>
        <span><IconAdjustments size={20} stroke={1.8} aria-hidden="true" /> Efeitos e meta</span>
        <IconChevronDown size={20} stroke={1.8} aria-hidden="true" style={{ transform: aberto ? "rotate(180deg)" : undefined }} />
      </button>}
      {aberto && (
        <div id="efeitos-lista" className="lista-interruptores">
          <Interruptor rotulo="Som de tecla" ligado={efeitos.som} mudar={muda("som")} />
          <Interruptor rotulo="Sino e retorno" descricao="Sino perto do fim da linha e retorno no Enter." ligado={efeitos.sino} mudar={muda("sino")} />
          <Interruptor rotulo="Letra com batida" ligado={efeitos.batida} mudar={muda("batida")} />
          <Interruptor rotulo="Cursor em bloco piscando" ligado={efeitos.cursor} mudar={muda("cursor")} />
          <Interruptor rotulo="Papel com textura" ligado={efeitos.textura} mudar={muda("textura")} />
          <Interruptor rotulo="Tela cheia" descricao="Mostra o botão na barra da folha." ligado={efeitos.telaCheia} mudar={muda("telaCheia")} />
          <div className="linha-interruptor">
            <label htmlFor="meta-palavras">Meta do dia (palavras)</label>
            <input id="meta-palavras" className="campo campo-curto" inputMode="numeric" value={metaTxt}
              onChange={(e) => setMetaTxt(e.target.value.replace(/\D/g, ""))}
              onBlur={() => { const n = Math.min(5000, Math.max(50, Number(metaTxt) || META_PADRAO)); setMetaTxt(String(n)); gravar({ meta_palavras: n }); }} />
          </div>
          <span className="legenda">{sempreAberto ? "" : "Também ficam em Ajustes. "}Com "Reduzir animações", a letra não bate e o cursor não pisca.</span>
        </div>
      )}
    </section>
  );
}

function Historico({ jogo, hoje }: { jogo: Jogo; hoje: string }) {
  const antigas = jogo.paginas.filter((p) => p.data < hoje && (p.palavras > 0 || p.texto.trim())).sort((a, b) => b.data.localeCompare(a.data));
  return (
    <section className="cartao" aria-labelledby="t-hist">
      <h2 id="t-hist">Páginas anteriores</h2>
      {antigas.length === 0 ? <span className="apoio">As páginas dos outros dias aparecem aqui, por data.</span> : (
        <div className="lista">
          {antigas.map((p) => (
            <Link key={p.id} to={`/escrever/${p.data}`} className="linha-link">
              <span>{dataCurta(p.data)}</span>
              <span className="legenda">{plural(p.palavras, "palavra", "palavras")}{p.area_xp ? ` · ${NOME_AREA[p.area_xp]}` : ""}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function Escrever({ jogo }: { jogo: Jogo }) {
  const { dia: diaRota } = useParams();
  const { sync } = useSessao();
  const hoje = jogo.hoje;
  const efeitos = efeitosDe(jogo.preferencias.escrever_efeitos);
  const meta = jogo.preferencias.meta_palavras ?? META_PADRAO;
  const gravarPrefs = (d: Record<string, unknown>) => sync && void sync.gravar("preferencias", { id: sync.userId, ...d });
  if (diaRota && diaRota !== hoje) return <PaginaAntiga jogo={jogo} dia={diaRota} efeitos={efeitos} />;
  return <PaginaDeHoje key={hoje} jogo={jogo} dia={hoje} efeitos={efeitos} meta={meta} gravarPrefs={gravarPrefs} />;
}

function PaginaDeHoje({ jogo, dia, efeitos, meta, gravarPrefs }: { jogo: Jogo; dia: string; efeitos: Efeitos; meta: number; gravarPrefs: (d: Record<string, unknown>) => void }) {
  const ligado = useModoJogo();
  const p = usePagina(jogo, dia);
  const [cheia, setCheia] = useState(false);
  const [fechando, setFechando] = useState(false);
  const palavras = contarPalavras(p.texto);
  const area = p.linha?.area_xp ?? null;
  const xp = xpDaPagina(jogo, dia, palavras, area).xp;
  return (
    <main className="conteudo estreito escrever" aria-label="Escrever">
      <div className="saudacao">
        <h1>Escrever</h1>
        <span className="linha">A página de hoje · {dataCurta(dia)}</span>
      </div>
      <MaquinaDeEscrever
        modo="pagina" titulo="Página do dia" rotulo="Escrever a página de hoje" valor={p.texto} onChange={p.mudar} efeitos={efeitos}
        onSom={(v) => gravarPrefs({ escrever_efeitos: { ...efeitos, som: v } })} cheia={cheia} onCheia={setCheia}
        rodape={<Medidas palavras={palavras} meta={meta} ms={p.ms} xp={area ? xp : xpDaEscrita(palavras)} />}
      />
      <button type="button" className="botao botao-principal" onClick={() => { void p.salvar(); setFechando(true); }}>Fechar a página</button>
      <span className="legenda centro">
        {area ? `Página fechada em ${NOME_AREA[area]}. Ela continua editável hoje.` : (ligado ? "Ao fechar, você escolhe a área do XP. A página continua editável hoje." : "Ao fechar, você escolhe a área. A página continua editável hoje.")}
        {" "}Salva sozinha a cada 5 s.
      </span>
      <AjustesDaEscrita efeitos={efeitos} meta={meta} gravar={gravarPrefs} />
      <Historico jogo={jogo} hoje={dia} />
      {fechando && (
        <FecharPagina jogo={jogo} dia={dia} palavras={palavras} area={area}
          escolher={(a) => void p.salvar({ area_xp: a })} fechar={() => setFechando(false)} />
      )}
    </main>
  );
}

function PaginaAntiga({ jogo, dia, efeitos }: { jogo: Jogo; dia: string; efeitos: Efeitos }) {
  const linha = jogo.paginas.find((x) => x.data === dia);
  const min = linha?.minutos_escrevendo ?? 0;
  return (
    <main className="conteudo estreito escrever" aria-label={`Página de ${dataCurta(dia)}`}>
      <Link to="/escrever" className="botao voltar"><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> Escrever</Link>
      <div className="saudacao">
        <h1>Página de {dataCurta(dia)}</h1>
        <span className="linha">
          {linha ? [plural(linha.palavras, "palavra", "palavras"), min ? `${min} min` : null, linha.area_xp ? NOME_AREA[linha.area_xp] : "sem área"].filter(Boolean).join(" · ") : "Nenhuma página neste dia."}
        </span>
      </div>
      {linha && <MaquinaDeEscrever modo="leitura" rotulo={`Página de ${dataCurta(dia)}`} valor={linha.texto} efeitos={{ ...efeitos, cursor: false }} />}
      <span className="legenda centro">Só leitura. Cada dia tem a sua página.</span>
    </main>
  );
}

export default Escrever;
