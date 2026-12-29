// Subtelas do jogo em Ajustes (Etapa 7b): Corrigir ontem, Coringas, Árvore da
// rodada e Como o jogo conta. Tudo pelo prazo de correção da parte 7a.
import { useState, type FormEvent } from "react";
import { useModoJogo } from "../app/modoJogo";

import { Link, useParams } from "react-router-dom";
import { IconChevronRight } from "@tabler/icons-react";
import type { Jogo, RotinaApp } from "../app/dados";
import { useSessao } from "../app/sessao";
import { concluirMissao, definirPrincipal, marcarRotina, plantar, somarQuantidade, usarCoringa } from "../app/acoes";
import { ULTIMO_PARAGRAFO_REGRAS, regrasDoJogo } from "../app/regras";
import {
  AREAS, CORINGAS_POR_MES, FRASES_TRAVA, OURO, coringasDisponiveis, diaLocal, especieDaRodada, mesDe, missaoPrincipal,
  podeCorrigir, podeUsarCoringa, registroDoDia, rotinasMinimasNoDia, rotinasNoDia, rotinaFeita, somarDias, statusDoDia,
  versaoFeita, ehSono, horasDoSono, type Area, type Dia,
} from "../jogo";
import { ESPECIES, NOME_FASE, especiePorSlug } from "../floresta/especies";
import { Subtela } from "../ui/Subtela";
import { NOME_AREA, dataCurta, dataLonga, nomeDoMes, numero } from "../ui/textos";
import { Travado } from "./Detalhes";
import { ArvoreDaRodada } from "./ArvoreEBau";

const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const nomeDoDia = (dia: Dia) => SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()];
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** O que falta para o dia vencer, em palavras: "a missão principal e Leitura". */
export function faltasDoDia(jogo: Jogo, dia: Dia) {
  const r = jogo.registros;
  const s = statusDoDia(r, dia);
  const faltas: string[] = [];
  if (!s.principal) faltas.push("a missão principal");
  for (const rot of rotinasMinimasNoDia(r, dia)) {
    if (!rotinaFeita(r, rot, dia)) faltas.push((rot as RotinaApp).nome ?? "rotina");
  }
  return faltas;
}

const juntar = (lista: string[]) => (lista.length <= 1 ? lista.join("") : `${lista.slice(0, -1).join(", ")} e ${lista.at(-1)}`);

/** "Dia vencido", "Coberto por coringa" ou "Dia não vencido · falta Leitura". */
export function resumoDoDia(jogo: Jogo, dia: Dia, ligado = true) {
  const s = statusDoDia(jogo.registros, dia);
  // sem o jogo, o dia é descrito pelo que foi feito
  if (!ligado) return feitosDoDia(s);
  if (s.vencidoPorMerito) return "Dia vencido";
  if (s.coringa) return "Coberto por coringa";
  return `Dia não vencido · falta ${juntar(faltasDoDia(jogo, dia))}`;
}

/** "Missão principal feita · 2 de 3 rotinas feitas" (modo jogo desligado). */
function feitosDoDia(s: ReturnType<typeof statusDoDia>) {
  const rm = s.rotinaMinima;
  return `Missão principal ${s.principal ? "feita" : "a fazer"} · ${rm.feitas} de ${rm.total} ${rm.total === 1 ? "rotina feita" : "rotinas feitas"}`;
}

// ---------- Corrigir ontem ----------

