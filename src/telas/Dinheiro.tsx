// Dinheiro (Etapa 8e, tela 07): a meta de guardar do ano, o lançamento do mês e o mês a mês.
// Valores em dinheiro nunca usam o dourado, que é só do ouro.
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconChevronLeft, IconTrendingUp } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import type { Jogo } from "../app/dados";
import { lancarDinheiro } from "../app/acoes";
import { dinheiroMesAMes, leituraDoDinheiro, mesesParaLancar, planoDinheiro, podeLancar, type Dia } from "../jogo";
import { IconeBrilho } from "../ui/Icones";
import { NOME_AREA, numero } from "../ui/textos";
import { LevarAoClaude } from "./Cartoes";
import { pctTexto } from "./Metas";
import { ContasDoMes } from "./Contas";
import "./dinheiro.css";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (d: Dia) => MESES[Number(d.slice(5, 7)) - 1];
const Maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const reais = (n: number) => `R$ ${numero(Math.round(n))}`;
/** "1.800", "1800,50" e "1.800,50" viram número; o resto, NaN. */
export const lerReais = (t: string) => {
  const limpo = t.replace(/R\$\s?/i, "").trim();
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return NaN;
  return Number(limpo.replace(/\./g, "").replace(",", "."));
};

export function Dinheiro({ jogo }: { jogo: Jogo }) {
  const navegar = useNavigate();
  const ano = Number(jogo.hoje.slice(0, 4));
  const meta = jogo.metas.filter((m) => !m.arquivada && Number(m.ano) === ano && m.contagem === "dinheiro").sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))[0];
  return (
    <main className="conteudo estreito dinheiro t-duas" aria-labelledby="t-dinheiro">
      <div className="agenda-topo">
        <button type="button" className="redondo" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar("/"))}>
          <IconChevronLeft size={22} stroke={1.8} aria-hidden="true" />
        </button>
        <span className="pilula estatica">{ano}</span>
      </div>
      <div>
        <h1 id="t-dinheiro">Dinheiro</h1>
        {meta && <span className="apoio">Meta de {ano}: {meta.titulo.charAt(0).toLowerCase() + meta.titulo.slice(1)}</span>}
      </div>
      {meta ? <ComMeta jogo={jogo} meta={meta} /> : (
        <section className="cartao" aria-labelledby="t-sem-meta">
          <h2 id="t-sem-meta">Crie sua meta de guardar</h2>
          <span className="apoio">Com uma meta de dinheiro do ano, esta tela mostra quanto já guardou, quanto falta e quanto guardar por mês.</span>
          <Link to="/metas/nova?area=financas&contagem=dinheiro" className="botao botao-principal">Criar a meta de guardar</Link>
        </section>
      )}
      {!meta && <ContasDoMes jogo={jogo} />}
    </main>
  );
}

function ComMeta({ jogo, meta }: { jogo: Jogo; meta: Jogo["metas"][number] }) {
  const alvo = Number(meta.alvo);
  const ano = Number(jogo.hoje.slice(0, 4));
  const plano = useMemo(() => planoDinheiro(alvo, jogo.dinheiro, jogo.hoje), [alvo, jogo.dinheiro, jogo.hoje]);
  const resumo = [
    `Meta de ${ano}: guardar ${reais(alvo)}.`,
    `Guardado até agora: ${reais(plano.guardado)} (${pctTexto(plano.pct)}% da meta). Faltam ${reais(plano.faltam)}.`,
    plano.porMes != null && plano.meses > 0 ? `Para bater a meta: ${reais(plano.porMes)} por mês nos ${plano.meses} meses que faltam.` : "",
    "Mês a mês: " + dinheiroMesAMes(jogo.dinheiro, ano).map((v, i) => `${MESES[i].slice(0, 3)} ${v == null ? "—" : reais(v)}`).join(", ") + ".",
    "Me ajude a pensar num jeito realista de chegar lá.",
  ].filter(Boolean).join("\n");
  return (
    <>
      <section className="cartao" aria-labelledby="t-meta-din">
        <div className="cartao-cab">
          <div><IconeBrilho nome="carteira" tamanho={30} /><h2 id="t-meta-din">{meta.titulo}</h2></div>
          <span className="pilula estatica">{NOME_AREA[meta.area]}</span>
        </div>
        <div>
          <span className="apoio">Já guardado</span>
          <div className="din-grande">{reais(plano.guardado)}</div>
        </div>
        <div className="barra-xp fina" role="img" aria-label={`${pctTexto(plano.pct)}% da meta`}><div style={{ width: `${plano.pct}%` }} /></div>
        <div className="din-linha"><span className="apoio">{pctTexto(plano.pct)}% da meta</span><span className="apoio">{plano.faltam > 0 ? `faltam ${reais(plano.faltam)}` : "meta batida"}</span></div>
        {plano.faltam > 0 && plano.porMes != null && plano.periodo && (
          <div className="din-ritmo">
            <span className="apoio">Para bater a meta</span>
            <b>{reais(plano.porMes)} por mês</b>
            <span className="apoio">{plano.meses === 1 ? `no mês que falta, ${plano.periodo}` : `nos ${plano.meses} meses que faltam, ${plano.periodo}`}</span>
          </div>
        )}
      </section>
      <ContasDoMes jogo={jogo} />
      <Lancamento jogo={jogo} />
      <MesAMes jogo={jogo} alvo={alvo} />
      <section className="cartao" aria-label="Leitura e Claude">
        <div className="leitura-dados">
          <IconTrendingUp size={16} stroke={1.9} aria-hidden="true" />
          <div><span className="legenda">Leitura dos seus dados</span><p>{leituraDoDinheiro(jogo.dinheiro, ano)}</p></div>
        </div>
        <LevarAoClaude texto={resumo} nome={meta.titulo} oQue="a meta" />
      </section>
    </>
  );
}

