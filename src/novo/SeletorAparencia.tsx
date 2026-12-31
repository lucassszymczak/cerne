// Tema e fundo do Novo Cerne (no "…" e em Ajustes › Aparência).
// Tema em 5 botões; fundos em miniaturas, 2 por linha no celular.
// Fundo sem arte aparece com "arte em produção" e não pode ser escolhido.
import { useSessao } from "../app/sessao";
import { escolherTema, useAparencia } from "../app/tema";
import { escolherFundo } from "../app/fundo";
import { TEMAS } from "../floresta/cena";
import { FUNDOS, INFO_FUNDO, type Estacao } from "../jogo";
import { arquivoDoFundo, useArte } from "./fundos";
import { useFundoEmUso } from "./Paisagem";

const BASE = import.meta.env.BASE_URL;

export function SeletorAparencia({ estacao, soFundo = false }: { estacao: Estacao; soFundo?: boolean }) {
  const { sync } = useSessao();
  const { tema } = useAparencia();
  const emUso = useFundoEmUso();
  const arte = useArte(FUNDOS);
  return (
    <div className="n-aparencia">
      {!soFundo && <>
        <h3 id="n-t-tema">Tema</h3>
        <p id="n-d-tema" className="n-sub n-esq">Muda a cor dos botões e do anel, e traz o fundo dele.</p>
        <div className="n-temas" role="radiogroup" aria-labelledby="n-t-tema" aria-describedby="n-d-tema">
          {TEMAS.map((t) => (
            <button key={t.tema} type="button" role="radio" aria-checked={t.tema === tema} onClick={() => escolherTema(sync, t.tema)}>
              <i data-tema={t.tema} aria-hidden="true" />{t.nomeTema}
            </button>
          ))}
        </div>
      </>}
      <h3 id="n-t-fundo">{soFundo ? "Fundo do Novo Cerne" : "Fundo"}</h3>
      {!soFundo && <p id="n-d-fundo" className="n-sub n-esq">A luz da paisagem segue a hora do dia.</p>}
      <div className="n-fundos" role="radiogroup" aria-labelledby="n-t-fundo" aria-describedby={soFundo ? undefined : "n-d-fundo"}>
        {FUNDOS.map((f) => {
          const pronto = arte.temArte(f);
          const mini = f === "campos" ? `${BASE}floresta/${estacao}/cena-por.webp` : arquivoDoFundo(f, "mini.webp");
          return (
            <button key={f} type="button" role="radio" aria-checked={f === emUso} aria-disabled={!pronto || undefined}
              aria-describedby={pronto ? undefined : "n-producao"} className={pronto ? undefined : "n-producao"}
              onClick={() => { if (pronto) escolherFundo(sync, f); }}>
              {pronto ? <img src={mini} alt="" loading="lazy" decoding="async" /> : <span className="n-mini-vazia" aria-hidden="true">arte em produção</span>}
              <span>{INFO_FUNDO[f].nome}</span>
            </button>
          );
        })}
      </div>
      {FUNDOS.some((f) => !arte.temArte(f)) && <p id="n-producao" className="n-sub n-esq">Os fundos marcados com "arte em produção" ainda não podem ser escolhidos. Ficam prontos sozinhos, quando a arte chegar.</p>}
    </div>
  );
}
