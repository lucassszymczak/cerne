// Missões: caixa de entrada com triagem, hoje, abertas, feitas, arquivadas, projetos,
// fila de ideias e a busca pelo título (no aparelho).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSessao } from "../app/sessao";
import { anotar, concluirMissao, novoId, restaurarMissao, triar, vagasLivres, type Destino } from "../app/acoes";
import { Topo } from "../app/Casca";
import type { Jogo } from "../app/dados";
import { AREAS, diaLocal, somarDias, travaDaMissao, type Area } from "../jogo";
import { IconeBrilho } from "../ui/Icones";
import { Anel, Check, Explica } from "../ui/Jogo";
import { NOME_AREA, dataCurta, diaMes } from "../ui/textos";

type Ver = "entrada" | "hoje" | "abertas" | "feitas" | "arquivadas" | "projetos" | "fila";
type M = Jogo["missoes"][number];

const porCriacao = (a: { criado_em?: string }, b: { criado_em?: string }) => (a.criado_em ?? "").localeCompare(b.criado_em ?? "");

export function Missoes({ jogo }: { jogo: Jogo }) {
  const [params, setParams] = useSearchParams();
  const { hoje, missoes, projetos } = jogo;
  const entrada = missoes.filter((m) => m.status === "entrada").sort(porCriacao);
  const deHoje = missoes.filter((m) => m.data_planejada === hoje && m.status !== "arquivada" && m.status !== "entrada");
  const abertas = missoes.filter((m) => m.status === "aberta");
  const fila = projetos.filter((p) => p.status === "fila").sort(porCriacao);
  const arquivadas = missoes.filter((m) => m.status === "arquivada");
  const [busca, setBusca] = useState("");
  const ver = (params.get("ver") as Ver) || (entrada.length ? "entrada" : "hoje");
  const mudar = (v: Ver) => setParams({ ver: v }, { replace: true });
  // a aba escolhida fica à vista na faixa (só rolagem horizontal, a página não pula)
  const faixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = faixa.current, b = f?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!f || !b) return;
    if (b.offsetLeft < f.scrollLeft || b.offsetLeft + b.offsetWidth > f.scrollLeft + f.clientWidth) f.scrollLeft = b.offsetLeft - 16;
  }, [ver]);

  const chips: Array<[Ver, string]> = [
    ["entrada", `Caixa de entrada · ${entrada.length}`],
    ["hoje", `Top 3 e hoje · ${deHoje.length}`],
    ["abertas", `Abertas · ${abertas.length}`],
    ["feitas", "Feitas"],
    ["arquivadas", `Arquivadas · ${arquivadas.length}`],
    ["projetos", "Projetos"],
    ["fila", `Fila de ideias · ${fila.length}`],
  ];
  return (
    <main className="conteudo estreito t-aberta t-missoes" aria-labelledby="titulo-missoes">
      <Topo />
      <div className="saudacao">
        <h1 id="titulo-missoes">Missões</h1>
        <span className="linha">{dataCurta(hoje)} · {entrada.length === 0 ? "caixa de entrada vazia" : `${entrada.length} na caixa de entrada`}</span>
      </div>
      <CartaoAnotar />
      <div className="busca-missao">
        <label className="rotulo" htmlFor="buscar-missao" style={{ margin: 0 }}>Buscar missão</label>
        <input id="buscar-missao" type="search" className="campo" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pelo título" autoComplete="off" />
      </div>
      {busca.trim() ? <div className="t-conteudo"><Resultados jogo={jogo} busca={busca} /></div> : <>
        <div className="chips" role="group" aria-label="Filtrar missões" ref={faixa}>
          {chips.map(([v, nome]) => (
            <button key={v} type="button" className={`pilula${ver === v ? " ativa" : ""}`} aria-pressed={ver === v} onClick={() => mudar(v)}
>{nome}</button>
          ))}
        </div>
        <div className="t-conteudo">
        {ver === "entrada" && <Triagem jogo={jogo} itens={entrada} />}
        {ver === "hoje" && <ListaHoje jogo={jogo} itens={deHoje} />}
        {ver === "abertas" && <ListaAbertas jogo={jogo} itens={abertas} />}
        {ver === "feitas" && <ListaFeitas jogo={jogo} />}
        {ver === "arquivadas" && <ListaArquivadas itens={arquivadas} />}
        {ver === "projetos" && <ListaProjetos jogo={jogo} />}
        {ver === "fila" && <FilaDeIdeias jogo={jogo} />}
        </div>
      </>}
    </main>
  );
}

