// Rituais: abertura (manhã), fechamento (a partir das 19h) e fim de rodada (sexta 12h a sábado).
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import { useVersoes } from "../app/versao";
import { useAnel } from "../novo/useAnel";
import { ArvoreDaRodada, Bau, bausParaAbrir } from "./ArvoreEBau";
import { NOME_ESTACAO } from "./Temporada";
import { ESPECIE_PADRAO, especiePorSlug } from "../floresta/especies";
import { plantar, anexarNaPagina, concluirRitual, definirPrincipal, focoDaTemporada, gravarCheckin, LIMITE_FOCO_TEMPORADA, moverNoTop3, posicaoLivre, usarCoringa } from "../app/acoes";
import type { Jogo, RotinaApp } from "../app/dados";
import {
  AREAS, OURO, janelaDaRevisao, coringasDisponiveis, diasDaSemana, diasEntre, ehSemanaLeve, rotinaNoDia, especieDaRodada, estacaoDaRodada, estacaoMudaNaRodada, mesDe, notaDoRitual, notaDoTexto, textoDaNota, podeUsarCoringa, rotinaNaSemana, somarDias, statusDoDia, top3, xpDosDias, type Area,
} from "../jogo";
import { IconeBrilho, Moeda } from "../ui/Icones";
import { useNotaDoDia } from "../novo/diario/guardar";
import { ListaDoDia } from "../ui/ListaDoDia";
import { NOME_AREA, dataCurta, horaLocal, nomeDoMes } from "../ui/textos";
import { Triagem } from "./Missoes";
import { efeitosDe, linhasDoFechamento, textoFechamentoInicial } from "../ui/maquina";

const MaquinaDeEscrever = lazy(() => import("../ui/MaquinaDeEscrever"));

// ---------- Qual ritual é a vez ----------
export type TipoRitual = "abertura" | "fechamento" | "rodada";
export function ritualFeito(jogo: Jogo, tipo: string, chave: string) {
  return jogo.rituais.some((r) => r.tipo === tipo && r.chave === chave && r.concluido_em);
}
export function rituaisDaVez(jogo: Jogo) {
  const h = horaLocal(jogo.agora);
  const dow = new Date(jogo.hoje + "T12:00:00Z").getUTCDay();
  const res = jogo.rodada ? jogo.resultados[jogo.rodada - 1] : null;
  const lista: Array<{ tipo: TipoRitual; feito: boolean }> = [];
  if (res && ((dow === 5 && h >= 12) || dow === 6)) lista.push({ tipo: "rodada", feito: ritualFeito(jogo, "rodada", res.domingo) });
  if (h >= 19) lista.push({ tipo: "fechamento", feito: ritualFeito(jogo, "fechamento", jogo.hoje) });
  else if (!ritualFeito(jogo, "abertura", jogo.hoje)) lista.push({ tipo: "abertura", feito: false });
  return lista;
}

const INFO: Record<TipoRitual, { nome: string; sub: string; icone: "sol" | "lua" | "bandeira" }> = {
  abertura: { nome: "Abertura", sub: "triar a caixa de entrada e montar o Top 3 · 2 min", icone: "sol" },
  fechamento: { nome: "Fechamento do dia", sub: "humor, energia e 3 linhas · 1 a 3 min", icone: "lua" },
  rodada: { nome: "Fim de rodada", sub: "placar, rotinas da semana e o domingo", icone: "bandeira" },
};

/** Com o jogo desligado, o fim de rodada vira a Revisão da semana. */
const REVISAO_DA_SEMANA = { nome: "Revisão da semana", sub: "% de cada rotina, o que funcionou e o domingo", icone: "bandeira" as const };
const infoDe = (tipo: TipoRitual, ligado: boolean) => (tipo === "rodada" && !ligado ? REVISAO_DA_SEMANA : INFO[tipo]);

