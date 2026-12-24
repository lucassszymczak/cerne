// Janela 1 · testes 1 a 4: lembrar_em, avisos fixos, chave única e textos dos avisos.
import { describe, expect, it } from "vitest";
import { avisoDaMissao, avisoDoBilhete, avisosFixos, horariosDoFixo, instanteLocal, lembrarEm, penultimoDiaDoMes, prefsAvisos, venceu } from "../../src/jogo";

/** Um instante dado pela hora de São Paulo (UTC−3). */
const sp = (diaHora: string) => new Date(diaHora + ":00-03:00");
const temporada = [{ inicio: "2027-01-10", fim: "2027-04-03" }];

describe("lembrar_em", () => {
  it("é data + hora − antecedência, em São Paulo", () => {
    expect(lembrarEm("2027-01-20", "14:00", 10)).toBe("2027-01-20T16:50:00.000Z");
    expect(lembrarEm("2027-01-20", "14:00", 0)).toBe("2027-01-20T17:00:00.000Z");
    expect(lembrarEm("2027-01-20", "14:00:00", 60)).toBe("2027-01-20T16:00:00.000Z");
  });

  it("passa da meia-noite para o dia anterior", () => {
    expect(lembrarEm("2027-01-21", "00:20", 30)).toBe("2027-01-21T02:50:00.000Z"); // 23:50 de 20/01 em SP
    expect(lembrarEm("2027-03-01", "00:05", 60)).toBe("2027-03-01T02:05:00.000Z"); // 23:05 de 28/02
  });

  it("sem dia, sem hora ou com o aviso desligado, não há aviso", () => {
    expect(lembrarEm(null, "14:00", 10)).toBeNull();
    expect(lembrarEm("2027-01-20", null, 10)).toBeNull();
    expect(lembrarEm("2027-01-20", "14:00", null)).toBeNull();
  });

  it("o instante local volta igual", () => {
    expect(instanteLocal("2027-01-20", "23:59").toISOString()).toBe("2027-01-21T02:59:00.000Z");
  });

  it("vence na hora e por até 30 minutos; depois disso não sai mais", () => {
    const l = "2027-01-20T16:50:00.000Z";
    expect(venceu(l, new Date("2027-01-20T16:49:59Z"))).toBe(false);
    expect(venceu(l, new Date("2027-01-20T16:50:00Z"))).toBe(true);
    expect(venceu(l, new Date("2027-01-20T17:19:59Z"))).toBe(true);
    expect(venceu(l, new Date("2027-01-20T17:20:00Z"))).toBe(false);
  });
});