function CartaoAnotar() {
  const { sync } = useSessao();
  const [t, setT] = useState("");
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!sync || !t.trim()) return;
    await anotar(sync, t);
    setT("");
  };
  return (
    <form className="cartao t-anotar" onSubmit={enviar} style={{ gap: 10 }}>
      <label className="rotulo" htmlFor="anotar-missoes" style={{ margin: 0 }}>Anotar rápido</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input id="anotar-missoes" className="campo" value={t} onChange={(e) => setT(e.target.value)} placeholder="O que precisa ser feito?"
          autoComplete="off" enterKeyHint="send" maxLength={300} />
        <button type="submit" className="botao botao-principal" disabled={!t.trim()}>Anotar</button>
      </div>
      <span className="legenda">Vai para a caixa de entrada.</span>
    </form>
  );
}

// ---------- Triagem ----------
export function Triagem({ jogo, itens }: { jogo: Jogo; itens: M[] }) {
  const { sync } = useSessao();
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const atual = itens.find((m) => m.id === escolhido) ?? itens[0];
  const [area, setArea] = useState<Area | null>(null);
  const [sub, setSub] = useState<"dia" | "projeto" | null>(null);
  const [dia, setDia] = useState(jogo.hoje);
  const ativos = jogo.projetos.filter((p) => p.status === "ativo");
  const top3Cheio = jogo.missoes.filter((m) => m.data_planejada === jogo.hoje && m.posicao_top3 && m.status !== "arquivada").length >= 3;

  if (!atual) {
    return (
      <section className="cartao vazio" aria-label="Triagem">
        <IconeBrilho nome="alvo" tamanho={34} />
        <h2>Caixa de entrada vazia</h2>
        <span className="apoio">O que você anotar aparece aqui para escolher a área e o destino.</span>
      </section>
    );
  }
  const areaAtual = area ?? atual.area ?? null;
  const ir = async (destino: Destino) => {
    if (!sync) return;
    if (destino.tipo !== "apagar" && destino.tipo !== "fila" && !areaAtual && destino.tipo !== "projeto") return;
    await triar(sync, jogo.missoes, jogo.projetos, atual, areaAtual, destino);
    setArea(null); setSub(null); setEscolhido(null); setDia(jogo.hoje);
  };
  const resto = itens.filter((m) => m.id !== atual.id);
  return (
    <>
      <section className="cartao t-triagem" aria-labelledby="t-triagem">
        <div className="cartao-cab">
          <span className="legenda">{atual.origem === "atalho" ? "Pelo Atalho" : "Anotado aqui"}{atual.criado_em ? ` · ${hora(atual.criado_em)}` : ""}</span>
          <span className="pilula">{itens.indexOf(atual) + 1} de {itens.length}</span>
        </div>
        <h2 id="t-triagem" className="top-titulo" style={{ overflowWrap: "anywhere" }}>{atual.titulo}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="rotulo" id="rot-area">Área</span>
          <div className="chips-quebra" role="radiogroup" aria-labelledby="rot-area">
            {AREAS.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={areaAtual === a} className={`pilula${areaAtual === a ? " ativa" : ""}`} onClick={() => setArea(a)}>{NOME_AREA[a]}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="rotulo" id="rot-destino">Para onde vai</span>
          <div className="chips-quebra" role="group" aria-labelledby="rot-destino">
            <button type="button" className="pilula" disabled={!areaAtual || top3Cheio} onClick={() => ir({ tipo: "top3", dia: jogo.hoje })}>Top 3 de hoje</button>
            <button type="button" className={`pilula${sub === "dia" ? " ativa" : ""}`} aria-pressed={sub === "dia"} disabled={!areaAtual} onClick={() => setSub(sub === "dia" ? null : "dia")}>Outro dia</button>
            <button type="button" className={`pilula${sub === "projeto" ? " ativa" : ""}`} aria-pressed={sub === "projeto"} disabled={ativos.length === 0} onClick={() => setSub(sub === "projeto" ? null : "projeto")}>Projeto</button>
            <button type="button" className="pilula" onClick={() => ir({ tipo: "fila" })}>Fila de ideias</button>
          </div>
          {top3Cheio && <span className="legenda">O Top 3 de hoje já está completo. Escolha outro dia ou troque em Top 3 e hoje.</span>}
        </div>
        {sub === "dia" && (
          <div className="botoes" style={{ alignItems: "flex-end" }}>
            <div className="crescer">
              <label className="rotulo" htmlFor="tri-dia">Dia</label>
              <input id="tri-dia" type="date" className="campo" value={dia} min={jogo.hoje} onChange={(e) => setDia(e.target.value)} />
            </div>
            <button type="button" className="botao" disabled={!dia} onClick={() => ir({ tipo: "dia", dia })}>Guardar</button>
          </div>
        )}
        {sub === "projeto" && (
          <div className="chips-quebra">
            {ativos.map((p) => (
              <button key={p.id} type="button" className="pilula" onClick={() => ir({ tipo: "projeto", projetoId: p.id })}>{p.nome}</button>
            ))}
          </div>
        )}
        <div className="cartao-cab">
          <button type="button" className="botao" onClick={() => ir({ tipo: "apagar" })}>Apagar</button>
          <span className="legenda">{areaAtual ? "Agora o destino" : "Toque na área e no destino"}</span>
        </div>
      </section>
      {resto.length > 0 && (
        <div className="cartao lista t-resto" style={{ gap: 0, paddingTop: 6, paddingBottom: 6 }}>
          {resto.map((m) => (
            <div key={m.id} className="item-missao">
              <button type="button" className="abrir" onClick={() => { setEscolhido(m.id); setArea(null); setSub(null); }}>
                <span>{m.titulo}</span>
                <span className="sub">{m.origem === "atalho" ? "pelo Atalho" : "anotado aqui"} · triar agora</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Listas ----------
function LinhaMissao({ m, sub, travada }: { m: M; sub: string; travada?: boolean }) {
  const { sync } = useSessao();
  // feita fora do prazo de correção: o check fica, mas não desfaz
  return (
    <div className={`item-missao${m.status === "feita" ? " feita" : ""}`}>
      <button type="button" className="marcar" aria-pressed={m.status === "feita"} disabled={travada}
        aria-label={travada ? `${m.titulo}, feita. Dá para desfazer só hoje e ontem.` : `${m.status === "feita" ? "Desfazer" : "Concluir"} ${m.titulo}`}
        onClick={() => sync && !travada && concluirMissao(sync, m.id, m.status !== "feita")}>
        <span><Check /></span>
      </button>
      <Link to={`/missoes/${m.id}`} className="abrir" style={{ textDecoration: "none" }}>
        <span style={m.status === "feita" ? { textDecoration: "line-through", color: "var(--tx2)" } : undefined}>{m.titulo}</span>
        <span className="sub">{sub}</span>
      </Link>
    </div>
  );
}

function ListaHoje({ jogo, itens }: { jogo: Jogo; itens: M[] }) {
  const ordem = [...itens].sort((a, b) => (a.posicao_top3 ?? 9) - (b.posicao_top3 ?? 9) || porCriacao(a, b));
  const proj = (id?: string | null) => jogo.projetos.find((p) => p.id === id)?.nome;
  return (
    <section className="cartao" aria-labelledby="t-hoje">
      <div className="cartao-cab"><h2 id="t-hoje">Top 3 e hoje</h2><span className="pilula">{dataCurta(jogo.hoje)}</span></div>
      <Explica termo="top3" />
      {ordem.length === 0 ? (
        <div className="vazio"><span>Escolha o Top 3 de hoje</span><span className="legenda">Abra uma missão e toque em "Colocar no Top 3", ou trie a caixa de entrada.</span></div>
      ) : (
        <div className="lista">
          {ordem.map((m) => (
            <LinhaMissao key={m.id} m={m} travada={travaDaMissao(m, jogo.hoje, jogo.baus).travada} sub={[m.posicao_top3 === 1 ? "Missão principal" : m.posicao_top3 ? `Top 3 · ${m.posicao_top3}` : "hoje", m.area ? NOME_AREA[m.area] : "sem área", proj(m.projeto_id)].filter(Boolean).join(" · ")} />
          ))}
        </div>
      )}
    </section>
  );
}

function ListaAbertas({ jogo, itens }: { jogo: Jogo; itens: M[] }) {
  const ordem = [...itens].sort((a, b) => (a.data_planejada ?? "9999").localeCompare(b.data_planejada ?? "9999") || porCriacao(a, b));
  const proj = (id?: string | null) => jogo.projetos.find((p) => p.id === id)?.nome;
  return (
    <section className="cartao" aria-labelledby="t-abertas">
      <div className="cartao-cab"><h2 id="t-abertas">Abertas</h2><span className="pilula">{itens.length}</span></div>
      {ordem.length === 0 ? (
        <div className="vazio"><span>Nenhuma missão aberta</span></div>
      ) : (
        <div className="lista">
          {ordem.map((m) => (
            <LinhaMissao key={m.id} m={m} travada={travaDaMissao(m, jogo.hoje, jogo.baus).travada} sub={[m.data_planejada ? (m.data_planejada < jogo.hoje ? `desde ${diaMes(m.data_planejada)}` : m.data_planejada === jogo.hoje ? "hoje" : dataCurta(m.data_planejada)) : "sem data",
              m.area ? NOME_AREA[m.area] : null, proj(m.projeto_id)].filter(Boolean).join(" · ")} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Sem acento e em minúsculas, para a busca achar "reuniao" em "Reunião". */
export const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Busca pelo título, no aparelho (sem servidor), em todas as missões. */
export function buscarMissoes<T extends { titulo: string }>(missoes: T[], busca: string) {
  const q = normalizar(busca);
  return q ? missoes.filter((m) => normalizar(m.titulo).includes(q)) : [];
}

const NOME_STATUS: Record<M["status"], string> = { entrada: "caixa de entrada", aberta: "aberta", feita: "feita", arquivada: "arquivada" };

function Resultados({ jogo, busca }: { jogo: Jogo; busca: string }) {
  const achadas = buscarMissoes(jogo.missoes, busca).sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? ""));
  return (
    <section className="cartao" aria-labelledby="t-busca">
      <div className="cartao-cab"><h2 id="t-busca">Resultados</h2><span className="pilula" role="status">{achadas.length}</span></div>
      {achadas.length === 0 ? <div className="vazio"><span>Nenhuma missão com "{busca.trim()}" no título</span></div> : (
        <div className="lista">
          {achadas.map((m) => (
            <LinhaMissao key={m.id} m={m} travada={m.status === "arquivada" || m.status === "entrada" || travaDaMissao(m, jogo.hoje, jogo.baus).travada}
              sub={[NOME_STATUS[m.status], m.feita_em ? dataCurta(diaLocal(m.feita_em)) : m.data_planejada ? dataCurta(m.data_planejada) : null, m.area ? NOME_AREA[m.area] : null].filter(Boolean).join(" · ")} />
          ))}
        </div>
      )}
    </section>
  );
}

const DIAS_POR_PAGINA = 30;

/** Feitas: as dos últimos 30 dias, das mais recentes para as mais antigas; "Ver mais" soma 30 dias. */
export function feitasRecentes<T extends { status: string; feita_em?: string | null }>(missoes: T[], hoje: string, dias: number) {
  const desde = somarDias(hoje, -(dias - 1));
  const todas = missoes.filter((m) => m.status === "feita" && m.feita_em).sort((a, b) => b.feita_em!.localeCompare(a.feita_em!));
  return { lista: todas.filter((m) => diaLocal(m.feita_em!) >= desde), temMais: todas.some((m) => diaLocal(m.feita_em!) < desde) };
}

function ListaFeitas({ jogo }: { jogo: Jogo }) {
  const [dias, setDias] = useState(DIAS_POR_PAGINA);
  const { lista, temMais } = feitasRecentes(jogo.missoes, jogo.hoje, dias);
  const proj = (id?: string | null) => jogo.projetos.find((p) => p.id === id)?.nome;
  return (
    <section className="cartao" aria-labelledby="t-feitas">
      <div className="cartao-cab"><h2 id="t-feitas">Feitas</h2><span className="pilula">últimos {dias} dias</span></div>
      {lista.length === 0 ? <div className="vazio"><span>Nenhuma missão feita nos últimos {dias} dias</span></div> : (
        <div className="lista">
          {lista.map((m) => (
            <LinhaMissao key={m.id} m={m} travada={travaDaMissao(m, jogo.hoje, jogo.baus).travada}
              sub={[dataCurta(diaLocal(m.feita_em!)), m.posicao_top3 === 1 && m.data_planejada === diaLocal(m.feita_em!) ? "principal" : null, m.area ? NOME_AREA[m.area] : "sem área", proj(m.projeto_id)].filter(Boolean).join(" · ")} />
          ))}
        </div>
      )}
      {temMais && <button type="button" className="botao" onClick={() => setDias(dias + DIAS_POR_PAGINA)}>Ver mais</button>}
    </section>
  );
}

function ListaArquivadas({ itens }: { itens: M[] }) {
  const { sync } = useSessao();
  const ordem = [...itens].sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? ""));
  return (
    <section className="cartao" aria-labelledby="t-arq">
      <div className="cartao-cab"><h2 id="t-arq">Arquivadas</h2><span className="pilula">{itens.length}</span></div>
      {ordem.length === 0 ? <div className="vazio"><span>Nenhuma missão arquivada</span><span className="legenda">Arquive pela tela da missão. Ela sai das listas e volta com Restaurar.</span></div> : (
        <div className="lista">
          {ordem.map((m) => (
            <div key={m.id} className="item-missao">
              <Link to={`/missoes/${m.id}`} className="abrir" style={{ textDecoration: "none" }}>
                <span>{m.titulo}</span>
                <span className="sub">{[m.area ? NOME_AREA[m.area] : "sem área", m.atualizado_em ? `arquivada em ${diaMes(diaLocal(m.atualizado_em))}` : null].filter(Boolean).join(" · ")}</span>
              </Link>
              <button type="button" className="pilula" aria-label={`Restaurar ${m.titulo}`}
                onClick={() => sync && restaurarMissao(sync, m.id)}>Restaurar</button>
            </div>
          ))}
        </div>
      )}
      <span className="legenda">Restaurar devolve a missão para Abertas, fora do Top 3.</span>
    </section>
  );
}

export function ListaProjetos({ jogo }: { jogo: Jogo }) {
  const ativos = jogo.projetos.filter((p) => p.status === "ativo");
  const outros = jogo.projetos.filter((p) => p.status === "concluido" || p.status === "arquivado")
    .sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? ""));
  const vagas = vagasLivres(jogo.projetos);
  return (
    <>
      <section className="cartao" aria-labelledby="t-projs">
        <div className="cartao-cab">
          <div><IconeBrilho nome="bandeira" tamanho={28} /><h2 id="t-projs">Projetos</h2></div>
          <span className="pilula">{ativos.length} de 3 vagas</span>
        </div>
        {ativos.map((p) => {
          const fases = jogo.fases.filter((f) => f.projeto_id === p.id);
          const feitas = fases.filter((f) => f.concluida_em).length;
          return (
            <Link key={p.id} to={`/projetos/${p.id}`} className="projeto-linha">
              <Anel valor={feitas} total={fases.length} />
              <div><span className="nome">{p.nome}</span>
                <span className="legenda">{p.area ? NOME_AREA[p.area] : ""} · fase {Math.min(fases.length, feitas + 1)} de {fases.length}{p.data_fim ? ` · até ${diaMes(p.data_fim)}` : ""}</span></div>
            </Link>
          );
        })}
        {vagas > 0 ? (
          Array.from({ length: vagas }, (_, i) => <Link key={i} to="/largada" className="botao tracejado">Vaga livre · iniciar largada</Link>)
        ) : (
          <div className="explica" style={{ borderStyle: "solid" }}>
            <span>As 3 vagas estão ocupadas. Conclua ou arquive um projeto para abrir a vaga. Enquanto isso, a ideia espera na fila.</span>
            <Link to="/missoes?ver=fila" className="link">Fila</Link>
          </div>
        )}
      </section>
      {outros.length > 0 && (
        <section className="cartao" aria-labelledby="t-outros">
          <h2 id="t-outros">Concluídos e arquivados</h2>
          <div className="lista">
            {outros.map((p) => (
              <Link key={p.id} to={`/projetos/${p.id}`} className="item-missao" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="abrir"><span>{p.nome}</span><span className="sub">{p.status === "concluido" ? `concluído${p.concluido_em ? ` em ${diaMes(p.concluido_em.slice(0, 10))}` : ""}` : "arquivado"}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function FilaDeIdeias({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const fila = jogo.projetos.filter((p) => p.status === "fila").sort(porCriacao);
  const vagas = vagasLivres(jogo.projetos);
  const [titulo, setTitulo] = useState("");
  const [nota, setNota] = useState("");
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!sync || !titulo.trim()) return;
    await sync.gravar("projetos", { id: novoId(), nome: titulo.trim(), objetivo: nota.trim() || null, status: "fila" });
    setTitulo(""); setNota("");
  };
  return (
    <>
      <section className="cartao" aria-labelledby="t-fila">
        <div className="cartao-cab"><h2 id="t-fila">Fila de ideias</h2><span className="pilula">{fila.length}</span></div>
        <span className="apoio">As ideias esperam aqui até abrir uma vaga. Nenhuma vira projeto sem o ritual de largada.</span>
        {fila.length > 0 && (
          <div className="lista">
            {fila.map((p) => (
              <div key={p.id} className="item-missao" style={{ flexWrap: "wrap" }}>
                <Link to={`/projetos/${p.id}`} className="abrir" style={{ textDecoration: "none" }}>
                  <span>{p.nome}</span>
                  {p.objetivo && <span className="sub">{p.objetivo}</span>}
                </Link>
                <button type="button" className="pilula" disabled={vagas === 0} onClick={() => navegar(`/largada?ideia=${p.id}`)}>Promover a projeto</button>
              </div>
            ))}
          </div>
        )}
        {vagas === 0 && fila.length > 0 && <span className="legenda">Sem vaga agora: as 3 vagas de projeto estão ocupadas.</span>}
      </section>
      <form className="cartao" onSubmit={guardar} aria-labelledby="t-nova-ideia">
        <h2 id="t-nova-ideia">Nova ideia</h2>
        <div><label className="rotulo" htmlFor="ideia-titulo">Título</label>
          <input id="ideia-titulo" className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} /></div>
        <div><label className="rotulo" htmlFor="ideia-nota">Nota</label>
          <textarea id="ideia-nota" className="campo campo-area" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500} /></div>
        <button type="submit" className="botao" disabled={!titulo.trim()}>Guardar na fila</button>
      </form>
    </>
  );
}

const hora = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

