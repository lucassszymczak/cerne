// Detalhe da missão e do projeto.
import { useCelebrar } from "../ui/Celebrar";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconLock } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { arquivarProjeto, concluirFase, concluirMissao, concluirProjeto, moverNoTop3, vagasLivres } from "../app/acoes";
import type { Jogo } from "../app/dados";
import { AREAS, diaLocal, podeCorrigir, top3, travaDaMissao } from "../jogo";
import { useConfirmar } from "../ui/Confirmar";
import { Anel, Check } from "../ui/Jogo";
import { NOME_AREA, dataCurta, diaMes } from "../ui/textos";

function Voltar({ para, nome }: { para: string; nome: string }) {
  return (
    <div className="topo" style={{ display: "flex" }}>
      <Link to={para} className="botao" style={{ paddingLeft: 14 }}><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> {nome}</Link>
    </div>
  );
}

/** Valor travado: o texto com cadeado (a frase do porquê fica uma vez, embaixo do grupo). */
export function Travado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="trava">
      <span className="rotulo">{rotulo}</span>
      <span className="trava-valor"><IconLock size={16} stroke={1.8} aria-hidden="true" />{valor}</span>
    </div>
  );
}

/** Campo de texto que grava ao sair (ou com Enter, no de uma linha). */
export function CampoGravado({ id, rotulo, valor, gravar, multilinha, max = 300 }: {
  id: string; rotulo: string; valor: string; gravar: (v: string) => void; multilinha?: boolean; max?: number;
}) {
  const [v, setV] = useState(valor);
  useEffect(() => setV(valor), [valor]);
  const sair = () => v.trim() !== valor.trim() && gravar(v.trim());
  return (
    <div>
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      {multilinha ? (
        <textarea id={id} className="campo campo-area" value={v} maxLength={max} onChange={(e) => setV(e.target.value)} onBlur={sair} />
      ) : (
        <input id={id} className="campo" value={v} maxLength={max} onChange={(e) => setV(e.target.value)} onBlur={sair}
          onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()} />
      )}
    </div>
  );
}

