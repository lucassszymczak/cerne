// Ajustes: rotinas, temporada, escrever, captura, foco, dados, conta e sobre.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { IconArrowDown, IconArrowUp, IconChevronDown, IconCopy, IconLock, IconPlus, IconX } from "@tabler/icons-react";
import { Travado } from "./Detalhes";
import type { Jogo, RotinaApp } from "../app/dados";
import { sair, useEstadoSync, useSessao } from "../app/sessao";
import { apagarRotina, gravarRotina, novoId, rotinaTemRegistros } from "../app/acoes";
import { useConfirmar } from "../ui/Confirmar";
import { ENDERECO_CAPTURA, gerarToken, listarTokens, revogarToken, type TokenInfo } from "../app/captura";
import { exportar, importar, lerBackup, nomeDoArquivo } from "../app/backup";
import { Interruptor } from "../ui/Foco";
import {
  AREAS, FRASES_TRAVA, RODADAS_MAXIMAS, RODADAS_MINIMAS, estacaoDaRodada, fimDaTemporada, levesPadrao, mudouOQueConta, podeMudarFim, podeMudarInicio,
  proporcional, rodadasDaTemporada, rodadasPremioCompleto, semanaJaComecou, semanasLevesPermitidas, type Area,
} from "../jogo";
import { NOME_AREA, dataCurta, numero } from "../ui/textos";
import { AjustesDaEscrita } from "./Escrever";
import { efeitosDe, META_PADRAO } from "../ui/maquina";
import "../ui/maquina.css";
import "./temporada.css";

const VERSAO = "1.0 · MVP";

function Secao({ id, titulo, resumo, children, aberta = false }: { id: string; titulo: string; resumo: string; children: ReactNode; aberta?: boolean }) {
  const [aberto, setAberto] = useState(aberta);
  return (
    <section className="cartao" aria-labelledby={`t-${id}`}>
      <h2 className="titulo-secao">
        <button type="button" className="abrir-secao" id={`t-${id}`} aria-expanded={aberto} aria-controls={`s-${id}`} onClick={() => setAberto(!aberto)}>
          <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
            <span>{titulo}</span>
            <span className="legenda">{resumo}</span>
          </span>
          <IconChevronDown size={20} stroke={1.8} aria-hidden="true" style={{ transform: aberto ? "rotate(180deg)" : undefined, flexShrink: 0 }} />
        </button>
      </h2>
      {aberto && <div id={`s-${id}`} className="secao-corpo">{children}</div>}
    </section>
  );
}

