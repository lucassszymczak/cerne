// Novo Cerne: os dois seletores de versão (App e Agenda). Aparecem em Ajustes, no
// Antigo, e na folha "…", no Novo. Os quatro pares funcionam.
import { useSessao } from "./sessao";
import { escolherVersoes, FRASE_VERSOES, useVersoes, type VersaoAgenda, type VersaoApp } from "./versao";

type Op<T> = { valor: T; nome: string };
const APP: Op<VersaoApp>[] = [{ valor: "novo", nome: "Novo Cerne" }, { valor: "antigo", nome: "Antigo Cerne" }];
const AGENDA: Op<VersaoAgenda>[] = [{ valor: "nova", nome: "Agenda nova" }, { valor: "antiga", nome: "Agenda antiga" }];

/** `estilo`: "antigo" usa as pílulas do Antigo; "novo" usa o seletor de vidro. */
export function SeletorVersoes({ estilo }: { estilo: "antigo" | "novo" }) {
  const { sync } = useSessao();
  const v = useVersoes();
  const grupo = <T extends string>(id: string, rotulo: string, ops: Op<T>[], atual: T, escolher: (x: T) => void) => (
    <div className={estilo === "novo" ? "n-op" : "versao-op"}>
      <span id={id} className={estilo === "novo" ? "n-op-t" : "t"}>{rotulo}</span>
      <div role="radiogroup" aria-labelledby={id} className={estilo === "novo" ? "n-seg" : "chips-quebra"} style={estilo === "antigo" ? { flexDirection: "row" } : undefined}>
        {ops.map((o) => (
          <button key={o.valor} type="button" role="radio" aria-checked={atual === o.valor}
            className={estilo === "novo" ? undefined : `pilula${atual === o.valor ? " ativa" : ""}`}
            onClick={() => atual !== o.valor && escolher(o.valor)}>{o.nome}</button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {grupo(`${estilo}-v-app`, "App", APP, v.app, (app) => escolherVersoes(sync, { app }))}
      {grupo(`${estilo}-v-agenda`, "Agenda", AGENDA, v.agenda, (agenda) => escolherVersoes(sync, { agenda }))}
      <p className={estilo === "novo" ? "n-apoio" : "apoio"}>{FRASE_VERSOES}</p>
    </>
  );
}
