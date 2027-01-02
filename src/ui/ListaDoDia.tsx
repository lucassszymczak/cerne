// A lista do dia (01/01/2027): quaisquer 3 itens, entre a missão principal e as rotinas marcadas, vencem o dia.
import { ITENS_PARA_VENCER, LISTA_DO_DIA_DESDE, listaDoDia, statusDoDia, type Dia } from "../jogo";
import type { Jogo } from "../app/dados";
import { Check } from "./Jogo";

const nomeDe = (x: ReturnType<typeof listaDoDia>[number]) => (x.rotina ? (x.rotina as unknown as { nome?: string }).nome ?? "rotina" : "Missão principal");
const juntar = (l: string[]) => (l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l.at(-1)}`);

/** Os nomes do que já foi feito e do que ainda está aberto na lista. */
export function nomesDaLista(jogo: Jogo, dia: Dia) {
  const l = listaDoDia(jogo.registros, dia);
  return { feitos: l.filter((x) => x.feito).map(nomeDe), abertos: l.filter((x) => !x.feito).map(nomeDe) };
}

/** "Falta 1 item da sua lista para vencer o dia." Nos dias da regra antiga, diz o que faltou pelo nome. */
export function faltaParaVencer(jogo: Jogo, dia: Dia, fim = "") {
  const { faltam } = statusDoDia(jogo.registros, dia).lista;
  const oQue = dia < LISTA_DO_DIA_DESDE ? `Falta ${juntar(nomesDaLista(jogo, dia).abertos)}`
    : faltam === 1 ? "Falta 1 item da sua lista" : `Faltam ${faltam} itens da sua lista`;
  return fim ? `${oQue} ${fim}.` : oQue;
}

export function ListaDoDia({ jogo, dia }: { jogo: Jogo; dia: Dia }) {
  const { lista } = statusDoDia(jogo.registros, dia);
  const { feitos, abertos } = nomesDaLista(jogo, dia);
  const n = Math.min(lista.feitos, lista.precisa);
  return (
    <div className="lista-dia">
      <div className="status-linha">
        <div className="lista-dia-bolas" aria-hidden="true">{Array.from({ length: lista.precisa }, (_, i) => <span key={i} className={`bolinha${i < n ? " ok" : ""}`}><Check /></span>)}</div>
        <span className="lado">{n} de {lista.precisa} {lista.precisa === ITENS_PARA_VENCER ? "da sua lista" : "itens"}</span>
      </div>
      {feitos.length > 0 && <span className="apoio">Feito: {juntar(feitos)}.</span>}
      {n < lista.precisa && abertos.length > 0 && <span className="apoio">{dia < LISTA_DO_DIA_DESDE ? "Faltou" : "Ainda pode"}: {juntar(abertos)}.</span>}
    </div>
  );
}
