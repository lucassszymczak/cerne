// Cartão "Biblioteca" no Hoje do Novo Cerne, ao lado do Escrever: o livro em leitura, a página e o
// atalho. É só atalho: não entra na conta do anel do dia.
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { Jogo } from "../../app/dados";
import { BotaoInfo } from "../info/BotaoInfo";
import { Numero } from "../objetos/Objetos";

type LivroApp = { id: string; titulo: string; autor?: string; paginas?: number | null; pagina_atual?: number; status: string; modelo: string; atualizado_em?: string };
const BASE = import.meta.env.BASE_URL;

export function CartaoBiblioteca({ jogo }: { jogo: Jogo }) {
  const livros = (jogo.tabelas as Record<string, unknown>).livros as LivroApp[] | undefined;
  if (!livros) return null; // o cartão só aparece quando a Biblioteca existe no app (Etapa 4)
  const atual = livros.filter((l) => l.status === "lendo").sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? ""))[0];
  const naFila = livros.filter((l) => l.status === "quero").length;
  return (
    <section className="n-v n-atalho-bib" aria-labelledby="n-t-atalho-bib">
      <div className="n-tl"><h2 id="n-t-atalho-bib" className="n-carta-t"><Link to="/biblioteca">Biblioteca</Link></h2><BotaoInfo jogo={jogo} tema="biblioteca" nome="Biblioteca" /></div>
      {atual ? <Numero valor={atual.pagina_atual ?? 0} comp={atual.paginas ? `de ${atual.paginas} páginas` : "páginas lidas"} />
        : <Numero valor={naFila} comp={naFila === 1 ? "livro para ler" : "livros para ler"} />}
      {atual && (
        <div className="n-atalho-bib-livro">
          <i className="n-atalho-bib-capa" style={{ ["--k" as string]: `url(${BASE}biblioteca/capa-${atual.modelo}.webp)` } as CSSProperties} aria-hidden="true" />
          <span><b>{atual.titulo}</b>{atual.autor && <small>{atual.autor}</small>}</span>
        </div>
      )}
      <Link to="/biblioteca" className="n-b" aria-label={atual ? `Continuar a leitura de ${atual.titulo}` : undefined}>
        {atual ? <><span className="n-longo">Continuar a leitura</span><span className="n-curto">Continuar</span></>
          : <><span className="n-longo">{naFila ? "Escolher um livro" : "Pôr um livro"}</span><span className="n-curto">{naFila ? "Escolher" : "Pôr um livro"}</span></>}
      </Link>
    </section>
  );
}
