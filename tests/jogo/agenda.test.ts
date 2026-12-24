// Janela 1 · J1e: a assinatura .ics da Agenda no iPhone.
import { describe, expect, it } from "vitest";
import { contarChamada, dobrar, escapar, eventosDaAgenda, gerarIcs, utc, LIMITE_POR_HORA } from "../../src/jogo";

const agora = new Date("2027-01-20T10:40:00-03:00");
const missoes = [
  { id: "m1", titulo: "Reunião da equipe", status: "aberta", area: "trabalho", data_planejada: "2027-01-20", hora: "15:30:00" },
  { id: "m2", titulo: "Relatório: introdução", status: "aberta", area: "trabalho", data_planejada: "2027-01-20", hora: null },
  { id: "m3", titulo: "Arquivada", status: "arquivada", data_planejada: "2027-01-21", hora: "10:00" },
  { id: "m4", titulo: "Feita ontem", status: "feita", data_planejada: "2027-01-19", hora: "08:00" },
  { id: "m5", titulo: "Longe demais", status: "aberta", data_planejada: "2027-04-30", hora: "08:00" },
  { id: "m6", titulo: "Antiga demais", status: "aberta", data_planejada: "2026-12-01", hora: "08:00" },
];
const blocos = [
  { id: "b1", inicio: "2027-01-20T06:50:00-03:00", termino_previsto: "2027-01-20T07:35:00-03:00", area: "trabalho", minutos_validos: 45, atualizado_em: "2027-01-20T07:35:02-03:00" },
  { id: "b2", inicio: "2027-01-20T09:00:00-03:00", termino_previsto: "2027-01-20T10:30:00-03:00", area: "trabalho", missao_id: "m2", minutos_validos: null, atualizado_em: "2027-01-20T09:00:00-03:00" },
  { id: "b3", inicio: "2027-01-19T14:00:00-03:00", termino_previsto: "2027-01-19T15:30:00-03:00", area: "conhecimento", minutos_validos: 20, atualizado_em: "2027-01-19T14:20:00-03:00" },
  { id: "b4", inicio: "2027-01-19T16:00:00-03:00", termino_previsto: "2027-01-19T16:45:00-03:00", area: "corpo", minutos_validos: 0, atualizado_em: "2027-01-19T16:01:00-03:00" },
];

describe("os eventos", () => {
  const ev = eventosDaAgenda(missoes, blocos, agora);
  it("blocos de foco e missões com hora, não arquivadas, dos últimos 30 dias aos próximos 60", () => {
    expect(ev.map((e) => e.titulo)).toEqual([
      "Feita ontem", "Bloco de foco · Conhecimento", "Bloco de foco · Trabalho", "Bloco de foco · Relatório: introdução", "Reunião da equipe",
    ]);
  });
  it("bloco fechado termina quando foi fechado; bloco correndo, no término previsto; missão tem 30 minutos", () => {
    const por = (t: string) => ev.find((e) => e.titulo === t)!;
    expect(utc(por("Bloco de foco · Conhecimento").fim)).toBe("20270119T172000Z");
    expect(utc(por("Bloco de foco · Relatório: introdução").fim)).toBe("20270120T133000Z");
    expect(utc(por("Bloco de foco · Trabalho").fim)).toBe("20270120T103500Z");
    expect([utc(por("Reunião da equipe").inicio), utc(por("Reunião da equipe").fim)]).toEqual(["20270120T183000Z", "20270120T190000Z"]);
  });
});

describe("o arquivo .ics", () => {
  const ics = gerarIcs(eventosDaAgenda(missoes, blocos, agora), agora);
  it("cabeçalho, UTC com Z, UID estável e CRLF", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics).toContain("X-WR-CALNAME:Cerne\r\n");
    expect(ics).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT1H\r\n");
    expect(ics).toContain("X-PUBLISHED-TTL:PT1H\r\n");
    expect(ics).toContain("UID:missao-m1@cerne\r\n");
    expect(ics).toContain("DTSTART:20270120T183000Z\r\n");
    expect(ics.split("\r\n").filter((l) => l && !/\r|\n/.test(l)).length).toBeGreaterThan(10);
    expect(gerarIcs(eventosDaAgenda(missoes, blocos, agora), agora)).toBe(ics);
  });
  it("nenhum campo fora da lista", () => {
    const campos = new Set(ics.split("\r\n").filter((l) => l && !l.startsWith(" ")).map((l) => l.split(/[:;]/)[0]));
    expect([...campos].sort()).toEqual(["BEGIN", "CALSCALE", "DTEND", "DTSTAMP", "DTSTART", "END", "METHOD", "PRODID", "REFRESH-INTERVAL", "SUMMARY", "TRANSP", "UID", "VERSION", "X-PUBLISHED-TTL", "X-WR-CALNAME"]);
    expect(ics).not.toMatch(/DESCRIPTION|LOCATION|XP|ouro/);
  });
  it("escapa vírgula, ponto e vírgula, barra e quebra de linha", () => {
    expect(escapar("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    expect(gerarIcs([{ uid: "x@cerne", inicio: agora, fim: agora, titulo: "Pagar, já; agora" }], agora)).toContain("SUMMARY:Pagar\\, já\\; agora\r\n");
  });
  it("dobra em 75 bytes sem partir acento", () => {
    const longa = "SUMMARY:" + "ação ".repeat(40);
    const dobrada = dobrar(longa);
    const linhas = dobrada.split("\r\n");
    expect(linhas.length).toBeGreaterThan(2);
    for (const l of linhas) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    for (const l of linhas.slice(1)) expect(l.startsWith(" ")).toBe(true);
    expect(linhas.map((l, i) => (i ? l.slice(1) : l)).join("")).toBe(longa);
  });
});

describe("limite de chamadas", () => {
  it("120 por hora; a janela recomeça depois de 1 hora", () => {
    expect(contarChamada(null, 0, agora)).toEqual({ janela_inicio: agora.toISOString(), contagem: 1 });
    const ini = new Date(agora.getTime() - 30 * 60000).toISOString();
    expect(contarChamada(ini, 5, agora)).toEqual({ janela_inicio: ini, contagem: 6 });
    expect(contarChamada(ini, LIMITE_POR_HORA, agora)).toBeNull();
    const velho = new Date(agora.getTime() - 61 * 60000).toISOString();
    expect(contarChamada(velho, LIMITE_POR_HORA, agora)).toEqual({ janela_inicio: agora.toISOString(), contagem: 1 });
  });
});
