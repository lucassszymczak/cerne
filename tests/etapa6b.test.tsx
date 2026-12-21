// Etapa 6b: floresta viva. Balanço por fase e luz, mudança de fase e de estação
// vistas uma vez, clima de cada luz, pausa fora da tela e Reduzir animações.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { Floresta } from "../src/floresta/Floresta";
import { balancoDaArvore, lerFasesVistas, mudancasDeFase, registrarFases } from "../src/floresta/vivo";
import { LUZES } from "../src/floresta/cena";

vi.mock("../src/floresta/floresta.css", () => ({}));

function movimento(reduzido: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduzido && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as never;
}
afterEach(() => { cleanup(); localStorage.clear(); delete document.documentElement.dataset.reduzir; });

(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };
Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 390 });
Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 600 });

type Fase = "semente" | "broto" | "muda" | "arvore";
const arvore = (rodada: number, fase: Fase, variacao = 100 + rodada) =>
  ({ rodada, domingo: `2027-01-${String(3 + (rodada - 1) * 7).padStart(2, "0")}`, especie: "araucaria", fase, variacao, atual: false });
const cena = (props: Partial<Parameters<typeof Floresta>[0]> = {}) =>
  render(<Floresta arvores={[arvore(1, "arvore"), arvore(2, "muda"), arvore(3, "broto"), arvore(4, "semente")]} luz="por" estacao="inverno" descricao="Floresta" {...props} />);

describe("balanço", () => {
  it("amplitude da fase; semente parada", () => {
    expect(balancoDaArvore("arvore", 10, "por")!.amp).toBe(0.6);
    expect(balancoDaArvore("muda", 10, "por")!.amp).toBe(0.9);
    expect(balancoDaArvore("broto", 10, "por")!.amp).toBe(1.2);
    expect(balancoDaArvore("semente", 10, "por")).toBeNull();
  });
  it("chuva: amplitude × 1,6 e duração × 0,8; neblina: amplitude × 0,6", () => {
    const p = balancoDaArvore("arvore", 10, "por")!;
    const c = balancoDaArvore("arvore", 10, "chuva")!;
    expect(c.amp).toBeCloseTo(0.96, 2);
    expect(c.dur).toBeCloseTo(p.dur * 0.8, 1);
    expect(balancoDaArvore("arvore", 10, "neblina")!.amp).toBeCloseTo(0.36, 2);
  });
  it("cada árvore com seu ritmo: 4,5 a 7 s e atraso negativo", () => {
    const ritmos = Array.from({ length: 12 }, (_, i) => balancoDaArvore("arvore", i * 83 + 5, "por")!);
    for (const r of ritmos) { expect(r.dur).toBeGreaterThanOrEqual(4.5); expect(r.dur).toBeLessThanOrEqual(7); expect(r.atraso).toBeLessThanOrEqual(0); }
    expect(new Set(ritmos.map((r) => r.dur)).size).toBeGreaterThan(6);
  });
  it("na cena, o balanço fica dentro da árvore; sombras e etiqueta de fora", () => {
    movimento(false);
    const r = cena();
    const balancam = r.container.querySelectorAll(".fl-balanco.balanca");
    expect(balancam).toHaveLength(3);   // a semente fica parada
    for (const b of balancam) {
      expect(b.querySelector(".fl-contato, .fl-sombra, .fl-etiqueta")).toBeNull();
      expect(b.querySelector(".fl-camadas")).not.toBeNull();
    }
  });
});

