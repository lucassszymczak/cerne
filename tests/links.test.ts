// Links nas anotações do compromisso (02/01/2027): busca pura, sem rede.
import { describe, expect, it } from "vitest";
import { linksDoTexto, temAnotacao } from "../src/jogo/links";

const urls = (t: string) => linksDoTexto(t).map((l) => l.url);

describe("links nas anotações", () => {
  it("acha http, https e www. (www. vira https)", () => {
    expect(urls("Reunião: https://meet.google.com/abc-defg-hij\nPauta em http://exemplo.com.br/pauta e www.cerne.app")).toEqual([
      "https://meet.google.com/abc-defg-hij", "http://exemplo.com.br/pauta", "https://www.cerne.app/",
    ]);
  });
  it("tira a pontuação do fim e o parêntese que não é do link", () => {
    expect(urls("Veja https://a.com/x. Depois https://b.com/y, e (https://c.com/z).")).toEqual(["https://a.com/x", "https://b.com/y", "https://c.com/z"]);
    expect(urls("https://pt.wikipedia.org/wiki/Cerne_(madeira)")).toEqual(["https://pt.wikipedia.org/wiki/Cerne_(madeira)"]);
    expect(urls("Fim: https://a.com/?q=1!")).toEqual(["https://a.com/?q=1"]);
  });
  it("só aceita http e https: javascript:, data:, mailto: e ftp não viram botão", () => {
    expect(urls("javascript:alert(1) data:text/html,oi mailto:a@b.com ftp://a.com/x JAVASCRIPT://www.a.com")).toEqual([]);
    expect(urls("xhttps://a.com e https://localhost e https://a@b.com/ e www.")).toEqual([]);
  });
  it("nome do site no botão; dois do mesmo site mostram o começo do caminho", () => {
    expect(linksDoTexto("https://meet.google.com/abc-defg-hij").map((l) => l.rotulo)).toEqual(["Abrir meet.google.com"]);
    expect(linksDoTexto("https://docs.google.com/document/d/123456789 e https://docs.google.com/sheets/d/1").map((l) => l.rotulo))
      .toEqual(["Abrir docs.google.com/document/d/1234…", "Abrir docs.google.com/sheets/d/1"]);
    expect(linksDoTexto("www.cerne.app").map((l) => [l.site, l.rotulo])).toEqual([["cerne.app", "Abrir cerne.app"]]);
  });
  it("não repete o mesmo endereço e aceita texto vazio", () => {
    expect(urls("https://a.com/x https://a.com/x")).toEqual(["https://a.com/x"]);
    expect(linksDoTexto("")).toEqual([]); expect(linksDoTexto(null)).toEqual([]);
  });
  it("anotação com espaços apenas não conta", () => {
    expect(temAnotacao("  \n ")).toBe(false); expect(temAnotacao(null)).toBe(false); expect(temAnotacao("Sala 3")).toBe(true);
  });
});
