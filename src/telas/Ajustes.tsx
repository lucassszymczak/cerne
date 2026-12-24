// Ajustes (Etapa 7b; grupos do planner e modo jogo na Etapa 8): uma lista de grupos; cada linha abre uma subtela. No computador,
// a lista fica à esquerda e a subtela à direita.
import { useEffect, useRef, useState, type ComponentType, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  IconArrowDown, IconArrowUp, IconBook, IconBuildingStore, IconCalendarEvent, IconCards, IconChecklist, IconChevronRight, IconCopy,
  IconDatabase, IconDeviceMobile, IconFolder, IconHistory, IconHourglass, IconLock, IconNotebook, IconPalette, IconPlus, IconRepeat,
  IconTree, IconTypography, IconUserCircle, IconX, IconUser, IconLayoutGrid, IconNumbers, IconFlag, IconDeviceGamepad2, type IconProps,
} from "@tabler/icons-react";
import { CampoGravado } from "./Detalhes";
import { AjustesArvore, AjustesCoringas, ComoOJogoConta, CorrigirDia } from "./Corrigir";
import { ConteudoAparencia, useApoioAparencia } from "./Aparencia";
import { CtxLargo, Subtela, useLargo } from "../ui/Subtela";
import { useAparencia } from "../app/tema";
import { FRASE_JOGO_DESLIGADO, escolherModoJogo, useModoJogo } from "../app/modoJogo";
import { TEMAS } from "../floresta/cena";
import { especiePorSlug } from "../floresta/especies";
import { Travado } from "./Detalhes";
import type { Jogo, RotinaApp } from "../app/dados";
import { sair, useEstadoSync, useSessao } from "../app/sessao";
import { apagarRotina, gravarRotina, novoId, rotinaTemRegistros } from "../app/acoes";
import { useConfirmar } from "../ui/Confirmar";
import { ENDERECO_CAPTURA, gerarToken, listarTokens, revogarToken, type TokenInfo } from "../app/captura";
import { exportar, importar, lerBackup, nomeDoArquivo } from "../app/backup";
import { Interruptor } from "../ui/Foco";
import {
  AREAS, CORINGAS_POR_MES, FRASES_TRAVA, OURO_DO_MARCO, RODADAS_MAXIMAS, RODADAS_MINIMAS, estacaoDaRodada, fimDaTemporada, levesPadrao, mudouOQueConta, podeMudarFim, podeMudarInicio,
  coringasDisponiveis, mesDe, podeCorrigir, proporcional, rodadasDaTemporada, rodadasPremioCompleto, sabadoDaRodada, semanaJaComecou,
  semanasLevesPermitidas, somarDias, type Area,
} from "../jogo";
import { NOME_AREA, dataCurta, nomeDoMes, numero, plural } from "../ui/textos";
import { AjustesDaEscrita } from "./Escrever";
import { efeitosDe, META_PADRAO } from "../ui/maquina";
import "../ui/maquina.css";
import "./temporada.css";

const VERSAO = "1.0 · MVP";

const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

interface Linha { para: string; titulo: string; resumo: string; icone: ComponentType<IconProps> }

/** Resumo da captura: pergunta ao servidor; sem internet, diz só o que é. */
function useResumoCaptura() {
  const [resumo, setResumo] = useState("anotar do iPhone");
  useEffect(() => {
    let vivo = true;
    Promise.race([listarTokens(), new Promise<never>((_, nao) => setTimeout(() => nao(new Error("demorou")), 8000))])
      .then((t) => vivo && setResumo(t.some((x) => !x.revogado_em) ? "ligada" : "sem token"), () => undefined);
    return () => { vivo = false; };
  }, []);
  return resumo;
}

