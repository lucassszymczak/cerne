// Janela 1 · J1b: Mural (cortiça com bilhetes), o bilhete de papel e o Novo bilhete.
// Telas: design/agenda-janela1/04-mural e design/janela1/01-novo-bilhete.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { IconBell, IconPin, IconX } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import { concluirMissao, novoId } from "../app/acoes";
import {
  AREAS, CORES_BILHETE, NOME_COR, bilheteConcluido, bilhetesDoMural, contarFixados, diaLocal, inclinacao, missaoDoBilhete,
  type Area, type CorBilhete, type Dia, type FiltroMural, type Nota, type OrdemMural,
} from "../jogo";
import { useConfirmar } from "../ui/Confirmar";
import { reduzir } from "../ui/Jogo";
import { NOME_AREA } from "../ui/textos";
import { AvisarNoCelular, useAvisoLigadoPorPadrao } from "./AjustesAvisos";
import "./mural.css";

const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "qua, 20 jan". */
export const diaCurto = (dia: Dia) => `${SEM[new Date(dia + "T12:00:00Z").getUTCDay()]}, ${Number(dia.slice(8))} ${MES[Number(dia.slice(5, 7)) - 1]}`;

export const notasDe = (jogo: Jogo) => (jogo.tabelas.notas ?? []) as unknown as Nota[];

// ---------- O bilhete de papel ----------

type MissaoMin = Jogo["missoes"][number];

export function Bilhete({ n, jogo, abrir, colando, preview }: { n: Nota; jogo: Jogo; abrir?: () => void; colando?: boolean; preview?: boolean }) {
  const { sync } = useSessao();
  const missao = n.missao_id ? (jogo.missoes.find((m) => m.id === n.missao_id) as MissaoMin | undefined) : undefined;
  const feita = missao?.status === "feita";
  // o passado não muda: missão feita num dia que já passou não se desmarca daqui
  const travada = feita && !!missao?.feita_em && diaLocal(missao.feita_em) < jogo.hoje;
  const aviso = !!(missao ? (missao as { lembrar_em?: string | null }).lembrar_em : n.lembrar_em) || (preview && n.antecedencia_min != null && !!n.hora);
  const quando = n.data ? `${diaCurto(n.data)}${n.hora ? ` · ${n.hora.slice(0, 5)}` : ""}` : null;
  const titulo = n.titulo.trim() || "O título do bilhete";
  return (
    <article className={`bilhete cor-${n.cor}${colando ? " colando" : ""}${feita ? " feito" : ""}`} style={{ ["--rot" as string]: `${preview ? -1.5 : inclinacao(n.id)}deg` }}
      aria-label={`Bilhete: ${titulo}${quando ? `, ${quando}` : ""}${aviso ? ", com aviso" : ""}${n.fixada ? ", fixado" : ""}`}>
      <span className="alfinete" aria-hidden="true" />
      {(quando || aviso) && (
        <span className="bilhete-quando">
          <span>{quando}</span>
          {aviso && <IconBell size={15} stroke={1.8} aria-label="com aviso" />}
        </span>
      )}
      {abrir ? (
        <button type="button" className="bilhete-titulo" onClick={abrir} aria-haspopup="dialog">{titulo}</button>
      ) : (
        <span className="bilhete-titulo">{titulo}</span>
      )}
      {n.texto && <span className="bilhete-texto">{n.texto}</span>}
      {(n.area || n.missao_id || preview) && (
        <span className="bilhete-pe">
          <span className="bilhete-area">{n.area ? NOME_AREA[n.area] : ""}</span>
          {(missao || (preview && n.missao_id)) && (
            <input type="checkbox" className="bilhete-caixa" checked={feita} disabled={preview || travada || !sync}
              aria-label={`${feita ? "Reabrir" : "Concluir"} ${titulo}`}
              onChange={() => sync && missao && concluirMissao(sync, missao.id, !feita)} />
          )}
        </span>
      )}
    </article>
  );
}

// ---------- Mural ----------

