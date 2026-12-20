// Máquina de escrever: linha visual, sino, tempo, inserção, fechamento e o componente.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import {
  COMECO_FECHAMENTO, EFEITOS_PADRAO, contarPalavras, deveTocarSino, efeitosDe, insercao, linhasDoFechamento, posicaoVisual, somarTempo, textoFechamentoInicial,
} from "../src/ui/maquina";

vi.mock("@fontsource/courier-prime/latin-400.css", () => ({}));
vi.mock("../src/ui/maquina.css", () => ({}));
const sons = vi.hoisted(() => ({ tecla: vi.fn(), sino: vi.fn(), retorno: vi.fn() }));
vi.mock("../src/ui/som", () => ({ tecla: sons.tecla, sinoDaLinha: sons.sino, retorno: sons.retorno, prepararAudio: () => {} }));
const { MaquinaDeEscrever } = await import("../src/ui/MaquinaDeEscrever");
afterEach(cleanup);

describe("contas da máquina", () => {
  it("posição visual com quebra por palavra", () => {
    expect(posicaoVisual("abc def", 10)).toEqual({ linha: 0, col: 7 });
    // "ghij" não cabe depois de "abc def " (8 + 4 > 10): vai inteira para a linha de baixo
    expect(posicaoVisual("abc def ghij", 10)).toEqual({ linha: 1, col: 4 });
    // palavra maior que a linha quebra no meio
    expect(posicaoVisual("x".repeat(23), 10)).toEqual({ linha: 2, col: 3 });
  });
  it("sino toca uma vez ao cruzar a marca de faltam 5, na largura de cada aparelho", () => {
    for (const cols of [28, 60]) {
      const marca = cols - 5;
      let antes = posicaoVisual("a".repeat(marca - 1), cols);
      const depois = posicaoVisual("a".repeat(marca), cols);
      expect(deveTocarSino(antes, depois, cols)).toBe(true);
      antes = depois;
      expect(deveTocarSino(antes, posicaoVisual("a".repeat(marca + 1), cols), cols)).toBe(false);
    }
  });
  it("tempo escrevendo só soma intervalos de até 60 s", () => {
    expect(somarTempo(0, null, 1000)).toBe(0);
    expect(somarTempo(0, 1000, 31_000)).toBe(30_000);
    expect(somarTempo(30_000, 0, 61_000)).toBe(30_000);
  });
  it("inserção: letra no meio, acento do iPhone e apagar", () => {
    expect(insercao("ola", "olá")).toBeNull(); // troca (autocorreção/acento): sem batida
    expect(insercao("abc", "abxc")).toEqual({ inicio: 2, texto: "x" });
    expect(insercao("abc", "ab")).toBeNull();
    expect(contarPalavras("  um dois\n\ntrês ")).toBe(3);
  });
  it("fechamento: só entram as linhas escritas", () => {
    expect(linhasDoFechamento(textoFechamentoInicial())).toEqual([]);
    expect(linhasDoFechamento(`${COMECO_FECHAMENTO[0]}treino cedo\n${COMECO_FECHAMENTO[1]}\nAmanhã começo por o relatório`))
      .toEqual(["Funcionou: treino cedo", "Amanhã começo por o relatório"]);
  });
  it("efeitos vêm ligados e respeitam o que foi salvo", () => {
    expect(efeitosDe(undefined)).toEqual(EFEITOS_PADRAO);
    expect(efeitosDe({ som: false }).som).toBe(false);
    expect(efeitosDe({ som: false }).batida).toBe(true);
  });
});

function Teste({ efeitos = EFEITOS_PADRAO, inicial = "" }) {
  const [t, setT] = useState(inicial);
  return <MaquinaDeEscrever modo="pagina" titulo="Página do dia" rotulo="Escrever a página de hoje" valor={t} onChange={setT} efeitos={efeitos} />;
}

describe("componente", () => {
  it("o textarea tem rótulo e o texto digitado aparece na folha, com batida na letra nova", () => {
    const { container } = render(<Teste />);
    const campo = screen.getByLabelText("Escrever a página de hoje") as HTMLTextAreaElement;
    fireEvent.focus(campo);
    fireEvent.change(campo, { target: { value: "O", selectionEnd: 1 } });
    expect(container.querySelector(".mq-texto")?.textContent).toContain("O");
    expect(container.querySelectorAll(".mq-bate")).toHaveLength(1);
    expect(container.querySelector(".mq-cursor")).not.toBeNull();
    expect(sons.tecla).toHaveBeenCalled();
  });
  it("Enter toca o retorno; sem som, nada toca; sem batida e sem cursor, nada disso aparece", () => {
    sons.tecla.mockClear(); sons.retorno.mockClear();
    const { container, unmount } = render(<Teste inicial="abc" />);
    const campo = screen.getByLabelText("Escrever a página de hoje");
    fireEvent.focus(campo);
    fireEvent.change(campo, { target: { value: "abc\n", selectionEnd: 4 } });
    expect(sons.retorno).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll(".mq-texto p")).toHaveLength(2);
    unmount();
    sons.tecla.mockClear();
    const sem = { ...EFEITOS_PADRAO, som: false, batida: false, cursor: false, textura: false };
    const r = render(<Teste efeitos={sem} />);
    const c2 = screen.getByLabelText("Escrever a página de hoje");
    fireEvent.focus(c2);
    fireEvent.change(c2, { target: { value: "x", selectionEnd: 1 } });
    expect(sons.tecla).not.toHaveBeenCalled();
    expect(r.container.querySelector(".mq-bate")).toBeNull();
    expect(r.container.querySelector(".mq-cursor")).toBeNull();
    expect(r.container.querySelector(".mq-textura")).toBeNull();
  });
  it("modo leitura não tem campo e o texto fica para o leitor de tela", () => {
    const { container } = render(<MaquinaDeEscrever modo="leitura" rotulo="Página de ter, 19 jan" valor={"Linha um\nLinha dois"} efeitos={EFEITOS_PADRAO} />);
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.querySelector(".mq-texto")?.getAttribute("aria-hidden")).toBeNull();
    expect(container.querySelectorAll(".mq-texto p")).toHaveLength(2);
  });
  it("5.000 palavras: só o parágrafo do cursor é refeito", () => {
    const longo = Array.from({ length: 50 }, (_, i) => `Parágrafo ${i} ` + "palavra ".repeat(100)).join("\n");
    const { container } = render(<Teste inicial={longo} />);
    const campo = screen.getByLabelText("Escrever a página de hoje");
    fireEvent.focus(campo);
    const p0 = container.querySelectorAll(".mq-texto p")[1];
    const t0 = performance.now();
    fireEvent.change(campo, { target: { value: longo + "x", selectionEnd: longo.length + 1 } });
    expect(performance.now() - t0).toBeLessThan(200);
    expect(container.querySelectorAll(".mq-texto p")[1]).toBe(p0); // um parágrafo longe do cursor não foi recriado
  });
});