describe("avisos fixos", () => {
  const chaves = (agora: Date, rituais = [] as Array<{ tipo: string; chave: string; concluido_em?: string | null; notas?: unknown }>, prefs: unknown = null, jogo = true) =>
    avisosFixos(agora, prefs, rituais, temporada, jogo).map((a) => a.chave);

  it("abertura às 07:00 e fechamento às 19:00, pelo relógio de São Paulo", () => {
    expect(chaves(sp("2027-01-20T06:59"))).toEqual([]);
    expect(chaves(sp("2027-01-20T07:00"))).toEqual(["fixo:abertura:2027-01-20"]);
    expect(chaves(sp("2027-01-20T19:00"))).toEqual(["fixo:fechamento:2027-01-20"]);
    expect(chaves(sp("2027-01-20T19:30"))).toEqual([]); // passou de 30 minutos
  });

  it("não sai se o ritual de hoje já foi feito", () => {
    const feito = [{ tipo: "fechamento", chave: "2027-01-20", concluido_em: "2027-01-20T21:50:00Z" }];
    expect(chaves(sp("2027-01-20T19:00"), feito)).toEqual([]);
    expect(chaves(sp("2027-01-21T19:00"), feito)).toEqual(["fixo:fechamento:2027-01-21"]);
    const comecado = [{ tipo: "abertura", chave: "2027-01-20", concluido_em: null }];
    expect(chaves(sp("2027-01-20T07:00"), comecado)).toEqual(["fixo:abertura:2027-01-20"]);
  });

  it("desligado não sai; a hora escolhida vale e fica presa na faixa", () => {
    expect(chaves(sp("2027-01-20T07:00"), [], { abertura: { ligado: false, hora: "07:00" } })).toEqual([]);
    expect(chaves(sp("2027-01-20T06:30"), [], { abertura: { ligado: true, hora: "06:30" } })).toEqual(["fixo:abertura:2027-01-20"]);
    // fechamento antes das 19h não existe: vira 19:00
    expect(prefsAvisos({ fechamento: { ligado: true, hora: "18:00" } }).fechamento.hora).toBe("19:00");
    expect(horariosDoFixo("fechamento")).toEqual(["19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00", "22:30", "23:00"]);
  });

  it("fim de rodada só numa sexta dentro da temporada, e não depois do ritual", () => {
    expect(chaves(sp("2027-01-22T12:00"))).toEqual(["fixo:rodada:2027-01-22"]); // sexta
    expect(chaves(sp("2027-01-21T12:00"))).toEqual([]); // quinta
    expect(chaves(sp("2027-01-08T12:00"))).toEqual([]); // sexta antes da temporada
    expect(chaves(sp("2027-04-09T12:00"))).toEqual([]); // sexta depois da temporada
    const feito = [{ tipo: "rodada", chave: "2027-01-17", concluido_em: "2027-01-22T15:10:00Z" }];
    expect(chaves(sp("2027-01-22T12:00"), feito)).toEqual([]);
  });

  it("com o jogo desligado, o texto é Revisão da semana", () => {
    const [a] = avisosFixos(sp("2027-01-22T12:00"), null, [], temporada, false);
    expect(a.titulo).toBe("Revisão da semana");
    expect(a.titulo + " " + a.corpo).not.toMatch(/rodada|XP|ouro/i);
    const [b] = avisosFixos(sp("2027-01-22T12:00"), null, [], temporada, true);
    expect(b.titulo).toBe("Fim de rodada");
  });

  it("Revisão do mês no penúltimo dia: 27/02 em fevereiro de 2027", () => {
    expect(penultimoDiaDoMes("2027-02-10")).toBe("2027-02-27");
    expect(penultimoDiaDoMes("2028-02-10")).toBe("2028-02-28");
    expect(chaves(sp("2027-02-27T12:00"))).toEqual(["fixo:mes:2027-02-27"]);
    expect(chaves(sp("2027-02-28T12:00"))).toEqual([]);
    expect(chaves(sp("2027-01-30T12:00"))).toEqual(["fixo:mes:2027-01-30"]);
    // revisão com nota conta como feita; só rascunho não
    expect(chaves(sp("2027-02-27T12:00"), [{ tipo: "mes", chave: "2027-02-01", notas: { nota: 8 } }])).toEqual([]);
    expect(chaves(sp("2027-02-27T12:00"), [{ tipo: "mes", chave: "2027-02-01", notas: { deu_certo: "x" } }])).toEqual(["fixo:mes:2027-02-27"]);
  });

  it("a chave muda por dia: o mesmo aviso nunca sai duas vezes no mesmo dia", () => {
    const enviados = new Set<string>();
    let saiu = 0;
    for (let m = 0; m < 30; m++) {
      for (const a of avisosFixos(new Date(sp("2027-01-20T19:00").getTime() + m * 60000), null, [], temporada, true)) {
        if (enviados.has(a.chave)) continue;
        enviados.add(a.chave);
        saiu++;
      }
    }
    expect(saiu).toBe(1);
  });
});

describe("textos dos avisos", () => {
  const agora = new Date("2027-01-20T16:50:00Z");

  it("missão: título, hora e área; feita ou arquivada não avisa", () => {
    const m = { id: "m1", titulo: "Ligar para o contador", status: "aberta", area: "financas", hora: "14:00:00", lembrar_em: "2027-01-20T16:50:00.000Z" };
    expect(avisoDaMissao(m, agora)).toEqual({ chave: "missao:m1:2027-01-20T16:50:00.000Z", titulo: "Ligar para o contador", corpo: "às 14:00 · Finanças", url: "/missoes/m1" });
    expect(avisoDaMissao({ ...m, status: "feita" }, agora)).toBeNull();
    expect(avisoDaMissao({ ...m, status: "arquivada" }, agora)).toBeNull();
  });

  it("conta: 'vence dia D', nunca o valor", () => {
    const m = { id: "m2", titulo: "Pagar Aluguel", status: "aberta", area: "financas", hora: "09:00", lembrar_em: "2027-01-20T16:50:00.000Z", conta_id: "c1", valor: 1850 };
    const a = avisoDaMissao(m, agora, 25)!;
    expect(a.corpo).toBe("vence dia 25");
    expect(JSON.stringify(a)).not.toMatch(/1850|1\.850|R\$/);
  });

  it("bilhete: nunca leva a nota; bilhete que virou tarefa avisa só pela missão", () => {
    const n = { id: "n1", titulo: "Presente da Ana", texto: "segredo: comprar o livro azul", area: "marido", hora: "14:00", lembrar_em: "2027-01-20T16:50:00.000Z" };
    const a = avisoDoBilhete(n, agora)!;
    expect(a).toEqual({ chave: "nota:n1:2027-01-20T16:50:00.000Z", titulo: "Presente da Ana", corpo: "às 14:00 · Marido", url: "/agenda/mural?nota=n1" });
    expect(JSON.stringify(a)).not.toContain("segredo");
    expect(avisoDoBilhete({ ...n, missao_id: "m9" }, agora)).toBeNull();
    expect(avisoDoBilhete({ ...n, arquivada: true }, agora)).toBeNull();
  });
});
