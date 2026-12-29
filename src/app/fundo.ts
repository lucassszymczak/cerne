// Novo Cerne: fundo escolhido à mão. Vale na hora, fica no aparelho e em preferencias.fundo.
// Vazio = o fundo do tema. Escolher um tema limpa o fundo; escolher um fundo não mexe na cor.
import { useSyncExternalStore } from "react";
import type { Sync } from "../dados/sync";
import { ehFundo, type Fundo } from "../jogo/fundos";

const CHAVE = "cerne.fundo";
const ouvintes = new Set<() => void>();
const lerLocal = (): Fundo | null => { try { const v = localStorage.getItem(CHAVE); return ehFundo(v) ? v : null; } catch { return null; } };
let atual: Fundo | null = lerLocal();

export function aplicarFundo(f: Fundo | null) {
  if (atual === f) return;
  atual = f;
  try { if (f) localStorage.setItem(CHAVE, f); else localStorage.removeItem(CHAVE); } catch { /* modo privado */ }
  ouvintes.forEach((o) => o());
}

export const fundoEscolhido = () => atual;
const assinar = (f: () => void) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const useFundoEscolhido = () => useSyncExternalStore(assinar, fundoEscolhido, fundoEscolhido);

export function escolherFundo(sync: Sync | null, f: Fundo) {
  aplicarFundo(f);
  if (sync) void sync.gravar("preferencias", { id: sync.userId, fundo: f });
}