export function CorrigirDia({ jogo }: { jogo: Jogo }) {
  const { dia: param } = useParams();
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const hoje = jogo.hoje;
  const dia = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : somarDias(hoje, -1);
  const prazo = podeCorrigir(dia, hoje, jogo.baus);
  const titulo = dia === hoje ? "Corrigir hoje" : dia === somarDias(hoje, -1) ? "Corrigir ontem" : "Corrigir um dia";
  if (!prazo.pode || !sync) {
    return (
      <Subtela titulo={titulo} apoio={dataLonga(dia)}>
        <section className="cartao" aria-labelledby="t-subtela">
          <Travado rotulo={maiuscula(dataCurta(dia))} valor={resumoDoDia(jogo, dia, ligado)} />
          <span className="trava-frase">{prazo.motivo}</span>
        </section>
      </Subtela>
    );
  }
  const s = statusDoDia(jogo.registros, dia);
  const faltas = faltasDoDia(jogo, dia);
  const rodape = !ligado
    ? `${maiuscula(nomeDoDia(dia))}: ${feitosDoDia(s).toLowerCase()}.`
    : s.vencidoPorMerito
    ? `Com isso, ${nomeDoDia(dia)} fica vencido · +${OURO.diaVencido} ouro.`
    : s.coringa
      ? `${maiuscula(nomeDoDia(dia))} está coberto pelo coringa e conta como vencido · +${OURO.diaVencido} ouro.`
      : `Para vencer ${nomeDoDia(dia)}, falta ${juntar(faltas)}.`;
  return (
    <Subtela titulo={titulo} apoio={FRASES_TRAVA.corrigirOntem}>
      <section className="cartao" aria-labelledby="t-cor-dia">
        <div>
          <h2 id="t-cor-dia">{maiuscula(dataLonga(dia))}</h2>
          <span className="apoio">{resumoDoDia(jogo, dia, ligado)}</span>
        </div>
      </section>
      <Principal jogo={jogo} dia={dia} />
      <RotinasDoDia jogo={jogo} dia={dia} />
      {ligado && <CoringaDoDia jogo={jogo} dia={dia} />}
      <p className={`cartao rodape-resultado${ligado && s.vencido ? " vencido" : ""}`} role="status" aria-live="polite">{rodape}</p>
    </Subtela>
  );
}

function Principal({ jogo, dia }: { jogo: Jogo; dia: Dia }) {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const [titulo, setTitulo] = useState("");
  const [area, setArea] = useState<Area | "">("");
  if (!sync) return null;
  const hoje = jogo.hoje;
  const atual = missaoPrincipal(jogo.registros.missoes, dia) as (typeof jogo.missoes)[number] | null;
  if (atual) {
    const feita = atual.status === "feita" && !!atual.feita_em && diaLocal(atual.feita_em) <= dia;
    return (
      <section className="cartao" aria-labelledby="t-cor-princ">
        <h2 id="t-cor-princ">Missão principal</h2>
        <div className="cartao-cab">
          <div style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
            <span>{atual.titulo}</span>
            <span className="legenda">{feita ? "concluída" : "não concluída"}{atual.area ? ` · ${NOME_AREA[atual.area]}` : ""}</span>
          </div>
          <button type="button" className={feita ? "botao" : "botao botao-principal"} onClick={() => concluirMissao(sync, atual.id, !feita, dia, hoje)}>
            {feita ? "Reabrir" : "Concluir"}
          </button>
        </div>
        {dia !== hoje && <span className="trava-frase">{FRASES_TRAVA.principalDeOntem}</span>}
      </section>
    );
  }
  // sem principal: as missões abertas e as feitas naquele dia (fora a principal de hoje)
  const opcoes = jogo.missoes.filter((m) =>
    (m.status === "aberta" && !(m.data_planejada === hoje && m.posicao_top3 === 1)) ||
    (m.status === "feita" && !!m.feita_em && diaLocal(m.feita_em) === dia));
  const criar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    await definirPrincipal(sync, jogo.registros.missoes, dia, null, titulo, area || null);
    setTitulo("");
  };
  return (
    <section className="cartao" aria-labelledby="t-cor-princ">
      <h2 id="t-cor-princ">Escolher a missão principal</h2>
      <span className="apoio">Este dia ficou sem missão principal. Escolha a que você fez.</span>
      {opcoes.length > 0 && (
        <div className="lista">
          {opcoes.map((m) => (
            <button key={m.id} type="button" className="linha-escolha" onClick={() => definirPrincipal(sync, jogo.registros.missoes, dia, m.id)}>
              <span>{m.titulo}</span>
              <span className="legenda">{m.status === "feita" ? "feita neste dia" : "aberta"}{m.area ? ` · ${NOME_AREA[m.area]}` : ""}</span>
            </button>
          ))}
        </div>
      )}
      <form className="grupo" onSubmit={criar}>
        <label className="rotulo" htmlFor="cor-nova">Nova missão</label>
        <input id="cor-nova" className="campo" value={titulo} maxLength={140} onChange={(e) => setTitulo(e.target.value)} placeholder="O que você fez" />
        <label className="rotulo" htmlFor="cor-area">Área</label>
        <select id="cor-area" className="campo" value={area} onChange={(e) => setArea(e.target.value as Area | "")}>
          <option value="">{ligado ? "Sem área (não soma XP)" : "Sem área"}</option>
          {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
        </select>
        <button type="submit" className="botao" disabled={!titulo.trim()}>Escolher como principal</button>
      </form>
    </section>
  );
}

