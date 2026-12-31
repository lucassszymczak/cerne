// Os livros como objetos (docs/novo-cerne-biblioteca.md): lombada na estante, capa na ficha e no
// "Lendo agora", e o livro deitado nas pilhas da mesa. Fotos de public/biblioteca; sem elas, a cor
// lisa do modelo com o título. Títulos em EB Garamond, fora da escala de fonte do app.
import type { CSSProperties } from "react";
import {
  giroNaPilha, hashTexto, larguraDoTitulo, lombadaLisa, medidaDaLombada, MODELOS, textoDaLombada,
  type Livro, type ModeloLivro,
} from "../../jogo/livros";

export const BASE_BIB = `${import.meta.env.BASE_URL}biblioteca/`;
const url = (f: string) => `url("${BASE_BIB}${f}.webp")`;
type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** O que o leitor de tela diz: "Dom Casmurro, Machado de Assis, 256 páginas". */
export const nomeDoLivro = (l: Pick<Livro, "titulo" | "autor" | "paginas">) =>
  [l.titulo, l.autor.trim() || null, l.paginas ? `${l.paginas} páginas` : "sem número de páginas"].filter(Boolean).join(", ");

export function Lombada({ livro, entrou, abrir }: { livro: Livro; entrou?: boolean; abrir: (l: Livro) => void }) {
  const c = MODELOS[livro.modelo];
  const { w, a } = medidaDaLombada(livro.titulo, livro.paginas);
  const { duasLinhas, sobrenome } = textoDaLombada(livro.titulo, livro.autor, livro.modelo, a);
  const liso = lombadaLisa(livro.modelo);
  const estilo: Vars = {
    "--i": url(`lom-${livro.modelo}`), "--t": c.titulo, backgroundColor: c.capa, width: w, height: a,
    paddingTop: Math.round(a * c.ini) + (liso ? 4 : 1), paddingBottom: Math.round(a * c.fim) + (liso ? 4 : 1),
  };
  return (
    <button type="button" className={`bb-lom${duasLinhas ? " d" : ""}${sobrenome ? "" : " c"}${entrou ? " entra" : ""}`} aria-label={nomeDoLivro(livro)} style={estilo} onClick={() => abrir(livro)}>
      <b>{livro.titulo}</b>
      {sobrenome && <span>{sobrenome}</span>}
    </button>
  );
}

const estiloDaCapa = (m: ModeloLivro) => (m === "ocre" || m === "marmore" ? " rotu" : m === "vinho" || m === "preto" || m === "terracota" ? " canto" : "");

export function Capa({ livro, grande }: { livro: Pick<Livro, "titulo" | "autor" | "modelo">; grande?: boolean }) {
  const c = MODELOS[livro.modelo];
  const estilo: Vars = { "--k": url(`capa-${livro.modelo}`), "--t": c.textoCapa, backgroundColor: c.capa };
  return (
    <span className={`bb-capa${estiloDaCapa(livro.modelo)}${grande ? " grande" : ""}`} style={estilo} aria-hidden="true">
      <b>{livro.titulo}</b>
      {livro.autor.trim() && <span>{livro.autor}</span>}
    </span>
  );
}

/** Largura do livro deitado: as lombadas lisas são um pouco menores. */
const larguraDeitado = (l: Livro) => (lombadaLisa(l.modelo) ? 136 + (hashTexto(l.titulo + "w") % 30) : 152 + (hashTexto(l.titulo + "w") % 14));

export function Pilhas({ pilhas, computador, abrir }: { pilhas: Livro[][]; computador: boolean; abrir: (l: Livro) => void }) {
  const n = pilhas.length;
  return (
    <>
      {pilhas.map((p, k) => {
        let y = 0;
        const ordem = [...p].sort((a, b) => larguraDeitado(b) - larguraDeitado(a));
        const estiloPilha: Vars = {
          "--x": `${n === 1 ? 48 : ((k + 0.5) / n) * 100 - (computador ? 0 : k ? 1 : -1)}%`,
          "--e": !computador && n > 1 ? 0.8 : 1.06, "--z": `${k % 2 ? -34 : 0}px`,
        };
        return (
          <div key={k} className="bb-pilha" style={estiloPilha}>
            <i className="bb-chao" aria-hidden="true" />
            {ordem.map((l, i) => {
              const c = MODELOS[l.modelo];
              const w = larguraDeitado(l);
              const duas = larguraDoTitulo(l.titulo) > w * (1 - c.ini - c.fim) - 6;
              const h = Math.round(Math.min(42, Math.max(duas ? 33 : 24, 24 + (l.paginas || 240) / 42)));
              const sobrenome = l.autor.trim().split(/\s+/).pop() ?? "";
              const comAutor = lombadaLisa(l.modelo) && !duas && !!sobrenome && (l.titulo.length + sobrenome.length) * 7 + 20 < w * (1 - c.ini - c.fim);
              const estilo: Vars = {
                "--i": url(`lom-${l.modelo}`), "--k": url(`capa-${l.modelo}`), "--c": c.capa, "--t": c.titulo,
                "--a": `${Math.round(w * c.ini) + 3}px`, "--b": `${Math.round(w * c.fim) + 3}px`, "--w": `${w}px`, "--p": `${Math.round(w * 0.68)}px`,
                "--h": `${h}px`, "--y": y, "--g": `${giroNaPilha(l.titulo)}deg`, "--dx": `${(hashTexto(l.titulo + "x") % 13) - 6}px`,
                "--dz": `${(hashTexto(l.titulo + "z") % 11) - 5}px`, "--o": i < ordem.length - 1 ? 0.6 : 0,
              };
              y += h;
              return (
                <button key={l.id} type="button" className={`bb-vol${duas ? " d" : ""}`} aria-label={nomeDoLivro(l)} style={estilo} onClick={() => abrir(l)}>
                  <i className="t" /><i className="m" />
                  <i className="s"><b>{l.titulo}</b>{comAutor && <span>{sobrenome}</span>}</i>
                </button>
              );
            })}
          </div>
        );
      })}
    </>
  );
}
