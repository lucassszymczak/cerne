// Nível: subir do nível n para o n+1 custa 100 + 20 × n XP. Começa no nível 1.
export const custoDoNivel = (n: number) => 100 + 20 * n;

/** Nível de cada área (decisão do Lucas, 01/01/2027): 10 XP para sair do 1, e 5 a mais a cada nível. */
export const NIVEL_DA_AREA = { primeiro: 10, aMais: 5 } as const;
export const custoDoNivelDaArea = (n: number) => NIVEL_DA_AREA.primeiro + NIVEL_DA_AREA.aMais * (n - 1);

export function nivel(xp: number, custo: (n: number) => number = custoDoNivel) {
  let n = 1;
  let resto = Math.max(0, xp);
  while (resto >= custo(n)) {
    resto -= custo(n);
    n++;
  }
  return { nivel: n, xpNoNivel: resto, custo: custo(n), faltam: custo(n) - resto };
}

export const nivelDaArea = (xp: number) => nivel(xp, custoDoNivelDaArea);
