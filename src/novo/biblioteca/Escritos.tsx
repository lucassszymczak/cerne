// "Escritos por mim": o livro que o Lucas escreve (verde) e o volume da temporada (castanho).
// No computador, dois botões no alto, à direita do título (a Biblioteca cabe numa tela); no celular,
// um cartão abaixo da estante. O livro aberto (Folhear) só carrega quando um deles é aberto.
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Jogo } from "../../app/dados";
import type { Sync } from "../../dados/sync";
import {
  dataNaFolha, diaEMes, paginasDoLivro, secoesDoLivro, SEM_PAGINA, tituloDoLivro, TITULO_LIVRO_MAX, volumeDaTemporada,
} from "../../jogo/escritos";
import { nomearLivro, porNoLivro } from "./acoes";
import type { LivroParaFolhear } from "./Folhear";

const Folhear = lazy(() => import("./Folhear"));
const base = `${import.meta.env.BASE_URL}biblioteca/`;
const capa = (qual: string) => ({ "--k": `url(${base}capa-${qual}.webp)` }) as CSSProperties;

export function EscritosPorMim({ jogo, sync, ligado, computador, lugar }: {
  jogo: Jogo; sync: Sync | null; ligado: boolean; computador: boolean; lugar: "topo" | "cartao";
}) {
  const ir = useNavigate();
  const [aberto, setAberto] = useState<LivroParaFolhear | null>(null);
  const [nomeando, setNomeando] = useState(false);
  const titulo = tituloDoLivro(jogo.preferencias.livro_titulo);
  const autor = (jogo.preferencias.nome ?? "").trim();
  const marcadas = paginasDoLivro(jogo.paginas).length;
  const volume = jogo.configurado && !jogo.preTemporada
    ? volumeDaTemporada({
        temporada: jogo.temporada, hoje: jogo.hoje, modoJogo: ligado, resultados: jogo.resultados, vencidas: jogo.vencidas,
        paginas: jogo.paginas, livros: jogo.livros, rituais: jogo.rituais, dataCurta: diaEMes,
      })
    : null;

  // o livro guarda as páginas do momento em que abriu: tirar uma não a faz sumir debaixo do dedo
  const abrirMeu = () => setAberto({
    qual: "meu", capa: { titulo, sub: autor }, rosto: { titulo, sub: autor },
    secoes: secoesDoLivro(jogo.paginas, dataNaFolha), vazio: marcadas === 0,
  });
  const abrirVolume = () => volume && setAberto({
    qual: "temporada", capa: { titulo: volume.titulo, sub: volume.periodo },
    rosto: { titulo: volume.titulo, sub: "Um resumo do que você viveu e escreveu", nota: volume.emConstrucao ? "Em construção" : undefined },
    numeros: volume.numeros, secoes: volume.secoes,
  });
  const paginas = `${marcadas} ${marcadas === 1 ? "página" : "páginas"}`;

  const livro = aberto && (
    <Suspense fallback={null}>
      <Folhear livro={aberto} computador={computador} fechar={() => setAberto(null)}
        marca={aberto.qual === "meu" && sync ? {
          marcada: (id) => !!jogo.paginas.find((p) => p.id === id)?.no_livro,
          trocar: (id) => void porNoLivro(sync, id, !jogo.paginas.find((p) => p.id === id)?.no_livro),
        } : undefined}
        renomear={aberto.qual === "meu" && sync ? { atual: jogo.preferencias.livro_titulo ?? "", salvar: (t) => void nomearLivro(sync, t) } : undefined} />
    </Suspense>
  );

  if (lugar === "topo")
    return (
      <div className="n-bib-meus" role="group" aria-label="Escritos por mim">
        <button type="button" onClick={() => (marcadas ? abrirMeu() : ir("/escrever"))}>
          <span className="bb-mini bb-meu" style={capa("meu")} aria-hidden="true" />
          <span className="n-bib-meu-t"><b>{titulo}</b><small>{marcadas ? paginas : "Escolha uma página"}</small></span>
        </button>
        {volume && (
          <button type="button" onClick={abrirVolume}>
            <span className="bb-mini bb-temporada" style={capa("temporada")} aria-hidden="true" />
            <span className="n-bib-meu-t"><b>{volume.titulo}</b><small>{volume.emConstrucao ? "Em construção" : volume.periodo}</small></span>
          </button>
        )}
        {livro}
      </div>
    );

  return (
    <section className="n-v n-bib-escritos" aria-labelledby="n-bib-t-esc">
      <h2 id="n-bib-t-esc">Escritos por mim</h2>
      <div className="n-bib-dupla">
        <div className="n-bib-meu">
          <button type="button" className="bb-meu-capa bb-meu" style={capa("meu")} aria-label={`Abrir o livro ${titulo}`} onClick={abrirMeu}>
            <b aria-hidden="true">{titulo}</b><span aria-hidden="true">{autor}</span>
          </button>
          <p><b>{titulo}</b><small>{marcadas ? `${paginas} ${marcadas === 1 ? "marcada" : "marcadas"} por você` : SEM_PAGINA}</small></p>
          {marcadas === 0 && <Link className="n-b" to="/escrever">Ir para Escrever</Link>}
          {nomeando && sync ? <NomeDoLivro atual={jogo.preferencias.livro_titulo ?? ""} salvar={(t) => void nomearLivro(sync, t)} fechar={() => setNomeando(false)} />
            : <button type="button" className="n-bib-link" onClick={() => setNomeando(true)}>Mudar o nome</button>}
        </div>
        {volume && (
          <div className="n-bib-meu">
            <button type="button" className="bb-meu-capa bb-temporada" style={capa("temporada")} aria-label={`Abrir o volume ${volume.titulo}`} onClick={abrirVolume}>
              <b aria-hidden="true">{volume.titulo}</b><span aria-hidden="true">{volume.periodo}</span>
            </button>
            <p><b>Resumo</b><small>{volume.emConstrucao ? "Em construção" : "Monta sozinho"}</small></p>
          </div>
        )}
      </div>
      {livro}
    </section>
  );
}

/** Formulário do nome do livro (no cartão do celular e no alto do livro aberto). */
export function NomeDoLivro({ atual, salvar, fechar }: { atual: string; salvar: (t: string) => void; fechar: () => void }) {
  const [txt, setTxt] = useState(atual);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus(); }, []);
  const enviar = (e: FormEvent) => { e.preventDefault(); salvar(txt); fechar(); };
  return (
    <form className="n-bib-nome" onSubmit={enviar}>
      <label htmlFor="n-bib-nome">Nome do livro</label>
      <input id="n-bib-nome" ref={campo} className="n-bib-campo" maxLength={TITULO_LIVRO_MAX} value={txt} placeholder="O livro que estou escrevendo" onChange={(e) => setTxt(e.target.value)} />
      <div className="n-bib-dois"><button type="button" className="n-b" onClick={fechar}>Cancelar</button><button type="submit" className="n-b">Salvar</button></div>
    </form>
  );
}
