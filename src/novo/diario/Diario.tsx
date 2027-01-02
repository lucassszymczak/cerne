// Diário do Novo Cerne (01/01/2027): o que foi anotado no fechamento de cada dia, com humor, energia e o
// que foi feito, mais um texto livre. Mora nas notas do fechamento: sem área, sem XP e fora do livro.
import { useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconChevronLeft, IconChevronRight, IconPencil } from "@tabler/icons-react";
import { diasComDiario, diaLocal, mesDe, notaDoRitual, rotinaFeita, somarDias, temNota, type Dia, type NotaDiario } from "../../jogo";
import type { Jogo, RotinaApp } from "../../app/dados";
import { Carinha, ENERGIAS, HUMORES } from "../../telas/Rituais";
import { dataLonga, nomeDoMes } from "../../ui/textos";
import { useNotaDoDia } from "./guardar";

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"], SEMANA_L = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const CAMPOS: Array<[keyof NotaDiario, string, string]> = [
  ["funcionou", "Funcionou", "O que deu certo hoje"], ["travou", "Travou", "O que ficou difícil, sem culpa"],
  ["amanha", "Amanhã começo por", "O primeiro passo"], ["livre", "O que mais aconteceu", "Escreva o que quiser"],
];
const mesVizinho = (mes: string, d: -1 | 1) => { const x = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5) - 1 + d, 1)); return x.toISOString().slice(0, 7); };

export default function Diario({ jogo }: { jogo: Jogo }) {
  const { dia: param } = useParams();
  const navegar = useNavigate();
  const hoje = jogo.hoje;
  const dia = param && /^\d{4}-\d{2}-\d{2}$/.test(param) && param <= hoje ? param : hoje;
  const [mes, setMes] = useState(mesDe(dia));
  const cheios = diasComDiario(jogo.rituais, jogo.checkins, mes);
  const escolher = (d: Dia) => navegar(`/diario/${d}`, { replace: true });
  return (
    <main className="n-clara n-diario" aria-label="Diário">
      <header className="n-solto">
        <p className="n-solto-num"><b className="n-diario-dias">{cheios.size}</b><span>{cheios.size === 1 ? "dia" : "dias"} no diário · {nomeDoMes(`${mes}-01`)}</span></p>
        <h1>Diário</h1>
      </header>
      <Calendario mes={mes} hoje={hoje} dia={dia} cheios={cheios} escolher={escolher} trocar={(d) => setMes(mesVizinho(mes, d))} />
      <DiaDoDiario key={dia} jogo={jogo} dia={dia} />
    </main>
  );
}

function Calendario({ mes, hoje, dia, cheios, escolher, trocar }: { mes: string; hoje: Dia; dia: Dia; cheios: Set<Dia>; escolher: (d: Dia) => void; trocar: (d: -1 | 1) => void }) {
  const primeiro = new Date(`${mes}-01T12:00:00Z`).getUTCDay();
  const total = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5), 0)).getUTCDate();
  return (
    <section className="n-v n-diario-mes" aria-labelledby="n-t-dmes">
      <div className="n-cab">
        <button type="button" className="n-b n-q" aria-label="Mês anterior" onClick={() => trocar(-1)}><IconChevronLeft size={18} stroke={1.8} aria-hidden="true" /></button>
        <h2 id="n-t-dmes" aria-live="polite">{cap(nomeDoMes(`${mes}-01`))} {mes.slice(0, 4)}</h2>
        <button type="button" className="n-b n-q" aria-label="Mês seguinte" disabled={mes >= mesDe(hoje)} onClick={() => trocar(1)}><IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></button>
      </div>
      <div className="n-diario-grade">
        {SEMANA.map((s, i) => <span key={i} className="n-diario-sem" title={SEMANA_L[i]} aria-hidden="true">{s}</span>)}
        {Array.from({ length: total }, (_, i) => {
          const d = `${mes}-${String(i + 1).padStart(2, "0")}`, tem = cheios.has(d);
          return (
            <button key={d} type="button" disabled={d > hoje} aria-pressed={d === dia} className={`${tem ? "tem" : ""}${d === hoje ? " hoje" : ""}`}
              style={i === 0 ? { gridColumnStart: primeiro + 1 } as CSSProperties : undefined}
              aria-label={`${dataLonga(d)}${d === hoje ? ", hoje" : ""}${tem ? ", com anotação" : ""}`} onClick={() => escolher(d)}>{i + 1}</button>
          );
        })}
      </div>
      <p className="n-diario-leg">Ponto: dia com anotação.</p>
    </section>
  );
}