/** Os grupos de Ajustes, com os resumos calculados (nunca fixos). */
function useGrupos(jogo: Jogo): Array<{ nome: string; linhas: Linha[] }> {
  const { sessao } = useSessao();
  const { tema } = useAparencia();
  const captura = useResumoCaptura();
  const t = jogo.temporada;
  const hoje = jogo.hoje;
  const ontem = somarDias(hoje, -1);
  const todas = jogo.tabelas.rotinas as unknown as RotinaApp[];
  const contam = todas.filter((r) => r.ativa && r.conta_para_o_dia).length;
  const premio = jogo.marcos.find((m) => m.semana === 12)?.recompensa;
  const usados = CORINGAS_POR_MES - coringasDisponiveis(jogo.registros.coringas, mesDe(hoje));
  const atual = jogo.arvores.find((a) => a.atual);
  const m = jogo.missoes;
  const p = jogo.projetos;
  const paginas = jogo.paginas.filter((x) => x.palavras > 0 || x.texto.trim()).length;
  const luz = TEMAS.find((x) => x.tema === tema)!;
  const prefs = jogo.preferencias;
  const ligado = useModoJogo();
  const nCartoes = todas.filter((r) => r.ativa).length + 1; // + Foco
  const planner: Linha[] = [
    { para: "nome", titulo: "Seu nome", icone: IconUser, resumo: prefs.nome ?? "Lucas" },
    { para: "cartoes", titulo: "Cartões do seu dia", icone: IconLayoutGrid, resumo: `${nCartoes} cartões no Hoje` },
    { para: "numeros", titulo: "Números do Hoje", icone: IconNumbers, resumo: "feitos hoje e dia do ano" },
    { para: "/metas", titulo: "Metas do ano", icone: IconFlag, resumo: `metas de ${hoje.slice(0, 4)}` },
  ];
  if (podeCorrigir(ontem, hoje, jogo.baus).pode)
    planner.push({ para: `corrigir/${ontem}`, titulo: "Corrigir ontem", icone: IconHistory, resumo: dataCurta(ontem) });
  const jogoLinhas: Linha[] = !ligado ? [] : [
    { para: "temporada", titulo: "Temporada e prêmios", icone: IconCalendarEvent,
      resumo: [`T${t.numero}`, `${ddmm(t.inicio)} a ${ddmm(t.fim)}`, premio].filter(Boolean).join(" · ") },
    { para: "rotinas", titulo: "Rotina mínima e combos", icone: IconRepeat,
      resumo: `${contam} ${contam === 1 ? "conta" : "contam"} para o dia · ${plural(jogo.combos.length, "combo", "combos")}` },
    { para: "coringas", titulo: "Coringas", icone: IconCards, resumo: `${usados} de ${CORINGAS_POR_MES} usados em ${nomeDoMes(hoje)}` },
  ];
  if (ligado && atual) jogoLinhas.push({ para: "arvore", titulo: "Árvore da rodada", icone: IconTree, resumo: especiePorSlug(atual.especie).nome });
  if (ligado) jogoLinhas.push(
    { para: "/loja?editar=1", titulo: "Loja", icone: IconBuildingStore, resumo: plural(jogo.lojaItens.filter((i) => i.ativo).length, "recompensa", "recompensas") },
    { para: "regras", titulo: "Como o jogo conta", icone: IconBook, resumo: "XP, ouro, rodadas e floresta" },
  );
  return [
    { nome: "Planner", linhas: planner },
    { nome: "Jogo", linhas: jogoLinhas },
    {
      nome: "Seu conteúdo", linhas: [
        { para: "/missoes", titulo: "Missões", icone: IconChecklist,
          resumo: `${m.filter((x) => x.status === "entrada").length} na caixa · ${m.filter((x) => x.status === "aberta").length} abertas · ${m.filter((x) => x.status === "feita").length} feitas` },
        { para: "/missoes?ver=projetos", titulo: "Projetos", icone: IconFolder,
          resumo: `${plural(p.filter((x) => x.status === "ativo").length, "ativo", "ativos")} · ${p.filter((x) => x.status === "fila").length} na fila` },
        { para: "/escrever", titulo: "Páginas do diário", icone: IconNotebook, resumo: plural(paginas, "página", "páginas") },
      ],
    },
    {
      nome: "Aparelho", linhas: [
        { para: "aparencia", titulo: "Aparência", icone: IconPalette, resumo: `${luz.nomeTema} · ${luz.nomeLuz}` },
        { para: "foco", titulo: "Foco e som", icone: IconHourglass,
          resumo: `bloco de ${prefs.duracao_foco ?? 90} min · som ${(prefs.som_fim_foco ?? true) ? "ligado" : "desligado"}` },
        { para: "escrever", titulo: "Escrever", icone: IconTypography, resumo: `meta de ${numero(prefs.meta_palavras ?? META_PADRAO)} palavras` },
        { para: "captura", titulo: "Captura pelo Atalho", icone: IconDeviceMobile, resumo: captura },
        { para: "dados", titulo: "Dados", icone: IconDatabase, resumo: "baixar e importar backup" },
        { para: "conta", titulo: "Conta e sobre", icone: IconUserCircle, resumo: [sessao?.user.email, `Cerne ${VERSAO}`].filter(Boolean).join(" · ") },
      ],
    },
  ];
}

function Lista({ jogo, largo }: { jogo: Jogo; largo: boolean }) {
  const grupos = useGrupos(jogo);
  const { pathname } = useLocation();
  const ligado = useModoJogo();
  const sub = pathname.replace(/^\/ajustes\/?/, "") || (largo ? (ligado ? "temporada" : "nome") : "");
  return (
    <div className="ajustes-lista">
      <div>
        <h1 id="t-ajustes">Ajustes</h1>
        <span className="apoio">Tudo o que você muda aqui chega ao outro aparelho.</span>
      </div>
      {grupos.map((g) => (
        <section key={g.nome} className="ajustes-grupo" aria-labelledby={`g-${g.nome}`}>
          <h2 id={`g-${g.nome}`}>{g.nome}</h2>
          <nav className="cartao" aria-labelledby={`g-${g.nome}`}>
            {g.nome === "Jogo" && <LinhaModoJogo />}
            {g.linhas.map((l) => {
              const destino = l.para.startsWith("/") ? l.para : `/ajustes/${l.para}`;
              const atual = !l.para.startsWith("/") && (sub === l.para || (l.para.startsWith("corrigir/") && sub.startsWith("corrigir/")));
              const Icone = l.icone;
              return (
                <Link key={l.para} to={destino} className="ajuste-linha" aria-current={atual ? "page" : undefined}>
                  <Icone size={20} stroke={1.8} aria-hidden={true} />
                  <span className="meio"><span className="t">{l.titulo}</span><span className="r">{l.resumo}</span></span>
                  <IconChevronRight size={18} stroke={1.8} aria-hidden={true} />
                </Link>
              );
            })}
          </nav>
        </section>
      ))}
    </div>
  );
}

/** O interruptor do modo jogo, no topo do grupo Jogo. */
function LinhaModoJogo() {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  return (
    <div className="ajuste-linha linha-interruptor">
      <IconDeviceGamepad2 size={20} stroke={1.8} aria-hidden={true} />
      <span className="meio">
        <span className="t" id="rotulo-modo-jogo">Modo jogo</span>
        <span className="r quebra" id="apoio-modo-jogo">{ligado ? "XP, ouro, rodadas, Loja e Floresta" : FRASE_JOGO_DESLIGADO}</span>
      </span>
      <button type="button" role="switch" aria-checked={ligado} aria-labelledby="rotulo-modo-jogo" aria-describedby="apoio-modo-jogo"
        className="interruptor" onClick={() => escolherModoJogo(sync, !ligado)}><span /></button>
    </div>
  );
}

