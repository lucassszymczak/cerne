// Números do Hoje (Etapa 8b): "feitos hoje" e "dia do ano" sempre, mais 2 escolhidos em Ajustes.
import type { Jogo } from "../app/dados";
import {
  diasFeitosNoAno, diasSemNoMes, focoNaSemana, guardadoNoAno, habitoDoDiasSem, horasDoSono, horasEMinutos, mediaDeSono, somaNoAno, unidadeDe,
  type Cartao, type DadosCartao,
} from "../jogo";
import { nomeDoMes, numero } from "../ui/textos";

export interface Numero { valor: string; de?: string; legenda: string }
export interface OpcaoNumero { chave: string; rotulo: string; calcular: () => Numero }

export const reais = (v: number) => `R$ ${numero(Math.round(v))}`;

/** As opções de "Números do Hoje", a partir dos cartões que existem. */
export function opcoesDeNumeros(jogo: Jogo, todos: Cartao[], d: DadosCartao): OpcaoNumero[] {
  const { hoje } = jogo;
  const ano = hoje.slice(0, 4);
  const out: OpcaoNumero[] = [];
  for (const c of todos.filter((x) => x.tipo === "evitar")) {
    const h = habitoDoDiasSem(c.nome).toLowerCase();
    out.push({ chave: `diassem:${c.id}`, rotulo: `Dias sem ${h} no mês`, calcular: () => {
      const m = diasSemNoMes(c, d, hoje);
      return { valor: String(m.feitos), de: `de ${m.total}`, legenda: `dias sem ${h} em ${nomeDoMes(hoje)}` };
    } });
  }
  out.push({ chave: "guardado", rotulo: "Guardado no ano", calcular: () => ({ valor: reais(guardadoNoAno(jogo.dinheiro, hoje)), legenda: `guardados em ${ano}` }) });
  for (const c of todos.filter((x) => x.tipo === "quantidade")) {
    const u = c.rotina?.unidade;
    const nomeUn = unidadeDe(u, 2);
    out.push({ chave: `soma:${c.id}`, rotulo: `${nomeUn.charAt(0).toUpperCase() + nomeUn.slice(1)} no ano (${c.nome})`, calcular: () => {
      const s = somaNoAno(c, d.registros.registros, hoje);
      return { valor: numero(s), legenda: `${unidadeDe(u, s)} de ${c.nome.toLowerCase()} em ${ano}` };
    } });
  }
  for (const c of todos.filter((x) => x.tipo === "simnao")) {
    out.push({ chave: `dias:${c.id}`, rotulo: `Dias de ${c.nome.toLowerCase()} no ano`, calcular: () => {
      const n = diasFeitosNoAno(c, d, hoje);
      return { valor: String(n), legenda: `dias de ${c.nome.toLowerCase()} em ${ano}` };
    } });
  }
  out.push({ chave: "focosemana", rotulo: "Horas de foco na semana", calcular: () => {
    const m = focoNaSemana(d.registros.blocos, hoje);
    return { valor: m ? horasEMinutos(m) : "0h", legenda: "de foco na semana" };
  } });
  const sono = todos.find((x) => x.tipo === "sono");
  if (sono) out.push({ chave: "sono", rotulo: "Média de sono", calcular: () => {
    const m = mediaDeSono(sono, d.registros.registros, hoje);
    return { valor: m == null ? "—" : horasDoSono(m), legenda: m == null ? "média de sono · sem noites registradas" : "média de sono em 7 dias" };
  } });
  return out;
}

/** Os 2 números do Hoje: os escolhidos, ou (lista vazia) um Dias sem e o guardado. */
export function numerosEscolhidos(opcoes: OpcaoNumero[], escolha: readonly string[] | null | undefined): OpcaoNumero[] {
  const porChave = new Map(opcoes.map((o) => [o.chave, o]));
  const validas = (escolha ?? []).map((k) => porChave.get(k)).filter(Boolean) as OpcaoNumero[];
  if (validas.length === 2) return validas;
  const padrao = [opcoes.find((o) => o.chave.startsWith("diassem:")), porChave.get("guardado"), porChave.get("focosemana")].filter(Boolean) as OpcaoNumero[];
  const lista = [...validas];
  for (const o of padrao) if (lista.length < 2 && !lista.includes(o)) lista.push(o);
  return lista;
}