export function DetalheMissao({ jogo }: { jogo: Jogo }) {
  const { id } = useParams();
  const { sync } = useSessao();
  const navegar = useNavigate();
  const confirmar = useConfirmar();
  const m = jogo.missoes.find((x) => x.id === id);
  if (!m || !sync) {
    return <main className="conteudo estreito"><Voltar para="/missoes" nome="Missões" /><div className="cartao vazio">Missão não encontrada.</div></main>;
  }
  const gravar = (dados: Record<string, unknown>) => sync.gravar("missoes", { id: m.id, ...dados, ...(m.status === "entrada" ? { status: "aberta" } : {}) });
  const ativos = jogo.projetos.filter((p) => p.status === "ativo" || p.id === m.projeto_id);
  const fases = jogo.fases.filter((f) => f.projeto_id === m.projeto_id).sort((a, b) => a.ordem - b.ordem);
  const diaTop = m.data_planejada ?? jogo.hoje;
  const ocupantes = top3(jogo.missoes, diaTop);
  const trava = travaDaMissao(m, jogo.hoje, jogo.baus);
  const projeto = jogo.projetos.find((p) => p.id === m.projeto_id);
  const fase = jogo.fases.find((f) => f.id === (m as { fase_id?: string }).fase_id);
  if (trava.travada) {
    return (
      <main className="conteudo estreito" aria-labelledby="t-missao">
        <Voltar para="/missoes" nome="Missões" />
        <section className="cartao">
          <h1 id="t-missao" className="so-leitor">Missão</h1>
          <CampoGravado id="m-titulo" rotulo="Título" valor={m.titulo} gravar={(v) => v && gravar({ titulo: v })} />
          <CampoGravado id="m-notas" rotulo="Notas" valor={m.notas ?? ""} gravar={(v) => gravar({ notas: v || null })} multilinha max={2000} />
          <Travado rotulo="Área" valor={m.area ? NOME_AREA[m.area] : "Sem área"} />
          <Travado rotulo="Data" valor={m.data_planejada ? dataCurta(m.data_planejada) : "Sem data"} />
          <Travado rotulo="Projeto" valor={projeto ? `${projeto.nome}${fase ? ` · ${fase.ordem}. ${fase.titulo}` : ""}` : "Nenhum"} />
          <Travado rotulo="Top 3" valor={m.posicao_top3 ? `${m.posicao_top3}${m.posicao_top3 === 1 ? " · principal" : ""}` : "Fora do Top 3"} />
          <span className="trava-frase">Feita em {dataCurta(trava.feitaNoDia!)}. O título e as notas mudam; o resto fica como foi.</span>
        </section>
      </main>
    );
  }
  return (
    <main className="conteudo estreito" aria-labelledby="t-missao">
      <Voltar para="/missoes" nome="Missões" />
      <section className="cartao">
        <h1 id="t-missao" className="so-leitor">Missão</h1>
        <CampoGravado id="m-titulo" rotulo="Título" valor={m.titulo} gravar={(v) => v && gravar({ titulo: v })} />
        <CampoGravado id="m-notas" rotulo="Notas" valor={m.notas ?? ""} gravar={(v) => gravar({ notas: v || null })} multilinha max={2000} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="rotulo" id="m-area">Área</span>
          <div className="chips-quebra" role="radiogroup" aria-labelledby="m-area">
            {AREAS.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={m.area === a} className={`pilula${m.area === a ? " ativa" : ""}`} onClick={() => gravar({ area: a })}>{NOME_AREA[a]}</button>
            ))}
          </div>
        </div>
        <div className="botoes">
          <div className="crescer">
            <label className="rotulo" htmlFor="m-data">Data</label>
            <input id="m-data" type="date" className="campo" value={m.data_planejada ?? ""}
              onChange={(e) => gravar({ data_planejada: e.target.value || null, posicao_top3: null })} />
          </div>
        </div>
        <div className="botoes">
          <div className="crescer">
            <label className="rotulo" htmlFor="m-proj">Projeto</label>
            <select id="m-proj" className="campo" value={m.projeto_id ?? ""} onChange={(e) => gravar({ projeto_id: e.target.value || null, fase_id: null })}>
              <option value="">Nenhum</option>
              {ativos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          {fases.length > 0 && (
            <div className="crescer">
              <label className="rotulo" htmlFor="m-fase">Fase</label>
              <select id="m-fase" className="campo" value={(m as { fase_id?: string }).fase_id ?? ""} onChange={(e) => gravar({ fase_id: e.target.value || null })}>
                <option value="">Nenhuma</option>
                {fases.map((f) => <option key={f.id} value={f.id}>{f.ordem}. {f.titulo}</option>)}
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="cartao" aria-labelledby="t-colocar">
        <div className="cartao-cab">
          <h2 id="t-colocar">Colocar no Top 3</h2>
          <span className="pilula">{diaTop === jogo.hoje ? "hoje" : dataCurta(diaTop)}</span>
        </div>
        <div className="botoes" role="group" aria-label="Posição no Top 3">
          {[1, 2, 3].map((pos) => {
            const aqui = m.data_planejada === diaTop && m.posicao_top3 === pos;
            const outro = ocupantes[pos - 1];
            return (
              <button key={pos} type="button" className={`pilula crescer${aqui ? " ativa" : ""}`} aria-pressed={aqui}
                onClick={() => moverNoTop3(sync, jogo.missoes, m.id, diaTop, aqui ? null : pos)}>
                {pos}{pos === 1 ? " · principal" : ""}{outro && !aqui ? " · trocar" : ""}
              </button>
            );
          })}
        </div>
        <span className="legenda">Se a posição estiver ocupada, as duas missões trocam de lugar. Tocar de novo tira do Top 3.</span>
      </section>

      <div className="botoes">
        {m.status !== "feita" && <Link to={`/foco?missao=${m.id}&min=90`} className="botao botao-principal crescer">Focar nesta missão</Link>}
        {(m.status !== "feita" || trava.podeReabrir) && (
          <button type="button" className="botao crescer" onClick={() => concluirMissao(sync, m.id, m.status !== "feita")}>
            {m.status === "feita" ? "Reabrir" : "Concluir"}
          </button>
        )}
        {trava.podeApagar && (
          <button type="button" className="botao" onClick={async () => {
            if (!(await confirmar({ titulo: "Apagar esta missão?", texto: "Ela sai das listas. Nada de XP ou ouro muda, porque ela não foi feita.", acao: "Apagar" }))) return;
            await sync.apagar("missoes", m.id);
            navegar("/missoes", { replace: true });
          }}>Apagar</button>
        )}
      </div>
    </main>
  );
}

export function DetalheProjeto({ jogo }: { jogo: Jogo }) {
  const { id } = useParams();
  const { sync } = useSessao();
  const navegar = useNavigate();
  const [concluindo, setConcluindo] = useState(false);
  const celebrar = useCelebrar();
  const confirmar = useConfirmar();
  const [aprendizado, setAprendizado] = useState("");
  const p = jogo.projetos.find((x) => x.id === id);
  if (!p || !sync) {
    return <main className="conteudo estreito"><Voltar para="/missoes?ver=projetos" nome="Projetos" /><div className="cartao vazio">Projeto não encontrado.</div></main>;
  }
  const fases = jogo.fases.filter((f) => f.projeto_id === p.id).sort((a, b) => a.ordem - b.ordem);
  const feitas = fases.filter((f) => f.concluida_em).length;
  const missoes = jogo.missoes.filter((m) => m.projeto_id === p.id && m.status !== "arquivada");
  const ativo = p.status === "ativo";
  const concluir = async (e: FormEvent) => {
    e.preventDefault();
    if (!aprendizado.trim()) return;
    await concluirProjeto(sync, p.id, aprendizado);
    setConcluindo(false);
    celebrar({ titulo: "Projeto concluído", texto: `${p.nome} · +25 XP e +50 ouro.` });
  };
  return (
    <main className="conteudo estreito" aria-labelledby="t-proj">
      <Voltar para={p.status === "fila" ? "/missoes?ver=fila" : "/missoes?ver=projetos"} nome={p.status === "fila" ? "Fila de ideias" : "Projetos"} />
      <section className="cartao">
        <div className="cartao-cab">
          <div>
            {ativo && <Anel valor={feitas} total={fases.length} />}
            <div>
              <h1 id="t-proj" style={{ fontSize: 24, lineHeight: "30px" }}>{p.nome}</h1>
              <span className="legenda">{[p.area ? NOME_AREA[p.area] : null,
                p.status === "fila" ? "na fila de ideias" : p.status === "concluido" ? "concluído" : p.status === "arquivado" ? "arquivado" : `fase ${Math.min(fases.length, feitas + 1)} de ${fases.length}`,
                p.data_fim ? `até ${diaMes(p.data_fim)}` : null].filter(Boolean).join(" · ")}</span>
            </div>
          </div>
        </div>
        {p.objetivo && <div><span className="rotulo">{p.status === "fila" ? "Nota" : "Objetivo"}</span><span>{p.objetivo}</span></div>}
        {p.entrega_minima && <div><span className="rotulo">Entrega mínima</span><span>{p.entrega_minima}</span></div>}
        {p.aprendizado && <div><span className="rotulo">Aprendizado</span><span>{p.aprendizado}</span></div>}
        {p.status === "fila" && (
          vagasLivres(jogo.projetos) > 0
            ? <Link to={`/largada?ideia=${p.id}`} className="botao botao-principal">Promover a projeto</Link>
            : <span className="legenda">Sem vaga agora: as 3 vagas de projeto estão ocupadas.</span>
        )}
      </section>

      {fases.length > 0 && (
        <section className="cartao" aria-labelledby="t-fases">
          <div className="cartao-cab"><h2 id="t-fases">Fases</h2><span className="pilula">{feitas} de {fases.length}</span></div>
          <div className="lista">
            {fases.map((f) => (
              <div key={f.id} className="item-missao">
                <button type="button" className="marcar" aria-pressed={!!f.concluida_em}
                  disabled={!ativo || (!!f.concluida_em && !podeCorrigir(diaLocal(f.concluida_em), jogo.hoje, jogo.baus).pode)}
                  aria-label={`${f.concluida_em ? "Reabrir" : "Concluir fase"} ${f.titulo}`} onClick={() => concluirFase(sync, f.id, !f.concluida_em)}>
                  <span><Check /></span>
                </button>
                <span className="abrir" style={{ cursor: "default" }}>
                  <span style={f.concluida_em ? { textDecoration: "line-through", color: "var(--tx2)" } : undefined}>{f.ordem}. {f.titulo}</span>
                  <span className="sub">{f.concluida_em ? "concluída · +10 XP" : "Concluir fase · +10 XP"}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(ativo || missoes.length > 0) && (
        <section className="cartao" aria-labelledby="t-pm">
          <h2 id="t-pm">Missões do projeto</h2>
          {missoes.length === 0 ? <span className="apoio">Nenhuma missão ainda. Anote e escolha este projeto na triagem.</span> : (
            <div className="lista">
              {missoes.map((m) => (
                <Link key={m.id} to={`/missoes/${m.id}`} className="item-missao" style={{ color: "inherit", textDecoration: "none" }}>
                  <span className="abrir"><span style={m.status === "feita" ? { textDecoration: "line-through", color: "var(--tx2)" } : undefined}>{m.titulo}</span>
                    <span className="sub">{m.status === "feita" ? "feita" : m.data_planejada ? dataCurta(m.data_planejada) : "sem data"}</span></span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {ativo && (concluindo ? (
        <form className="cartao" onSubmit={concluir} aria-labelledby="t-concluir">
          <h2 id="t-concluir">Concluir projeto</h2>
          <div><label className="rotulo" htmlFor="p-aprendizado">O que você aprendeu, em uma linha</label>
            <input id="p-aprendizado" className="campo" value={aprendizado} onChange={(e) => setAprendizado(e.target.value)} maxLength={200} autoFocus /></div>
          <div className="botoes">
            <button type="submit" className="botao botao-principal crescer" disabled={!aprendizado.trim()}>Concluir · +25 XP e +50 ouro</button>
            <button type="button" className="botao" onClick={() => setConcluindo(false)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="botoes">
          <button type="button" className="botao botao-principal crescer" onClick={() => setConcluindo(true)}>Concluir projeto</button>
          <button type="button" className="botao" onClick={async () => {
            if (!(await confirmar({ titulo: "Arquivar este projeto?", texto: "A vaga fica livre. O XP das fases concluídas continua.", acao: "Arquivar" }))) return;
            await arquivarProjeto(sync, p.id);
          }}>Arquivar</button>
        </div>
      ))}
      {p.status === "fila" && (
        <button type="button" className="botao" onClick={async () => {
          if (!(await confirmar({ titulo: "Apagar esta ideia?", texto: "Ela sai da fila de ideias.", acao: "Apagar" }))) return;
          await sync.apagar("projetos", p.id);
          navegar("/missoes?ver=fila", { replace: true });
        }}>Apagar ideia</button>
      )}
    </main>
  );
}