export function CartaoRitual({ jogo }: { jogo: Jogo }) {
  const ligado = useModoJogo();
  const lista = rituaisDaVez(jogo);
  const baus = ligado ? bausParaAbrir(jogo) : [];
  const r = jogo.rodada;
  const novaEstacao = ligado && r && estacaoMudaNaRodada(r, jogo.rodadasTotal) && jogo.resultados[r - 1].domingo === jogo.hoje ? NOME_ESTACAO[estacaoDaRodada(r, jogo.rodadasTotal)] : null;
  const rev = janelaDaRevisao(jogo.hoje);
  const revFeita = rev.aberta && jogo.rituais.some((x) => x.tipo === "mes" && x.chave === rev.mes && (x.notas as { nota?: number } | null)?.nota);
  if (lista.length === 0 && baus.length === 0 && !novaEstacao && !rev.aberta) return null;
  return (
    <section className="cartao" aria-label="Ritual da vez">
      {novaEstacao && <span className="apoio">Chegou o {novaEstacao}. A floresta trocou de estação.</span>}
      {baus.map((b) => (
        <div key={b.domingo} className="cartao-cab">
          <div><IconeBrilho nome="bandeira" tamanho={30} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 500 }}>Baú da rodada {b.rodada}</span>
              <span className="legenda">Rodada vencida. O baú está fechado.</span>
            </div>
          </div>
          <Link to={`/bau/${b.domingo}`} className="botao" style={{ minHeight: 44, flexShrink: 0 }}>Abrir</Link>
        </div>
      ))}
      {lista.map(({ tipo, feito }) => (
        <div key={tipo} className="cartao-cab">
          <div>
            <IconeBrilho nome={infoDe(tipo, ligado).icone} tamanho={30} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 500 }}>{infoDe(tipo, ligado).nome}{feito ? " · feito" : ""}</span>
              <span className="legenda">{infoDe(tipo, ligado).sub}</span>
            </div>
          </div>
          <Link to={`/ritual/${tipo}`} className="botao" style={{ minHeight: 44, flexShrink: 0 }}>{feito ? "Rever" : "Abrir"}</Link>
        </div>
      ))}
      {rev.aberta && (
        <div className="cartao-cab">
          <div>
            <IconeBrilho nome="folha" tamanho={30} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontWeight: 500 }}>Revisão de {nomeDoMes(rev.mes)}{revFeita ? " · feita" : ""}</span>
              <span className="legenda">3 perguntas e a nota do mês · 5 min</span>
            </div>
          </div>
          <Link to="/revisao" className="botao" style={{ minHeight: 44, flexShrink: 0 }}>{revFeita ? "Rever" : "Abrir"}</Link>
        </div>
      )}
    </section>
  );
}

function Cabeca({ titulo, sub, passo, total, num, leg }: { titulo: string; sub: string; passo?: number; total?: number; num?: string | number; leg?: string }) {
  const novo = useVersoes().app === "novo"; // o número grande só existe no Novo Cerne
  return (
    <header className="t-cab">
      {novo && num != null && <p className="t-num"><b>{num}</b><span>{leg}</span></p>}
      <div className="foco-cab">
        <Link to="/" className="botao" style={{ paddingLeft: 14 }}><IconX size={20} stroke={1.8} aria-hidden="true" /> Fechar</Link>
        <span className="legenda">{sub}</span>
      </div>
      <h1>{titulo}</h1>
      {total && <div className="passos" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <span key={i} className={i < (passo ?? 0) ? "feito" : undefined} />)}
      </div>}
    </header>
  );
}

