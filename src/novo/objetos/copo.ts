// O copo do Novo Cerne, portado do protótipo (design/novo-cerne/prototipo/app.js, bloco "copo").
export interface EstadoCopo { nivel: number; vel: number; onda: number; jato: number; t: number }

const lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function pintarCopo(c: HTMLCanvasElement, copo: EstadoCopo) {
  const W = c.offsetWidth, H = c.offsetHeight;
  if (W < 48 || H < 66) return; // sem espaço para o copo: não desenha (raio negativo quebraria a tela)
  const k = Math.min(3, (window.devicePixelRatio || 1) * 1.3);
  if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext("2d");
  if (!g) return;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const gh = Math.min(H - 22, W * 1.02), topo = (H - gh) / 2 + 4, base = topo + gh, cx = W / 2, rt = gh * 0.365, rb = gh * 0.272, el = 0.13;
  const lar = (y: number) => rt + (rb - rt) * ((y - topo) / gh);
  const fundo = base - gh * 0.085, yA = fundo - (fundo - topo - gh * 0.07) * lim(copo.nivel, 0, 1.03);
  // sombra e cáustica
  let q = g.createRadialGradient(cx, base + 1, 2, cx, base + 1, rb * 1.7); q.addColorStop(0, "rgba(90,160,255,.4)"); q.addColorStop(1, "rgba(0,0,20,0)");
  g.save(); g.translate(0, (base + 1) * 0.86); g.scale(1, 0.14); g.fillStyle = q; g.beginPath(); g.arc(cx, base + 1, rb * 1.7, 0, 7); g.restore();
  g.save(); g.translate(cx, base); g.scale(1, 0.15); q = g.createRadialGradient(0, 0, 2, 0, 0, rb * 1.6); q.addColorStop(0, "rgba(80,150,255,.45)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rb * 1.6, 0, 7); g.fill(); g.restore();
  // corpo de vidro
  g.beginPath(); g.moveTo(cx - rt, topo); g.lineTo(cx - rb, base - 7); g.quadraticCurveTo(cx - rb + 1, base, cx - rb + 9, base + rb * el * 0.5); g.quadraticCurveTo(cx, base + rb * el * 1.1, cx + rb - 9, base + rb * el * 0.5); g.quadraticCurveTo(cx + rb - 1, base, cx + rb, base - 7); g.lineTo(cx + rt, topo); g.ellipse(cx, topo, rt, rt * el, 0, 0, Math.PI, false); g.closePath();
  q = g.createLinearGradient(cx - rt, 0, cx + rt, 0); ([[0, .34], [.07, .1], [.5, .04], [.93, .1], [1, .32]] as const).forEach(([p, a]) => q.addColorStop(p, `rgba(225,238,255,${a})`)); g.fillStyle = q; g.fill();
  // água
  if (copo.nivel > 0.005) {
    const m = 4, xa = (y: number) => lar(y) - m, A = copo.onda * 5, t = copo.t;
    const sup = (u: number) => yA + Math.sin(u * 5 + t * 9) * A + Math.sin(u * 9 - t * 12) * A * 0.45;
    const L = xa(yA), F = xa(fundo);
    g.beginPath(); g.moveTo(cx - L, sup(-1)); for (let i = 0; i <= 24; i++) { const u = -1 + i / 12; g.lineTo(cx + u * L, sup(u) + Math.sqrt(Math.max(0, 1 - u * u)) * L * el * 0.92); }
    g.lineTo(cx + F, fundo); g.ellipse(cx, fundo, F, F * el, 0, 0, Math.PI, false); g.closePath();
    q = g.createLinearGradient(0, yA, 0, fundo + 6); q.addColorStop(0, "#5aa6f6"); q.addColorStop(.45, "#2f78dd"); q.addColorStop(1, "#1a4fae"); g.fillStyle = q; g.fill();
    q = g.createLinearGradient(cx - L, 0, cx + L, 0);
    ([[0, "rgba(6,28,90,.6)"], [.13, "rgba(140,205,255,.38)"], [.3, "rgba(255,255,255,0)"], [.7, "rgba(255,255,255,.05)"], [.9, "rgba(150,215,255,.45)"], [1, "rgba(6,28,90,.6)"]] as const).forEach(([p, cor]) => q.addColorStop(p, cor));
    g.fillStyle = q; g.fill();
    // superfície
    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, u = Math.cos(a); g.lineTo(cx + u * L, sup(u) + Math.sin(a) * L * el * 0.92); } g.closePath();
    q = g.createLinearGradient(cx - L, yA - 8, cx + L, yA + 8); q.addColorStop(0, "#bfe0ff"); q.addColorStop(.5, "#5fa9f3"); q.addColorStop(1, "#d6ecff"); g.fillStyle = q; g.fill(); g.strokeStyle = "rgba(235,247,255,.85)"; g.lineWidth = 1.1; g.stroke();
    // bolhas
    g.strokeStyle = "rgba(235,247,255,.7)"; g.lineWidth = .8;
    for (let i = 0; i < 15; i++) { const h = fundo - yA, s = ((i * 0.618 + t * (0.05 + copo.onda * .9)) % 1), y = fundo - s * h, x = cx + Math.sin(i * 7.3 + t * 2) * L * .62, rr = .8 + (i % 4) * .55; if (h > 14 && y > yA + 9) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); } }
  }
  // jato
  if (copo.jato > 0.02) { const l = 3.4 * copo.jato; q = g.createLinearGradient(cx - l, 0, cx + l, 0); q.addColorStop(0, "rgba(120,185,255,.75)"); q.addColorStop(.45, "rgba(240,250,255,.95)"); q.addColorStop(1, "rgba(90,160,240,.8)"); g.fillStyle = q; g.beginPath(); g.moveTo(cx - l * 1.25, 0); g.lineTo(cx + l * 1.25, 0); g.lineTo(cx + l * .8 + Math.sin(copo.t * 30), yA + 5); g.lineTo(cx - l * .8 + Math.sin(copo.t * 30), yA + 5); g.fill(); }
  // base grossa e reflexos
  q = g.createLinearGradient(0, fundo, 0, base + 4); q.addColorStop(0, "rgba(190,220,255,.25)"); q.addColorStop(.5, "rgba(255,255,255,.62)"); q.addColorStop(1, "rgba(120,170,235,.35)"); g.fillStyle = q; g.beginPath(); g.ellipse(cx, fundo, rb, rb * el, 0, 0, Math.PI); g.lineTo(cx - rb, base - 5); g.quadraticCurveTo(cx, base + rb * el * 2.1, cx + rb, base - 5); g.closePath(); g.fill();
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, fundo + 1, rb * .9, rb * el * .85, 0, .25, Math.PI - .25); g.stroke();
  const faixa = (u: number, w: number, a: number) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(cx + rt * u, topo + rt * el + 5); g.lineTo(cx + rt * (u + w), topo + rt * el + 5); g.lineTo(cx + rb * (u + w * .8), base - 15); g.lineTo(cx + rb * (u + .01), base - 15); g.fill(); };
  faixa(-.8, .13, .32); faixa(-.61, .035, .22); faixa(.78, .05, .4);
  g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.moveTo(cx - rt, topo); g.lineTo(cx - rb, base - 7); g.moveTo(cx + rt, topo); g.lineTo(cx + rb, base - 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.ellipse(cx, topo, rt, rt * el, 0, 0, 7); g.stroke(); g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(cx, topo + 2, rt - 4, rt * el - 2, 0, 0, 7); g.stroke();
}

/** Um passo da mola: devolve true enquanto algo ainda se move (o laço continua). */
export function passoDoCopo(copo: EstadoCopo, alvo: number, dt: number): boolean {
  copo.t += dt; copo.vel += (alvo - copo.nivel) * 26 * dt; copo.vel *= Math.exp(-5.2 * dt); copo.nivel = lim(copo.nivel + copo.vel * dt * 2, 0, 1.03);
  copo.onda *= Math.exp(-1.5 * dt);
  copo.jato = Math.abs(alvo - copo.nivel) > .02 && alvo > copo.nivel ? Math.min(1, copo.jato + dt * 9) : copo.jato * Math.exp(-14 * dt);
  if (copo.onda > .02 || copo.jato > .02 || Math.abs(alvo - copo.nivel) > .002) return true;
  copo.nivel = alvo; copo.onda = 0; copo.jato = 0; copo.vel = 0;
  return false;
}
