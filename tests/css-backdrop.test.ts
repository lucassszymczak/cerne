// @vitest-environment node
// O vidro só fica borrado no app montado se a linha -webkit-backdrop-filter vier antes da
// backdrop-filter: na ordem contrária, a montagem do Vite apaga a linha padrão (Chrome e Edge).
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Regras em que a backdrop-filter vem antes da -webkit-backdrop-filter. */
export function ordemErrada(css: string): string[] {
  const sem = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const erros: string[] = [];
  for (const bloco of sem.split("}")) {
    const i = bloco.lastIndexOf("{");
    if (i < 0) continue;
    const decl = bloco.slice(i + 1), seletor = bloco.slice(0, i).trim().split("\n").pop()!.trim();
    const padrao = decl.search(/(^|[^-\w])backdrop-filter\s*:/), webkit = decl.search(/-webkit-backdrop-filter\s*:/);
    if (padrao >= 0 && webkit >= 0 && padrao < webkit) erros.push(seletor);
  }
  return erros;
}

const todos = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? todos(p) : p.endsWith(".css") ? [p] : []; });

describe("ordem do backdrop-filter", () => {
  it("a verificação pega a ordem errada e aceita a certa (e ignora o @supports)", () => {
    expect(ordemErrada(".a { backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); }")).toEqual([".a"]);
    expect(ordemErrada(".a { -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); }")).toEqual([]);
    expect(ordemErrada("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .a { color: red; } }")).toEqual([]);
  });
  it("em todo .css de src, a linha -webkit- vem primeiro", () => {
    const arquivos = todos("src");
    expect(arquivos.length).toBeGreaterThan(5);
    const erros = arquivos.flatMap((f) => ordemErrada(readFileSync(f, "utf8")).map((s) => `${f}: ${s}`));
    expect(erros).toEqual([]);
  });
});
