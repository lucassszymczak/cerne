// Cartão de rotinas do Hoje: a rotina com quantidade em destaque e as demais em linhas.
import { useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowBackUp, IconPlayerPlayFilled, IconTrendingUp } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { marcarRotina, somarQuantidade } from "../app/acoes";
import type { Jogo, RotinaApp } from "../app/dados";
import { domingoDe, ehSono, ehSemanaLeve, registroDoDia, rotinaNaSemana, versaoFeita, type Area } from "../jogo";
import { IconeBrilho, type NomeIcone } from "../ui/Icones";
import { Check, Explica } from "../ui/Jogo";
import { NOME_AREA } from "../ui/textos";

const POR_AREA: Partial<Record<Area, NomeIcone>> = { corpo: "halter", fe: "chama", conhecimento: "livro", marido: "balao", pai: "paiEFilho" };
export function iconeDaRotina(r: { nome: string; area: Area }): NomeIcone {
  const n = r.nome.toLowerCase();
  if (n.includes("treino")) return "halter";
  if (n.includes("ora")) return "chama";
  if (n.includes("leitura") || n.includes("ler")) return "livro";
  if (n.includes("conversa")) return "balao";
  if (n.includes("brinc") || n.includes("filho")) return "paiEFilho";
  return POR_AREA[r.area] ?? "alvo";
}

const UNIDADE: Record<string, [string, string]> = { paginas: ["página", "páginas"], min: ["min", "min"], km: ["km", "km"], vezes: ["vez", "vezes"] };
const un = (u: string | null | undefined, n: number) => (u ? UNIDADE[u]?.[n === 1 ? 0 : 1] ?? u : "");

export function CartaoRotinas({ jogo }: { jogo: Jogo }) {
  const { hoje, rotinas, combos, registros, temporada, rodada } = jogo;
  if (rotinas.length === 0) return null;
  const domingo = domingoDe(hoje);
  const leve = rodada != null && ehSemanaLeve(temporada, rodada);
  const feita = (r: RotinaApp) => versaoFeita(r, registroDoDia(registros.registros, r.id, hoje));
  const destaque = rotinas.find((r) => r.unidade && r.unidade !== "min" && r.quantidade_completa != null);
  const resto = rotinas.filter((r) => r !== destaque);
  const grupos = [
    ...combos.slice().sort((a, b) => (a.periodo === "manha" ? -1 : 1) - (b.periodo === "manha" ? -1 : 1)).map((c) => ({
      nome: `Combo da ${c.periodo === "manha" ? "manhã" : "noite"}`, chave: c.id,
      itens: resto.filter((r) => r.combo_id === c.id).sort((a, b) => (a.ordem_no_combo ?? 0) - (b.ordem_no_combo ?? 0)),
      todos: rotinas.filter((r) => r.combo_id === c.id),
    })),
    { nome: "Avulsas", chave: "avulsas", itens: resto.filter((r) => !r.combo_id || !combos.some((c) => c.id === r.combo_id)), todos: [] as RotinaApp[] },
  ].filter((g) => g.itens.length > 0);
  const manha = combos.find((c) => c.periodo === "manha");
  const doManha = manha ? rotinas.filter((r) => r.combo_id === manha.id) : [];
  return (
    <section className="cartao" aria-labelledby="t-rotinas">
      <div className="cartao-cab">
        <h2 id="t-rotinas">Rotinas</h2>
        <span className="pilula">{rotinas.filter((r) => feita(r)).length} de {rotinas.length}
          {doManha.length > 0 && ` · combo da manhã ${doManha.filter((r) => feita(r)).length} de ${doManha.length}`}</span>
      </div>
      {leve && <span className="apoio">Semana leve: a versão mínima já basta.</span>}
      {destaque && <Quantidade jogo={jogo} r={destaque} domingo={domingo} />}
      {grupos.map((g) => (
        <div key={g.chave} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="legenda">{g.nome}{g.todos.length > 1 ? ` · ${g.todos.filter((r) => feita(r)).length} de ${g.todos.length}` : ""}</span>
          {g.itens.map((r) => <LinhaRotina key={r.id} jogo={jogo} r={r} domingo={domingo} leve={leve} />)}
        </div>
      ))}
      <Explica termo="versaoMinima" />
      <Explica termo="combo" />
    </section>
  );
}

