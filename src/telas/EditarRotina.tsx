// Editor de rotina (Etapa 7b; tipos de cartão na Etapa 8b): Quantidade, Sim ou não e Dias sem.
// O tipo não muda depois de criado.
import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { IconLock, IconMinus, IconPlus, IconX } from "@tabler/icons-react";
import type { Jogo, RotinaApp } from "../app/dados";
import { useSessao } from "../app/sessao";
import { apagarRotina, gravarRotina, incluirNoHoje, novoId, rotinaTemRegistros } from "../app/acoes";
import { useConfirmar } from "../ui/Confirmar";
import { Interruptor } from "../ui/Foco";
import { AREAS, FRASES_TRAVA, ehSono, habitoDoDiasSem, horasDoSono, mudouOQueConta, type Area } from "../jogo";

export const FRASE_NOME_DO_SONO = "O Sono precisa começar com 'Sono' para ter Deitei e Acordei.";
import { NOME_AREA } from "../ui/textos";

export type TipoNovo = "quantidade" | "simnao" | "evitar" | "sono";

/** Sono: de 15 em 15 minutos, de 1h a 12h. No banco, minutos; na tela, sempre horas. */
export const SONO_PASSO = 15, SONO_MIN = 60, SONO_MAX = 720;
export const textoDoSono = (min: number) => `${horasDoSono(min)} de sono`;
/** Muda a meta ou o mínimo do Sono: dentro de 1h a 12h, e o mínimo nunca passa da meta. */
export function passoDoSono(meta: number, minimo: number, qual: "meta" | "minimo", delta: number) {
  const lim = (v: number) => Math.min(SONO_MAX, Math.max(SONO_MIN, v));
  if (qual === "meta") { const m = lim(meta + delta); return { meta: Math.max(m, minimo), minimo }; }
  return { meta, minimo: Math.min(lim(minimo + delta), meta) };
}
export const tipoDoEditor = (r: RotinaApp): TipoNovo => (r.tipo === "evitar" ? "evitar" : r.unidade ? "quantidade" : "simnao");

const UNIDADES = [["paginas", "páginas"], ["copos", "copos"], ["min", "minutos"], ["km", "km"], ["vezes", "vezes"]] as const;