export function Mural({ jogo, novo }: { jogo: Jogo; novo: () => void }) {
  const ligado = useModoJogo();
  const [params, setParams] = useSearchParams();
  const notas = notasDe(jogo);
  const alvo = params.get("nota");
  const notaAlvo = alvo ? notas.find((n) => n.id === alvo) : undefined;
  const [filtro, setFiltro] = useState<FiltroMural>(() =>
    notaAlvo && bilheteConcluido(notaAlvo, jogo.missoes) ? "concluidos" : notaAlvo && !notaAlvo.fixada ? "todos" : "fixados");
  const [area, setArea] = useState<Area | "">("");
  const [ordem, setOrdem] = useState<OrdemMural>("proximos");
  const [aberto, setAberto] = useState<Nota | null>(null);
  const [colando, setColando] = useState<string | null>(alvo);
  const lista = useMemo(() => bilhetesDoMural(notas, jogo.missoes, filtro, area || null, ordem), [notas, jogo.missoes, filtro, area, ordem]);
  const fixados = contarFixados(notas, jogo.missoes);

  // vindo de um aviso ou de "Colar o bilhete": mostra o bilhete e o cola na parede
  useEffect(() => {
    if (!alvo) return;
    const el = document.getElementById(`b-${alvo}`);
    el?.scrollIntoView({ block: "center", behavior: reduzir() ? "auto" : "smooth" });
    setColando(alvo);
    const t = window.setTimeout(() => { setColando(null); setParams({}, { replace: true }); }, 400);
    return () => window.clearTimeout(t);
  }, [alvo]); // eslint-disable-line react-hooks/exhaustive-deps

  const FILTROS: [FiltroMural, string][] = [["fixados", `Fixados · ${fixados}`], ["todos", "Todos"], ["concluidos", "Concluídos"]];
  return (
    <div className="agenda-estreita mural-tela">
      <div className="chips-quebra" role="radiogroup" aria-label="Quais bilhetes">
        {FILTROS.map(([f, nome]) => (
          <button key={f} type="button" role="radio" aria-checked={filtro === f} className={`pilula${filtro === f ? " ativa" : ""}`} onClick={() => setFiltro(f)}>
            {f === "fixados" && <IconPin size={15} stroke={1.9} aria-hidden="true" />}{nome}
          </button>
        ))}
      </div>
      <div className="chips-quebra">
        <label className="pilula mural-escolha">
          <span className="so-leitor">Área</span>
          <select value={area} onChange={(e) => setArea(e.target.value as Area | "")}>
            <option value="">Todas as áreas</option>
            {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
          </select>
        </label>
        <label className="pilula mural-escolha">
          <span className="so-leitor">Ordem</span>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value as OrdemMural)}>
            <option value="proximos">Próximos</option>
            <option value="recentes">Recentes</option>
          </select>
        </label>
      </div>
      <section className="mural" aria-label="Mural de bilhetes">
        <div className="cortica">
          {lista.length === 0 ? (
            <div className="mural-vazio">
              <span>{filtro === "concluidos" ? "Nenhum bilhete concluído ainda." : filtro === "fixados" && notas.some((n) => !n.arquivada) ? "Nenhum bilhete fixado." : "A parede está vazia."}</span>
              {filtro !== "concluidos" && <button type="button" className="botao" onClick={novo}>Novo bilhete</button>}
            </div>
          ) : (
            <ul className="mural-grade">
              {lista.map((n) => (
                <li key={n.id} id={`b-${n.id}`}><Bilhete n={n} jogo={jogo} abrir={() => setAberto(n)} colando={colando === n.id} /></li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <section className="cartao" aria-labelledby="t-bilhete-missao">
        <h2 id="t-bilhete-missao">Bilhete ou missão?</h2>
        <span className="apoio">
          Bilhete é o que você quer ver na parede. O que precisa ser feito vira missão: toque no bilhete e em "Virar missão".
          {ligado ? " Bilhete com caixa de marcar já é missão e conta XP." : " Bilhete com caixa de marcar já é missão."}
        </span>
      </section>
      {aberto && <MenuBilhete jogo={jogo} n={notas.find((x) => x.id === aberto.id) ?? aberto} fechar={() => setAberto(null)} />}
    </div>
  );
}

// ---------- Menu do bilhete ----------

function MenuBilhete({ jogo, n, fechar }: { jogo: Jogo; n: Nota; fechar: () => void }) {
  const { sync } = useSessao();
  const confirmar = useConfirmar();
  const navegar = useNavigate();
  const [editar, setEditar] = useState(false);
  if (!sync) return null;
  if (editar) return <NovoBilhete jogo={jogo} nota={n} fechar={fechar} />;
  const gravar = (d: Partial<Nota>) => sync.gravar("notas", { id: n.id, ...d } as never);
  const virarMissao = async () => {
    const id = novoId();
    await sync.gravar("missoes", missaoDoBilhete(n, jogo.hoje, id) as never);
    await gravar({ missao_id: id });
    fechar();
  };
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="t-menu-bilhete">
        <div className="folha-cab">
          <h2 id="t-menu-bilhete">{n.titulo}</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <div className="menu-bilhete">
          <button type="button" className="botao" onClick={() => setEditar(true)}>Editar</button>
          {n.missao_id && jogo.missoes.some((m) => m.id === n.missao_id)
            ? <button type="button" className="botao" onClick={() => navegar(`/missoes/${n.missao_id}`)}>Abrir a missão</button>
            : <button type="button" className="botao" onClick={() => void virarMissao()}>Virar missão</button>}
          <button type="button" className="botao" onClick={() => { void gravar({ fixada: !n.fixada }); fechar(); }}>{n.fixada ? "Tirar do topo do Mural" : "Fixar no mural"}</button>
          <button type="button" className="botao" onClick={() => { void gravar({ arquivada: true, fixada: false }); fechar(); }}>Arquivar</button>
          <button type="button" className="botao" onClick={async () => {
            const ok = await confirmar({ titulo: "Apagar este bilhete?", texto: n.missao_id ? "O bilhete sai da parede. A missão ligada continua." : "O bilhete sai da parede de vez.", acao: "Apagar" });
            if (ok) { await sync.apagar("notas", n.id); fechar(); }
          }}>Apagar</button>
        </div>
        {!n.missao_id && <span className="legenda">"Virar missão" cria uma missão com o título, a área, o dia e a hora do bilhete.</span>}
      </div>
    </div>,
    document.body,
  );
}

// ---------- Novo bilhete (e editar) ----------

export function NovoBilhete({ jogo, dia, nota, fixar, fechar, aoColar }: {
  jogo: Jogo; dia?: Dia | null; nota?: Nota; fixar?: boolean; fechar: () => void; aoColar?: (id: string) => void;
}) {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const padrao = (jogo.preferencias as { antecedencia_padrao_min?: number }).antecedencia_padrao_min ?? 10;
  const avisarPorPadrao = useAvisoLigadoPorPadrao();
  const [titulo, setTitulo] = useState(nota?.titulo ?? "");
  const [texto, setTexto] = useState(nota?.texto ?? "");
  const [cor, setCor] = useState<CorBilhete>(nota?.cor ?? "amarelo");
  const [area, setArea] = useState<Area | null>(nota?.area ?? null);
  const [data, setData] = useState<string>(nota ? nota.data ?? "" : dia ?? "");
  const [hora, setHora] = useState<string>(nota?.hora?.slice(0, 5) ?? "");
  const [antes, setAntes] = useState<number | null | undefined>(nota ? nota.antecedencia_min ?? null : undefined);
  const [fixada, setFixada] = useState(nota?.fixada ?? fixar ?? true);
  const [tarefa, setTarefa] = useState(!!nota?.missao_id);
  const [enviando, setEnviando] = useState(false);
  const tituloRef = useRef<HTMLInputElement>(null);
  const antecedencia = antes === undefined ? (avisarPorPadrao ? padrao : null) : antes;
  const jaLigada = !!nota?.missao_id && jogo.missoes.some((m) => m.id === nota.missao_id);
  const missaoLigada = jaLigada ? (jogo.missoes.find((m) => m.id === nota!.missao_id) as MissaoMin) : undefined;
  const diaDaTarefa = data || jogo.hoje;
  useEffect(() => { tituloRef.current?.focus(); }, []);

  const colar = async () => {
    if (!sync || !titulo.trim() || enviando) return;
    setEnviando(true);
    const id = nota?.id ?? novoId();
    const base = {
      titulo: titulo.trim().slice(0, 120), texto: texto.trim() ? texto.trim().slice(0, 1000) : null, cor, area,
      data: data || null, hora: data && hora ? hora : null, antecedencia_min: data && hora ? antecedencia : null, fixada,
    };
    let missao_id = nota?.missao_id ?? null;
    if (tarefa && !jaLigada) {
      missao_id = novoId();
      await sync.gravar("missoes", missaoDoBilhete({ ...base, hora: hora || null, antecedencia_min: hora ? antecedencia : null }, jogo.hoje, missao_id) as never);
    } else if (jaLigada && missaoLigada && missaoLigada.status !== "feita") {
      // a missão ligada acompanha o bilhete enquanto não foi feita
      const m = missaoDoBilhete({ ...base, hora: hora || null, antecedencia_min: hora ? antecedencia : null }, jogo.hoje, missaoLigada.id);
      await sync.gravar("missoes", { id: m.id, titulo: m.titulo, area: m.area, data_planejada: m.data_planejada, hora: m.hora, antecedencia_min: m.antecedencia_min } as never);
    }
    await sync.gravar("notas", { id, ...base, missao_id, ...(nota ? {} : { arquivada: false }) } as never);
    fechar();
    aoColar?.(id);
  };

  const previa: Nota = { id: "previa", titulo, texto, cor, area, data: data || null, hora: data && hora ? hora : null, antecedencia_min: antecedencia, fixada, missao_id: tarefa ? "x" : null, arquivada: false };
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="folha novo-bilhete" role="dialog" aria-modal="true" aria-labelledby="t-novo-bilhete" onSubmit={(e) => { e.preventDefault(); void colar(); }}>
        <div className="folha-cab">
          <div>
            <h2 id="t-novo-bilhete">{nota ? "Editar bilhete" : "Novo bilhete"}</h2>
            <span className="apoio">O que você quer ver na parede.</span>
          </div>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <div className="previa-bilhete" aria-hidden="true">
          <div className="previa-papel"><Bilhete n={previa} jogo={jogo} preview /></div>
          <span className="legenda">A prévia muda enquanto você escreve.</span>
        </div>
        <div><label className="rotulo" htmlFor="nb-titulo">Título</label>
          <input id="nb-titulo" ref={tituloRef} className="campo" value={titulo} maxLength={120} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="nb-texto">Nota (opcional)</label>
          <textarea id="nb-texto" className="campo" rows={2} value={texto} maxLength={1000} onChange={(e) => setTexto(e.target.value)} /></div>
        <div className="nb-grupo">
          <span className="rotulo" id="nb-cor">Cor</span>
          <div className="nb-cores" role="radiogroup" aria-labelledby="nb-cor">
            {CORES_BILHETE.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cor === c} className={`nb-cor${cor === c ? " ativa" : ""}`} onClick={() => setCor(c)}>
                <span className={`nb-bola cor-${c}`} aria-hidden="true" />{NOME_COR[c]}
              </button>
            ))}
          </div>
        </div>
        <div className="nb-grupo">
          <span className="rotulo" id="nb-area">Área (opcional)</span>
          <div className="chips-quebra" role="radiogroup" aria-labelledby="nb-area">
            {AREAS.map((a) => (
              <button key={a} type="button" role="radio" aria-checked={area === a} className={`pilula${area === a ? " ativa" : ""}`} onClick={() => setArea(area === a ? null : a)}>{NOME_AREA[a]}</button>
            ))}
          </div>
        </div>
        <div className="dois">
          <div><label className="rotulo" htmlFor="nb-dia">Dia (opcional)</label>
            <input id="nb-dia" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div><label className="rotulo" htmlFor="nb-hora">Hora (opcional)</label>
            <input id="nb-hora" type="time" className="campo" value={hora} disabled={!data} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
        <span className="legenda">Sem dia, o bilhete fica só no mural. Com dia, aparece também no Mês e na Folha do dia.</span>
        <div className="cartao nb-opcoes">
          {data && hora && <AvisarNoCelular antecedencia={antecedencia} padrao={padrao} mudar={setAntes} hora={hora} />}
          <div className="linha-interruptor">
            <span className="av-fixo-nome"><span id="nb-fixar">Fixar no mural</span><span className="legenda">fica no topo do Mural</span></span>
            <button type="button" role="switch" aria-checked={fixada} aria-labelledby="nb-fixar" className="interruptor" onClick={() => setFixada(!fixada)}><span /></button>
          </div>
          {jaLigada ? (
            <div className="linha-interruptor">
              <span className="av-fixo-nome"><span>É uma tarefa</span><span className="legenda">ligado a uma missão, com caixa de marcar</span></span>
              <Link className="pilula" to={`/missoes/${nota!.missao_id}`} onClick={fechar}>Abrir a missão</Link>
            </div>
          ) : (
            <div className="linha-interruptor">
              <span className="av-fixo-nome">
                <span id="nb-tarefa">É uma tarefa</span>
                <span className="legenda">{`vira missão de ${diaDaTarefa === jogo.hoje ? "hoje" : diaCurto(diaDaTarefa)}, com caixa de marcar${ligado ? " e +3 XP" : ""}`}</span>
              </span>
              <button type="button" role="switch" aria-checked={tarefa} aria-labelledby="nb-tarefa" className="interruptor" onClick={() => setTarefa(!tarefa)}><span /></button>
            </div>
          )}
        </div>
        <div className="botoes">
          <button type="button" className="botao" onClick={fechar}>Cancelar</button>
          <button type="submit" className="botao botao-principal crescer" disabled={!titulo.trim() || !sync || enviando}>{nota ? "Salvar o bilhete" : "Colar o bilhete"}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
