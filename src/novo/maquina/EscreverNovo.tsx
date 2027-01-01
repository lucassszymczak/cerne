// Tela Escrever do Novo Cerne (docs/novo-cerne-maquina.md): a máquina verde-oliva em camadas,
// sobre a paisagem Mesa. Reaproveita a página do dia (usePagina), as medidas, o XP e o histórico
// do Antigo: só o visual é novo. O motor (motor.ts) fica fora do React.
import "./maquina.css";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { IconAdjustments, IconArrowLeft, IconVolume, IconVolumeOff, IconX } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import { useModoJogo } from "../../app/modoJogo";
import type { Jogo } from "../../app/dados";
import { AREAS, type Area } from "../../jogo";
import { usePagina, xpDaPagina } from "../../telas/Escrever";
import { contarPalavras, META_PADRAO, somarTempo } from "../../ui/maquina";
import { NOME_AREA, dataCurta, dataLonga, plural } from "../../ui/textos";
import { BotaoMais, NavNova } from "../navegacao";
import { porNoLivro } from "../biblioteca/acoes";
import { MotorDaMaquina, type Elementos } from "./motor";
import { SomDaMaquina } from "./som";
import { carregarLetra, vestirPapel } from "./papel";
import { comOpcao, comSom, opcoesDe, OPCOES, parPassa, somLigado, type OpcoesMaquina } from "./opcoes";

const base = `${import.meta.env.BASE_URL}maquina/`;
const dataNoPapel = (dia: string) => {
  const [a, m, d] = dia.split("-");
  return `${Number(d)} ${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m) - 1]} ${a}`;
};

export default function EscreverNovo({ jogo }: { jogo: Jogo }) {
  const { dia: diaRota } = useParams();
  if (diaRota && diaRota !== jogo.hoje) return <PaginaAntigaNova jogo={jogo} dia={diaRota} />;
  return <PaginaDeHojeNova key={jogo.hoje} jogo={jogo} dia={jogo.hoje} />;
}

/** Grava as preferências sem apagar as outras chaves de escrever_efeitos. */
function useOpcoes(jogo: Jogo) {
  const { sync } = useSessao();
  const bruto = jogo.preferencias.escrever_efeitos as unknown;
  const [local, setLocal] = useState<Partial<OpcoesMaquina>>({});
  const [somLocal, setSomLocal] = useState<boolean | null>(null);
  const atual = useRef(bruto);
  atual.current = bruto;
  const o = opcoesDe(comOpcao(bruto, local));
  const som = somLocal ?? somLigado(bruto);
  const gravar = (d: Record<string, unknown>) => sync && void sync.gravar("preferencias", { id: sync.userId, ...d });
  return {
    o, som,
    mudar: (m: Partial<OpcoesMaquina>) => {
      setLocal((x) => ({ ...x, ...m }));
      gravar({ escrever_efeitos: comOpcao(comOpcao(atual.current, local), m) });
    },
    trocarSom: () => { const v = !som; setSomLocal(v); gravar({ escrever_efeitos: comSom(comOpcao(atual.current, local), v) }); },
    gravar,
  };
}

