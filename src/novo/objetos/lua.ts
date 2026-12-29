// A lua do Novo Cerne, portada do protótipo (app.js, bloco "lua"): relevo gerado uma vez,
// fase pela fração da meta de sono.
const N = 300;
const lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** De 0 a 1 sem degrau: a mancha da lua não tem emenda. */
const suave = (d: number) => { const t = lim(d / .9 + .5, 0, 1); return t * t * (3 - 2 * t); };
let mapa: { alb: Float32Array; nx: Float32Array; ny: Float32Array; nz: Float32Array } | null = null;

function gerar() {
  const alb = new Float32Array(N * N), nx = new Float32Array(N * N), ny = new Float32Array(N * N), nz = new Float32Array(N * N);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tab = Array.from({ length: 4096 }, rnd), v = (x: number, y: number) => tab[((x & 63) + (y & 63) * 64)];
  const ruido = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (v(a, b) * (1 - u) + v(a + 1, b) * u) * (1 - w) + (v(a, b + 1) * (1 - u) + v(a + 1, b + 1) * u) * w; };
  const fbm = (x: number, y: number) => { let r = 0, a = .5; for (let i = 0; i < 5; i++) { r += a * ruido(x, y); x *= 2.03; y *= 2.03; a *= .5; } return r; };
  const cr = Array.from({ length: 150 }, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .97; return [Math.cos(a) * r, Math.sin(a) * r, .008 + Math.pow(rnd(), 7) * .1]; });
  const alt = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * 2 - 1, y = (j / (N - 1)) * 2 - 1, k = j * N + i; if (x * x + y * y > 1.02) continue;
    const mar = lim((fbm(x * 1.7 + 5, y * 1.7 + 9) - .47) * 5.5 + (suave(.25 - x) * suave(.35 - y) * .4 - .12), 0, 1), f = fbm(x * 9 + 3, y * 9);
    let h = f * .022, a = .84 - mar * .36 + (f - .5) * .3;
    for (const [cx, cy, r] of cr) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1.5) { const b = d < 1 ? d * d - 1 : 0, bd = Math.exp(-((d - 1) ** 2) * 22); h += (b * .6 + bd * .5) * r * .3; a += bd * .09 - (d < 1 ? .05 : 0); } else if (r > .06 && d < 6) a += .06 * (1 - d / 7) * (ruido(Math.atan2(y - cy, x - cx) * 6 + 20, 3) > .55 ? 1 : .2); }
    alt[k] = h; alb[k] = a;
  }
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const x = (i / (N - 1)) * 2 - 1, y = (j / (N - 1)) * 2 - 1, k = j * N + i, z2 = 1 - x * x - y * y; if (z2 <= 0) continue; const e = N / 2.2; nx[k] = x - (alt[k + 1] - alt[k - 1]) * e * .5; ny[k] = y - (alt[k + N] - alt[k - N]) * e * .5; nz[k] = Math.sqrt(z2); }
  return { alb, nx, ny, nz };
}

let disco: HTMLCanvasElement | null = null;

/** f: fração da meta de sono (0 a 1); cheia ao bater a meta. */
export function pintarLua(c: HTMLCanvasElement, fracao: number) {
  const W = c.offsetWidth, H = c.offsetHeight;
  if (!W || !H) return;
  const x = c.getContext("2d");
  if (!x) return;
  mapa ??= gerar();
  disco ??= document.createElement("canvas");
  disco.width = disco.height = N;
  const { alb, nx, ny, nz } = mapa;
  const f = lim(fracao, .06, 1), al = Math.acos(lim(2 * f - 1, -1, 1)), lx = Math.sin(al), lz = Math.cos(al), g = disco.getContext("2d")!, im = g.createImageData(N, N), D = im.data;
  for (let k = 0; k < N * N; k++) { const z = nz[k]; if (!z) continue; const p = nx[k] * lx - ny[k] * .06 + z * lz, l = p > 0 ? Math.min(1, Math.pow(p, .55)) : 0, cor = alb[k] * (l * 1.0 + .035) * 250, o = k * 4; D[o] = cor; D[o + 1] = cor * .985; D[o + 2] = cor * .965 + 5; D[o + 3] = z < .17 ? z / .17 * 255 : 255; }
  g.putImageData(im, 0, 0);
  const k = Math.min(3, (window.devicePixelRatio || 1) * 1.3); c.width = W * k; c.height = H * k; x.setTransform(k, 0, 0, k, 0, 0);
  const e = Math.min(W / 200, H / 170), r = 50 * e, cx = W / 2, cy = H / 2 + 12 * e;
  const h = x.createRadialGradient(cx, cy, r * .9, cx, cy, r * 1.7); h.addColorStop(0, `rgba(205,210,255,${.34 * f})`); h.addColorStop(1, "rgba(205,210,255,0)");
  x.fillStyle = h; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high"; x.drawImage(disco, cx - r, cy - r, r * 2, r * 2);
}

// trilho em volta da lua (0 a 10 horas)
export const A0 = -2.1, A1 = 2.1, HORAS_MAX = 10;
export const polar = (a: number, r = 74): [number, number] => [100 + Math.sin(a) * r, 97 - Math.cos(a) * r];
export const arco = (a: number, b: number) => { const p = polar(a), q = polar(b); return `M${p}A74 74 0 ${b - a > Math.PI ? 1 : 0} 1 ${q}`; };
export const anguloDasHoras = (h: number) => A0 + (A1 - A0) * lim(h, 0, HORAS_MAX) / HORAS_MAX;
