// Opções da máquina do Novo Cerne (docs/novo-cerne-maquina.md, seção 4). Ficam em
// preferencias.escrever_efeitos.novo (o campo já é JSON: sem SQL). O liga e desliga do som
// continua em escrever_efeitos.som, o mesmo do Antigo. Sem React, para os testes.

export const OPCOES = {
  cena: { maquina: "Máquina", folha: "Folha" },
  papel: { creme: "Creme", oficio: "Ofício", antiga: "Antiga", kraft: "Kraft", aviao: "Avião", noite: "Noite" },
  pauta: { nao: "Lisa", sim: "Pautada" },
  letra: { elite: "Special Elite", prime: "Courier Prime", cutive: "Cutive Mono", plex: "Plex Mono" },
  tinta: { preta: "Preta", azul: "Azul", sepia: "Sépia", verm: "Vermelha", verde: "Verde" },
  fita: { nova: "Fita nova", gasta: "Fita gasta" },
  som: { hermes: "Hermes 3000", macia: "Hermes abafada", portatil: "Portátil", eletrica: "Elétrica" },
  sino: { sino: "Sino claro", sinosuave: "Sino suave", nao: "Sem sino" },
  ret: { toda: "Carro volta em toda linha", enter: "Só no Enter" },
} as const;

type Grupo = keyof typeof OPCOES;
export type OpcoesMaquina = { [K in Grupo]: keyof (typeof OPCOES)[K] } & { vol: number };

/** As escolhas do Lucas (o padrão). */
export const OPCOES_PADRAO: OpcoesMaquina = {
  cena: "maquina", papel: "creme", pauta: "nao", letra: "elite", tinta: "preta", fita: "nova",
  som: "hermes", sino: "sino", ret: "toda", vol: 0.8,
};

export const COR_PAPEL: Record<OpcoesMaquina["papel"], string> = {
  creme: "#F6F1E6", oficio: "#FBFBF9", antiga: "#EADBB9", kraft: "#D9C09A", aviao: "#EDF3F6", noite: "#221D2A",
};
/** Tinta no papel claro e no papel Noite. */
export const COR_TINTA: Record<OpcoesMaquina["tinta"], [string, string]> = {
  preta: ["#1D1C1A", "#F3EBDD"], azul: ["#22407A", "#A9C6F5"], sepia: ["#5A3620", "#E3BC95"],
  verm: ["#84201A", "#F5A093"], verde: ["#1F4A38", "#A5D8BE"],
};
export const FAMILIA: Record<OpcoesMaquina["letra"], string> = {
  elite: '"Special Elite"', prime: '"Courier Prime"', cutive: '"Cutive Mono"', plex: '"IBM Plex Mono"',
};

export const corDaTinta = (o: Pick<OpcoesMaquina, "papel" | "tinta">) => COR_TINTA[o.tinta][o.papel === "noite" ? 1 : 0];

// ---------- contraste (WCAG) ----------
const canal = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luz = ([r, g, b]: number[]) => 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
export function contraste(a: string, b: string) {
  const [x, y] = [luz(rgb(a)), luz(rgb(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** A tinta sobre o papel; com a fita gasta, a letra mais clara sai a 82%. */
export function contrasteDoPar(papel: OpcoesMaquina["papel"], tinta: OpcoesMaquina["tinta"], fita: OpcoesMaquina["fita"] = "nova") {
  const f = COR_PAPEL[papel], t = corDaTinta({ papel, tinta });
  if (fita === "nova") return contraste(t, f);
  const a = 0.82, [tf, ff] = [rgb(t), rgb(f)];
  const mix = "#" + tf.map((c, i) => Math.round(c * a + ff[i] * (1 - a)).toString(16).padStart(2, "0")).join("");
  return contraste(mix, f);
}
/** Par de folha e tinta que não passa de 4,5:1 fica fora da escolha. */
export const parPassa = (papel: OpcoesMaquina["papel"], tinta: OpcoesMaquina["tinta"], fita: OpcoesMaquina["fita"] = "nova") =>
  contrasteDoPar(papel, tinta, fita) >= 4.5;

// ---------- leitura e gravação ----------
const valido = <K extends Grupo>(k: K, v: unknown): v is OpcoesMaquina[K] => typeof v === "string" && v in OPCOES[k];

/** As opções salvas, com o padrão no que faltar ou não valer. */
export function opcoesDe(efeitos: unknown): OpcoesMaquina {
  const bruto = efeitos && typeof efeitos === "object" ? (efeitos as Record<string, unknown>).novo : null;
  const n = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const o = { ...OPCOES_PADRAO } as Record<string, unknown>;
  for (const k of Object.keys(OPCOES) as Grupo[]) if (valido(k, n[k])) o[k] = n[k];
  if (typeof n.vol === "number" && n.vol >= 0 && n.vol <= 1) o.vol = n.vol;
  const r = o as OpcoesMaquina;
  if (!parPassa(r.papel, r.tinta, r.fita)) r.tinta = OPCOES_PADRAO.tinta;
  return r;
}

/** O som ligado ou desligado: o mesmo interruptor do Antigo. */
export const somLigado = (efeitos: unknown) => {
  const s = efeitos && typeof efeitos === "object" ? (efeitos as Record<string, unknown>).som : undefined;
  return s !== false;
};

/** O valor novo de escrever_efeitos com uma opção trocada, sem apagar nenhuma outra chave. */
export function comOpcao(efeitos: unknown, mudanca: Partial<OpcoesMaquina>): Record<string, unknown> {
  const tudo = (efeitos && typeof efeitos === "object" ? efeitos : {}) as Record<string, unknown>;
  const novo = (tudo.novo && typeof tudo.novo === "object" ? tudo.novo : {}) as Record<string, unknown>;
  return { ...tudo, novo: { ...novo, ...mudanca } };
}

/** Liga ou desliga o som, mantendo o resto (inclusive as opções do Novo). */
export const comSom = (efeitos: unknown, ligado: boolean): Record<string, unknown> =>
  ({ ...((efeitos && typeof efeitos === "object" ? efeitos : {}) as Record<string, unknown>), som: ligado });