/** A máquina e a folha (motor fora do React). */
function Palco({ texto, o, som, rotulo, data, leitura, aoMudar, aoFoco, motorRef }: {
  texto: string; o: OpcoesMaquina; som: SomDaMaquina; rotulo: string; data: string; leitura?: boolean;
  aoMudar?: (t: string, agora: number, antes: number | null) => void; aoFoco?: (f: boolean) => void;
  motorRef?: React.MutableRefObject<MotorDaMaquina | null>;
}) {
  const r = {
    palco: useRef<HTMLElement>(null), carro: useRef<HTMLDivElement>(null), papel: useRef<HTMLDivElement>(null), txt: useRef<HTMLDivElement>(null),
    ent: useRef<HTMLTextAreaElement>(null), maqT: useRef<HTMLDivElement>(null), maqF: useRef<HTMLDivElement>(null), cCar: useRef<HTMLImageElement>(null),
    cBar: useRef<HTMLImageElement>(null), curva: useRef<HTMLDivElement>(null), leque: useRef<HTMLCanvasElement>(null), tecs: useRef<HTMLCanvasElement>(null),
  };
  const motor = useRef<MotorDaMaquina | null>(null);
  const [semImagens, setSemImagens] = useState(false);
  const cena = semImagens || leitura ? "folha" : o.cena;
  const aoMudarRef = useRef(aoMudar);
  aoMudarRef.current = aoMudar;

  useLayoutEffect(() => {
    const raiz = r.palco.current!.closest<HTMLElement>(".nm-app") ?? r.palco.current!;
    const el = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.current])) as unknown as Elementos;
    const m = new MotorDaMaquina({ ...el, raiz }, som, o, texto);
    m.aoMudar = (t, agora, antes) => aoMudarRef.current?.(t, agora, antes);
    m.aoSemImagens = () => setSemImagens(true);
    motor.current = m;
    if (motorRef) motorRef.current = m;
    return () => { m.destruir(); motor.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // opções: papel, letra (só a escolhida é baixada) e posição
  useLayoutEffect(() => {
    const raiz = r.palco.current!.closest<HTMLElement>(".nm-app") ?? r.palco.current!;
    vestirPapel(r.papel.current!, raiz, o);
    motor.current?.definir(semImagens ? { ...o, cena: "folha" } : o);
    void carregarLetra(o.letra).then(() => document.fonts?.ready).then(() => motor.current?.reposicionar());
  }, [o.cena, o.papel, o.pauta, o.letra, o.tinta, o.fita, semImagens]); // eslint-disable-line react-hooks/exhaustive-deps

  // texto vindo do outro aparelho
  useEffect(() => { motor.current?.definirTexto(texto); }, [texto]);

  return (
    <main className="nm-palco" ref={r.palco} data-cena={cena} data-pauta={o.pauta}>
      <h1 className="so-leitor">{leitura ? rotulo : "Escrever"}</h1>
      <div ref={r.maqT} className="nm-maqT" aria-hidden="true"><i className="nm-sob" /><img src={`${base}trilho.webp`} alt="" onError={() => setSemImagens(true)} /></div>
      <div ref={r.carro} className="nm-carro">
        <img ref={r.cCar} className="nm-cCar" src={`${base}carro.webp`} alt="" aria-hidden="true" />
        <img ref={r.cBar} className="nm-cBar" src={`${base}barra.webp`} alt="" aria-hidden="true" />
        <div ref={r.papel} className="nm-papel">
          <span className="nm-mg" aria-hidden="true" />
          <span className="nm-dt" aria-hidden="true">{data}</span>
          <div ref={r.txt} className="nm-txt" aria-hidden={!leitura} />
          {!leitura && <>
            <label className="so-leitor" htmlFor="nm-ent">{rotulo}</label>
            <textarea ref={r.ent} id="nm-ent" className="nm-ent" spellCheck={false} autoCapitalize="sentences" autoCorrect="on"
              onFocus={() => aoFoco?.(true)} onBlur={() => aoFoco?.(false)} />
          </>}
        </div>
        <div ref={r.curva} className="nm-curva" aria-hidden="true" />
      </div>
      <div ref={r.maqF} className="nm-maqF" aria-hidden="true">
        <img src={`${base}frente.webp`} alt="" />
        <canvas ref={r.leque} />
        <canvas ref={r.tecs} />
      </div>
    </main>
  );
}

/** Teclado do celular: a máquina fica logo acima dele (visualViewport). */
function useTeclado(raiz: React.RefObject<HTMLDivElement | null>, foco: boolean, motor: React.MutableRefObject<MotorDaMaquina | null>) {
  const [teclado, setTeclado] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    const toque = !!window.matchMedia?.("(pointer: coarse)").matches;
    let pronto = false;
    const altura = () => {
      const el = raiz.current;
      if (!el) return;
      const cheio = window.innerHeight;
      let a = vv ? vv.height : cheio;
      const abriu = !!vv && screen.height - a > 250 && a < cheio * 0.8;
      // o teclado ainda não apareceu: guarda o lugar dele
      if (foco && toque && !abriu && cheio > 600 && pronto) a = cheio * 0.56;
      el.style.setProperty("--vh", `${a}px`);
      el.style.transform = vv && foco && toque ? `translateY(${vv.offsetTop}px)` : "";
      motor.current?.reposicionar();
    };
    setTeclado(foco && toque);
    let t = 0;
    if (foco && toque) t = window.setTimeout(() => { pronto = true; altura(); window.scrollTo(0, 0); }, 600);
    altura();
    vv?.addEventListener("resize", altura);
    vv?.addEventListener("scroll", altura);
    window.addEventListener("resize", altura);
    return () => { clearTimeout(t); vv?.removeEventListener("resize", altura); vv?.removeEventListener("scroll", altura); window.removeEventListener("resize", altura); };
  }, [foco]); // eslint-disable-line react-hooks/exhaustive-deps
  return teclado;
}