const VERSOES = [["completa", "Completa"], ["minima", "Mínima"], [null, "Não feita"]] as const;

function RotinasDoDia({ jogo, dia }: { jogo: Jogo; dia: Dia }) {
  const { sync } = useSessao();
  if (!sync) return null;
  // pela versão daquele dia: a rotina criada hoje não aparece em ontem
  const rotinas = rotinasNoDia(jogo.registros.rotinas, jogo.registros.versoes, dia).filter((x) => x.ativa) as RotinaApp[];
  const ordenadas = [...rotinas].sort((a, b) => Number(b.conta_para_o_dia) - Number(a.conta_para_o_dia));
  return (
    <section className="cartao" aria-labelledby="t-cor-rot">
      <h2 id="t-cor-rot">Rotinas</h2>
      {ordenadas.length === 0 && <span className="apoio">Nenhuma rotina valia neste dia.</span>}
      {ordenadas.map((rot) => {
        const reg = registroDoDia(jogo.registros.registros, rot.id, dia);
        const feita = versaoFeita(rot, reg);
        const nome = rot.nome ?? "Rotina";
        return (
          <div key={rot.id} className="grupo">
            <div className="status-linha">
              <span id={`cr-${rot.id}`} style={{ fontWeight: 500 }}>{nome}</span>
              <span className="legenda">{rot.conta_para_o_dia ? "conta para o dia" : "não conta para o dia"}</span>
            </div>
            <div className="chips-quebra" role="radiogroup" aria-labelledby={`cr-${rot.id}`} style={{ flexDirection: "row" }}>
              {VERSOES.map(([v, rotulo]) => (
                <button key={rotulo} type="button" role="radio" aria-checked={feita === v} className={`pilula${feita === v ? " ativa" : ""}`}
                  onClick={() => feita !== v && marcarRotina(sync, rot, dia, v)}>{rotulo}</button>
              ))}
            </div>
            {rot.unidade && (
              <div className="status-linha">
                {ehSono(rot as never) ? <>
                  {/* o Sono aparece sempre em horas (no banco, minutos) */}
                  <span className="apoio">{horasDoSono(reg?.quantidade ?? 0)} · mínima {horasDoSono(rot.quantidade_minima ?? 0)}, completa {horasDoSono(rot.quantidade_completa ?? 0)}</span>
                  <span className="botoes" style={{ flexWrap: "nowrap" }}>
                    <button type="button" className="pilula alvo-44" aria-label={`Somar 0h15 em ${nome}`} onClick={() => somarQuantidade(sync, rot, dia, reg, 15)}>+0h15</button>
                    <button type="button" className="pilula alvo-44" aria-label={`Somar 1h em ${nome}`} onClick={() => somarQuantidade(sync, rot, dia, reg, 60)}>+1h</button>
                  </span>
                </> : <>
                <span className="apoio">{numero(reg?.quantidade ?? 0)} {rot.unidade === "paginas" ? "páginas" : rot.unidade} · mínima {numero(rot.quantidade_minima ?? 0)}, completa {numero(rot.quantidade_completa ?? 0)}</span>
                <span className="botoes" style={{ flexWrap: "nowrap" }}>
                  <button type="button" className="pilula alvo-44" aria-label={`Somar 1 em ${nome}`} onClick={() => somarQuantidade(sync, rot, dia, reg, 1)}>+1</button>
                  <button type="button" className="pilula alvo-44" aria-label={`Somar 5 em ${nome}`} onClick={() => somarQuantidade(sync, rot, dia, reg, 5)}>+5</button>
                </span>
                </>}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function CoringaDoDia({ jogo, dia }: { jogo: Jogo; dia: Dia }) {
  const { sync } = useSessao();
  if (!sync) return null;
  const coringa = jogo.coringas.find((c) => c.data_coberta === dia);
  const pode = podeUsarCoringa(jogo.registros, dia, jogo.hoje);
  if (!coringa && !pode.pode) return null;
  const sobram = coringasDisponiveis(jogo.registros.coringas, mesDe(dia));
  return (
    <section className="cartao" aria-labelledby="t-cor-cor">
      <h2 id="t-cor-cor">Coringa</h2>
      <div className="cartao-cab">
        <span className="apoio">{coringa ? "Este dia está coberto por coringa." : `Sobram ${sobram} de ${CORINGAS_POR_MES} em ${nomeDoMes(dia)}.`}</span>
        {coringa
          ? <button type="button" className="botao" onClick={() => sync.apagar("coringas", coringa.id)}>Desfazer coringa</button>
          : <button type="button" className="botao" onClick={() => usarCoringa(sync, dia)}>Usar coringa</button>}
      </div>
    </section>
  );
}

// ---------- Coringas ----------

export function AjustesCoringas({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const hoje = jogo.hoje;
  const t = jogo.temporada;
  const usados = CORINGAS_POR_MES - coringasDisponiveis(jogo.registros.coringas, mesDe(hoje));
  const lista = jogo.coringas.filter((c) => c.data_coberta >= t.inicio && c.data_coberta <= t.fim).sort((a, b) => b.data_coberta.localeCompare(a.data_coberta));
  const opcoes = [hoje, somarDias(hoje, -1)].map((d) => ({ dia: d, ...podeUsarCoringa(jogo.registros, d, hoje) })).filter((o) => o.pode);
  return (
    <Subtela titulo="Coringas" apoio={`${CORINGAS_POR_MES} por mês · ${usados} ${usados === 1 ? "usado" : "usados"} em ${nomeDoMes(hoje)}`}>
      <section className="cartao" aria-labelledby="t-cor-usar">
        <h2 id="t-cor-usar">Usar agora</h2>
        <span className="apoio">O coringa cobre um dia não vencido, de hoje ou de ontem, e o dia conta como vencido.</span>
        {opcoes.length === 0 && <span className="apoio">Nenhum dia para cobrir agora.</span>}
        {opcoes.map((o) => (
          <div key={o.dia} className="cartao-cab">
            <span>{o.dia === hoje ? "Hoje" : "Ontem"}, {dataCurta(o.dia)}</span>
            <button type="button" className="botao" onClick={() => sync && usarCoringa(sync, o.dia)}>Usar coringa</button>
          </div>
        ))}
      </section>
      <section className="cartao" aria-labelledby="t-cor-lista">
        <h2 id="t-cor-lista">Nesta temporada</h2>
        {lista.length === 0 && <span className="apoio">Nenhum coringa usado ainda.</span>}
        <div className="lista">
          {lista.map((c) => {
            const prazo = podeCorrigir(c.data_coberta, hoje, jogo.baus);
            return (
              <div key={c.id} className="cartao-cab linha-lista">
                <span>{maiuscula(dataCurta(c.data_coberta))}</span>
                {prazo.pode
                  ? <button type="button" className="botao" aria-label={`Desfazer o coringa de ${dataCurta(c.data_coberta)}`} onClick={() => sync && sync.apagar("coringas", c.id)}>Desfazer</button>
                  : <span className="legenda">usado</span>}
              </div>
            );
          })}
        </div>
        <span className="legenda">Dá para desfazer só os de hoje e de ontem, com o baú da rodada ainda fechado.</span>
      </section>
    </Subtela>
  );
}

// ---------- Árvore da rodada ----------

export function AjustesArvore({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const rodada = jogo.rodada;
  const res = rodada ? jogo.resultados[rodada - 1] : null;
  const atualSlug = res ? especieDaRodada(jogo.plantios, res.domingo) ?? ESPECIES[0].slug : ESPECIES[0].slug;
  const [escolha, setEscolha] = useState(atualSlug);
  if (!rodada || !res) {
    return (
      <Subtela titulo="Árvore da rodada">
        <section className="cartao"><span className="apoio">A primeira árvore é escolhida quando a temporada começar.</span></section>
      </Subtela>
    );
  }
  const proxima = rodada < jogo.rodadasTotal ? jogo.resultados[rodada] : null;
  const proximaSlug = proxima ? especieDaRodada(jogo.plantios, proxima.domingo) ?? atualSlug : null;
  const atual = jogo.arvores.find((a) => a.atual);
  const passadas = jogo.arvores.filter((a) => a.rodada < rodada).sort((a, b) => b.rodada - a.rodada);
  return (
    <Subtela titulo="Árvore da rodada" apoio={`Rodada ${rodada}: ${especiePorSlug(atualSlug).nome}${atual ? `, ${NOME_FASE[atual.fase]}` : ""}.${proximaSlug ? ` Próxima: ${especiePorSlug(proximaSlug).nome}.` : ""}`}>
      <ArvoreDaRodada jogo={jogo} rodada={rodada} escolha={escolha} onEscolher={setEscolha} />
      <button type="button" className="botao botao-principal" disabled={escolha === atualSlug || !sync}
        onClick={() => sync && plantar(sync, jogo.temporadaId, res.domingo, escolha)}>
        {escolha === atualSlug ? `${especiePorSlug(atualSlug).nome} nesta rodada` : `Trocar para ${especiePorSlug(escolha).nome}`}
      </button>
      <span className="legenda">Trocar a espécie muda só a árvore desta rodada; o jeito dela (a variação) fica.</span>
      {passadas.length > 0 && (
        <section className="cartao" aria-labelledby="t-arv-pass">
          <h2 id="t-arv-pass">Rodadas passadas</h2>
          <div className="lista">
            {passadas.map((a) => (
              <div key={a.rodada} className="cartao-cab linha-lista">
                <span>Rodada {a.rodada} · {especiePorSlug(a.especie).nome}</span>
                <span className="legenda">{NOME_FASE[a.fase]}</span>
              </div>
            ))}
          </div>
          <span className="legenda">As árvores das rodadas passadas ficam como estão.</span>
        </section>
      )}
    </Subtela>
  );
}

// ---------- Como o jogo conta ----------

export function ComoOJogoConta({ total }: { total: number }) {
  const blocos = regrasDoJogo(total);
  return (
    <Subtela titulo="Como o jogo conta" apoio="As regras de pontuação, só para ler.">
      {blocos.map((b) => (
        <section key={b.id} className="cartao" aria-labelledby={`r-${b.id}`}>
          <h2 id={`r-${b.id}`}>{b.titulo}</h2>
          <ul className="lista-regras">
            {b.itens.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      ))}
      <p className="apoio">{ULTIMO_PARAGRAFO_REGRAS}</p>
    </Subtela>
  );
}

/** Link "Veja Como o jogo conta" (rodapé da Temporada). */
export const LinkRegras = () => (
  <Link to="/ajustes/regras" className="linha-link">Como o jogo conta <IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></Link>
);
