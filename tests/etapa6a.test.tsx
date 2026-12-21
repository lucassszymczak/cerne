// Etapa 6a: moeda realista por tamanho, cupom kraft, número que sobe e o baú
// de 3 quadros (sequência com movimento; direto o fim com movimento reduzido).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Moeda } from "../src/ui/Icones";
import { Cupom } from "../src/ui/Cupom";
import { NumeroQueSobe, voarMoeda } from "../src/ui/ouro";
import { T1_PADRAO } from "../src/app/padroes";

vi.mock("@fontsource/courier-prime/latin-700.css", () => ({}));
vi.mock("../src/telas/temporada.css", () => ({}));
vi.mock("../src/app/sessao", () => ({ useSessao: () => ({ sync: { userId: "00000000-0000-4000-8000-0000000000aa" } }) }));
const abrirBau = vi.fn(async () => "cupom-1");
vi.mock("../src/app/acoes", () => ({ abrirBau: (...a: unknown[]) => abrirBau(...(a as [])), plantar: vi.fn() }));

function movimento(reduzido: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduzido && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as never;
}
afterEach(() => { cleanup(); vi.useRealTimers(); delete document.documentElement.dataset.reduzir; });

describe("moeda", () => {
  const fonte = (t: number) => { const r = render(<Moeda tamanho={t} />); const img = r.container.querySelector("img"); const svg = r.container.querySelector("svg"); r.unmount(); return img?.getAttribute("src") ?? (svg ? "svg" : null); };
  it("escolhe pelo tamanho: SVG, 128 ou grande", () => {
    expect(fonte(20)).toBe("svg");
    expect(fonte(24)).toMatch(/objetos\/moeda-128\.webp$/);
    expect(fonte(64)).toMatch(/moeda-128\.webp$/);
    expect(fonte(65)).toMatch(/objetos\/moeda\.webp$/);
  });
  it("se a imagem falhar, mostra a moeda em SVG", () => {
    const r = render(<Moeda tamanho={30} />);
    fireEvent.error(r.container.querySelector("img")!);
    expect(r.container.querySelector("img")).toBeNull();
    expect(r.container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });
  it("sempre aria-hidden", () => {
    const r = render(<Moeda tamanho={40} girar />);
    expect(r.container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    expect(r.container.querySelector(".moeda.gira .moeda-reflexo")).not.toBeNull();
  });
  it("não voa com movimento reduzido", () => {
    movimento(true);
    const alvo = document.createElement("span"); alvo.dataset.saldoOuro = ""; document.body.appendChild(alvo);
    expect(voarMoeda(document.body)).toBe(false);
    alvo.remove();
  });
});

describe("cupom", () => {
  it("escreve 50% e metade do preço; abaixo de 80 px, só 50%", () => {
    const r = render(<Cupom largura={120} />);
    expect(r.container.textContent).toContain("50%");
    expect(r.container.textContent).toContain("metade");
    r.rerender(<Cupom largura={70} />);
    expect(r.container.textContent).toBe("50%");
  });
  it("o texto nunca fica abaixo de 11 px", () => {
    const r = render(<Cupom largura={80} />);
    for (const el of r.container.querySelectorAll<HTMLElement>(".cupom-texto > *")) expect(parseFloat(el.style.fontSize)).toBeGreaterThanOrEqual(11);
  });
});

describe("número que sobe", () => {
  it("com movimento reduzido, vai direto ao novo valor", () => {
    movimento(true);
    const r = render(<NumeroQueSobe valor={480} />);
    r.rerender(<NumeroQueSobe valor={490} />);
    expect(r.container.textContent).toBe("490");
  });
});

describe("baú", async () => {
  const { Bau } = await import("../src/telas/ArvoreEBau");
  const jogo = (abertos: string[] = []) => ({ temporada: T1_PADRAO, baus: abertos.map((r) => ({ rodada: r, aberto_em: "2027-01-09T12:00:00-03:00" })) }) as never;
  const quadro = (c: HTMLElement) => c.querySelector("img.bau-quadro.vis")?.getAttribute("src")?.replace(/.*bau-/, "");
  const tela = (j = jogo()) => render(<MemoryRouter><Bau jogo={j} domingo="2027-01-03" rodada={1} /></MemoryRouter>);

  it("os 3 quadros ficam empilhados e só um aparece", () => {
    const r = tela();
    expect(r.container.querySelectorAll("img.bau-quadro")).toHaveLength(3);
    expect(quadro(r.container)).toBe("fechado.webp");
  });

  it("com movimento: treme, entreabre, abre com o prêmio e só depois o texto", async () => {
    movimento(false);
    vi.useFakeTimers();
    const r = tela();
    await act(async () => { fireEvent.click(r.getByText("Abrir o baú")); });
    expect(r.container.querySelector(".bau-palco.e1.animar")).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(400); });
    expect(quadro(r.container)).toBe("entreaberto.webp");
    await act(async () => { vi.advanceTimersByTime(400); });
    expect(quadro(r.container)).toBe("aberto.webp");
    expect(r.container.querySelector(".bau-premio")).not.toBeNull();
    expect(r.queryByText("Cupom de metade do preço")).toBeNull();
    await act(async () => { vi.advanceTimersByTime(600); });
    expect(r.getByText("Cupom de metade do preço")).toBeTruthy();
  });

  it("com Reduzir animações: direto aberto, com o prêmio e o texto", async () => {
    movimento(false);
    document.documentElement.dataset.reduzir = "sim";
    const r = tela();
    await act(async () => { fireEvent.click(r.getByText("Abrir o baú")); });
    expect(quadro(r.container)).toBe("aberto.webp");
    expect(r.container.querySelector(".bau-palco.animar")).toBeNull();
    expect(r.getByText("Cupom de metade do preço")).toBeTruthy();
  });

  it("baú já aberto aparece aberto, sem animação", () => {
    const r = tela(jogo(["2027-01-03"]));
    expect(quadro(r.container)).toBe("aberto.webp");
    expect(r.container.querySelector(".bau-palco.animar")).toBeNull();
    expect(r.queryByText("Abrir o baú")).toBeNull();
  });
});
