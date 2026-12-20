// Nível: subir do nível n para o n+1 custa 100 + 20 × n XP. Começa no nível 1.
export const custoDoNivel = (n: number) => 100 + 20 * n;

export function nivel(xp: number) {
  let n = 1;
  let resto = Math.max(0, xp);
  while (resto >= custoDoNivel(n)) {
    resto -= custoDoNivel(n);
    n++;
  }
  return { nivel: n, xpNoNivel: resto, custo: custoDoNivel(n), faltam: custoDoNivel(n) - resto };
}