function DiaDoDiario({ jogo, dia }: { jogo: Jogo; dia: Dia }) {
  const ritual = jogo.rituais.find((r) => r.tipo === "fechamento" && r.chave === dia);
  const salva = notaDoRitual(ritual?.notas);
  const [nota, setNota] = useState(salva);
  const [editando, setEditando] = useState(() => dia === jogo.hoje && !temNota(salva));
  const { guardar } = useNotaDoDia(dia);
  const check = jogo.checkins.find((c) => c.data === dia);
  const atual = editando ? nota : salva;
  const mudar = (k: keyof NotaDiario, v: string) => { const n = { ...nota, [k]: v }; setNota(n); guardar(n); };
  const habitos = (jogo.tabelas.rotinas as unknown as RotinaApp[]).filter((r) => rotinaFeita(jogo.registros, r, dia)).map((r) => r.nome);
  const missoes = jogo.missoes.filter((m) => m.status === "feita" && m.feita_em && diaLocal(m.feita_em) === dia).map((m) => m.titulo);
  // antes do Diário, as linhas do fechamento iam para a página do Escrever
  const pagina = !temNota(salva) && ritual && jogo.paginas.some((p) => p.data === dia && p.texto?.trim());
  const rotuloDia = dia === jogo.hoje ? "Hoje" : dia === somarDias(jogo.hoje, -1) ? "Ontem" : null;
  return (
    <section className="n-v n-diario-dia" aria-labelledby="n-t-ddia">
      <div className="n-cab">
        <h2 id="n-t-ddia">{cap(dataLonga(dia))}</h2>
        {rotuloDia && <span>{rotuloDia}</span>}
      </div>
      {(check?.humor || check?.energia) && (
        <p className="n-diario-sinais">
          {check.humor ? <span><Carinha i={check.humor - 1} tamanho={20} /> {HUMORES[check.humor - 1].nome}</span> : null}
          {check.energia ? <span>Energia {ENERGIAS[check.energia - 1].toLowerCase()} · {check.energia} de 5</span> : null}
        </p>
      )}
      {editando ? (
        <div className="n-diario-campos">
          {CAMPOS.map(([k, r, dica]) => (
            <div key={k} className={k === "livre" ? "livre" : undefined}>
              <label htmlFor={`n-d-${k}`}>{r}</label>
              <textarea id={`n-d-${k}`} rows={k === "livre" ? 4 : 1} value={nota[k]} placeholder={dica} onChange={(e) => mudar(k, e.target.value)} />
            </div>
          ))}
          <div className="n-diario-pe"><small>Salva sozinho.</small>{temNota(nota) && <button type="button" className="n-b" onClick={() => { guardar(nota); setEditando(false); }}>Pronto</button>}</div>
        </div>
      ) : temNota(atual) || temNota(nota) ? (
        <>
          <dl className="n-diario-texto">{CAMPOS.filter(([k]) => nota[k].trim()).map(([k, r]) => <div key={k}><dt>{r}</dt><dd>{nota[k]}</dd></div>)}</dl>
          <button type="button" className="n-b" onClick={() => setEditando(true)}><IconPencil size={18} stroke={1.8} aria-hidden="true" /> Editar</button>
        </>
      ) : (
        <div className="n-diario-vazio">
          <p>{pagina ? "As linhas deste dia ficaram na página do Escrever." : "Nada escrito neste dia."}</p>
          {pagina && <Link to={`/escrever/${dia}`} className="n-b">Abrir a página</Link>}
          <button type="button" className="n-b" onClick={() => setEditando(true)}>Escrever</button>
        </div>
      )}
      {(habitos.length > 0 || missoes.length > 0) && (
        <dl className="n-diario-feito">
          {missoes.length > 0 && <div><dt>Missões feitas</dt><dd>{missoes.join(" · ")}</dd></div>}
          {habitos.length > 0 && <div><dt>Hábitos feitos</dt><dd>{habitos.join(" · ")}</dd></div>}
        </dl>
      )}
    </section>
  );
}
