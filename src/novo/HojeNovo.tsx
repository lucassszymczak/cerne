// Hoje do Novo Cerne (docs/novo-cerne.md, seção 8). Celular: tudo rola só para baixo.
// Computador: tudo numa tela a partir de 1180 × 730.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowUpRight, IconCheck, IconInfoCircle, IconPlus } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import { concluirMissao, gravarSono, marcarRotina, somarQuantidade } from "../app/acoes";
import { dividirLargura, faltamNoDia, FRASE_POUCOS_DADOS, quandoComeca, tituloDoAnel,
  anelDoAno, deitarPelasHoras, diasNoAno, emHora, leituraDoHoje, minutosDeFoco, notaDeVida, registroDoDia,
  faseDaArvore, INFO_FUNDO, passoDaCena, semanaDoCartao, textosDaCena, top3, travaDaMissao, unidadeDe, valorNoDia, type Cartao, type Dia,
} from "../jogo";
import { useCartoes } from "../telas/Cartoes";
import { useMetas } from "../telas/Metas";
import { ESPECIE_PADRAO, especiePorSlug } from "../floresta/especies";
import { CenaDaRodada } from "./CenaDaRodada";
import { useFundoEmUso } from "./Paisagem";
import { useArte } from "./fundos";
import { NOME_AREA } from "../ui/textos";
import type { Jogo, RotinaApp } from "../app/dados";
import { corDaArea } from "./areas";
import { ehDiaDificil, useAnel } from "./useAnel";
import { CartaAgua, CartaSono, CartaTreino, Numero } from "./objetos/Objetos";
import { useAvisoNovo } from "./Aviso";
import { EditorCompromisso, type AbrirEditor } from "./agenda/Editor";
import { CaixaFrase } from "./agenda/CaixaFrase";
import { comNota, itensDoDia, type ItemAg } from "./agenda/itens";
import { NomeComNota } from "./agenda/Anotacao";
import { pilulasDoTopo } from "./pilulas";
import { CartaoEscrever } from "./maquina/CartaoEscrever";
import { BotaoInfo, FolhaInfo } from "./info/BotaoInfo";
import { CartaoBiblioteca } from "./biblioteca/CartaoBiblioteca";

const R = 90, VOLTA = 2 * Math.PI * R;
const HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false });
const emHoras = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h + m / 60; };

// ---------- Anel ----------
export function Anel({ pct }: { pct: number }) {
  const resto = VOLTA * (1 - pct / 100);
  return (
    <div className="n-anel" role="img" aria-label={`${pct}% do dia concluído`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs><linearGradient id="n-gA" x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--acc)" /><stop offset="1" stopColor="var(--acc2)" /></linearGradient></defs>
        <circle cx="100" cy="100" r="80" fill="#1a1020" fillOpacity=".52" />
        <circle cx="100" cy="100" r={R} fill="none" stroke="#fff" strokeOpacity=".26" strokeWidth="12" />
        <circle className="n-arco" cx="100" cy="100" r={R} fill="none" stroke="url(#n-gA)" strokeWidth="12" strokeLinecap="round"
          transform="rotate(-90 100 100)" strokeDasharray={VOLTA} strokeDashoffset={pct ? resto : VOLTA} />
      </svg>
      <NumeroQueCorre valor={pct} />
    </div>
  );
}