export function EditarRotina({ jogo, rotina, fechar, tipoNovo = "simnao" }: { jogo: Jogo; rotina: RotinaApp | null; fechar: () => void; tipoNovo?: TipoNovo }) {
  const { sync } = useSessao();
  const tipo: TipoNovo = rotina ? tipoDoEditor(rotina) : tipoNovo === "sono" ? "quantidade" : tipoNovo;
  const novoSono = !rotina && tipoNovo === "sono";
  // o Sono é reconhecido pelo nome: trocar o nome tiraria o Deitei e o Acordei
  const sono = !!rotina && ehSono(rotina as never);
  const novoSonoTrava = !rotina && tipoNovo === "sono";
  const todas = (jogo.tabelas.rotinas as unknown as RotinaApp[]);
  const [f, setF] = useState(() => ({
    nome: rotina ? (tipo === "evitar" ? habitoDoDiasSem(rotina.nome) : rotina.nome) : novoSono ? "Sono" : "", area: (rotina?.area ?? "corpo") as Area,
    versao_completa: rotina?.versao_completa ?? (novoSono ? textoDoSono(450) : ""), versao_minima: rotina?.versao_minima ?? (novoSono ? textoDoSono(360) : ""),
    unidade: (rotina?.unidade as string | null) ?? (novoSono ? "min" : tipo === "quantidade" ? "paginas" : ""),
    quantidade_completa: rotina?.quantidade_completa != null ? String(rotina.quantidade_completa) : novoSono ? "450" : "",
    quantidade_minima: rotina?.quantidade_minima != null ? String(rotina.quantidade_minima) : novoSono ? "360" : "",
    conta_para_o_dia: rotina?.conta_para_o_dia ?? false, combo_id: (rotina?.combo_id as string | null) ?? "", ativa: rotina?.ativa ?? true,
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  // modo Sono: quantidade em minutos com o nome começando por "Sono" (o cartão da lua)
  const modoSono = tipo === "quantidade" && ehSono({ nome: f.nome, unidade: f.unidade || null } as never);
  const metaSono = Number(f.quantidade_completa) || 450, minSono = Number(f.quantidade_minima) || 360;
  const mudarSono = (qual: "meta" | "minimo", delta: number) => {
    const n = passoDoSono(metaSono, minSono, qual, delta);
    setF((x) => ({ ...x, quantidade_completa: String(n.meta), quantidade_minima: String(n.minimo), versao_completa: textoDoSono(n.meta), versao_minima: textoDoSono(n.minimo) }));
  };
  // ao entrar no modo Sono, os números e os textos ficam em horas válidas, sem digitar
  useEffect(() => {
    if (!modoSono) return;
    const n = passoDoSono(Math.round(metaSono / 15) * 15, Math.round(minSono / 15) * 15, "meta", 0);
    setF((x) => ({ ...x, quantidade_completa: String(n.meta), quantidade_minima: String(n.minimo), versao_completa: textoDoSono(n.meta), versao_minima: textoDoSono(n.minimo) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modoSono]);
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
    tipo === "evitar" ? (!f.nome.trim() ? "Escreva o hábito: Dias sem ___." : contaFinal && outrasQueContam >= 3 ? "Já há 3 rotinas que contam para o dia. Tire uma antes." : null)
      : !f.nome.trim() || !f.versao_completa.trim() || !f.versao_minima.trim() ? "Preencha o nome e as duas versões."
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
    const habito = f.nome.trim();
    const idNovo = rotina?.id ?? novoId();
    await gravarRotina(sync, todas, versoes, {
      id: idNovo, nome: tipo === "evitar" ? `Dias sem ${habito}` : habito, area: f.area,
      ...(rotina ? {} : { tipo: tipo === "evitar" ? "evitar" : "fazer" }),
      versao_completa: tipo === "evitar" ? `Um dia sem ${habito}` : f.versao_completa.trim(),
      versao_minima: tipo === "evitar" ? `Um dia sem ${habito}` : f.versao_minima.trim(),
      unidade: f.unidade || null,
      quantidade_completa: f.unidade ? Number(f.quantidade_completa) : null,
      quantidade_minima: f.unidade ? Number(f.quantidade_minima) : null,
      conta_para_o_dia: f.conta_para_o_dia, combo_id: combo, ordem_no_combo: ordem, ativa: f.ativa,
    }, jogo.hoje);
    if (!rotina) await incluirNoHoje(sync, jogo.preferencias.cartoes_hoje, [idNovo]);
    fechar();
  };
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="folha folha-alta" role="dialog" aria-modal="true" aria-labelledby="t-rot" onSubmit={salvar}>
        <div className="folha-cab">
          <h2 id="t-rot">{rotina ? `Editar ${rotina.nome}` : novoSono ? "Novo cartão · Sono" : tipo === "evitar" ? "Novo cartão · Dias sem" : tipo === "quantidade" ? "Novo cartão · Quantidade" : "Novo cartão · Sim ou não"}</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        {tipo === "evitar" ? (
          <div><label className="rotulo" htmlFor="r-nome">Dias sem ___</label>
            <input id="r-nome" className="campo" value={f.nome} maxLength={50} placeholder="doce" onChange={(e) => set("nome", e.target.value)} />
            <span className="legenda">Conta os dias no mês em que você ficou sem. Escorregar não zera nada.</span></div>
        ) : (
          <div><label className="rotulo" htmlFor="r-nome">Nome</label>
            {sono || novoSonoTrava ? (
              <>
                <div className="campo-travado">
                  <input id="r-nome" className="campo" value={f.nome} readOnly aria-describedby="r-nome-trava" />
                  <IconLock size={18} stroke={1.8} aria-hidden="true" />
                </div>
                <span id="r-nome-trava" className="legenda">{FRASE_NOME_DO_SONO}</span>
              </>
            ) : <input id="r-nome" className="campo" value={f.nome} maxLength={60} onChange={(e) => set("nome", e.target.value)} />}</div>
        )}
        <div><label className="rotulo" htmlFor="r-area">Área</label>
          <select id="r-area" className="campo" value={f.area} onChange={(e) => set("area", e.target.value as Area)}>
            {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
          </select></div>
        {tipo !== "evitar" && !modoSono && <>
        <div><label className="rotulo" htmlFor="r-comp">Versão completa</label>
          <input id="r-comp" className="campo" value={f.versao_completa} maxLength={120} onChange={(e) => set("versao_completa", e.target.value)} /></div>
        <div><label className="rotulo" htmlFor="r-min">Versão mínima</label>
          <input id="r-min" className="campo" value={f.versao_minima} maxLength={120} onChange={(e) => set("versao_minima", e.target.value)} /></div>
        </>}
        {tipo === "quantidade" && !modoSono && <div><label className="rotulo" htmlFor="r-uni">Unidade</label>
          <select id="r-uni" className="campo" value={f.unidade} onChange={(e) => set("unidade", e.target.value)}>
            {UNIDADES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select></div>}
        {modoSono && (
          <div className="dois sono-passos">
            {([["meta", "Meta da noite", metaSono], ["minimo", "Mínimo da noite", minSono]] as const).map(([qual, rotulo, v]) => {
              const nome = qual === "meta" ? "a meta da noite" : "o mínimo da noite";
              const prox = (d: number) => passoDoSono(metaSono, minSono, qual, d);
              const travadoMenos = qual === "meta" ? prox(-SONO_PASSO).meta === metaSono : prox(-SONO_PASSO).minimo === minSono;
              const travadoMais = qual === "meta" ? prox(SONO_PASSO).meta === metaSono : prox(SONO_PASSO).minimo === minSono;
              return (
                <div key={qual} role="group" aria-labelledby={`r-sono-${qual}`}>
                  <span id={`r-sono-${qual}`} className="rotulo">{rotulo}</span>
                  <div className="passos">
                    <button type="button" className="redondo alvo-44" aria-label={`Diminuir ${nome} em 15 minutos`} disabled={travadoMenos} onClick={() => mudarSono(qual, -SONO_PASSO)}><IconMinus size={18} stroke={1.9} aria-hidden="true" /></button>
                    <output className="passos-valor" aria-live="polite" aria-label={`${rotulo}: ${horasDoSono(v)}`}>{horasDoSono(v)}</output>
                    <button type="button" className="redondo alvo-44" aria-label={`Aumentar ${nome} em 15 minutos`} disabled={travadoMais} onClick={() => mudarSono(qual, SONO_PASSO)}><IconPlus size={18} stroke={1.9} aria-hidden="true" /></button>
                  </div>
                </div>
              );
            })}
            <span className="legenda" style={{ gridColumn: "1 / -1" }}>Completa: {f.versao_completa} · mínima: {f.versao_minima}. O mínimo nunca passa da meta.</span>
          </div>
        )}
        {f.unidade && !modoSono && (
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
        {rotina && <Interruptor rotulo="Ativa" descricao={f.ativa ? "Em uso. Desligada, sai do Hoje a partir de hoje; os dias anteriores ficam como estão." : FRASES_TRAVA.desativarRotina} ligado={f.ativa} mudar={(v) => set("ativa", v)} />}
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
