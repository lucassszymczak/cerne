// Árvore da rodada (passo 5 do fim de rodada e abertura de domingo) e o baú
// da rodada vencida (passo 6, ou no domingo seguinte sem o ritual).
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconLock } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { abrirBau } from "../app/acoes";
import { useCelebrar } from "../ui/Celebrar";
import { Cupom } from "../ui/Cupom";
import { animacoesLigadas } from "../app/tema";
import { ESPECIES, NOME_FASE, especiePorSlug, imagensDaArvore } from "../floresta/especies";
import { bauPodeAbrir, ehSemanaLeve, estacaoDaRodada, sorteioDoBau, validadeDoCupom, type Dia, type FaseArvore, type Premio } from "../jogo";
import { dataCurta } from "../ui/textos";
import { NOME_ESTACAO } from "./Temporada";
import "./temporada.css";

const FASES: FaseArvore[] = ["semente", "broto", "muda", "arvore"];

function Img({ fontes, alt, className }: { fontes: string[]; alt: string; className?: string }) {
  const [i, setI] = useState(0);
  if (i >= fontes.length) return <span className={`silhueta ${className ?? ""}`} aria-hidden="true" />;
  return <img className={className} src={fontes[i]} alt={alt} decoding="async" loading="lazy" onError={() => setI(i + 1)} />;
}