function PaginaDeHojeNova({ jogo, dia }: { jogo: Jogo; dia: string }) {
  const ligado = useModoJogo();
  const p = usePagina(jogo, dia);
  const { o, som: somOn, mudar, trocarSom, gravar } = useOpcoes(jogo);
  const somRef = useRef<SomDaMaquina | null>(null);
  if (!somRef.current) somRef.current = new SomDaMaquina();
  const som = somRef.current;
  som.ligado = somOn;
  som.opcoes = { som: o.som, cena: o.cena, vol: o.vol };
  const motor = useRef<MotorDaMaquina | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const [foco, setFoco] = useState(false);
  const teclado = useTeclado(raiz, foco, motor);
  const [opcoes, setOpcoes] = useState(false);
  const [fechando, setFechando] = useState(false);
  const papelTocou = useRef(false);
  const meta = jogo.preferencias.meta_palavras ?? META_PADRAO;
  const palavras = contarPalavras(p.texto);
  const area = p.linha?.area_xp ?? null;
  const xp = xpDaPagina(jogo, dia, palavras, area);
  const min = Math.floor(p.ms / 60_000);
  const acesos = Math.min(30, Math.floor((palavras / Math.max(1, meta)) * 30));

  // baixa o som junto com as imagens na primeira abertura: depois, tudo funciona sem internet
  useEffect(() => { void fetch(`${base}hermes.flac`).catch(() => undefined); }, []);

  const focar = (f: boolean) => {
    setFoco(f);
    if (!f) return;
    som.aquecer();
    // abriu a página do dia vazia: o papel entra no rolo
    if (!papelTocou.current && !p.texto.trim()) { papelTocou.current = true; motor.current?.papel(); }
  };

  return (
    <div ref={raiz} className={`nm-app${foco ? " foco" : ""}${teclado ? " tecl" : ""}`} data-cena={o.cena}>
      <header className="nm-cab">
        <span className="nm-data"><span className="n-so-pc-inline">{dataLonga(dia)}</span><span className="nm-so-cel">{dataCurta(dia)}</span></span>
        <button type="button" className="n-b n-q nm-som" aria-pressed={somOn} aria-label={somOn ? "Som ligado" : "Som desligado"} onClick={() => { trocarSom(); if (!somOn) { som.ligado = true; som.tocar("tecla"); } }}>
          {somOn ? <IconVolume size={20} stroke={1.8} aria-hidden="true" /> : <IconVolumeOff size={20} stroke={1.8} aria-hidden="true" />}
        </button>
        <button type="button" className="n-b" aria-haspopup="dialog" onClick={() => setOpcoes(true)}><IconAdjustments size={20} stroke={1.8} aria-hidden="true" />Opções</button>
        <div className="nm-nav"><NavNova ano={dia.slice(0, 4)} /></div>
        <BotaoMais />
      </header>
      <Palco texto={p.texto} o={o} som={som} rotulo="Escrever a página de hoje" data={dataNoPapel(dia)} motorRef={motor}
        aoMudar={(t, agora, antes) => p.mudar(t, somarTempo(0, antes, agora))} aoFoco={focar} />
      <section className="n-v nm-med" aria-label="Medidas da página">
        <div className="nm-med-l">
          <p className="n-num"><b>{palavras}</b><span>de {meta} palavras</span></p>
          <span className="nm-med-s">{min < 1 ? "menos de 1 min" : `${min} min`}{ligado && <> · +{area ? xp.xp : xp.bruto} XP</>}</span>
        </div>
        <div className="nm-seg" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < acesos ? "on" : undefined} />)}</div>
        <PorNoLivro jogo={jogo} dia={dia} />
        <button type="button" className="n-b n-principal" onClick={() => { void p.salvar(); setFechando(true); }}>Fechar a página</button>
        {area && <span className="nm-med-s">Fechada em {NOME_AREA[area]}. Continua editável hoje.</span>}
      </section>
      {opcoes && <FolhaOpcoes jogo={jogo} o={o} mudar={(m) => { mudar(m); if (m.som) { som.opcoes = { ...som.opcoes, som: m.som }; som.aquecer(); [0, 110, 230, 330, 470].forEach((t, i) => setTimeout(() => som.tocar(i === 3 ? "espaco" : "tecla"), t)); } if (m.sino && m.sino !== "nao") som.tocar(m.sino); }}
        meta={meta} gravar={gravar} fechar={() => setOpcoes(false)} />}
      {fechando && <FecharPaginaNova jogo={jogo} dia={dia} palavras={palavras} area={area} escolher={(a) => void p.salvar({ area_xp: a })} fechar={() => setFechando(false)} />}
    </div>
  );
}