// ---------- Abertura ----------
export function Abertura({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const entrada = jogo.missoes.filter((m) => m.status === "entrada").sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
  const ligado = useModoJogo();
  const domingo = jogo.rodada ? jogo.resultados[jogo.rodada - 1].domingo : null;
  // sem nenhuma árvore na temporada (abrir só na segunda ou na terça não deixa a rodada 1 sem árvore)
  const semNenhuma = !!domingo && !jogo.plantios.some((p) => p.rodada >= jogo.temporada.inicio);
  // no domingo (ou sem nenhuma árvore), sem espécie escolhida para a rodada, a abertura começa pela árvore;
  // o plantio fica gravado no domingo que abre a rodada
  // (com o jogo desligado, não pergunta: sem nenhuma árvore, nasce a araucária)
  const semArvore = !!domingo && !jogo.plantios.some((p) => p.rodada === domingo) && (domingo === jogo.hoje || semNenhuma);
  const [precisaArvore] = useState(() => ligado && semArvore);
  // primeira abertura da rodada 1, em qualquer dia: título da temporada e Foco da temporada (calculado ao abrir a tela)
  const [primeira] = useState(() => jogo.rodada === 1 && !jogo.rituais.some((x) => x.tipo === "abertura" && x.chave >= jogo.temporada.inicio));
  const [especie, setEspecie] = useState(() => especieDaRodada(jogo.plantios, jogo.hoje) ?? ESPECIE_PADRAO);
  const [passo, setPasso] = useState(precisaArvore ? 0 : entrada.length > 0 ? 1 : 2);
  // na primeira abertura da temporada, com ou sem o jogo: escolher de 1 a 3 metas de foco
  const [precisaFoco] = useState(() => primeira && !!jogo.temporadaId
    && !jogo.metasTemporada.some((x) => x.temporada_id === jogo.temporadaId));
  const [focoFeito, setFocoFeito] = useState(false);
  const noFoco = precisaFoco && !focoFeito && passo !== 0;
  const [t1, t2, t3] = top3(jogo.missoes, jogo.hoje);
  const noTop = new Set([t1, t2, t3].filter(Boolean).map((m) => m!.id));
  const candidatas = jogo.missoes
    .filter((m) => m.status === "aberta" && !noTop.has(m.id) && (!m.data_planejada || m.data_planejada <= jogo.hoje))
    .sort((a, b) => Number(b.data_planejada === jogo.hoje) - Number(a.data_planejada === jogo.hoje) || (a.data_planejada ?? "9").localeCompare(b.data_planejada ?? "9"));
  const livre = posicaoLivre(jogo.missoes, jogo.hoje);
  return (
    <main className={`conteudo estreito t-aberta t-ritual t-abertura t-p${noFoco ? "f" : passo}`} aria-label="Abertura">
      <Cabeca titulo={primeira ? "Abertura da temporada" : "Abertura"} sub={`${dataCurta(jogo.hoje)} · 2 minutos`}
        passo={passo === 0 ? 1 : noFoco ? Number(precisaArvore) + 1 : passo + Number(precisaArvore) + Number(precisaFoco)} total={2 + Number(precisaArvore) + Number(precisaFoco)}
        {...(noFoco || passo === 0 ? {} : passo === 1 ? { num: entrada.length, leg: "para triar" } : { num: `${noTop.size}/3`, leg: "missões de hoje" })} />
      {noFoco ? (
        <FocoDaTemporada jogo={jogo} seguir={() => setFocoFeito(true)} />
      ) : passo === 0 ? (
        <>
          <h2>Árvore da rodada {jogo.rodada}</h2>
          <span className="apoio">{semNenhuma ? "A primeira árvore da temporada. " : ""}Ela nasce hoje e cresce a cada dia vencido. Rodada que não vence vira muda: nada morre.</span>
          <ArvoreDaRodada jogo={jogo} rodada={jogo.rodada ?? 1} escolha={especie} onEscolher={setEspecie} />
          <button type="button" className="botao botao-principal" onClick={async () => {
            if (sync && domingo) await plantar(sync, jogo.temporadaId, domingo, especie);
            setPasso(entrada.length > 0 ? 1 : 2);
          }}>Plantar {especiePorSlug(especie).nome.toLowerCase()} hoje</button>
        </>
      ) : passo === 1 ? (
        <>
          <h2>1 · Triar a caixa de entrada</h2>
          <Triagem jogo={jogo} itens={entrada} />
          <button type="button" className="botao botao-principal" onClick={() => setPasso(2)}>{entrada.length ? "Deixar o resto para depois" : "Próximo"}</button>
        </>
      ) : (
        <>
          <h2>2 · Montar o Top 3 de hoje</h2>
          <section className="cartao" aria-label="Top 3 de hoje">
            {[t1, t2, t3].map((m, i) => (
              <div key={i} className="linha-item" style={{ minHeight: 48 }}>
                <div>
                  <span className="num-circulo" style={m ? undefined : { background: "transparent", border: "1.5px dashed rgba(255,255,255,.3)", color: "var(--tx3)" }}>{i + 1}</span>
                  <span style={{ marginLeft: 10, color: m ? undefined : "var(--tx3)" }}>{m?.titulo ?? (i === 0 ? "Missão principal" : "Livre")}</span>
                </div>
                {m && sync && <button type="button" className="link" onClick={() => moverNoTop3(sync, jogo.missoes, m.id, jogo.hoje, null)}>Tirar</button>}
              </div>
            ))}
          </section>
          <section className="cartao" aria-labelledby="t-cand">
            <h2 id="t-cand">Escolha das abertas</h2>
            {candidatas.length === 0 ? <span className="apoio">Nenhuma missão aberta. Anote pelo + e trie no passo 1.</span> : (
              <div className="lista">
                {candidatas.map((m) => (
                  <div key={m.id} className="item-missao">
                    <span className="abrir" style={{ cursor: "default" }}><span>{m.titulo}</span>
                      <span className="sub">{[m.area ? NOME_AREA[m.area] : "sem área", m.data_planejada ? (m.data_planejada === jogo.hoje ? "hoje" : `desde ${dataCurta(m.data_planejada)}`) : "sem data"].join(" · ")}</span></span>
                    <button type="button" className="pilula" disabled={!livre || !sync} onClick={() => sync && moverNoTop3(sync, jogo.missoes, m.id, jogo.hoje, livre)}>
                      {livre ? `Colocar no ${livre}` : "Top 3 cheio"}</button>
                  </div>
                ))}
              </div>
            )}
          </section>
          <div className="botoes">
            {entrada.length > 0 && <button type="button" className="botao" onClick={() => setPasso(1)}>Voltar</button>}
            <button type="button" className="botao botao-principal crescer" disabled={!t1} onClick={async () => {
              if (!sync) return;
              if (!ligado && semNenhuma && domingo) await plantar(sync, jogo.temporadaId, domingo, ESPECIE_PADRAO);
              await concluirRitual(sync, "abertura", jogo.hoje);
              navegar("/");
            }}>{t1 ? "Concluir abertura" : "Escolha a missão principal"}</button>
          </div>
        </>
      )}
    </main>
  );
}

/** Passo da abertura da temporada: escolher de 1 a 3 metas do ano para empurrar. */
function FocoDaTemporada({ jogo, seguir }: { jogo: Jogo; seguir: () => void }) {
  const { sync } = useSessao();
  const ano = Number(jogo.hoje.slice(0, 4));
  const metas = jogo.metas.filter((m) => Number(m.ano) === ano);
  const [sel, setSel] = useState<string[]>([]);
  return (
    <>
      <h2>Foco da temporada</h2>
      <span className="apoio">Escolha de 1 a {LIMITE_FOCO_TEMPORADA} metas do ano que a Temporada {jogo.temporada.numero} vai empurrar.</span>
      {metas.length === 0 ? (
        <section className="cartao">
          <span className="apoio">Você ainda não tem metas do ano.</span>
          <Link to="/metas/nova" className="pilula">Criar uma meta</Link>
        </section>
      ) : (
        <section className="cartao" aria-labelledby="t-escolha-foco">
          <span id="t-escolha-foco" className="rotulo">{sel.length} de {LIMITE_FOCO_TEMPORADA}</span>
          {metas.map((m) => {
            const marcada = sel.includes(m.id);
            return (
              <label key={m.id} className="linha-item" style={{ minHeight: 48, cursor: "pointer" }}>
                <span style={{ display: "flex", flexDirection: "column" }}><span>{m.titulo}</span><span className="legenda">{NOME_AREA[m.area]}</span></span>
                <input type="checkbox" checked={marcada} disabled={!marcada && sel.length >= LIMITE_FOCO_TEMPORADA} style={{ width: 22, height: 22, accentColor: "var(--acc)" }}
                  onChange={() => setSel((x) => (marcada ? x.filter((y) => y !== m.id) : [...x, m.id]))} />
              </label>
            );
          })}
        </section>
      )}
      <div className="botoes">
        <button type="button" className="botao" onClick={seguir}>Agora não</button>
        <button type="button" className="botao botao-principal crescer" disabled={sel.length === 0 || !sync} onClick={async () => {
          if (!sync || !jogo.temporadaId) return;
          for (const id of sel) await focoDaTemporada(sync, jogo.metasTemporada, jogo.temporadaId, id, true);
          seguir();
        }}>{sel.length ? `Empurrar ${sel.length === 1 ? "esta meta" : `estas ${sel.length} metas`}` : "Escolha uma meta"}</button>
      </div>
    </>
  );
}

// ---------- Fechamento ----------
export const HUMORES = [
  { nome: "Difícil", boca: <path d="M8.3 16.6c1.1-1.7 2.3-2.5 3.7-2.5s2.6.8 3.7 2.5" /> },
  { nome: "Baixo", boca: <path d="M8.8 15.8c1-0.9 2-1.3 3.2-1.3s2.2 0.4 3.2 1.3" /> },
  { nome: "Ok", boca: <path d="M8.8 15h6.4" /> },
  { nome: "Bem", boca: <path d="M8.6 14.2c1 1.3 2.1 1.9 3.4 1.9s2.4-0.6 3.4-1.9" /> },
  { nome: "Ótimo", boca: null },
];
export const ENERGIAS = ["Muito baixa", "Baixa", "Média", "Boa", "Alta"];

export function Carinha({ i, tamanho = 30 }: { i: number; tamanho?: number }) {
  const h = HUMORES[i];
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      {h.boca ? (<><circle cx="9" cy="10" r="0.9" fill="currentColor" /><circle cx="15" cy="10" r="0.9" fill="currentColor" />{h.boca}</>) : (
        <><path d="M7.8 10.2c0.5-0.9 1.9-0.9 2.4 0M13.8 10.2c0.5-0.9 1.9-0.9 2.4 0" /><path d="M7.8 13.4h8.4c-0.4 2.4-2.1 3.8-4.2 3.8s-3.8-1.4-4.2-3.8z" fill="currentColor" /></>
      )}
    </svg>
  );
}

