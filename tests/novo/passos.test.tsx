// Novo Cerne, arte do lote 1: modo "passos" da cena da rodada (uma imagem por dia vencido).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { CenaDaRodada } from "../../src/novo/CenaDaRodada";
import { passoDaCena, FUNDOS } from "../../src/jogo";
import { readFileSync } from "node:fs";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const CENA = { modo: "passos" as const, proporcao: 3.9 };
const imgs = (c: HTMLElement) => [...c.querySelectorAll("img")].map((i) => i.getAttribute("src")!.replace(/^.*\/fundos\//, ""));

describe("modo passos", () => {
  it("semana normal: dias 0 a 5 mostram passo-0 a passo-5, uma imagem só", () => {
    for (let d = 0; d <= 5; d++) {
      const { container } = render(<CenaDaRodada fundo="bruma" cena={CENA} passo={passoDaCena(d, 5)} estacao="verao" />);
      expect(imgs(container)).toEqual([`bruma/passo-${d}.webp`]);
      expect(container.querySelector(".n-cena-passos")!.getAttribute("data-passo")).toBe(String(d));
      cleanup();
    }
  });
  it("semana leve: os dias 1, 2 e 3 mostram passo-2, passo-3 e passo-5", () => {
    const vistos = [1, 2, 3].map((d) => {
      const { container } = render(<CenaDaRodada fundo="cidade" cena={CENA} passo={passoDaCena(d, 3)} estacao="verao" />);
      const r = imgs(container); cleanup(); return r[0];
    });
    expect(vistos).toEqual(["cidade/passo-2.webp", "cidade/passo-3.webp", "cidade/passo-5.webp"]);
  });
  it("ao vencer um dia, a imagem anterior fica embaixo por 0,7 s e sai; ao abrir, nada anima", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<CenaDaRodada fundo="janela" cena={CENA} passo={2} estacao="verao" />);
    expect(container.querySelector(".n-revela")).toBeNull();
    rerender(<CenaDaRodada fundo="janela" cena={CENA} passo={3} estacao="verao" />);
    expect(imgs(container)).toEqual(["janela/passo-2.webp", "janela/passo-3.webp"]);
    expect(container.querySelectorAll(".n-revela")).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(760); });
    expect(imgs(container)).toEqual(["janela/passo-3.webp"]);
  });
  it("não procura cartao.webp; os quatro fundos do lote 1 têm cena.json em passos e as 6 imagens", () => {
    const { container } = render(<CenaDaRodada fundo="cachoeira" cena={CENA} passo={4} estacao="verao" />);
    expect(imgs(container).some((s) => s.includes("cartao"))).toBe(false);
    for (const f of ["bruma", "cidade", "janela", "cachoeira"]) {
      expect(FUNDOS).toContain(f);
      const c = JSON.parse(readFileSync(`public/fundos/${f}/cena.json`, "utf8"));
      expect(c.modo).toBe("passos");
      for (let p = 0; p <= 5; p++) expect(() => readFileSync(`public/fundos/${f}/passo-${p}.webp`)).not.toThrow();
      for (const l of ["noite", "amanhecer", "dia", "mini"]) expect(() => readFileSync(`public/fundos/${f}/${l}.webp`)).not.toThrow();
    }
  });
});
