// Gravações da Biblioteca. Mexem só nos livros e na meta de leitura: sem XP e sem ouro.
import type { Sync } from "../../dados/sync";
import { idDe } from "../../app/ids";
import { novoId, registrarConquista } from "../../app/acoes";
import type { Dia } from "../../jogo";
import {
  chaveConquistaLivro, comecarLivro, escolherModelo, paginaValida, somarPaginas, terminarLivro,
  type Livro, type ModeloLivro,
} from "../../jogo/livros";

export async function porNaEstante(sync: Sync, livros: readonly Livro[], novo: { titulo: string; autor: string; paginas: number | null }) {
  const ordem = [...livros].sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
  const modelo: ModeloLivro = escolherModelo(novo.titulo, ordem.map((l) => l.modelo));
  const id = novoId();
  await sync.gravar("livros", {
    id, titulo: novo.titulo, autor: novo.autor, paginas: novo.paginas, pagina_atual: 0, status: "quero", modelo,
    comecado_em: null, terminado_em: null,
  });
  return id;
}

export async function comecar(sync: Sync, livros: readonly Livro[], id: string, hoje: Dia) {
  for (const m of comecarLivro(livros, id, hoje)) await sync.gravar("livros", m as Partial<Livro> & { id: string });
}

export const irParaPagina = (sync: Sync, livro: Livro, pagina: number) => sync.gravar("livros", { id: livro.id, pagina_atual: paginaValida(livro, pagina) });
export const mais = (sync: Sync, livro: Livro, n: number) => sync.gravar("livros", { id: livro.id, pagina_atual: somarPaginas(livro, n) });

/** Terminar: vai para "Lidos" com a data de hoje; com o modo jogo, vira conquista (sem XP e sem ouro). */
export async function terminar(sync: Sync, livro: Livro, hoje: Dia, modoJogo: boolean) {
  await sync.gravar("livros", terminarLivro(livro, hoje) as Partial<Livro> & { id: string });
  return modoJogo ? registrarConquista(sync, chaveConquistaLivro(livro.id), `Terminou ${livro.titulo}`) : false;
}

export async function editar(sync: Sync, livro: Livro, d: { titulo: string; autor: string; paginas: number | null; pagina_atual: number }) {
  const paginas = d.paginas;
  await sync.gravar("livros", { id: livro.id, titulo: d.titulo, autor: d.autor, paginas, pagina_atual: paginaValida({ paginas }, d.pagina_atual) });
}

export const tirar = (sync: Sync, livro: Livro) => sync.apagar("livros", livro.id);

export const definirMeta = (sync: Sync, ano: number, livros: number) =>
  sync.gravar("metas_leitura", { id: idDe(sync.userId, "meta-leitura", String(ano)), ano, livros: Math.max(1, Math.min(365, Math.round(livros))) });
