// Revisão visual (30/12): no Novo Cerne, só quatro tamanhos de fonte (72/28/16/13), um único 72
// por tela, e todo espaço na grade de 8. Este teste lê o CSS e falha se aparecer outro valor.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "../../src/novo");
const arquivos = (d: string): string[] => readdirSync(d).flatMap((n) => { const c = join(d, n); return statSync(c).isDirectory() ? arquivos(c) : [c]; });
const css = (readFileSync(join(RAIZ, "novo.css"), "utf8") + readFileSync(join(RAIZ, "telas.css"), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");

/** Cada regra: seletor e declarações (as de dentro de @media também). */
function regras(texto: string) {
  const lista: Array<{ sel: string; prop: string; val: string }> = [];
  const re = /([^{}@]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texto))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    for (const d of m[2].split(";")) {
      const i = d.indexOf(":");
      if (i > 0) lista.push({ sel, prop: d.slice(0, i).trim(), val: d.slice(i + 1).trim() });
    }
  }
  return lista;
}
const todas = regras(css);

/** Onde o 72 pode aparecer, e em que tela. Uma tela, um 72. */
const NUMERO_72: Record<string, string> = {
  ".n-anel b": "Hoje",
  ".n-vida-nota": "Vida",
  ".n-ano-dias": "2027",
  ".n-diario-dias": "Diário",
  ".n-bib-g": "Biblioteca",
  ".n-velha .t-num b": "Abertura, Fechamento e Fim de rodada",
  ".n-velha .t-foco-corre .foco-tempo .dot": "Foco correndo",
};

/** Exceções da grade de 8: o vão de 2 px das barras do ano e da consistência, traços, pontos e ícones. */
const EXCECOES_GRADE = new Set<string>([
  ".n-cons-dias", // vão de 2 px
  ".n-cons-dias i", ".n-segs i", ".n-tubo", ".n-meta-barra", // traços das barras
  ".nm-seg", ".nm-seg i", // as 30 partes da meta de palavras (vão de 4 px, como no modelo)
  ".n-mes-pts", ".n-mes-pts i", ".n-mes-evs", // pontos e linhas do mês
  ".n-chips i", ".n-temas i", ".n-area-ico", // ícones
  ".n-agora", ".n-agora-h", ".n-linha-h", // linhas da hora
  ".n-fita .n-ev", ".n-fita .n-ev.curto > span", ".n-col .n-ev", ".n-mes-ev", // blocos que seguem a duração
  ".n-trilho u", // a bolinha do deslizar
  ".n-sono .n-sub", ".n-treino .n-val-treino", // texto só para o leitor de tela (1 px), com menos de 800 de altura
]);

describe("escala de fonte do Novo Cerne", () => {
  it("só 72, 28, 16 e 13 em src/novo (CSS e estilos no código)", () => {
    const fora = todas.filter((r) => r.prop === "font-size" && !/^var\(--n-fs-(72|28|16|13)\)( !important)?$/.test(r.val) && !(r.sel === ".novo" && false));
    expect(fora.map((r) => `${r.sel} { font-size: ${r.val} }`)).toEqual([]);
    const defs = [...css.matchAll(/--n-fs-(\d+):\s*(\d+)px/g)].map((m) => [m[1], m[2]]);
    expect(defs).toEqual([["72", "72"], ["28", "28"], ["16", "16"], ["13", "13"]]);
    const noCodigo = arquivos(RAIZ).filter((f) => /\.tsx?$/.test(f)).flatMap((f) => {
      const t = readFileSync(f, "utf8");
      return [...t.matchAll(/fontSize[=:]\s*["'{]?\s*["']?(\d+)/g)].map((m) => `${f.replace(RAIZ, "")}: ${m[1]}`);
    });
    expect(noCodigo).toEqual([]);
  });

  it("um único 72 por tela", () => {
    const com72 = todas.filter((r) => r.prop === "font-size" && r.val.includes("--n-fs-72")).flatMap((r) => r.sel.split(",").map((s) => s.trim()));
    for (const s of com72) expect(NUMERO_72, `72 fora da lista: ${s}`).toHaveProperty([s]);
    const telas = com72.map((s) => NUMERO_72[s]);
    expect(new Set(telas).size).toBe(telas.length);
  });

  it("72 e 28 sem tabular-nums", () => {
    const grandes = todas.filter((r) => /--n-fs-(72|28)/.test(r.val)).map((r) => r.sel);
    const tab = todas.filter((r) => r.prop === "font-variant-numeric" && r.val !== "normal" && r.sel !== ".n-velha .t-foco-corre .foco-tempo .dot" /* o relógio não pode tremer */ && grandes.includes(r.sel));
    expect(tab.map((r) => r.sel)).toEqual([]);
  });
});

describe("grade de 8 do Novo Cerne", () => {
  it("margin, padding, gap e altura fixa em múltiplos de 8 (área segura somada por fora)", () => {
    const PROPS = /^(margin|padding|gap|row-gap|column-gap|height|min-height)(-(top|bottom|left|right|block|inline))?$/;
    const fora: string[] = [];
    for (const r of todas) {
      if (!PROPS.test(r.prop)) continue;
      if (r.sel.split(",").every((s) => EXCECOES_GRADE.has(s.trim()))) continue;
      for (const m of r.val.matchAll(/(-?\d+(?:\.\d+)?)px/g)) if (Number(m[1]) % 8 !== 0) fora.push(`${r.sel} { ${r.prop}: ${r.val} }`);
    }
    expect([...new Set(fora)]).toEqual([]);
  });
});