/** "Pôr no livro" / "Vai para o livro ✓": marca a página do dia para "Escritos por mim" (paginas.no_livro). */
function PorNoLivro({ jogo, dia }: { jogo: Jogo; dia: string }) {
  const { sync } = useSessao();
  const linha = jogo.paginas.find((x) => x.data === dia);
  if (!sync || !linha || !linha.texto.trim()) return null;
  const posta = !!linha.no_livro;
  return (
    <button type="button" className="n-b nm-livro" aria-pressed={posta} onClick={() => void porNoLivro(sync, linha.id, !posta)}>
      {posta ? "Vai para o livro ✓" : "Pôr no livro"}
    </button>
  );
}

function Folha({ titulo, id, fechar, children }: { titulo: string; id: string; fechar: () => void; children: React.ReactNode }) {
  const t = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    t.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  return (
    <div className="n-veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section className="n-folha nm-folha" role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="n-cab"><h2 id={id} ref={t} tabIndex={-1}>{titulo}</h2>
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button></div>
        {children}
      </section>
    </div>
  );
}

const AMOSTRA: Record<OpcoesMaquina["papel"], string> = { creme: "#F6F1E6", oficio: "#FBFBF9", antiga: "#EADBB9", kraft: "#D9C09A", aviao: "#EDF3F6", noite: "#221D2A" };

function Escolha<K extends keyof typeof OPCOES>({ grupo, rotulo, o, mudar, filtro, cor }: {
  grupo: K; rotulo: string; o: OpcoesMaquina; mudar: (m: Partial<OpcoesMaquina>) => void; filtro?: (v: string) => boolean; cor?: (v: string) => string;
}) {
  const itens = Object.entries(OPCOES[grupo]).filter(([v]) => !filtro || filtro(v));
  return (
    <div className="nm-esc" role="radiogroup" aria-label={rotulo}>
      {itens.map(([v, nome]) => (
        <button key={v} type="button" role="radio" aria-checked={o[grupo] === v} className="n-b" onClick={() => mudar({ [grupo]: v } as Partial<OpcoesMaquina>)}>
          {cor && <u style={{ background: cor(v) } as CSSProperties} aria-hidden="true" />}{nome as string}
        </button>
      ))}
    </div>
  );
}

function FolhaOpcoes({ jogo, o, mudar, meta, gravar, fechar }: {
  jogo: Jogo; o: OpcoesMaquina; mudar: (m: Partial<OpcoesMaquina>) => void; meta: number; gravar: (d: Record<string, unknown>) => void; fechar: () => void;
}) {
  const [metaTxt, setMetaTxt] = useState(String(meta));
  const antigas = jogo.paginas.filter((p) => p.data < jogo.hoje && (p.palavras > 0 || p.texto.trim())).sort((a, b) => b.data.localeCompare(a.data));
  return (
    <Folha titulo="Opções" id="nm-t-op" fechar={fechar}>
      <div className="nm-grupo"><h3>Cena</h3><Escolha grupo="cena" rotulo="Cena" o={o} mudar={mudar} /></div>
      <div className="nm-grupo"><h3>Folha</h3>
        <Escolha grupo="papel" rotulo="Folha" o={o} mudar={(m) => mudar(parPassa(m.papel!, o.tinta, o.fita) ? m : { ...m, tinta: "preta" })} cor={(v) => AMOSTRA[v as OpcoesMaquina["papel"]]} />
        <Escolha grupo="pauta" rotulo="Linhas da folha" o={o} mudar={mudar} />
      </div>
      <div className="nm-grupo"><h3>Letra</h3><Escolha grupo="letra" rotulo="Letra" o={o} mudar={mudar} /></div>
      <div className="nm-grupo"><h3>Tinta</h3>
        <Escolha grupo="tinta" rotulo="Tinta" o={o} mudar={mudar} filtro={(v) => parPassa(o.papel, v as OpcoesMaquina["tinta"], o.fita)} />
        <Escolha grupo="fita" rotulo="Fita" o={o} mudar={mudar} filtro={(v) => parPassa(o.papel, o.tinta, v as OpcoesMaquina["fita"])} />
      </div>
      <div className="nm-grupo"><h3>Som</h3>
        <Escolha grupo="som" rotulo="Som" o={o} mudar={mudar} />
        <Escolha grupo="sino" rotulo="Sino" o={o} mudar={mudar} />
        <Escolha grupo="ret" rotulo="Volta do carro" o={o} mudar={mudar} />
        <label className="nm-vol">Volume<input type="range" min="0" max="1" step="0.05" defaultValue={o.vol} onChange={(e) => mudar({ vol: Number(e.target.value) })} /></label>
        <p className="n-apoio">Com o iPhone no silencioso, o som não toca.</p>
      </div>
      <div className="nm-grupo">
        <label className="nm-meta" htmlFor="nm-meta"><h3>Meta de palavras</h3>
          <input id="nm-meta" inputMode="numeric" value={metaTxt} onChange={(e) => setMetaTxt(e.target.value.replace(/\D/g, ""))}
            onBlur={() => { const n = Math.min(5000, Math.max(50, Number(metaTxt) || META_PADRAO)); setMetaTxt(String(n)); gravar({ meta_palavras: n }); }} />
        </label>
      </div>
      <nav className="nm-grupo n-links" aria-label="Páginas anteriores"><h3>Páginas anteriores</h3>
        {antigas.length === 0 ? <p className="n-apoio">As páginas dos outros dias aparecem aqui, por data.</p> : antigas.map((p) => (
          <Link key={p.id} to={`/escrever/${p.data}`}><span><b>{dataCurta(p.data)}</b><small>{plural(p.palavras, "palavra", "palavras")}{p.area_xp ? ` · ${NOME_AREA[p.area_xp]}` : ""}</small></span></Link>
        ))}
      </nav>
    </Folha>
  );
}