export default function Ajustes({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const gravarPrefs = (d: Record<string, unknown>) => sync && void sync.gravar("preferencias", { id: sync.userId, ...d });
  const todas = (jogo.tabelas.rotinas as unknown as RotinaApp[]);
  const contam = todas.filter((r) => r.ativa && r.conta_para_o_dia).length;
  return (
    <main className="conteudo estreito" aria-labelledby="t-ajustes">
      <div>
        <h1 id="t-ajustes">Ajustes</h1>
        <span className="apoio">Tudo o que você muda aqui chega ao outro aparelho.</span>
      </div>
      <Secao id="rotinas" titulo="Rotinas" resumo={`${todas.filter((r) => r.ativa).length} ativas · ${contam} contam para o dia`}>
        <Rotinas jogo={jogo} />
      </Secao>
      <Secao id="temporada" titulo="Temporada" resumo={`Temporada ${jogo.temporada.numero} · ${dataCurta(jogo.temporada.inicio)} a ${dataCurta(jogo.temporada.fim)}`}>
        <AjustesTemporada jogo={jogo} />
      </Secao>
      <AjustesDaEscrita efeitos={efeitosDe(jogo.preferencias.escrever_efeitos)} meta={jogo.preferencias.meta_palavras ?? META_PADRAO} gravar={gravarPrefs} />
      <Secao id="captura" titulo="Captura pelo Atalho" resumo="Anotar do iPhone direto na Caixa de entrada">
        <Captura />
      </Secao>
      <Secao id="foco" titulo="Foco" resumo={`Bloco padrão de ${jogo.preferencias.duracao_foco ?? 90} min`}>
        <AjustesFoco jogo={jogo} gravar={gravarPrefs} />
      </Secao>
      <Secao id="dados" titulo="Dados" resumo="Baixar e importar backup">
        <Dados />
      </Secao>
      <Secao id="conta" titulo="Conta e Sobre" resumo={`Cerne ${VERSAO}`}>
        <Conta />
      </Secao>
    </main>
  );
}

// ---------- Rotinas ----------

function Rotinas({ jogo }: { jogo: Jogo }) {
  const [editando, setEditando] = useState<RotinaApp | "nova" | null>(null);
  const todas = (jogo.tabelas.rotinas as unknown as RotinaApp[]);
  const porCombo = jogo.combos.map((c) => ({ combo: c, lista: todas.filter((r) => r.combo_id === c.id).sort((a, b) => (a.ordem_no_combo ?? 0) - (b.ordem_no_combo ?? 0)) }));
  const soltas = todas.filter((r) => !r.combo_id || !jogo.combos.some((c) => c.id === r.combo_id));
  const { sync } = useSessao();
  const mover = async (lista: RotinaApp[], i: number, d: -1 | 1) => {
    if (!sync) return;
    const a = lista[i], b = lista[i + d];
    if (!a || !b) return;
    // a ordem no combo conta no placar: vale a partir de hoje
    const versoes = jogo.registros.versoes ?? [];
    await gravarRotina(sync, todas, versoes, { id: a.id, ordem_no_combo: b.ordem_no_combo ?? i + d + 1 }, jogo.hoje);
    await gravarRotina(sync, todas, versoes, { id: b.id, ordem_no_combo: a.ordem_no_combo ?? i + 1 }, jogo.hoje);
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
      </>}
    </div>
  );
  return (
    <>
      {porCombo.map(({ combo, lista }) => (
        <div key={combo.id} className="grupo">
          <span className="legenda caixa">Combo {combo.nome}</span>
          <div className="lista">{lista.map((r, i) => linha(r, lista, i))}</div>
        </div>
      ))}
      {soltas.length > 0 && <div className="grupo"><span className="legenda caixa">Sem combo</span><div className="lista">{soltas.map((r) => linha(r))}</div></div>}
      <button type="button" className="botao tracejado" onClick={() => setEditando("nova")}><IconPlus size={18} stroke={1.8} aria-hidden="true" /> Nova rotina</button>
      <span className="legenda">De 1 a 3 rotinas contam para o dia (a rotina mínima). Combo completo no dia vale +50% de XP.</span>
      {editando && <EditarRotina jogo={jogo} rotina={editando === "nova" ? null : editando} fechar={() => setEditando(null)} />}
    </>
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
  return (
    <>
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
      <div className="trava" role="status">
        <span><b style={{ fontWeight: 500 }}>{total} rodadas</b>, de {dataCurta(base.inicio)} a {dataCurta(base.fim)}.</span>
        <span className="apoio">Estações: {divisaoDasEstacoes(total)}.</span>
        <span className="apoio">Marcos nas semanas {semanaDoMarco(4)}, {semanaDoMarco(8)} e {total}; prêmio completo com {premio} rodadas vencidas.</span>
      </div>
      <div className="grupo">
        <span className="rotulo" id="t-leves">Semanas leves (meta de 3 dias)</span>
        <div className="chips-quebra" role="group" aria-labelledby="t-leves">
          {Array.from({ length: total }, (_, i) => i + 1).map((s) => {
            const presa = travadas.includes(s);
            const marcada = presa ? t.semanas_leves.includes(s) : leves.includes(s);
            return (
              <button key={s} type="button" className={`pilula${marcada ? " ativa" : ""}`} aria-pressed={marcada} disabled={presa}
                aria-label={`Semana ${s}${presa ? ", já começou" : ""}`} data-travada={presa || undefined} onClick={() => alternar(s)}>
                {presa && <IconLock size={14} stroke={1.8} aria-hidden="true" />}{s}
              </button>
            );
          })}
        </div>
        {travadas.length > 0 && <span className="trava-frase">{FRASES_TRAVA.semanaLeveTravada}</span>}
      </div>
      {marcos.map((m, i) => (
        <div key={m.id} className="grupo">
          <label className="rotulo" htmlFor={`m-${m.semana}`}>{m.semana === 12 ? "Prêmio da temporada (versão completa)" : `Recompensa do marco da semana ${semanaDoMarco(m.semana)}`}</label>
          <input id={`m-${m.semana}`} className="campo" value={m.recompensa} maxLength={140}
            onChange={(e) => { setMarcos((x) => x.map((y, j) => (j === i ? { ...y, recompensa: e.target.value } : y))); setSalvo(false); }} />
          {m.semana === 12 && <>
            <label className="rotulo" htmlFor="m-12-min">Versão mínima (menos de {premio} rodadas)</label>
            <input id="m-12-min" className="campo" value={m.recompensa_minima} maxLength={140}
              onChange={(e) => { setMarcos((x) => x.map((y, j) => (j === i ? { ...y, recompensa_minima: e.target.value } : y))); setSalvo(false); }} />
          </>}
        </div>
      ))}
      <span className="legenda">O ouro dos marcos (+100 e +150) não muda. As semanas dos marcos, as rodadas necessárias e as estações acompanham o tamanho da temporada (em 12 rodadas: semanas 4, 8 e 12, com 3, 6 e 9 vencidas).</span>
      {problema && <span className="apoio" role="status">{problema}</span>}
      <button type="button" className="botao" disabled={!!problema || !jogo.temporadaId} onClick={salvar}>{salvo ? "Salvo" : "Salvar temporada"}</button>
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
      <span className="apoio">O backup traz todas as tabelas: missões, rotinas, foco, páginas escritas, loja e floresta. O token da captura não entra.</span>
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
      <span className="legenda">Cerne: o miolo do tronco e o essencial. Planner de temporadas de rodadas semanais, com a floresta e a Roda da vida. <Link to="/aparencia" className="link">Aparência</Link></span>
      <button type="button" className="botao" onClick={() => void sair()}>Sair desta conta</button>
    </>
  );
}