/** Seu nome: o Hoje diz "Bom dia, <nome>". */
function SeuNome({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  return (
    <Subtela titulo="Seu nome" apoio="O Hoje diz bom dia com ele.">
      <section className="cartao" aria-labelledby="t-subtela">
        <CampoGravado id="a-nome" rotulo="Como o Cerne chama você" valor={jogo.preferencias.nome ?? "Lucas"} max={40}
          gravar={(v) => { const n = v.trim(); if (sync && n) void sync.gravar("preferencias", { id: sync.userId, nome: n }); }} />
      </section>
    </Subtela>
  );
}

/** Subtelas do planner que chegam nas próximas partes da Etapa 8. */
function EmObra({ titulo, parte }: { titulo: string; parte: string }) {
  return (
    <Subtela titulo={titulo}>
      <section className="cartao" aria-labelledby="t-subtela"><span className="apoio">Esta tela chega na parte {parte} da Etapa 8.</span></section>
    </Subtela>
  );
}

export default function Ajustes({ jogo }: { jogo: Jogo }) {
  const largo = useLargo();
  const { pathname } = useLocation();
  const { sync } = useSessao();
  const gravarPrefs = (d: Record<string, unknown>) => sync && void sync.gravar("preferencias", { id: sync.userId, ...d });
  const naLista = pathname.replace(/^\/ajustes\/?/, "") === "";
  const ligado = useModoJogo();
  const apoioAparencia = useApoioAparencia();
  const doJogo = (el: JSX.Element) => (ligado ? el : <Navigate to="/ajustes" replace />);
  const painel = (
    <Routes>
      <Route index element={ligado ? <SubTemporada jogo={jogo} focar={false} /> : <SeuNomeIndex jogo={jogo} />} />
      <Route path="nome" element={<SeuNome jogo={jogo} />} />
      <Route path="cartoes" element={<EmObra titulo="Cartões do seu dia" parte="8b" />} />
      <Route path="numeros" element={<EmObra titulo="Números do Hoje" parte="8b" />} />
      <Route path="temporada" element={doJogo(<SubTemporada jogo={jogo} />)} />
      <Route path="rotinas" element={<Subtela titulo="Rotinas e combos" apoio="Os campos que contam no placar valem a partir do dia em que mudam."><Rotinas jogo={jogo} /></Subtela>} />
      <Route path="corrigir/:dia" element={<CorrigirDia key={pathname} jogo={jogo} />} />
      <Route path="coringas" element={doJogo(<AjustesCoringas jogo={jogo} />)} />
      <Route path="arvore" element={doJogo(<AjustesArvore jogo={jogo} />)} />
      <Route path="regras" element={doJogo(<ComoOJogoConta total={jogo.rodadasTotal} />)} />
      <Route path="aparencia" element={<Subtela titulo="Aparência" apoio={apoioAparencia}><ConteudoAparencia jogo={jogo} /></Subtela>} />
      <Route path="foco" element={<Subtela titulo="Foco e som"><section className="cartao" aria-labelledby="t-subtela"><AjustesFoco jogo={jogo} gravar={gravarPrefs} /></section></Subtela>} />
      <Route path="escrever" element={<Subtela titulo="Escrever" apoio="Também ficam na tela Escrever."><AjustesDaEscrita sempreAberto efeitos={efeitosDe(jogo.preferencias.escrever_efeitos)} meta={jogo.preferencias.meta_palavras ?? META_PADRAO} gravar={gravarPrefs} /></Subtela>} />
      <Route path="captura" element={<Subtela titulo="Captura pelo Atalho" apoio="Anotar do iPhone direto na Caixa de entrada."><section className="cartao" aria-labelledby="t-subtela"><Captura /></section></Subtela>} />
      <Route path="dados" element={<Subtela titulo="Dados"><section className="cartao" aria-labelledby="t-subtela"><Dados /></section></Subtela>} />
      <Route path="conta" element={<Subtela titulo="Conta e sobre"><section className="cartao" aria-labelledby="t-subtela"><Conta /></section></Subtela>} />
      <Route path="*" element={<Navigate to="/ajustes" replace />} />
    </Routes>
  );
  return (
    <CtxLargo.Provider value={largo}>
      {largo ? (
        <main className="conteudo ajustes-grade" aria-labelledby="t-ajustes">
          <Lista jogo={jogo} largo />
          <div className="ajustes-painel">{painel}</div>
        </main>
      ) : (
        <main className="conteudo estreito" aria-labelledby={naLista ? "t-ajustes" : "t-subtela"}>
          {naLista ? <Lista jogo={jogo} largo={false} /> : painel}
        </main>
      )}
    </CtxLargo.Provider>
  );
}

const SeuNomeIndex = ({ jogo }: { jogo: Jogo }) => <SeuNome jogo={jogo} />;

function SubTemporada({ jogo, focar }: { jogo: Jogo; focar?: boolean }) {
  return (
    <Subtela titulo="Temporada e prêmios" focar={focar} apoio="As datas mudam até a temporada começar. Os prêmios mudam a qualquer momento.">
      <section className="cartao" aria-labelledby="t-subtela"><AjustesTemporada jogo={jogo} /></section>
    </Subtela>
  );
}

// ---------- Rotinas ----------

function Rotinas({ jogo }: { jogo: Jogo }) {
  const ligado = useModoJogo();
  const [editando, setEditando] = useState<RotinaApp | "nova" | null>(null);
  const [aviso, setAviso] = useState(false);
  const todas = (jogo.tabelas.rotinas as unknown as RotinaApp[]);
  const porCombo = jogo.combos.map((c) => ({ combo: c, lista: todas.filter((r) => r.combo_id === c.id).sort((a, b) => (a.ordem_no_combo ?? 0) - (b.ordem_no_combo ?? 0)) }));
  const soltas = todas.filter((r) => !r.combo_id || !jogo.combos.some((c) => c.id === r.combo_id));
  const { sync } = useSessao();
  const versoes = jogo.registros.versoes ?? [];
  const mover = async (lista: RotinaApp[], i: number, d: -1 | 1) => {
    if (!sync) return;
    const a = lista[i], b = lista[i + d];
    if (!a || !b) return;
    // a ordem no combo conta no placar: vale a partir de hoje
    await gravarRotina(sync, todas, versoes, { id: a.id, ordem_no_combo: b.ordem_no_combo ?? i + d + 1 }, jogo.hoje);
    await gravarRotina(sync, todas, versoes, { id: b.id, ordem_no_combo: a.ordem_no_combo ?? i + 1 }, jogo.hoje);
    setAviso(true);
  };
  const tirar = async (r: RotinaApp) => {
    if (!sync) return;
    await gravarRotina(sync, todas, versoes, { id: r.id, combo_id: null, ordem_no_combo: null }, jogo.hoje);
    setAviso(true);
  };
  const linha = (r: RotinaApp, lista?: RotinaApp[], i?: number) => (
    <div key={r.id} className="linha-rotina">
      <button type="button" className="abrir" onClick={() => setEditando(r)}>
        <span className={r.ativa ? undefined : "riscado"}>{r.nome}</span>
        <span className="legenda">{NOME_AREA[r.area]} · {r.conta_para_o_dia ? "conta para o dia" : "não conta"}{r.ativa ? "" : " · pausada"}</span>
      </button>
      {lista && i !== undefined && <>
        <button type="button" className="redondo pequeno" aria-label={`Subir ${r.nome}`} disabled={i === 0} onClick={() => mover(lista, i, -1)}><IconArrowUp size={18} stroke={1.8} /></button>
        <button type="button" className="redondo pequeno" aria-label={`Descer ${r.nome}`} disabled={i === lista.length - 1} onClick={() => mover(lista, i, 1)}><IconArrowDown size={18} stroke={1.8} /></button>
        <button type="button" className="redondo pequeno" aria-label={`Tirar ${r.nome} do combo`} onClick={() => tirar(r)}><IconX size={18} stroke={1.8} /></button>
      </>}
    </div>
  );
  return (
    <>
      <section className="cartao" aria-labelledby="t-rot-lista">
        <h2 id="t-rot-lista">Rotinas</h2>
        {porCombo.map(({ combo, lista }) => (
          <div key={combo.id} className="grupo">
            <span className="legenda caixa">Combo {combo.nome}{combo.nome.toLowerCase() === (combo.periodo === "manha" ? "manhã" : "noite") ? "" : ` · ${combo.periodo === "manha" ? "manhã" : "noite"}`}</span>
            {lista.length === 0 ? <span className="apoio">Nenhuma rotina neste combo. Escolha o combo ao editar uma rotina.</span>
              : <div className="lista">{lista.map((r, i) => linha(r, lista, i))}</div>}
          </div>
        ))}
        {soltas.length > 0 && <div className="grupo"><span className="legenda caixa">Sem combo</span><div className="lista">{soltas.map((r) => linha(r))}</div></div>}
        {aviso && <span className="trava-frase" role="status">{FRASES_TRAVA.rotinaMudou}</span>}
        <button type="button" className="botao tracejado" onClick={() => setEditando("nova")}><IconPlus size={18} stroke={1.8} aria-hidden="true" /> Nova rotina</button>
        <span className="legenda">{ligado ? "De 1 a 3 rotinas contam para o dia (a rotina mínima). Combo completo no dia vale +50% de XP." : "Rotinas que andam juntas formam um combo, da manhã ou da noite."}</span>
      </section>
      <Combos jogo={jogo} />
      {editando && <EditarRotina jogo={jogo} rotina={editando === "nova" ? null : editando} fechar={() => setEditando(null)} />}
    </>
  );
}

const PERIODOS = [["manha", "Manhã"], ["noite", "Noite"]] as const;

/** Combos: criar (nome e período) e renomear. A composição muda pela rotina ou pelos botões acima. */
function Combos({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const [nome, setNome] = useState("");
  const [periodo, setPeriodo] = useState<"manha" | "noite">("manha");
  if (!sync) return null;
  const criar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    await sync.gravar("combos", { id: novoId(), nome: nome.trim(), periodo });
    setNome("");
  };
  return (
    <section className="cartao" aria-labelledby="t-combos">
      <h2 id="t-combos">Combos</h2>
      {jogo.combos.map((c) => (
        <div key={c.id} className="grupo">
          <CampoGravado id={`cb-${c.id}`} rotulo={`Nome do combo (${c.periodo === "manha" ? "manhã" : "noite"})`} valor={c.nome} max={40}
            gravar={(v) => v && void sync.gravar("combos", { id: c.id, nome: v })} />
        </div>
      ))}
      <form className="grupo" onSubmit={criar}>
        <label className="rotulo" htmlFor="cb-novo">Novo combo</label>
        <input id="cb-novo" className="campo" value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Manhã forte" />
        <span className="rotulo" id="cb-per">Período</span>
        <div className="chips-quebra" role="radiogroup" aria-labelledby="cb-per" style={{ flexDirection: "row" }}>
          {PERIODOS.map(([v, n]) => (
            <button key={v} type="button" role="radio" aria-checked={periodo === v} className={`pilula${periodo === v ? " ativa" : ""}`} onClick={() => setPeriodo(v)}>{n}</button>
          ))}
        </div>
        <button type="submit" className="botao" disabled={!nome.trim()}>Criar combo</button>
      </form>
      <span className="legenda">Mudar quem está num combo ou a ordem vale a partir de hoje. O nome é só texto.</span>
    </section>
  );
}

const UNIDADES = [["", "Sem número"], ["paginas", "páginas"], ["min", "minutos"], ["km", "km"], ["vezes", "vezes"]] as const;

function EditarRotina({ jogo, rotina, fechar }: { jogo: Jogo; rotina: RotinaApp | null; fechar: () => void }) {
  const { sync } = useSessao();
  const todas = (jogo.tabelas.rotinas as unknown as RotinaApp[]);
  const [f, setF] = useState(() => ({
    nome: rotina?.nome ?? "", area: (rotina?.area ?? "corpo") as Area,
    versao_completa: rotina?.versao_completa ?? "", versao_minima: rotina?.versao_minima ?? "",
    unidade: (rotina?.unidade as string | null) ?? "", quantidade_completa: rotina?.quantidade_completa != null ? String(rotina.quantidade_completa) : "",
    quantidade_minima: rotina?.quantidade_minima != null ? String(rotina.quantidade_minima) : "",
    conta_para_o_dia: rotina?.conta_para_o_dia ?? false, combo_id: (rotina?.combo_id as string | null) ?? "", ativa: rotina?.ativa ?? true,
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const confirmar = useConfirmar();
  const versoes = jogo.registros.versoes ?? [];
  const temRegistros = !!rotina && rotinaTemRegistros(jogo.registros.registros, rotina.id);
  const comoFica = {
    area: f.area, unidade: f.unidade || null, quantidade_completa: f.unidade ? Number(f.quantidade_completa) : null,
    quantidade_minima: f.unidade ? Number(f.quantidade_minima) : null, conta_para_o_dia: f.conta_para_o_dia,
    combo_id: f.combo_id || null, ordem_no_combo: (f.combo_id || null) === ((rotina?.combo_id as string | null) ?? null) ? rotina?.ordem_no_combo ?? null : -1, ativa: f.ativa,
  };
  const mudaPlacar = !!rotina && mudouOQueConta(rotina, comoFica);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  const outrasQueContam = todas.filter((r) => r.id !== rotina?.id && r.ativa && r.conta_para_o_dia).length;
  const contaFinal = f.ativa && f.conta_para_o_dia;
  const problema =
    !f.nome.trim() || !f.versao_completa.trim() || !f.versao_minima.trim() ? "Preencha o nome e as duas versões."
      : contaFinal && outrasQueContam >= 3 ? "Já há 3 rotinas que contam para o dia. Tire uma antes."
        : !contaFinal && outrasQueContam === 0 ? "Pelo menos 1 rotina precisa contar para o dia."
          : f.unidade && !(Number(f.quantidade_completa) > 0 && Number(f.quantidade_minima) > 0) ? "Com número, informe a completa e a mínima."
            : null;
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!sync || problema) return;
    const combo = f.combo_id || null;
    const mudouCombo = combo !== ((rotina?.combo_id as string | null) ?? null);
    const ordem = combo && (mudouCombo || !rotina?.ordem_no_combo)
      ? Math.max(0, ...todas.filter((r) => r.combo_id === combo).map((r) => r.ordem_no_combo ?? 0)) + 1
      : combo ? rotina?.ordem_no_combo ?? 1 : null;
    await gravarRotina(sync, todas, versoes, {
      id: rotina?.id ?? novoId(), nome: f.nome.trim(), area: f.area,
      versao_completa: f.versao_completa.trim(), versao_minima: f.versao_minima.trim(),
      unidade: f.unidade || null,
      quantidade_completa: f.unidade ? Number(f.quantidade_completa) : null,
      quantidade_minima: f.unidade ? Number(f.quantidade_minima) : null,
      conta_para_o_dia: f.conta_para_o_dia, combo_id: combo, ordem_no_combo: ordem, ativa: f.ativa,
    }, jogo.hoje);
    fechar();
  };
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="folha folha-alta" role="dialog" aria-modal="true" aria-labelledby="t-rot" onSubmit={salvar}>
        <div className="folha-cab">
          <h2 id="t-rot">{rotina ? "Editar rotina" : "Nova rotina"}</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <div><label className="rotulo" htmlFor="r-nome">Nome</label>
          <input id="r-nome" className="campo" value={f.nome} maxLength={60} onChange={(e) => set("nome", e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="r-area">Área</label>
          <select id="r-area" className="campo" value={f.area} onChange={(e) => set("area", e.target.value as Area)}>
            {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
          </select></div>
        <div><label className="rotulo" htmlFor="r-comp">Versão completa</label>
          <input id="r-comp" className="campo" value={f.versao_completa} maxLength={120} onChange={(e) => set("versao_completa", e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="r-min">Versão mínima</label>
          <input id="r-min" className="campo" value={f.versao_minima} maxLength={120} onChange={(e) => set("versao_minima", e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="r-uni">Meta numérica</label>
          <select id="r-uni" className="campo" value={f.unidade} onChange={(e) => set("unidade", e.target.value)}>
            {UNIDADES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select></div>
        {f.unidade && (
          <div className="dois">
            <div><label className="rotulo" htmlFor="r-qc">Completa</label>
              <input id="r-qc" className="campo" inputMode="decimal" value={f.quantidade_completa} onChange={(e) => set("quantidade_completa", e.target.value.replace(/[^\d.]/g, ""))} /></div>
            <div><label className="rotulo" htmlFor="r-qm">Mínima</label>
              <input id="r-qm" className="campo" inputMode="decimal" value={f.quantidade_minima} onChange={(e) => set("quantidade_minima", e.target.value.replace(/[^\d.]/g, ""))} /></div>
          </div>
        )}
        <div><label className="rotulo" htmlFor="r-combo">Combo</label>
          <select id="r-combo" className="campo" value={f.combo_id} onChange={(e) => set("combo_id", e.target.value)}>
            <option value="">Sem combo</option>
            {jogo.combos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select></div>
        <Interruptor rotulo="Conta para o dia" descricao="Entra na rotina mínima (de 1 a 3)." ligado={f.conta_para_o_dia} mudar={(v) => set("conta_para_o_dia", v)} />
        <Interruptor rotulo="Ativa" descricao={FRASES_TRAVA.desativarRotina} ligado={f.ativa} mudar={(v) => set("ativa", v)} />
        {mudaPlacar && <span className="trava-frase" role="status">{FRASES_TRAVA.rotinaMudou}</span>}
        {problema && <span className="apoio" role="status">{problema}</span>}
        <button type="submit" className="botao botao-principal" disabled={!!problema}>Salvar rotina</button>
        {rotina && (temRegistros ? (
          rotina.ativa && (
            <div className="trava">
              <button type="button" className="botao" onClick={async () => {
                if (!sync) return;
                const outras = todas.filter((r) => r.id !== rotina.id && r.ativa && r.conta_para_o_dia).length;
                if (rotina.conta_para_o_dia && outras === 0) return;
                if (!(await confirmar({ titulo: `Desativar ${rotina.nome}?`, texto: FRASES_TRAVA.desativarRotina, acao: "Desativar" }))) return;
                await gravarRotina(sync, todas, versoes, { id: rotina.id, ativa: false }, jogo.hoje);
                fechar();
              }}>Desativar</button>
              <span className="trava-frase">{rotina.conta_para_o_dia && todas.filter((r) => r.id !== rotina.id && r.ativa && r.conta_para_o_dia).length === 0
                ? "Esta é a única rotina que conta para o dia. Escolha outra antes de desativar."
                : FRASES_TRAVA.rotinaComRegistros}</span>
            </div>
          )
        ) : (
          <button type="button" className="botao" onClick={async () => {
            if (!sync) return;
            if (!(await confirmar({ titulo: `Apagar ${rotina.nome}?`, texto: "Ela ainda não tem nenhum dia registrado, então nada no placar muda.", acao: "Apagar" }))) return;
            await apagarRotina(sync, jogo.registros.registros, versoes, rotina.id);
            fechar();
          }}>Apagar</button>
        ))}
      </form>
    </div>,
    document.body,
  );
}

// ---------- Temporada ----------

const NOME_EST: Record<string, string> = { verao: "Verão", outono: "Outono", inverno: "Inverno", primavera: "Primavera" };

/** Divisão automática das estações pelas rodadas: "Verão 1 a 3 · Outono 4 a 6…" */
function divisaoDasEstacoes(total: number) {
  const partes: { estacao: string; de: number; ate: number }[] = [];
  for (let r = 1; r <= total; r++) {
    const e = estacaoDaRodada(r, total);
    const ult = partes[partes.length - 1];
    if (ult && ult.estacao === e) ult.ate = r;
    else partes.push({ estacao: e, de: r, ate: r });
  }
  return partes.map((p) => `${NOME_EST[p.estacao]} ${p.de === p.ate ? `na ${p.de}` : `${p.de} a ${p.ate}`}`).join(" · ");
}

function AjustesTemporada({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const t = jogo.temporada;
  const hoje = jogo.hoje;
  const [inicio, setInicio] = useState(t.inicio);
  const [fim, setFim] = useState(t.fim);
  const [leves, setLeves] = useState<number[]>(t.semanas_leves);
  const [marcos, setMarcos] = useState(() => jogo.marcos.map((m) => ({ id: m.id, semana: m.semana, recompensa: m.recompensa ?? "", recompensa_minima: m.recompensa_minima ?? "" })));
  const [salvo, setSalvo] = useState(false);
  // a temporada já começou: início e fim travam; as semanas que já começaram, também
  const travada = hoje >= t.inicio;
  const checaInicio = inicio !== t.inicio ? podeMudarInicio(t, inicio, hoje) : { pode: true as const, motivo: undefined };
  const checaFim = podeMudarFim(t, inicio, fim, hoje);
  const problema = (!checaInicio.pode && checaInicio.motivo) || (!checaFim.pode && checaFim.motivo) || null;
  const total = problema ? rodadasDaTemporada(t) : rodadasDaTemporada({ inicio, fim });
  const base = problema ? t : { ...t, inicio, fim };
  const travadas = Array.from({ length: total }, (_, i) => i + 1).filter((s) => semanaJaComecou(t, s, hoje));
  // trocar o tamanho leva as semanas leves padrão junto (se ainda eram as padrão)
  const mudarTamanho = (novoInicio: string, novoFim: string) => {
    const antes = rodadasDaTemporada({ inicio, fim });
    const depois = rodadasDaTemporada({ inicio: novoInicio, fim: novoFim });
    if (depois !== antes && [...leves].sort((x, y) => x - y).join() === levesPadrao(antes).join()) setLeves(levesPadrao(depois));
    setInicio(novoInicio); setFim(novoFim); setSalvo(false);
  };
  const alternar = (s: number) => { setLeves((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s])); setSalvo(false); };
  const salvar = async () => {
    if (!sync || problema || !jogo.temporadaId) return;
    const semanas_leves = semanasLevesPermitidas(base, leves.filter((s) => s <= total), hoje);
    await sync.gravar("temporadas", { id: jogo.temporadaId, inicio: base.inicio, fim: base.fim, semanas_leves });
    for (const m of marcos) await sync.gravar("marcos", { id: m.id, recompensa: m.recompensa.trim(), recompensa_minima: m.semana === 12 ? m.recompensa_minima.trim() || null : null });
    setLeves(semanas_leves);
    setSalvo(true);
  };
  const semanaDoMarco = (sem: number) => proporcional(sem, total);
  const premio = rodadasPremioCompleto(total);
  const sabado = (sem: number) => dataCurta(sabadoDaRodada(base, sem));
  const levesAgora = Array.from({ length: total }, (_, i) => i + 1).filter((s) => (travadas.includes(s) ? t.semanas_leves.includes(s) : leves.includes(s)));
  const ouroDoMarco = (sem: number) => OURO_DO_MARCO[sem];
  const mudarMarco = (i: number, campo: "recompensa" | "recompensa_minima", v: string) => {
    setMarcos((x) => x.map((y, j) => (j === i ? { ...y, [campo]: v } : y)));
    setSalvo(false);
  };
  return (
    <>
      <h3 className="subtitulo">Datas</h3>
      {travada ? (
        <div className="trava">
          <Travado rotulo="Início" valor={dataCurta(t.inicio)} />
          <Travado rotulo="Fim" valor={`${dataCurta(t.fim)} · ${total} rodadas`} />
          <span className="trava-frase">{FRASES_TRAVA.inicioTravado} {FRASES_TRAVA.fimTravado.replace("A temporada já começou. ", "")}</span>
        </div>
      ) : (
        <div className="duas-colunas">
          <div><label className="rotulo" htmlFor="t-ini">Início (domingo)</label>
            <input id="t-ini" type="date" className="campo" value={inicio} min={hoje} step={7}
              onChange={(e) => e.target.value && mudarTamanho(e.target.value, fimDaTemporada(e.target.value, rodadasDaTemporada({ inicio, fim })))} /></div>
          <div><label className="rotulo" htmlFor="t-fim">Fim (sábado)</label>
            <input id="t-fim" type="date" className="campo" value={fim} step={7}
              min={fimDaTemporada(inicio, RODADAS_MINIMAS)} max={fimDaTemporada(inicio, RODADAS_MAXIMAS)}
              onChange={(e) => e.target.value && mudarTamanho(inicio, e.target.value)} /></div>
        </div>
      )}
      <div className="trava" role="status" aria-live="polite">
        <span><b style={{ fontWeight: 500 }}>{total} rodadas</b>, de {dataCurta(base.inicio)} a {dataCurta(base.fim)}.</span>
        <span className="apoio">Estações: {divisaoDasEstacoes(total)}.</span>
        <span className="apoio">Semanas leves: {levesAgora.length ? levesAgora.map((s) => `${s} (até ${sabado(s)})`).join(", ") : "nenhuma"}.</span>
        <span className="apoio">Marcos: semana {semanaDoMarco(4)} ({sabado(semanaDoMarco(4))}), semana {semanaDoMarco(8)} ({sabado(semanaDoMarco(8))}) e prêmio na semana {total} ({sabado(total)}).</span>
      </div>
      <div className="grupo">
        <span className="rotulo" id="t-leves">Semanas leves (meta de 3 dias)</span>
        <div className="chips-quebra" role="group" aria-labelledby="t-leves">
          {Array.from({ length: total }, (_, i) => i + 1).map((s) => {
            const presa = travadas.includes(s);
            const marcada = presa ? t.semanas_leves.includes(s) : leves.includes(s);
            return (
              <button key={s} type="button" className={`pilula alvo-44${marcada ? " ativa" : ""}`} aria-pressed={marcada} disabled={presa}
                aria-label={`Semana ${s}${presa ? ", já começou" : ""}`} data-travada={presa || undefined} onClick={() => alternar(s)}>
                {presa && <IconLock size={14} stroke={1.8} aria-hidden="true" />}{s}
              </button>
            );
          })}
        </div>
        {travadas.length > 0 && <span className="trava-frase">{FRASES_TRAVA.semanaLeveTravada}</span>}
      </div>
      <h3 className="subtitulo">Prêmios</h3>
      {marcos.map((m, i) => m.semana === 12 ? (
        <div key={m.id} className="grupo">
          <label className="rotulo" htmlFor="m-12">Prêmio da temporada · versão completa (com {premio} rodadas ou mais)</label>
          <input id="m-12" className="campo" value={m.recompensa} maxLength={140} onChange={(e) => mudarMarco(i, "recompensa", e.target.value)} />
          <label className="rotulo" htmlFor="m-12-min">Versão mínima (com menos de {premio} rodadas)</label>
          <input id="m-12-min" className="campo" value={m.recompensa_minima} maxLength={140} onChange={(e) => mudarMarco(i, "recompensa_minima", e.target.value)} />
          <span className="apoio">Escolha o destino até {sabado(semanaDoMarco(8))}.</span>
        </div>
      ) : (
        <div key={m.id} className="grupo">
          <label className="rotulo" htmlFor={`m-${m.semana}`}>Marco da semana {semanaDoMarco(m.semana)}</label>
          <div className="linha-premio">
            <input id={`m-${m.semana}`} className="campo crescer" value={m.recompensa} maxLength={140} onChange={(e) => mudarMarco(i, "recompensa", e.target.value)} />
            <span className="ouro-txt">+{ouroDoMarco(m.semana)} ouro</span>
          </div>
        </div>
      ))}
      <Link to="/loja?editar=1" className="linha-link">Recompensas da loja: nomes e preços <IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></Link>
      {problema && <span className="apoio" role="status">{problema}</span>}
      <button type="button" className="botao" disabled={!!problema || !jogo.temporadaId} onClick={salvar}>{salvo ? "Salvo" : "Salvar temporada"}</button>
      <span className="legenda">O ouro dos marcos, as rodadas necessárias e os prêmios do baú são regras do jogo. Veja <Link to="/ajustes/regras" className="link">Como o jogo conta</Link>.</span>
    </>
  );
}

// ---------- Captura ----------

function Captura() {
  const [tokens, setTokens] = useState<TokenInfo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [novo, setNovo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const carregar = () =>
    Promise.race([listarTokens(), new Promise<never>((_, nao) => setTimeout(() => nao(new Error("demorou")), 8000))])
      .then(setTokens, () => setErro("Sem internet: a captura se configura online."));
  useEffect(() => { void carregar(); }, []);
  const ativo = tokens?.find((t) => !t.revogado_em);
  const copiar = async (texto: string, qual: string) => {
    try { await navigator.clipboard.writeText(texto); setCopiado(qual); } catch { setCopiado(null); }
  };
  const gerar = async () => {
    setErro(null);
    try {
      if (ativo) await revogarToken(ativo.id);
      setNovo(await gerarToken());
      await carregar();
    } catch {
      setErro("Não deu para gerar agora. Confira a internet e tente de novo.");
    }
  };
  return (
    <>
      <span className="apoio">Com o Atalho, você anota do iPhone (pela Siri ou pelo botão de Ação) e o item cai na Caixa de entrada em segundos.</span>
      <div className="campo-copia">
        <span className="legenda">Endereço</span>
        <code>{ENDERECO_CAPTURA}</code>
        <button type="button" className="pilula" onClick={() => copiar(ENDERECO_CAPTURA, "endereco")}><IconCopy size={16} stroke={1.8} aria-hidden="true" /> {copiado === "endereco" ? "Copiado" : "Copiar"}</button>
      </div>
      {novo ? (
        <div className="campo-copia destaque">
          <span className="legenda">Seu token (aparece só esta vez)</span>
          <code>{novo}</code>
          <button type="button" className="pilula" onClick={() => copiar(novo, "token")}><IconCopy size={16} stroke={1.8} aria-hidden="true" /> {copiado === "token" ? "Copiado" : "Copiar"}</button>
          <span className="legenda">Cole no Atalho agora. Depois de sair desta tela, ele não aparece mais: o servidor guarda só uma impressão dele.</span>
        </div>
      ) : (
        <span className="apoio">{tokens === null && !erro ? "Conferindo…" : ativo ? `Token ativo desde ${dataCurta(ativo.criado_em.slice(0, 10))}.` : "Nenhum token ativo."}</span>
      )}
      {erro && <span className="apoio" role="status">{erro}</span>}
      <div className="botoes">
        <button type="button" className="botao crescer" disabled={!!erro && tokens === null} onClick={gerar}>{ativo ? "Gerar outro (revoga o atual)" : "Gerar token"}</button>
        {ativo && <button type="button" className="botao" onClick={async () => { await revogarToken(ativo.id); setNovo(null); await carregar(); }}>Revogar</button>}
      </div>
      <ol className="passo-a-passo">
        <li>Abra o app Atalhos e toque em <b>+</b>. Dê o nome "Anotar no Cerne".</li>
        <li>Adicione <b>Pedir Entrada</b> (texto), com a pergunta "O que anotar?".</li>
        <li>Adicione <b>Obter Conteúdo do URL</b>. Em URL, cole o endereço acima.</li>
        <li>Toque em <b>Mostrar Mais</b>: Método <b>POST</b>; em Cabeçalhos, adicione <code>Authorization</code> com o valor <code>Bearer </code> seguido do token.</li>
        <li>Em Corpo da Solicitação, escolha <b>JSON</b> e adicione o campo <code>titulo</code> com a <b>Entrada Fornecida</b>.</li>
        <li>Teste: o item aparece na Caixa de entrada em até 5 segundos. Para usar pela voz, diga "E aí Siri, Anotar no Cerne".</li>
      </ol>
      <span className="legenda">Token errado ou revogado não entra. Limite de 60 anotações por hora.</span>
    </>
  );
}

// ---------- Foco ----------

function AjustesFoco({ jogo, gravar }: { jogo: Jogo; gravar: (d: Record<string, unknown>) => void }) {
  const p = jogo.preferencias;
  const duracao = p.duracao_foco ?? 90;
  const temWakeLock = typeof navigator !== "undefined" && "wakeLock" in navigator;
  return (
    <>
      <div className="linha-interruptor">
        <span id="r-dur">Duração padrão</span>
        <div className="chips-quebra" role="radiogroup" aria-labelledby="r-dur" style={{ flexDirection: "row" }}>
          {[45, 90].map((d) => (
            <button key={d} type="button" role="radio" aria-checked={duracao === d} className={`pilula${duracao === d ? " ativa" : ""}`} onClick={() => gravar({ duracao_foco: d })}>{d} min</button>
          ))}
        </div>
      </div>
      <Interruptor rotulo="Som no fim do bloco" ligado={p.som_fim_foco ?? true} mudar={(v) => gravar({ som_fim_foco: v })} />
      {temWakeLock
        ? <Interruptor rotulo="Manter a tela acesa" ligado={p.tela_acesa_foco ?? true} mudar={(v) => gravar({ tela_acesa_foco: v })} />
        : <span className="legenda">Manter a tela acesa: este navegador não deixa. No iPhone, funciona a partir do iOS 16.4 com o app instalado.</span>}
      <Interruptor rotulo="Sons do app" descricao="Cliques e o timer de cozinha." ligado={p.som ?? true} mudar={(v) => gravar({ som: v })} />
    </>
  );
}

// ---------- Dados ----------

function Dados() {
  const { sync } = useSessao();
  const arquivo = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const baixar = async () => {
    if (!sync) return;
    const b = await exportar(sync);
    const url = URL.createObjectURL(new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeDoArquivo();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const linhas = Object.values(b.tabelas).reduce((s, l) => s + (l?.length ?? 0), 0);
    setMsg(`Backup com ${numero(linhas)} registros, páginas inclusive.`);
  };
  const importarArquivo = async (f: File | undefined) => {
    if (!sync || !f) return;
    try {
      const r = await importar(sync, lerBackup(await f.text()));
      setMsg(`Importado: ${numero(r.gravadas)} registros gravados, ${numero(r.iguais)} já estavam iguais. Nada foi duplicado.`);
    } catch (e) {
      setMsg((e as Error).message || "Não deu para ler o arquivo.");
    } finally {
      if (arquivo.current) arquivo.current.value = "";
    }
  };
  return (
    <>
      <span className="apoio">O backup traz todas as tabelas: missões, rotinas, foco, páginas escritas, metas, dinheiro e o jogo. O token da captura não entra.</span>
      <div className="botoes">
        <button type="button" className="botao crescer" onClick={baixar}>Baixar meus dados</button>
        <button type="button" className="botao crescer" onClick={() => arquivo.current?.click()}>Importar backup</button>
      </div>
      <label className="so-leitor" htmlFor="arquivo-backup">Arquivo de backup</label>
      <input id="arquivo-backup" ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => importarArquivo(e.target.files?.[0])} />
      {msg && <span className="apoio" role="status">{msg}</span>}
    </>
  );
}

// ---------- Conta e Sobre ----------

function Conta() {
  const ligado = useModoJogo();
  const { sync, sessao } = useSessao();
  const estado = useEstadoSync(sync);
  const [espaco, setEspaco] = useState<string | null>(null);
  useEffect(() => {
    if (!sync) return;
    void exportar(sync).then((b) => {
      const kb = new Blob([JSON.stringify(b)]).size / 1024;
      setEspaco(kb < 1024 ? `${numero(Math.ceil(kb))} KB` : `${(kb / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);
    });
  }, [sync]);
  const ultima = estado?.ultimaSync ? new Date(estado.ultimaSync).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "ainda não";
  return (
    <>
      <div className="status-linha"><span>Versão</span><span className="apoio">Cerne {VERSAO}</span></div>
      <div className="status-linha"><span>Conta</span><span className="apoio">{sessao?.user.email ?? "—"}</span></div>
      <div className="status-linha"><span>Última sincronização</span><span className="apoio">{ultima}{estado?.pendentes ? ` · ${estado.pendentes} na fila` : ""}</span></div>
      <div className="status-linha"><span>Espaço usado</span><span className="apoio">{espaco ? `cerca de ${espaco} de 500 MB do plano gratuito` : "calculando…"}</span></div>
      <span className="legenda">Cerne: o miolo do tronco e o essencial. {ligado ? "Planner de temporadas de rodadas semanais, com a floresta e a Roda da vida." : "Planner do dia, da semana e do ano."} <Link to="/aparencia" className="link">Aparência</Link></span>
      <button type="button" className="botao" onClick={() => void sair()}>Sair desta conta</button>
    </>
  );
}
