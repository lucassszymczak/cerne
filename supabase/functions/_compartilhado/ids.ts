// Compartilhado pelo app e pela função avisos (o id da missão de uma conta é o mesmo nos dois lados).
// Identificador fixo para registros que só podem existir uma vez por dia ou por
// chave (registro da rotina, check-in, página, coringa, ritual, a lista inicial).
// Os dois aparelhos chegam ao mesmo id e gravam a mesma linha, em vez de duas.
function fnv(texto: string, semente: number) {
  let h = semente >>> 0;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function idDe(userId: string, ...partes: string[]) {
  const t = [userId, ...partes].join("|");
  const h = fnv(t, 0x811c9dc5) + fnv(t, 0x9e3779b9) + fnv(t, 0x85ebca6b) + fnv(t, 0xc2b2ae35);
  // formato de UUID (versão 8, "definido pelo app")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
