// Som calculado no aparelho, de reserva (design/novo-cerne/maquina/som.js, do estúdio): usado
// pela Portátil e pela Elétrica, e pela Hermes quando a gravação não carrega. Nenhum arquivo de áudio.
/* eslint-disable */
// @ts-nocheck
export const MAQUINAS_SOM = {
  // modos: [frequência, duração, força] do metal; baque: [começo, fim, duração, força] do rolo
  classica: { modos: [[540, .013, .8], [910, .014, .75], [1480, .022, .7], [2650, .018, .75], [4150, .012, .55], [6400, .007, .4]], baque: [330, 170, .024, .62], estalo: [.0055, 1.1], volta: [.082, .24], corte: 11000, nivel: .7 },
  portatil: { modos: [[830, .008, .5], [1650, .009, .6], [2350, .011, .75], [3720, .01, .8], [5300, .007, .6], [7800, .004, .4]], baque: [420, 260, .012, .4], estalo: [.0032, 1.2], volta: [.058, .32], corte: 14000, nivel: .58 },
  eletrica: { modos: [[690, .01, .8], [1150, .011, .9], [1900, .007, .5], [3050, .006, .6], [4800, .003, .3]], baque: [390, 240, .014, .6], estalo: [.0028, .8], volta: [.026, .5], corte: 8500, nivel: .58 },
  abafada:  { modos: [[430, .018, .8], [720, .015, .7], [1180, .012, .4]], baque: [250, 150, .03, .7], estalo: [.007, .5], volta: [.09, .12], corte: 2200, nivel: .6 },
};
const sorteio = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function gerar(maquina: string, tipo: string, semente = 1, sr = 44100): Float32Array {
  const m = MAQUINAS_SOM[maquina], r = sorteio(semente * 7919 + tipo.length * 104729 + 17), rr = () => r() * 2 - 1;
  const dur = { tecla: .2, espaco: .2, apagar: .16, retorno: .75, sino: 1.6, sinosuave: 2 }[tipo], n = Math.ceil(dur * sr), o = new Float32Array(n);
  // peças: metal que vibra, baque do rolo, ruído curto
  const modo = (t0, f, d, g) => { const i0 = t0 * sr | 0, w = 2 * Math.PI * f / sr, fase = r() * 6.28; for (let i = 0; i + i0 < n && i < d * 7 * sr; i++) o[i + i0] += Math.sin(w * i + fase) * Math.exp(-i / (d * sr)) * Math.min(1, i / (sr * .0004)) * g; };
  const baque = (t0, a, b, d, g) => { let fase = 0; const i0 = t0 * sr | 0; for (let i = 0; i + i0 < n && i < d * 6 * sr; i++) { const k = Math.exp(-i / (d * sr)); fase += 2 * Math.PI * (b + (a - b) * k) / sr; o[i + i0] += Math.sin(fase) * k * Math.min(1, i / (sr * .001)) * g; } };
  const ruido = (t0, d, g, grave = 0) => { const i0 = t0 * sr | 0; let y = 0; for (let i = 0; i + i0 < n && i < d * 7 * sr; i++) { const x = rr(); y += (x - y) * (grave || 1); o[i + i0] += y * Math.exp(-i / (d * sr)) * g; } };
  const v = 1 + rr() * .05, f = 1 + rr() * .14; // cada toque sai um pouco diferente
  const golpe = (t0, g, tom = 1) => { ruido(t0, m.estalo[0], m.estalo[1] * g); m.modos.forEach(([q, d, a]) => modo(t0, q * v * tom * (1 + rr() * .012), d, a * g * .55)); baque(t0 + .0008, m.baque[0] * v * tom, m.baque[1] * v * tom, m.baque[2], m.baque[3] * g); ruido(t0, m.baque[2] * .5, 1.5 * g, .11); };
  if (tipo === 'tecla') { golpe(.001, f); golpe(m.volta[0] * (1 + rr() * .1), m.volta[1] * f, 1.18); if (maquina === 'eletrica') golpe(.009, .5 * f, .9); }
  if (tipo === 'espaco') { baque(.001, m.baque[0] * .85, m.baque[1] * .85, m.baque[2] * 1.2, .7 * f); ruido(.001, .012, 1.6, .14); m.modos.slice(0, 3).forEach(([q, d, a]) => modo(.002, q * .78 * v, d * 1.3, a * .5)); golpe(m.volta[0] * 1.25, m.volta[1] * .8, .9); }
  if (tipo === 'apagar') { golpe(.001, .42, 1.3); golpe(.034, .6, .92); }
  if (tipo === 'retorno') {
    if (maquina === 'eletrica') { // motor puxa o carro e trava
      let fase = 0, y = 0; for (let i = 0; i < .3 * sr; i++) { const t = i / sr, e = Math.min(1, t / .03) * Math.min(1, (.3 - t) / .03); fase += 2 * Math.PI * (95 + 210 * Math.sin(Math.PI * t / .3)) / sr; y += (rr() - y) * .25; o[i] += (Math.sin(fase) * .16 + Math.sin(fase * 3) * .2 + Math.sin(fase * 5) * .1 + y * .7) * e * .7; }
      golpe(.3, 1.1, .7); golpe(.345, .3, .9);
    } else { // catraca acelera, o carro corre e bate no fim
      const q = maquina === 'portatil' ? 15 : 12; let t = .004; golpe(t, .4, .8);
      for (let k = 0; k < q; k++) { t += .036 - .017 * Math.sin(Math.PI * k / q) + rr() * .0015; ruido(t, .0016, maquina === 'abafada' ? .1 : .34); m.modos.slice(1, 4).forEach(([w, d, a]) => modo(t, w * 1.12 * (1 + k * .008), d * .4, a * .2)); }
      let y = 0; for (let i = .02 * sr | 0; i < t * sr; i++) { y += (rr() - y) * (maquina === 'abafada' ? .05 : .16); o[i] += y * .26 * Math.sin(Math.PI * i / (t * sr)); }
      golpe(t + .018, 1.25, .74); golpe(t + .075, .24, .95);
    }
  }
  if (tipo === 'sino') { ruido(.001, .0012, .3); [[1, .42, .5], [2.01, .3, .22], [2.76, .24, .3], [5.42, .08, .16]].forEach(([k, d, a]) => modo(.001, 2280 * k, d, a)); }
  if (tipo === 'sinosuave') { [[1, .6, .55], [2, .34, .14], [2.99, .2, .06]].forEach(([k, d, a]) => modo(.001, 1318 * k, d, a)); }
  // filtro final, nível e fim sem estalo
  if (!tipo.startsWith('sino')) { const k = 1 - Math.exp(-2 * Math.PI * Math.min(m.corte, sr * .45) / sr); let y = 0, z = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * k; z += (y - z) * k; o[i] = z; } }
  let p = 1e-6; for (const x of o) p = Math.max(p, Math.abs(x));
  const alvo = tipo.startsWith('sino') ? .55 : m.nivel * { tecla: f * .92, espaco: .8, apagar: .62, retorno: 1 }[tipo], fim = .01 * sr;
  for (let i = 0; i < n; i++) o[i] *= alvo / p * Math.min(1, (n - i) / fim);
  return o;
}
export { gerar };
