// Etapa 5: confete e aviso só quando pedidos, nunca com movimento reduzido;
// troca de luz da floresta e cenário só da luz em uso.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { ProvedorCelebrar, useCelebrar } from "../src/ui/Celebrar";
import { Floresta } from "../src/floresta/Floresta";

vi.mock("../src/floresta/floresta.css", () => ({}));

function movimento(reduzido: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduzido && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as never;
}
afterEach(() => { cleanup(); delete document.documentElement.dataset.reduzir; });

function Botao() {
  const celebrar = useCelebrar();
  return <button onClick={() => celebrar({ titulo: "Rodada 2 vencida", texto: "Baú aberto." })}>ok</button>;
}

describe("aviso de conquista e confete", () => {
  it("com movimento normal, aviso e confete", () => {
    movimento(false);
    const r = render(<ProvedorCelebrar><Botao /></ProvedorCelebrar>);
    act(() => r.getByText("ok").click());
    expect(document.body.textContent).toContain("Rodada 2 vencida");
    expect(document.querySelector(".confete")).not.toBeNull();
  });
  it("com prefers-reduced-motion, sem confete e sem aviso na tela (só o leitor de tela)", () => {
    movimento(true);
    const r = render(<ProvedorCelebrar><Botao /></ProvedorCelebrar>);
    act(() => r.getByText("ok").click());
    expect(document.querySelector(".confete")).toBeNull();
    expect(document.querySelector(".aviso-conquista")).toBeNull();
    expect(document.querySelector(".aviso-area .so-leitor")?.textContent).toContain("Rodada 2 vencida");
  });
  it("com Reduzir animações, sem confete", () => {
    movimento(false);
    document.documentElement.dataset.reduzir = "sim";
    const r = render(<ProvedorCelebrar><Botao /></ProvedorCelebrar>);
    act(() => r.getByText("ok").click());
    expect(document.querySelector(".confete")).toBeNull();
    expect(document.querySelector(".aviso-conquista")).toBeNull();
  });
});

describe("Floresta", () => {
  (globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 390 });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 600 });
  const arvores = [{ rodada: 1, domingo: "2027-01-03", especie: "araucaria", fase: "broto" as const, variacao: 3, atual: true }];
  const cenarios = () => [...document.querySelectorAll("img.fl-cenario")].map((i) => i.getAttribute("src"));

  it("baixa só o cenário da luz em uso e marca a árvore da rodada", () => {
    movimento(false);
    render(<Floresta arvores={arvores} luz="por" estacao="verao" descricao="Floresta" />);
    expect(cenarios()).toEqual(["/floresta/verao/cena-por.webp"]);
    act(() => document.querySelector<HTMLImageElement>("img.fl-cenario")!.dispatchEvent(new Event("load")));
    expect(document.body.textContent).toContain("Esta rodada");
  });

  it("com Reduzir animações, troca a luz na hora (uma camada só)", () => {
    movimento(false);
    document.documentElement.dataset.reduzir = "sim";
    const r = render(<Floresta arvores={arvores} luz="por" estacao="verao" descricao="Floresta" />);
    r.rerender(<Floresta arvores={arvores} luz="chuva" estacao="verao" descricao="Floresta" />);
    expect(cenarios()).toEqual(["/floresta/verao/cena-chuva.webp"]);
  });

  it("sem redução, as duas luzes ficam juntas durante a passagem", () => {
    movimento(false);
    const r = render(<Floresta arvores={arvores} luz="por" estacao="verao" descricao="Floresta" />);
    act(() => document.querySelector<HTMLImageElement>("img.fl-cenario")!.dispatchEvent(new Event("load")));
    r.rerender(<Floresta arvores={arvores} luz="noite" estacao="verao" descricao="Floresta" />);
    expect(cenarios()).toEqual(["/floresta/verao/cena-por.webp", "/floresta/verao/cena-noite.webp"]);
  });
});