function FecharPaginaNova({ jogo, dia, palavras, area, escolher, fechar }: {
  jogo: Jogo; dia: string; palavras: number; area: Area | null; escolher: (a: Area) => void; fechar: () => void;
}) {
  const ligado = useModoJogo();
  const r = xpDaPagina(jogo, dia, palavras, area);
  return (
    <Folha titulo="Fechar a página" id="nm-t-fp" fechar={fechar}>
      <p className="n-apoio">{plural(palavras, "palavra", "palavras")}. {ligado ? "Em que área entra o XP da página? +1 a cada 100 palavras." : "Em que área entra a página?"}</p>
      <div className="nm-esc" role="radiogroup" aria-label={ligado ? "Área do XP" : "Área da página"}>
        {AREAS.map((a) => <button key={a} type="button" role="radio" aria-checked={area === a} className="n-b" onClick={() => escolher(a)}>{NOME_AREA[a]}</button>)}
      </div>
      {area && ligado && (
        <p className="nm-fp" aria-live="polite"><b>+{r.xp} XP</b> em {NOME_AREA[area]}{r.teto ? " · Teto do dia atingido" : ""}.
          {palavras < 100 ? " A partir de 100 palavras a página rende XP." : ""} A página continua editável hoje.</p>
      )}
      <button type="button" className="n-b" onClick={fechar}>{area ? "Pronto" : "Agora não"}</button>
    </Folha>
  );
}

function PaginaAntigaNova({ jogo, dia }: { jogo: Jogo; dia: string }) {
  const linha = jogo.paginas.find((x) => x.data === dia);
  const { o } = useOpcoes(jogo);
  const somRef = useRef(new SomDaMaquina());
  somRef.current.ligado = false;
  const min = linha?.minutos_escrevendo ?? 0;
  return (
    <div className="nm-app nm-leitura" data-cena="folha">
      <header className="nm-cab">
        <Link to="/escrever" className="n-b"><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" />Hoje</Link>
        <span className="nm-data">{dataCurta(dia)}</span>
        <div className="nm-nav"><NavNova ano={dia.slice(0, 4)} /></div>
        <BotaoMais />
      </header>
      {linha ? <Palco leitura texto={linha.texto} o={{ ...o, cena: "folha" }} som={somRef.current} rotulo={`Página de ${dataCurta(dia)}`} data={dataNoPapel(dia)} />
        : <p className="nm-vazio">Nenhuma página neste dia.</p>}
      <section className="n-v nm-med" aria-label="Medidas da página">
        <div className="nm-med-l"><p className="n-num"><b>{linha?.palavras ?? 0}</b><span>palavras</span></p>
          <span className="nm-med-s">{[min ? `${min} min` : null, linha?.area_xp ? NOME_AREA[linha.area_xp] : "sem área"].filter(Boolean).join(" · ")}</span></div>
        <span className="nm-med-s">Só leitura. Cada dia tem a sua página.</span>
        <PorNoLivro jogo={jogo} dia={dia} />
      </section>
    </div>
  );
}