export function StatusDoDia({ jogo, dia }: { jogo: Jogo; dia: string }) {
  const s = statusDoDia(jogo.registros, dia);
  const ligado = useModoJogo();
  return (
    <div className="status">
      <ListaDoDia jogo={jogo} dia={dia} />
      {ligado && s.vencido && <div className="aviso-ouro"><Moeda tamanho={30} /><div><b>Dia vencido · +10 ouro</b>{s.coringa && !s.vencidoPorMerito && <span className="apoio">Coberto pelo coringa.</span>}</div></div>}
    </div>
  );
}

export function Fechamento({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const { hoje } = jogo;
  const anel = useAnel(jogo);
  const check = jogo.checkins.find((c) => c.data === hoje);
  // no Novo Cerne as linhas vão para o Diário (notas do fechamento), sem área e fora do livro
  const noDiario = useVersoes().app === "novo";
  const guardada = jogo.rituais.find((r) => r.tipo === "fechamento" && r.chave === hoje)?.notas;
  const [texto, setTexto] = useState(() => (noDiario ? textoDaNota(notaDoRitual(guardada)) : textoFechamentoInicial()));
  const diario = useNotaDoDia(hoje);
  const linhas = linhasDoFechamento(texto);
  const [enviando, setEnviando] = useState(false);
  const ontem = somarDias(hoje, -1);
  const usados = 2 - coringasDisponiveis(jogo.registros.coringas, mesDe(hoje));
  const ligado = useModoJogo();
  const opcoes = ligado ? [hoje, ontem].map((d) => ({ dia: d, ...podeUsarCoringa(jogo.registros, d, hoje) })) : [];
  const humor = check?.humor ?? null;
  const energia = check?.energia ?? null;
  const passo = 1 + Number(!!humor) + Number(!!energia) + Number(linhas.length > 0);
  const concluir = async () => {
    if (!sync) return;
    setEnviando(true);
    if (noDiario) {
      diario.parar();
      await concluirRitual(sync, "fechamento", hoje, notaDoTexto(texto));
    } else {
      await anexarNaPagina(sync, hoje, linhas);
      await concluirRitual(sync, "fechamento", hoje);
    }
    navegar("/");
  };
  return (
    <main className="conteudo estreito t-aberta t-ritual t-fechamento" aria-label="Fechamento do dia">
      <Cabeca titulo="Fechamento do dia" sub={`${dataCurta(hoje)} · 1 a 3 minutos`} passo={passo} total={4} num={anel.pct} leg="do seu dia, de 100" />
      <div className="t-pilha">
      <section className="cartao t-humor" aria-labelledby="t-humor">
        <h2 id="t-humor">1 · Como foi o dia?</h2>
        <div className="humores" role="radiogroup" aria-labelledby="t-humor">
          {HUMORES.map((h, i) => (
            <button key={h.nome} type="button" role="radio" aria-checked={humor === i + 1} className="humor"
              onClick={() => sync && gravarCheckin(sync, hoje, { humor: i + 1 })}>
              <span><Carinha i={i} /></span><span>{h.nome}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="cartao t-energia" aria-labelledby="t-energia">
        <div className="cartao-cab"><h2 id="t-energia">2 · Energia</h2><span className="apoio">{energia ? `${ENERGIAS[energia - 1]} · ${energia} de 5` : "toque para marcar"}</span></div>
        <div className="energia" role="radiogroup" aria-labelledby="t-energia">
          {ENERGIAS.map((nome, i) => (
            <button key={nome} type="button" role="radio" aria-checked={energia === i + 1} aria-label={`Energia ${i + 1} de 5: ${nome}`}
              className={energia && i < energia ? "aceso" : undefined} onClick={() => sync && gravarCheckin(sync, hoje, { energia: i + 1 })} />
          ))}
        </div>
      </section>
      </div>
      <div className="t-pilha">
      <section className="cartao t-linhas" aria-labelledby="t-linhas">
        <h2 id="t-linhas">3 · Três linhas</h2>
        <Suspense fallback={<div className="mq-espera" />}>
          <MaquinaDeEscrever modo="fechamento" rotulo="Três linhas do fechamento" valor={texto} onChange={(t) => { setTexto(t); if (noDiario) diario.guardar(notaDoTexto(t)); }}
            efeitos={efeitosDe(jogo.preferencias.escrever_efeitos)} />
        </Suspense>
        <span className="legenda">{noDiario ? "Escreva mais embaixo, se quiser. Fica no seu Diário, sem pedir área." : "Mesma máquina de escrever, com som e batida. As linhas entram na página de hoje."}</span>
      </section>
      <section className="cartao t-sd" aria-labelledby="t-sd">
        <h2 id="t-sd">4 · Seu dia</h2>
        <StatusDoDia jogo={jogo} dia={hoje} />
        {opcoes.filter((o) => o.pode).map((o) => (
          <div key={o.dia} className="cartao-cab">
            <span className="apoio">Coringa para {o.dia === hoje ? "hoje" : "ontem"} · {usados} de 2 usados em {nomeDoMes(o.dia)}</span>
            <button type="button" className="botao" onClick={() => sync && usarCoringa(sync, o.dia)}>Usar coringa</button>
          </div>
        ))}
      </section>
      </div>
      <button type="button" className="botao botao-principal t-concluir" disabled={enviando} onClick={concluir}>Concluir fechamento</button>
    </main>
  );
}

// ---------- Fim de rodada ----------
export function FimDeRodada({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const res = jogo.rodada ? jogo.resultados[jogo.rodada - 1] : null;
  const ritual = res ? jogo.rituais.find((r) => r.tipo === "rodada" && r.chave === res.domingo) : undefined;
  const notas = (ritual?.notas ?? {}) as { funcionou?: string; travou?: string };
  const [passo, setPasso] = useState(1);
  const [funcionou, setFuncionou] = useState(notas.funcionou ?? "");
  const [travou, setTravou] = useState(notas.travou ?? "");
  const proximo = res ? somarDias(res.sabado, 1) : jogo.hoje;
  const atual = top3(jogo.missoes, proximo)[0];
  const [escolha, setEscolha] = useState<string>(atual?.id ?? "");
  const [nova, setNova] = useState("");
  const [area, setArea] = useState<Area | null>(null);
  const proximaRodada = res ? res.rodada + 1 : 0;
  const [especie, setEspecie] = useState(() => especieDaRodada(jogo.plantios, proximo) ?? ESPECIE_PADRAO);
  const ligado = useModoJogo();
  if (!res || !sync) {
    return <main className="conteudo estreito"><Link to="/" className="botao"><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> Hoje</Link>
      <div className="cartao vazio">O fim de rodada abre dentro da temporada.</div></main>;
  }
  const ateHoje = res.dias.filter((d) => d.dia <= jogo.hoje).map((d) => d.dia);
  const xp = xpDosDias(jogo.registros, ateHoje).total;
  const vencida = res.status === "vencida";
  const ouro = res.diasVencidos * OURO.diaVencido + (vencida ? OURO.rodadaVencida : 0);
  const abertas = jogo.missoes.filter((m) => m.status === "aberta" || m.id === atual?.id);
  // com o jogo desligado: Revisão da semana, sem placar, árvore nem baú
  const temArvore = ligado && proximaRodada <= jogo.rodadasTotal;
  const temBau = ligado && vencida;
  const base = ligado ? 4 : 3;
  const total = base + Number(temArvore) + Number(temBau);
  const passoArvore = temArvore ? base + 1 : 0;
  const passoBau = temBau ? base + Number(temArvore) + 1 : 0;
  // passo lógico: 1 placar, 2 rotinas, 3 olhar, 4 missão (sem o placar, tudo sobe um)
  const etapa = ligado || passo > base ? passo : passo + 1;
  const nomeEsp = especiePorSlug(especie).nome;
  const gravarTudo = async () => {
    if (escolha === "nova" ? nova.trim() && area : escolha) {
      await definirPrincipal(sync, jogo.missoes, proximo, escolha === "nova" ? null : escolha, nova, area);
    }
    if (temArvore) await plantar(sync, jogo.temporadaId, proximo, especie);
    await concluirRitual(sync, "rodada", res.domingo, { funcionou: funcionou.trim(), travou: travou.trim() });
  };
  const concluir = async () => {
    await gravarTudo();
    navegar("/");
  };
  const ultimo = passo === total;
  return (
    <main className={`conteudo estreito t-aberta t-ritual t-rodada${passo === passoArvore ? " t-arvore" : ""}`} aria-label={ligado ? "Fim de rodada" : "Revisão da semana"}>
      <Cabeca titulo={!ligado ? "Revisão da semana" : passo === passoArvore ? `Árvore da rodada ${proximaRodada}` : `Fim da rodada ${res.rodada}`} sub={`passo ${passo} de ${total} · ${dataCurta(res.domingo)} a ${dataCurta(res.sabado)}`} passo={passo} total={total}
        {...(ligado ? { num: `${res.diasVencidos}/${res.meta}`, leg: "dias vencidos" } : {})} />
      {ligado && passo === 1 && (
        <section className="cartao" aria-labelledby="t-r1">
          <h2 id="t-r1">1 · Placar da semana</h2>
          <div className="numeros">
            <div><span className="numero-painel">{res.diasVencidos}<sup>/{res.meta}</sup></span><span className="legenda">dias vencidos</span></div>
            <div><span className="numero-painel">{xp}</span><span className="legenda">XP na semana</span></div>
            <div><span className="numero-painel" style={{ color: "var(--gold)" }}>{ouro}</span><span className="legenda">ouro na semana</span></div>
          </div>
          <span className="apoio">{vencida ? `Rodada vencida · +${OURO.rodadaVencida} ouro.` : res.faltam > 0 && diasEntre(jogo.hoje, res.sabado) >= 0
            ? `Faltam ${res.faltam} ${res.faltam === 1 ? "dia" : "dias"} para vencer. Ainda dá até sábado.` : "Esta rodada não foi vencida. A próxima começa no domingo."}</span>
        </section>
      )}
      {etapa === 2 && passo <= base && (
        <section className="cartao" aria-labelledby="t-r2">
          <h2 id="t-r2">{passo} · Rotinas na semana</h2>
          {/* as rotinas ativas em algum dia daquela semana, pela versão de cada dia */}
          {(jogo.tabelas.rotinas as unknown as RotinaApp[])
            .filter((r) => diasDaSemana(res.domingo).some((d) => rotinaNoDia(r, jogo.registros.versoes, d)?.ativa))
            .map((r) => {
            const s = rotinaNaSemana(jogo.registros, r, res.domingo);
            return (
              <div key={r.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="status-linha"><span>{r.nome}</span><span className="lado">{s.feitos} de 7 · {s.percentual}%</span></div>
                <div className="barra-xp" role="img" aria-label={`${r.nome}: ${s.percentual}%`}><div style={{ width: `${s.percentual}%` }} /></div>
              </div>
            );
          })}
          <span className="legenda">{ligado ? "A porcentagem só informa: não decide o dia vencido." : "A porcentagem só informa: dias feitos de 7."}</span>
        </section>
      )}
      {etapa === 3 && passo <= base && (
        <section className="cartao" aria-labelledby="t-r3">
          <h2 id="t-r3">{passo} · Olhando a semana</h2>
          <div><label className="rotulo" htmlFor="r-func">O que funcionou?</label>
            <textarea id="r-func" className="campo campo-area" value={funcionou} maxLength={500} onChange={(e) => setFuncionou(e.target.value)} /></div>
          <div><label className="rotulo" htmlFor="r-trav">O que travou?</label>
            <textarea id="r-trav" className="campo campo-area" value={travou} maxLength={500} onChange={(e) => setTravou(e.target.value)} /></div>
        </section>
      )}
      {etapa === 4 && passo <= base && (
        <section className="cartao" aria-labelledby="t-r4">
          <h2 id="t-r4">{passo} · Missão principal de domingo</h2>
          <span className="apoio">{dataCurta(proximo)}</span>
          <div><label className="rotulo" htmlFor="r-missao">Missão</label>
            <select id="r-missao" className="campo" value={escolha} onChange={(e) => setEscolha(e.target.value)}>
              <option value="">Escolher depois</option>
              {abertas.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
              <option value="nova">Nova missão</option>
            </select></div>
          {escolha === "nova" && <>
            <div><label className="rotulo" htmlFor="r-nova">Título</label>
              <input id="r-nova" className="campo" value={nova} maxLength={200} onChange={(e) => setNova(e.target.value)} /></div>
            <div className="chips-quebra" role="radiogroup" aria-label="Área">
              {AREAS.map((a) => <button key={a} type="button" role="radio" aria-checked={area === a} className={`pilula${area === a ? " ativa" : ""}`} onClick={() => setArea(a)}>{NOME_AREA[a]}</button>)}
            </div>
          </>}
        </section>
      )}
      {passo === passoArvore && (
        <>
          <span className="apoio">Rodada {proximaRodada}, {NOME_ESTACAO[estacaoDaRodada(proximaRodada, jogo.rodadasTotal)]}{ehSemanaLeve(jogo.temporada, proximaRodada) ? " e semana leve" : ""}. Ela nasce no domingo e cresce a cada dia vencido. Rodada que não vence vira muda: nada morre.</span>
          <ArvoreDaRodada jogo={jogo} rodada={proximaRodada} escolha={especie} onEscolher={setEspecie} />
        </>
      )}
      {passo === passoBau && <Bau jogo={jogo} domingo={res.domingo} rodada={res.rodada} />}
      <div className="botoes">
        {passo > 1 && <button type="button" className="botao" onClick={() => setPasso(passo - 1)}>Voltar</button>}
        {passo === passoArvore && !ultimo
          ? <button type="button" className="botao botao-principal crescer" onClick={async () => { await gravarTudo(); setPasso(passo + 1); }}>Plantar {nomeEsp.toLowerCase()} no domingo</button>
          : passo === passoArvore
            ? <button type="button" className="botao botao-principal crescer" onClick={concluir}>Plantar {nomeEsp.toLowerCase()} no domingo</button>
            : !ultimo
              ? <button type="button" className="botao botao-principal crescer" disabled={passo === base && escolha === "nova" && !(nova.trim() && area)} onClick={() => setPasso(passo + 1)}>Próximo</button>
              : <button type="button" className="botao botao-principal crescer" disabled={passo === base && escolha === "nova" && !(nova.trim() && area)} onClick={concluir}>{ligado ? "Concluir fim de rodada" : "Concluir revisão"}</button>}
      </div>
      {passo === passoArvore && <span className="legenda" style={{ textAlign: "center" }}>Sem escolha até a abertura de domingo, nasce de novo a última espécie plantada.</span>}
    </main>
  );
}