function Quantidade({ jogo, r, domingo }: { jogo: Jogo; r: RotinaApp; domingo: string }) {
  const { sync } = useSessao();
  const [desfazer, setDesfazer] = useState<number[]>([]);
  const reg = registroDoDia(jogo.registros.registros, r.id, jogo.hoje);
  const q = reg?.quantidade ?? 0;
  const meta = r.quantidade_completa ?? 0;
  const semana = rotinaNaSemana(jogo.registros, r, domingo);
  const somar = async (d: number) => {
    if (!sync) return;
    const real = Math.max(-q, d);
    await somarQuantidade(sync, r, jogo.hoje, reg, real);
    if (d > 0) setDesfazer((s) => [...s, real]);
  };
  return (
    <div className="interno">
      <div className="cartao-cab">
        <div><IconeBrilho nome={iconeDaRotina(r)} tamanho={30} /><span style={{ fontWeight: 500, fontSize: 17 }}>{r.nome}</span></div>
        <span className="pilula"><IconTrendingUp size={14} stroke={1.9} aria-hidden="true" />{semana.feitos} de 7 na semana</span>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span className="dot" style={{ fontSize: 44, lineHeight: "46px", color: "var(--acc2)", textShadow: "0 0 14px var(--acc2)" }}>{q}</span>
        <span className="apoio">de {meta} {un(r.unidade, meta)}</span>
      </div>
      <div className="segmentos" role="img" aria-label={`${q} de ${meta} ${un(r.unidade, meta)}`} style={{ gridTemplateColumns: `repeat(${Math.min(meta, 30)}, minmax(0, 1fr))` }}>
        {Array.from({ length: Math.min(meta, 30) }, (_, i) => <span key={i} className={i < Math.round((q / meta) * Math.min(meta, 30)) ? "aceso" : undefined} />)}
      </div>
      <span className="apoio">Mínima: {r.quantidade_minima} {un(r.unidade, r.quantidade_minima ?? 0)} · completa: {meta} {un(r.unidade, meta)}</span>
      <div className="botoes">
        <button type="button" className="pilula" onClick={() => somar(1)}>+1 {un(r.unidade, 1)}</button>
        <button type="button" className="pilula" onClick={() => somar(5)}>+5 {un(r.unidade, 5)}</button>
        <button type="button" className="pilula" disabled={desfazer.length === 0} onClick={async () => {
          const ult = desfazer.at(-1)!;
          setDesfazer((s) => s.slice(0, -1));
          if (sync) await somarQuantidade(sync, r, jogo.hoje, reg, -ult);
        }}><IconArrowBackUp size={14} stroke={1.9} aria-hidden="true" />Desfazer</button>
      </div>
    </div>
  );
}

function LinhaRotina({ jogo, r, domingo, leve }: { jogo: Jogo; r: RotinaApp; domingo: string; leve: boolean }) {
  const { sync } = useSessao();
  const [aberta, setAberta] = useState(false);
  const reg = registroDoDia(jogo.registros.registros, r.id, jogo.hoje);
  const v = versaoFeita(r, reg);
  const semana = rotinaNaSemana(jogo.registros, r, domingo);
  const padrao = leve ? "minima" : "completa";
  const marcar = (versao: "completa" | "minima" | null) => sync && marcarRotina(sync, r, jogo.hoje, versao);
  const sub = [NOME_AREA[r.area], v ? (v === "completa" ? "completa" : "mínima") : leve ? "mínima em destaque" : null, `${semana.feitos} de 7`].filter(Boolean).join(" · ");
  return (
    <div className="rotina">
      <div className="linha-item" style={{ minHeight: 52 }}>
        <button type="button" className="rotina-abrir" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
          <IconeBrilho nome={iconeDaRotina(r)} tamanho={28} />
          <span style={{ display: "flex", flexDirection: "column" }}><span>{r.nome}</span><span className="legenda">{sub}</span></span>
        </button>
        {v ? (
          <button type="button" className="marcar" aria-pressed="true" aria-label={`Desmarcar ${r.nome}`} onClick={() => marcar(null)}><span><Check /></span></button>
        ) : r.unidade === "min" && !ehSono(r as never) ? (
          <Link to={`/foco?rotina=${r.id}&min=45`} className="pilula" aria-label={`Começar ${r.nome} no foco`}>
            <IconPlayerPlayFilled size={13} aria-hidden="true" />{r.quantidade_completa} min
          </Link>
        ) : (
          <button type="button" className="marcar" aria-pressed="false" aria-label={`Marcar ${r.nome} (${padrao === "completa" ? "completa" : "mínima"})`} onClick={() => marcar(padrao)}><span><Check /></span></button>
        )}
      </div>
      {aberta && (
        <div className="botoes" style={{ padding: "0 0 8px 40px" }}>
          <button type="button" className={`pilula${v === "completa" ? " ativa" : ""}`} aria-pressed={v === "completa"} onClick={() => marcar(v === "completa" ? null : "completa")}>Completa · {r.versao_completa}</button>
          <button type="button" className={`pilula${v === "minima" ? " ativa" : ""}${leve ? "" : ""}`} aria-pressed={v === "minima"} onClick={() => marcar(v === "minima" ? null : "minima")}>Mínima · {r.versao_minima}</button>
        </div>
      )}
    </div>
  );
}