/** Silhueta tracejada da araucária, para espécies sem arte. */
function Silhueta() {
  return (
    <svg viewBox="0 0 60 60" width="56" height="56" aria-hidden="true" className="silhueta-svg">
      <circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <path d="M30 46V24M30 24c-6 0-12 2-15 5M30 24c6 0 12 2 15 5M30 30c-4 0-8 1-10 3M30 30c4 0 8 1 10 3M22 22c2-3 5-4 8-4s6 1 8 4"
        fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Escolha da espécie. `rodada` é o número da rodada em que a árvore nasce;
 * a escolha atual vem de fora (o botão principal fica com a tela que usa).
 */
export function ArvoreDaRodada({ jogo, rodada, escolha, onEscolher }: {
  jogo: Jogo; rodada: number; escolha: string; onEscolher: (slug: string) => void;
}) {
  const esp = especiePorSlug(escolha);
  const estacao = estacaoDaRodada(rodada, jogo.rodadasTotal);
  const leve = ehSemanaLeve(jogo.temporada, rodada);
  const regra = leve
    ? "Semana leve: domingo, semente · 1 dia vencido, broto · 2, muda · rodada vencida (3 dias), árvore."
    : "Domingo, semente · 1 a 2 dias vencidos, broto · 3 a 4, muda · rodada vencida (5 dias), árvore.";
  return (
    <>
      <section className="cartao" aria-labelledby="t-especie">
        <div className="ar-previa">
          <Img fontes={imagensDaArvore(esp.slug, "arvore", estacao, "canteiro")} alt={`${esp.nome} adulta no ${NOME_ESTACAO[estacao]}`} />
        </div>
        <div>
          <h2 id="t-especie">{esp.nome}</h2>
          <span className="apoio"><i>{esp.cientifico}</i></span>
        </div>
        <span><b className="peso-500">No {NOME_ESTACAO[estacao]}:</b> {esp.estacoes[estacao]}</span>
        <span className="apoio">{esp.ano}</span>
        <div className="ar-fases-cab legenda">Como ela cresce nesta rodada</div>
        <div className="ar-fases">
          {FASES.map((f) => (
            <div key={f}>
              <Img fontes={imagensDaArvore(esp.slug, f, estacao, "canteiro")} alt="" />
              <span className="legenda">{NOME_FASE[f][0].toUpperCase() + NOME_FASE[f].slice(1)}</span>
            </div>
          ))}
        </div>
        <span className="legenda">{regra} Rodada que não vence fica como muda: nada morre.</span>
      </section>
      <section className="cartao" aria-labelledby="t-livres">
        <div className="cartao-cab"><h2 id="t-livres">Espécies livres</h2><span className="pilula">{ESPECIES.length} de {ESPECIES.length}</span></div>
        <div className="ar-grade" role="radiogroup" aria-labelledby="t-livres">
          {ESPECIES.map((e) => (
            <button key={e.slug} type="button" role="radio" aria-checked={e.slug === escolha} disabled={!e.arte}
              className="ar-opcao" onClick={() => onEscolher(e.slug)}>
              <span className="ar-mini">
                {e.arte ? <Img fontes={imagensDaArvore(e.slug, "arvore", estacao, "canteiro")} alt="" /> : <><Silhueta /><span className="legenda">arte em produção</span></>}
              </span>
              <b>{e.nome}</b>
              <span className="legenda">{e.estacoes[estacao] === e.estacoes.verao && e.slug !== "araucaria" ? e.ano : e.estacoes[estacao]}</span>
            </button>
          ))}
        </div>
        <div className="ar-bloqueada">
          <IconLock size={18} stroke={1.8} aria-hidden="true" />
          <span className="apoio">Mais espécies na loja de sementes, por 150 ouro cada. Chega na Janela 2.</span>
        </div>
      </section>
    </>
  );
}

const NOME_PREMIO: Record<Premio, string> = { ouro20: "+20 ouro", ouro40: "+40 ouro", cupom: "Cupom de metade do preço" };

const OBJETOS = `${import.meta.env.BASE_URL}objetos/`;

/** Quando cada etapa do baú começa, em ms (docs/etapa6-cerne-vivo.md). */
const TEMPOS_BAU = [0, 360, 600, 750, 1300] as const;

/** As 8 moedas que saltam do baú: para onde vão (px), em arco. */
const MOEDAS_DO_BAU = Array.from({ length: 8 }, (_, i) => {
  const lado = i % 2 === 0 ? -1 : 1;
  return { dx: lado * (22 + ((i * 37) % 70)), dy: -(120 + ((i * 23) % 61)), tam: 28 + ((i * 5) % 9), atraso: i * 40 };
});

/**
 * O baú (Etapa 6): 3 quadros realistas empilhados (fechado, entreaberto e
 * aberto). Ao tocar "Abrir o baú", cerca de 1,9 s: treme, entreabre com a luz,
 * clarão e abre, o prêmio sai (8 moedas e a pilha, ou o cupom) e o texto
 * aparece com o confete. Já aberto, ou com movimento reduzido: direto o fim.
 *
 * Etapas: 0 fechado · 1 treme · 2 entreaberto · 3 clarão · 4 aberto com o
 * prêmio · 5 texto.
 */
export function Bau({ jogo, domingo, rodada, aoAbrir }: { jogo: Jogo; domingo: Dia; rodada: number; aoAbrir?: (cupomId: string | null) => void }) {
  const { sync } = useSessao();
  const celebrar = useCelebrar();
  const navegar = useNavigate();
  const premio = sorteioDoBau(sync?.userId ?? "", domingo);
  const jaAberto = jogo.baus.some((b) => b.rodada === domingo && b.aberto_em);
  const [etapa, setEtapa] = useState(jaAberto ? 5 : 0);
  const [animar, setAnimar] = useState(false);
  const [cupom, setCupom] = useState<string | null>(null);
  const relogios = useRef<number[]>([]);
  useEffect(() => () => relogios.current.forEach(clearTimeout), []);

  const abrir = async () => {
    if (!sync || etapa > 0) return;
    const comMovimento = animacoesLigadas();
    const fim = () => celebrar({ titulo: `Rodada ${rodada} vencida`, texto: `Baú aberto: ${NOME_PREMIO[premio].toLowerCase()}.` });
    if (comMovimento) {
      setAnimar(true);
      setEtapa(1);
      TEMPOS_BAU.slice(1).forEach((t, i) => relogios.current.push(window.setTimeout(() => {
        setEtapa(i + 2);
        if (i + 2 === 5) fim();
      }, t)));
    } else {
      setEtapa(5);
    }
    const id = await abrirBau(sync, domingo, premio, validadeDoCupom(jogo.temporada));
    setCupom(id);
    if (!comMovimento) fim();
    aoAbrir?.(id);
  };

  const quadro = etapa >= 4 ? "aberto" : etapa >= 2 ? "entreaberto" : "fechado";
  return (
    <section className="cartao bau-cartao" aria-labelledby="t-bau">
      <h2 id="t-bau">Baú da rodada {rodada}</h2>
      <div className={`bau-palco e${etapa}${animar ? " animar" : ""}${premio === "cupom" ? " com-cupom" : ""}`} aria-hidden="true">
        <div className="bau-caixa">
          <span className="bau-sombra" />
          <span className="bau-brilho" />
          <div className="bau-corpo">
            {(["fechado", "entreaberto", "aberto"] as const).map((q) => (
              <img key={q} src={`${OBJETOS}bau-${q}.webp`} alt="" className={`bau-quadro${quadro === q ? " vis" : ""}`} width={768} height={636} decoding="async" draggable={false} />
            ))}
          </div>
          <span className="bau-clarao" />
          {animar && etapa >= 4 && premio !== "cupom" && (
            <div className="bau-moedas">
              {MOEDAS_DO_BAU.map((m, i) => (
                <img key={i} src={`${OBJETOS}moeda-128.webp`} alt="" width={m.tam} height={m.tam}
                  style={{ ["--dx" as string]: `${m.dx}px`, ["--dy" as string]: `${m.dy}px`, animationDelay: `${m.atraso}ms`, marginLeft: -m.tam / 2 }} />
              ))}
            </div>
          )}
          {etapa >= 4 && (
            <div className={`bau-premio${premio === "cupom" ? " cupom-sobe" : " pilha"}`}>
              {premio === "cupom" ? <Cupom largura={150} /> : <img src={`${OBJETOS}moedas-pilha.webp`} alt="" width={150} height={108} decoding="async" />}
            </div>
          )}
        </div>
      </div>
      {etapa >= 5 ? (
        <div className="bau-texto">
          <span className="bau-nome">{premio === "cupom" ? "Cupom de metade do preço" : <span className="ouro-txt">{NOME_PREMIO[premio]}</span>}</span>
          <span className="apoio">
            {premio === "cupom"
              ? `Vale para um resgate na Loja até ${dataCurta(jogo.temporada.fim)}. O preço cai pela metade, arredondado para cima.`
              : "O ouro já está no seu saldo."}
          </span>
          {premio === "cupom" && (
            <div className="botoes">
              <button type="button" className="botao crescer" onClick={() => navegar(`/loja${cupom ? `?cupom=${cupom}` : ""}`)}>Usar já</button>
              <span className="apoio" style={{ alignSelf: "center" }}>ou guarde: ele fica no topo da Loja.</span>
            </div>
          )}
        </div>
      ) : etapa === 0 ? (
        <>
          <span className="apoio">Rodada vencida. O baú tem +20 ouro, +40 ouro ou um cupom de metade do preço. O prêmio da semana já está decidido.</span>
          <button type="button" className="botao" onClick={abrir}>Abrir o baú</button>
        </>
      ) : (
        <span className="bau-espera" role="status">Abrindo o baú</span>
      )}
    </section>
  );
}

/** Baú no domingo seguinte, sem o ritual de fim de rodada (rota /bau/:domingo). */
export function TelaBau({ jogo }: { jogo: Jogo }) {
  const { domingo } = useParams();
  const res = jogo.resultados.find((r) => r.domingo === domingo);
  const ritual = jogo.rituais.some((r) => r.tipo === "rodada" && r.chave === domingo && r.concluido_em);
  const pode = res && bauPodeAbrir(res.status === "vencida", ritual, res.domingo, jogo.hoje);
  return (
    <main className="conteudo estreito" aria-label="Baú">
      <Link to="/" className="botao" style={{ alignSelf: "flex-start" }}><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> Hoje</Link>
      {res && pode ? <Bau jogo={jogo} domingo={res.domingo} rodada={res.rodada} />
        : <div className="cartao vazio">O baú abre com a rodada vencida, no fim de rodada ou no domingo seguinte.</div>}
    </main>
  );
}

/** Baús que já podem abrir e ainda estão fechados. */
export function bausParaAbrir(jogo: Jogo) {
  return jogo.resultados.filter((r) => {
    const ritual = jogo.rituais.some((x) => x.tipo === "rodada" && x.chave === r.domingo && x.concluido_em);
    return bauPodeAbrir(r.status === "vencida", ritual, r.domingo, jogo.hoje) && !jogo.baus.some((b) => b.rodada === r.domingo && b.aberto_em);
  });
}