function Lancamento({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const meses = mesesParaLancar(jogo.hoje).filter((m) => podeLancar(m, jogo.hoje));
  const [mes, setMes] = useState<Dia>(meses[meses.length - 1]);
  const existente = jogo.dinheiro.find((x) => x.mes.slice(0, 7) === mes.slice(0, 7));
  const [texto, setTexto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const valorTexto = texto ?? (existente ? numero(Number(existente.guardado)) : "");
  const valor = valorTexto.trim() === "" ? 0 : lerReais(valorTexto);
  const somar = (n: number) => { setTexto(numero((Number.isNaN(valor) ? 0 : valor) + n)); setAviso(null); };
  const nome = nomeMes(mes);
  return (
    <section className="cartao" aria-labelledby="t-lanc">
      <h2 id="t-lanc">{Maiuscula(nome)}</h2>
      {meses.length > 1 && (
        <div className="chips-quebra" role="radiogroup" aria-label="Mês do lançamento">
          {meses.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={m === mes} className={`pilula${m === mes ? " ativa" : ""}`}
              onClick={() => { setMes(m); setTexto(null); setAviso(null); }}>{nomeMes(m)}</button>
          ))}
        </div>
      )}
      <div>
        <label className="apoio" htmlFor="din-valor">Quanto você guardou em {nome}?</label>
        <div className="din-campo">
          <span aria-hidden="true">R$</span>
          <input id="din-valor" className="campo" inputMode="decimal" autoComplete="off" value={valorTexto} placeholder="0"
            aria-invalid={Number.isNaN(valor)} onChange={(e) => { setTexto(e.target.value); setAviso(null); }} />
        </div>
      </div>
      <div className="chips-quebra">
        {[100, 500, 1000].map((n) => <button key={n} type="button" className="pilula" onClick={() => somar(n)}>+ {reais(n)}</button>)}
      </div>
      <span className="legenda">Um lançamento por mês. Você pode corrigir o valor até o fim do mês seguinte.</span>
      {Number.isNaN(valor) && <span className="legenda" role="alert">Escreva só o valor, por exemplo 1.800 ou 1800,50.</span>}
      <button type="button" className="botao botao-principal" disabled={!sync || Number.isNaN(valor) || valorTexto.trim() === ""}
        onClick={async () => {
          if (!sync) return;
          const ok = await lancarDinheiro(sync, mes, valor, jogo.hoje, existente);
          setTexto(null);
          setAviso(ok ? `${Maiuscula(nome)} salvo: ${reais(valor)}.` : "O prazo para este mês já passou.");
        }}>Salvar {nome}</button>
      <span className="legenda" role="status">{aviso ?? ""}</span>
    </section>
  );
}

function MesAMes({ jogo, alvo }: { jogo: Jogo; alvo: number }) {
  const ano = Number(jogo.hoje.slice(0, 4));
  const valores = dinheiroMesAMes(jogo.dinheiro, ano);
  const ritmo = alvo / 12;
  const maior = Math.max(ritmo, ...valores.map((v) => v ?? 0));
  const passo = maior > 10000 ? 5000 : 1000;
  const topo = Math.max(passo, Math.ceil((maior * 1.2) / passo) * passo);
  const H = 150;
  const rotulo = `Guardado por mês em ${ano}: ` + valores.map((v, i) => `${MESES[i]} ${v == null ? "sem lançamento" : reais(v)}`).join(", ") + `. Ritmo da meta: ${reais(ritmo)} por mês.`;
  return (
    <section className="cartao" aria-labelledby="t-mam">
      <h2 id="t-mam">Mês a mês</h2>
      <div className="din-grafico" role="img" aria-label={rotulo} style={{ height: H + 26 }}>
        <div className="din-ritmo-linha" style={{ bottom: 26 + (ritmo / topo) * H }} aria-hidden="true"><span>ritmo {reais(ritmo)}</span></div>
        {valores.map((v, i) => (
          <div key={i} className="din-col" aria-hidden="true">
            <div className={`din-barra${v == null ? " vazia" : ""}`} style={{ height: v == null ? 2 : Math.max(2, (v / topo) * H) }} />
            <span>{MESES[i].slice(0, 3)}</span>
          </div>
        ))}
      </div>
      <span className="apoio">Eixo de R$ 0 a {reais(topo)}. Lançamentos seus, até {jogo.hoje.slice(8, 10)}/{jogo.hoje.slice(5, 7)}.</span>
    </section>
  );
}