describe("mudança de fase", () => {
  it("árvore nunca vista só é registrada; a que cresceu anima uma vez", () => {
    const a = [{ domingo: "2027-01-03", fase: "broto" as Fase }];
    expect(mudancasDeFase(a, lerFasesVistas()).size).toBe(0);
    registrarFases(a);
    const depois = [{ domingo: "2027-01-03", fase: "muda" as Fase }];
    expect(mudancasDeFase(depois, lerFasesVistas()).get("2027-01-03")).toBe("broto");
    registrarFases(depois);
    expect(mudancasDeFase(depois, lerFasesVistas()).size).toBe(0);
  });

  it("na cena: cresce do chão, a antiga some, e não repete ao recarregar", () => {
    movimento(false);
    registrarFases([{ domingo: "2027-01-10", fase: "broto" }]);
    let r = cena();
    expect(r.container.querySelectorAll(".fl-cresce.anima")).toHaveLength(1);
    expect(r.container.querySelector(".fl-antiga img")?.getAttribute("src")).toMatch(/broto/);
    expect(r.container.querySelectorAll(".fl-faisca")).toHaveLength(10);
    expect(r.container.querySelectorAll(".fl-terra")).toHaveLength(3);
    r.unmount();
    r = cena();   // "recarregar"
    expect(r.container.querySelector(".fl-cresce.anima")).toBeNull();
  });

  it("com Reduzir animações, não anima, mas registra", () => {
    movimento(false);
    document.documentElement.dataset.reduzir = "sim";
    registrarFases([{ domingo: "2027-01-10", fase: "broto" }]);
    const r = cena();
    expect(r.container.querySelector(".fl-cresce.anima")).toBeNull();
    expect(lerFasesVistas()["2027-01-10"]).toBe("muda");
  });
});

describe("estação nova", () => {
  it("a anterior fica por cima e some, uma vez só", () => {
    movimento(false);
    localStorage.setItem("cerne.estacaoVista", JSON.stringify("outono"));
    let r = cena();
    const sai = r.container.querySelector(".fl-estacao-sai img.fl-cenario");
    expect(sai?.getAttribute("src")).toBe("/floresta/outono/cena-por.webp");
    r.unmount();
    r = cena();
    expect(r.container.querySelector(".fl-estacao-sai")).toBeNull();
  });
});

describe("clima", () => {
  it("chuva: duas camadas, 12 respingos, gotas no vidro, 4 escorrendo e árvore molhada", () => {
    movimento(false);
    const r = cena({ luz: "chuva" });
    expect(r.container.querySelector(".fl-chuva.longe")).not.toBeNull();
    expect(r.container.querySelector(".fl-chuva.perto")).not.toBeNull();
    expect(r.container.querySelectorAll(".fl-respingo")).toHaveLength(12);
    expect(r.container.querySelector("img.fl-gotas")?.getAttribute("src")).toBe("/floresta/efeitos/gotas-vidro.webp");
    expect(r.container.querySelectorAll(".fl-escorre")).toHaveLength(4);
    expect(LUZES.chuva.filtro).toContain("brightness(.71)");
    expect(r.container.querySelector(".fl-brilho")).not.toBeNull();
  });
  it("sem o arquivo das gotas, a camada some e o resto fica", () => {
    movimento(false);
    const r = cena({ luz: "chuva" });
    act(() => { r.container.querySelector("img.fl-gotas")!.dispatchEvent(new Event("error")); });
    expect(r.container.querySelector("img.fl-gotas")).toBeNull();
    expect(r.container.querySelectorAll(".fl-escorre")).toHaveLength(4);
  });
  it("neblina: duas faixas com a imagem repetida, em sentidos opostos", () => {
    movimento(false);
    const r = cena({ luz: "neblina" });
    const tiras = r.container.querySelectorAll<HTMLElement>(".fl-neblina-tira");
    expect(tiras).toHaveLength(2);
    expect(tiras[0].style.backgroundImage).toContain("neblina.webp");
    expect([...tiras].filter((t) => t.classList.contains("volta"))).toHaveLength(1);
    expect([...r.container.querySelectorAll<HTMLElement>(".fl-neblina")].map((n) => n.style.opacity)).toEqual(["0.3", "0.45"]);
  });
  it("noite: 6 vaga-lumes; pôr do sol e amanhecer: 14 grãos de poeira", () => {
    movimento(false);
    let r = cena({ luz: "noite" });
    expect(r.container.querySelectorAll(".fl-vagalume")).toHaveLength(6);
    expect(r.container.querySelector(".fl-poeira")).toBeNull();
    r.unmount();
    r = cena({ luz: "amanhecer" });
    expect(r.container.querySelectorAll(".fl-poeira")).toHaveLength(14);
  });
});

describe("pausa", () => {
  it("com a aba oculta, a floresta pausa; ao voltar, continua", () => {
    movimento(false);
    const r = cena();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(r.container.querySelector(".floresta.pausada")).not.toBeNull();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(r.container.querySelector(".floresta.pausada")).toBeNull();
  });
});