/** O número do dia corre até o valor novo em 0,7 s (sem animação, aparece direto). */
function NumeroQueCorre({ valor }: { valor: number }) {
  const [mostra, setMostra] = useState(valor);
  const atual = useRef(valor);
  useEffect(() => {
    const de = atual.current, t0 = performance.now();
    const calmo = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduzir === "sim";
    if (calmo || de === valor) { atual.current = valor; setMostra(valor); return; }
    let raf = 0;
    const f = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      atual.current = Math.round(de + (valor - de) * (1 - (1 - k) ** 3));
      setMostra(atual.current);
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <b aria-hidden="true">{mostra}</b>;
}

// ---------- Tela ----------
export default function HojeNovo({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const anel = useAnel(jogo);
  const { dados, todos, doHoje } = useCartoes(jogo);
  const dificil = ehDiaDificil(jogo);
  const leitura = useMemo(() => leituraDoHoje(doHoje, todos, dados, jogo.hoje), [doHoje, todos, dados, jogo.hoje]);
  const vida = notaDeVida(jogo.avaliacoesVida, jogo.hoje);
  const { avisar, el: aviso } = useAvisoNovo();
  const ligado = useModoJogo();
  const pilulas = pilulasDoTopo(jogo, ligado);
  const [editor, setEditor] = useState<AbrirEditor | null>(null);

  // os três objetos e o resto, que vai para Hábitos
  const copo = doHoje.find((c) => c.rotina?.unidade === "copos");
  const sono = doHoje.find((c) => c.tipo === "sono");
  const treino = doHoje.find((c) => c.tipo === "simnao" && c.rotina?.area === "corpo");
  const objetos = [copo, sono, treino].filter(Boolean) as Cartao[];
  const habitos = doHoje.filter((c) => !objetos.includes(c));

  const trocarDificil = () => {
    if (!sync) return;
    void sync.gravar("preferencias", { id: sync.userId, dia_dificil: dificil ? null : jogo.hoje });
    avisar(dificil ? "De volta à versão completa." : "Hoje vale a versão mínima. Ela conta igual para o dia.");
  };

  return (
    <main className={`n-hoje n-obj-${objetos.length}`} aria-label="Hoje">
      <section className="n-anelbox" aria-label="Seu dia">
        <Anel pct={anel.pct} />
        <h1 aria-live="polite">{tituloDoAnel(anel)}</h1>
        {anel.total > 0 && <p className="n-falta">{faltamNoDia(anel)}</p>}
        {ligado && <VencerODia jogo={jogo} />}
        {leitura !== FRASE_POUCOS_DADOS && <p className="n-ins">{leitura}</p>}
        <div className="n-pilulas">
          {pilulas.map((p) => <Link key={p.para} to={p.para} className="n-pilula">{p.nome}</Link>)}
          <button type="button" className={`n-pilula${dificil ? " n-on" : ""}`} aria-pressed={dificil} onClick={trocarDificil}>
            {dificil ? "Versão mínima" : "Dia difícil?"}
          </button>
          <Link to="/vida" className="n-pilula" aria-label={vida.nota != null ? `Nota de vida ${vida.nota}. Abrir a Vida` : `${vida.avaliadas} de ${vida.total} áreas avaliadas no mês. Abrir a Vida`}>
            Vida {vida.nota ?? `${vida.avaliadas}/${vida.total}`}
          </Link>
        </div>
      </section>

      {objetos.length > 0 && (
        <div className="n-objetos">
          {copo && <ObjetoAgua jogo={jogo} c={copo} />}
          {sono && <ObjetoSono jogo={jogo} c={sono} />}
          {treino && <ObjetoTreino jogo={jogo} c={treino} dificil={dificil} />}
        </div>
      )}

      <Top3EHabitos jogo={jogo} habitos={habitos} dificil={dificil} frase={<CaixaFrase jogo={jogo} avisar={avisar} />} />
      <div className="n-dupla"><CartaoEscrever jogo={jogo} /><CartaoBiblioteca jogo={jogo} /></div>
      <CartaFloresta jogo={jogo} avisar={avisar} />
      <AgendaDeHoje jogo={jogo} abrir={setEditor} />
      <BarraDoAno jogo={jogo} />
      {editor && <EditorCompromisso jogo={jogo} abrir={editor} fechar={() => setEditor(null)} avisar={avisar} />}
      {aviso}
    </main>
  );
}

/** "2 de 3 para vencer o dia": o progresso da lista, que abre a explicação com o que falta. */
function VencerODia({ jogo }: { jogo: Jogo }) {
  const [aberta, setAberta] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const { lista, vencido, vencidoPorMerito } = jogo.status;
  const n = Math.min(lista.feitos, lista.precisa);
  const texto = vencidoPorMerito ? "Dia vencido" : vencido ? "Dia vencido com coringa" : `${n} de ${lista.precisa} para vencer o dia`;
  return (
    <>
      <button ref={botao} type="button" className={`n-vencer${vencido ? " ok" : ""}`} aria-haspopup="dialog" onClick={() => setAberta(true)}>
        <span className="n-vencer-bolas" aria-hidden="true">{Array.from({ length: lista.precisa }, (_, i) => <i key={i} className={i < n || vencido ? "on" : undefined} />)}</span>
        {texto}<IconInfoCircle size={18} stroke={1.8} aria-hidden="true" /><span className="so-leitor">. Ver como funciona</span>
      </button>
      {aberta && <FolhaInfo jogo={jogo} alvo={{ tema: "dia" }} fechar={() => { setAberta(false); botao.current?.focus(); }} />}
    </>
  );
}

// ---------- Objetos ----------
function ObjetoAgua({ jogo, c }: { jogo: Jogo; c: Cartao }) {
  const { sync } = useSessao();
  const rot = c.rotina!;
  const reg = registroDoDia(jogo.registros.registros, rot.id, jogo.hoje);
  const q = reg?.quantidade ?? 0;
  return (
    <CartaAgua info={<BotaoInfo jogo={jogo} tema="rotina" rotina={rot as RotinaApp} nome={rot.nome} />} para={`/cartoes/${rot.id}`} quantidade={q} meta={rot.quantidade_completa ?? 8}
      mais={() => sync && somarQuantidade(sync, rot, jogo.hoje, reg, 1)}
      menos={() => sync && somarQuantidade(sync, rot, jogo.hoje, reg, -1)} />
  );
}

function ObjetoSono({ jogo, c }: { jogo: Jogo; c: Cartao }) {
  const { sync } = useSessao();
  const rot = c.rotina!;
  const reg = registroDoDia(jogo.registros.registros, rot.id, jogo.hoje) as ({ quantidade?: number | null; detalhe?: { deitou?: string; acordou?: string } | null } | undefined);
  // acordar: o de hoje, senão o último registrado, senão 06:00
  const ultimo = [...jogo.registros.registros].filter((g) => g.rotina_id === rot.id && (g as { detalhe?: { acordou?: string } }).detalhe?.acordou)
    .sort((a, b) => b.data.localeCompare(a.data))[0] as { detalhe?: { acordou?: string } } | undefined;
  const acordou = reg?.detalhe?.acordou ?? ultimo?.detalhe?.acordou ?? "06:00";
  return (
    <CartaSono info={<BotaoInfo jogo={jogo} tema="rotina" rotina={rot as RotinaApp} nome={rot.nome} />} para={`/cartoes/${rot.id}`} minutos={reg?.quantidade ?? 0} metaMin={rot.quantidade_completa ?? 420}
      deitou={reg?.detalhe?.deitou ?? null} acordou={acordou}
      soltar={(min) => sync && gravarSono(sync, rot, jogo.hoje, deitarPelasHoras(acordou, min), acordou)}
      gravarHoras={(d, a) => sync && gravarSono(sync, rot, jogo.hoje, d, a)} />
  );
}

function ObjetoTreino({ jogo, c, dificil }: { jogo: Jogo; c: Cartao; dificil: boolean }) {
  const { sync } = useSessao();
  const { dados } = useCartoes(jogo);
  const rot = c.rotina as RotinaApp;
  const v = valorNoDia(c, dados, jogo.hoje);
  const semana = semanaDoCartao(c, dados, jogo.hoje).filter((d) => d.feito).length;
  return (
    <CartaTreino info={<BotaoInfo jogo={jogo} tema="rotina" rotina={rot} nome={rot.nome} />} para={`/cartoes/${rot.id}`} titulo={rot.nome} texto={dificil ? rot.versao_minima : rot.versao_completa}
      semana={semana} feito={!!v.feito}
      mudar={(f) => sync && marcarRotina(sync, rot, jogo.hoje, f ? (dificil ? "minima" : "completa") : null)} />
  );
}

// ---------- Top 3 e hábitos ----------
function Top3EHabitos({ jogo, habitos, dificil, frase }: { jogo: Jogo; habitos: Cartao[]; dificil: boolean; frase: React.ReactNode }) {
  const { sync } = useSessao();
  const { dados } = useCartoes(jogo);
  const lugares = top3(jogo.missoes, jogo.hoje) as Array<Jogo["missoes"][number] | null>;
  const feitosTop = lugares.filter((m) => m?.status === "feita").length;
  const valores = habitos.map((c) => ({ c, v: valorNoDia(c, dados, jogo.hoje) })).filter((x) => x.v.existe);
  const feitosHab = valores.filter((x) => x.v.feito).length;
  return (
    <section className="n-v n-lista" aria-labelledby="n-t-top3">
      <div className="n-cab"><div className="n-tl"><h2 id="n-t-top3">Top 3</h2><BotaoInfo jogo={jogo} tema="top3" nome="Top 3" /></div><Numero valor={feitosTop} comp="de 3" /></div>
      <ul>
        {lugares.map((m, i) => (
          <li key={m?.id ?? `vazio-${i}`}>
            {m ? (
              <div className="n-item">
                <button type="button" className="n-bola" aria-pressed={m.status === "feita"} disabled={travaDaMissao(m, jogo.hoje, jogo.baus).travada}
                  aria-label={`${m.status === "feita" ? "Desfazer" : "Concluir"} ${m.titulo}`}
                  onClick={() => sync && concluirMissao(sync, m.id, m.status !== "feita")}><IconCheck size={16} stroke={3} aria-hidden="true" /></button>
                <Link to={`/missoes/${m.id}`} className={m.status === "feita" ? "n-feito" : undefined} title={m.titulo}>
                  <span className="n-tit">{m.titulo}</span>{i === 0 && <small>principal</small>}
                </Link>
              </div>
            ) : (
              <Link to="/ritual/abertura" className="n-item n-vazio"><span className="n-bola" aria-hidden="true" /><span>Escolher missão{i === 0 && <small>principal</small>}</span></Link>
            )}
          </li>
        ))}
      </ul>
      {valores.length > 0 && (
        <>
          <div className="n-hr" />
          <div className="n-cab"><div className="n-tl"><h2 id="n-t-hab">Hábitos</h2><BotaoInfo jogo={jogo} tema="habitos" nome="Hábitos" rotinas={habitos.map((c) => c.rotina).filter(Boolean) as RotinaApp[]} /></div><Numero valor={feitosHab} comp={`de ${valores.length}`} /></div>
          <ul aria-labelledby="n-t-hab">
            {valores.map(({ c, v }) => {
              // Biblioteca (Etapa 4b): o hábito em páginas mostra o livro em leitura, numa linha só
              const livroHoje = jogo.livros.find((l) => l.status === "lendo")?.titulo;
              const rot = c.rotina as RotinaApp | undefined;
              const sub = c.tipo === "foco" ? `${minutosDeFoco(jogo.registros.blocos, jogo.hoje)} de ${v.meta} min`
                : c.tipo === "quantidade" ? `${v.valor} de ${dificil && v.minima ? v.minima : v.meta} ${unidadeDe(rot?.unidade, v.meta ?? 0)}`
                : dificil ? `mínima: ${rot?.versao_minima}` : rot?.versao_completa;
              const marcar = () => { if (sync && rot) void marcarRotina(sync, rot, jogo.hoje, v.feito ? null : dificil ? "minima" : "completa"); };
              return (
                <li key={c.id}>
                  <div className="n-item">
                    {c.tipo === "foco" ? (
                      <Link to="/foco" className="n-bola" aria-pressed={!!v.feito} aria-label={`Foco: ${sub}. Abrir o Foco`}><IconCheck size={16} stroke={3} aria-hidden="true" /></Link>
                    ) : (
                      <button type="button" className="n-bola" aria-pressed={!!v.feito} aria-label={`${v.feito ? "Desmarcar" : "Marcar"} ${c.nome}`} onClick={marcar}>
                        <IconCheck size={16} stroke={3} aria-hidden="true" />
                      </button>
                    )}
                    <Link to={c.tipo === "foco" ? "/foco" : `/cartoes/${c.id}`} title={c.nome}><span className="n-tit">{c.nome}</span>
                      {sub && <small className={livroHoje && rot?.unidade === "paginas" ? "n-hab-livro" : undefined}>{sub}{livroHoje && rot?.unidade === "paginas" && <> · <cite>{livroHoje}</cite></>}</small>}</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {frase}
    </section>
  );
}

// ---------- Cartão grande ----------
function CartaFloresta({ jogo, avisar }: { jogo: Jogo; avisar: (t: string) => void }) {
  const ligado = useModoJogo();
  const fundo = useFundoEmUso();
  const arte = useArte([fundo]);
  const vencido = jogo.status.vencido;
  const antes = useRef(vencido);
  const r = jogo.rodada;
  const res = r ? jogo.resultados[r - 1] : null;
  useEffect(() => {
    if (ligado && vencido && !antes.current && res) avisar(res.status === "vencida" ? `Dia vencido. ${INFO_FUNDO[fundo].vencida}` : "Dia vencido.");
    antes.current = vencido;
  }, [vencido, ligado, avisar]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ligado) return <MetasEmFoco jogo={jogo} />;
  const cena = arte.cena(fundo) ?? { modo: "arvore" as const };

  if (jogo.preTemporada || !r || !res) {
    return (
      <div className="n-flor-cx"><Link to="/temporada" className="n-v n-flor">
        <CenaDaRodada fundo={fundo} cena={cena} passo={0} estacao={jogo.estacao} />
        <span className="n-flor-txt">
          <span className="n-flor-t">Pré-temporada</span>
          <span className="n-grande">A primeira rodada começa em {jogo.temporada.inicio.slice(8, 10)}/{jogo.temporada.inicio.slice(5, 7)}.</span>
        </span>
      </Link><BotaoInfo jogo={jogo} tema="rodada" nome="Rodada" /></div>
    );
  }
  // sem espécie escolhida, a árvore da rodada aparece como araucária, na fase dos dias vencidos
  const atual = jogo.arvores.find((a) => a.atual) ?? { especie: ESPECIE_PADRAO, fase: faseDaArvore(res), rodada: r };
  const adultas = jogo.arvores.filter((a) => !a.atual && a.fase === "arvore").slice(-3);
  const n = Math.min(res.diasVencidos, res.meta);
  const t = textosDaCena(fundo, { rodada: r, diasVencidos: res.diasVencidos, meta: res.meta, faltam: res.faltam, vencida: res.status === "vencida" });
  // nos campos, a linha de cima é a espécie da rodada
  const linha = fundo === "campos" ? `Rodada ${r} · ${especiePorSlug(atual.especie).nome.toLowerCase()}` : t.linha;
  return (
    <div className="n-flor-cx"><Link to="/floresta" className="n-v n-flor" aria-describedby="n-flor-ir">
      <CenaDaRodada fundo={fundo} cena={cena} passo={passoDaCena(res.diasVencidos, res.meta)} estacao={jogo.estacao}
        arvores={{ atual: { especie: atual.especie, fase: atual.fase }, adultas }} />
      <span className="n-flor-txt">
        <span className="n-flor-t">{linha}</span>
        <span className="n-grande">{t.titulo}</span>
        <span className="n-flor-s">{t.frase}</span>
        <span className="n-segs" aria-hidden="true">{Array.from({ length: res.meta }, (_, i) => <i key={i} className={i < n ? "on" : undefined} />)}</span>
        <span id="n-flor-ir" className="so-leitor">Abrir a Floresta</span>
      </span>
    </Link><BotaoInfo jogo={jogo} tema="rodada" nome="Rodada" /></div>
  );
}

/** Com o jogo desligado, o cartão da floresta vira "Metas de 2027": as 3 em foco e a % de cada uma. */
function MetasEmFoco({ jogo }: { jogo: Jogo }) {
  const { ano, metas, foco, pct } = useMetas(jogo);
  const lista = (metas.filter((m) => foco.has(m.id)).length ? metas.filter((m) => foco.has(m.id)) : metas).slice(0, 3);
  return (
    <section className="n-v n-metas-foco" aria-labelledby="n-t-metas">
      <div className="n-cab"><h2 id="n-t-metas"><Link to="/metas">Metas de {ano}</Link></h2><span>{metas.length ? `${lista.length} em foco` : ""}</span></div>
      {lista.length === 0 ? <Link to="/metas/nova" className="n-b">Crie sua primeira meta de {ano}.</Link> : (
        <ul>
          {lista.map((m) => {
            const p = Math.round(pct(m));
            return (
              <li key={m.id}>
                <Link to={`/metas/${m.id}`}><span>{m.titulo}<small>{NOME_AREA[m.area]}</small></span><b>{p}%</b></Link>
                <span className="n-tubo" aria-hidden="true"><i style={{ width: `${Math.min(100, p)}%`, background: corDaArea(m.area) }} /></span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ---------- Agenda de hoje ----------
function AgendaDeHoje({ jogo, abrir }: { jogo: Jogo; abrir: (a: AbrirEditor) => void }) {
  const itens = itensDoDia(jogo, jogo.hoje);
  const agora = emHoras(HORA.format(jogo.agora)) * 60;
  const h0 = Math.min(6, ...itens.map((e) => Math.floor(e.ini / 60))), h1 = Math.min(24, Math.max(22, ...itens.map((e) => Math.ceil(e.fim / 60))));
  const x = (min: number) => Math.max(0, Math.min(100, ((min / 60 - h0) / (h1 - h0)) * 100));
  const falta = itens.filter((e) => e.fim > agora);
  const prox = falta.find((e) => !e.feito); // o próximo ainda não feito
  const faixas = dividirLargura(itens);
  const alturaDe = (e: { col: number; cols: number }) => [e.col / e.cols, (e.col + 1) / e.cols];
  const mesmaAltura = (a: { col: number; cols: number }, b: { col: number; cols: number }) => { const [a0, a1] = alturaDe(a), [b0, b1] = alturaDe(b); return a0 < b1 && b0 < a1; };
  const rotulo = (e: ItemAg) => `${emHora(e.ini)} às ${emHora(e.fim)}, ${e.titulo}${comNota(e) ? ", com anotação" : ""}, ${e.area ? NOME_AREA[e.area] : "sem área"}${e.feito ? ", feito" : ""}`;
  const item = (e: ItemAg, estilo: React.CSSProperties, corpo: React.ReactNode, extra = "") => {
    const classe = `n-ev${e.feito ? " ok" : ""}${e.tipo !== "missao" ? " so" : ""}${extra}`;
    const st = { ["--c" as string]: corDaArea(e.area), ...estilo } as React.CSSProperties;
    return e.tipo === "missao"
      ? <button key={e.id} type="button" className={classe} style={st} aria-label={rotulo(e)} onClick={() => abrir({ missao: e.missao })}>{corpo}</button>
      : <Link key={e.id} to={e.para!} className={classe} style={st} aria-label={rotulo(e)}>{corpo}</Link>;
  };
  return (
    <section className="n-v n-dia" aria-labelledby="n-t-agenda">
      <div className="n-cab"><div className="n-tl"><h2 id="n-t-agenda">A seguir</h2><BotaoInfo jogo={jogo} tema="agenda" nome="A seguir" /></div>
        <span className="n-cab-acoes">
          <button type="button" className="n-b n-q n-so-pc-flex" aria-label="Novo compromisso" onClick={() => abrir({ dia: jogo.hoje })}><IconPlus size={20} stroke={1.8} aria-hidden="true" /></button>
          <Link to="/agenda" className="n-b n-q n-so-pc-flex" aria-label="Abrir a agenda"><IconArrowUpRight size={20} stroke={1.8} aria-hidden="true" /></Link>
          <Link to="/agenda" className="n-link n-so-cel-flex">Abrir a agenda</Link>
        </span>
      </div>
      {prox ? <Numero valor={emHora(prox.ini)} comp={quandoComeca(prox.ini, prox.fim, agora)} /> : <p className="n-sub n-esq">Nada mais marcado para hoje.</p>}
      <div className="n-fita n-so-pc">
        {Array.from({ length: h1 - h0 }, (_, i) => h0 + i).filter((h) => h % 2 === 0 || h % 3 === 0).map((h) =>
          <span key={h} className={`n-h${h % 2 === 0 ? " n-h2" : ""}${h % 3 === 0 ? " n-h3" : ""}`} style={{ left: `${x(h * 60)}%` }} aria-hidden="true">{h}h</span>)}
        <div className="n-fita-bg" aria-hidden="true" onClick={(ev) => {
          const r = ev.currentTarget.getBoundingClientRect();
          const min = Math.floor(((h0 + ((ev.clientX - r.left) / r.width) * (h1 - h0)) * 60) / 30) * 30;
          abrir({ dia: jogo.hoje, hora: emHora(min) });
        }} />
        {/* a linha de agora fica atrás dos compromissos: nunca passa por cima de um nome */}
        <i className="n-agora" style={{ left: `${x(agora)}%` }} aria-hidden="true" />
        {faixas.map((e) => {
          // sobrepostos dividem a altura da fita, cada um na sua faixa e com o seu nome
          const larg = x(e.fim) - x(e.ini), curto = larg < 9;
          // bloco curto: o tamanho continua o da duração, e o nome sai ao lado, até o próximo na mesma altura
          const prox = Math.min(100, ...faixas.filter((o) => o !== e && o.ini >= e.ini && o.fim > e.ini && mesmaAltura(o, e)).map((o) => x(o.ini)));
          const livre = Math.max(0, prox - x(e.fim));
          const faixa = e.cols > 1 ? { top: `calc(5px + ${e.col} * (100% - 10px) / ${e.cols})`, height: `calc((100% - 10px) / ${e.cols} - 2px)`, bottom: "auto" } : {};
          return item(e, { left: `${x(e.ini)}%`, width: `calc(${larg}% - 3px)`, ["--livre" as string]: `${(livre / Math.max(larg, .1)) * 100}%`, ...faixa },
            <span title={e.titulo}><NomeComNota titulo={e.titulo} nota={comNota(e)} /></span>, (curto ? (livre >= 4 ? " curto" : " mudo") : "") + (e.cols > 1 ? " meia" : ""));
        })}
      </div>
      {falta.length > 0 && <div className="n-prox n-so-cel">
        {falta.map((e) => item(e, {}, <><time>{emHora(e.ini)}</time><span><NomeComNota titulo={e.titulo} nota={comNota(e)} /></span></>))}
      </div>}
      <button type="button" className="n-b n-so-cel n-mais-comp" onClick={() => abrir({ dia: jogo.hoje })}><IconPlus size={20} stroke={1.8} aria-hidden="true" />Compromisso</button>
    </section>
  );
}

// ---------- Ano ----------
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function BarraDoAno({ jogo }: { jogo: Jogo }) {
  const { dados, doHoje } = useCartoes(jogo);
  const dificil = ehDiaDificil(jogo);
  // calculada uma vez por mudança de dados (fica em memória)
  const pcts = useMemo(() => anelDoAno(doHoje, dados, (d: Dia) => top3(jogo.missoes, d), jogo.hoje, dificil), [doHoje, dados, jogo.missoes, jogo.hoje, dificil]);
  const total = diasNoAno(jogo.hoje), ano = jogo.hoje.slice(0, 4), faltam = total - pcts.length;
  const registrados = pcts.filter((p) => p > 0).length;
  return (
    <section className="n-v n-ano" aria-labelledby="n-t-ano">
      <h2 id="n-t-ano" className="so-leitor">{ano}</h2>
      <div className="n-tl"><Numero valor={faltam} comp={`${faltam === 1 ? "dia" : "dias"} em ${ano}`} /><BotaoInfo jogo={jogo} tema="ano" nome={`O ano de ${ano}`} /></div>
      <div className="n-g">
        <div className="n-ms">{MESES.map((m) => (
          <span key={m}><span className="n-ms-ini" aria-hidden="true">{m[0].toUpperCase()}</span><span className="n-ms-ab" aria-hidden="true">{m.slice(0, 3)}</span><span className="so-leitor">{m}</span></span>
        ))}</div>
        <svg role="img" aria-label={`${registrados} dias com registro de ${total}`} preserveAspectRatio="none" viewBox={`0 0 ${total * 3} 26`}>
          {Array.from({ length: total }, (_, i) => {
            const hoje = i === pcts.length - 1, passado = i < pcts.length - 1;
            const p = pcts[i] ?? 0;
            const alt = hoje ? 26 : passado && p > 0 ? 6 + (p / 100) * 20 : 6;
            return <rect key={i} x={i * 3} y={26 - alt} width="1.9" height={alt} fill={hoje ? "#fff" : passado && p > 0 ? "var(--acc)" : "rgba(255,255,255,.26)"} />;
          })}
        </svg>
      </div>
    </section>
  );
}
