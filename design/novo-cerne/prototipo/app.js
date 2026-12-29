{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- dados de exemplo ---------- */
const AREAS = [["trabalho", "Trabalho", "#3E86F5"], ["conhecimento", "Conhecimento", "#8B6CF6"], ["financas", "Finanças", "#2FB36B"], ["corpo", "Corpo", "#F07A3C"], ["marido", "Marido", "#E4466C"], ["pai", "Pai", "#EFA62F"], ["fe", "Fé", "#C458E0"], ["lazer", "Lazer", "#25B8BE"]];
const COR = Object.fromEntries(AREAS.map((a) => [a[0], a[2]])); COR.livre = "#9a93ab";
const NOMEA = Object.fromEntries(AREAS.map((a) => [a[0], a[1]])); NOMEA.livre = "sem área ainda";
const HOJE = 21, AGORA = 10 + 20 / 60; // quinta, 21/01/2027, 10:20
let S = {
  agua: 5, sono: 4.5, treino: false, dificil: false,
  top: [["Fechar a proposta do trimestre", "trabalho", false], ["Revisar o orçamento de janeiro", "financas", false], ["Reservar a viagem em família", "pai", false]],
  hab: [["Oração", "Oração da manhã", "5 min de silêncio", true], ["Leitura", "20 páginas", "2 páginas", false], ["Conversa sem tela", "30 minutos", "10 minutos", false], ["Brincar com os filhos", "30 minutos", "10 minutos", false]],
  notas: [8, 7, 6, 0, 8, 0, 7, 0], antes: [7, 7, 5, 6, 8, 8, 6, 7],
  ev: [
    [17, 9, 1.5, "Culto em família", "fe"], [17, 16, 2, "Parque com as crianças", "pai"], [18, 6, 1, "Corrida leve", "corpo"], [18, 9, 1, "Reunião da equipe", "trabalho"], [18, 14, 1.5, "Bloco de foco", "trabalho"],
    [19, 10, 1.5, "Visita à agência", "trabalho"], [19, 20, 1, "Leitura", "conhecimento"], [20, 6, 1, "Calistenia", "corpo"], [20, 14, 1, "Consulta", "corpo"], [20, 16, 1, "Contas do mês", "financas"],
    [21, 6, 1, "Corrida, 40 min", "corpo", 1], [21, 9, 1, "Reunião da equipe", "trabalho", 1], [21, 11, 1.5, "Bloco de foco · proposta", "trabalho"], [21, 14, 1, "Reunião da escola", "pai"], [21, 17.5, 1, "Levar à natação", "pai"], [21, 20, 1.5, "Jantar a dois", "marido"],
    [22, 6, 1, "Calistenia", "corpo"], [22, 10, 2, "Apresentação", "trabalho"], [22, 15, 1.5, "Bloco de foco", "trabalho"], [22, 19, 2, "Jogo com amigos", "lazer"], [23, 7, 1.5, "Longão", "corpo"], [23, 16, 2, "Churrasco", "lazer"],
    [5, 9, 1, "Planejar o mês", "trabalho"], [8, 19, 2, "Jantar a dois", "marido"], [10, 9, 1, "Abertura da temporada", "fe"], [12, 14, 1, "Dentista", "corpo"], [14, 20, 1, "Leitura", "conhecimento"], [26, 10, 1, "Reunião da equipe", "trabalho"], [28, 15, 1, "Revisão do mês", "financas"], [30, 8, 2, "Prova de 10 km", "corpo"],
  ].map((e, i) => ({ id: i + 1, d: e[0], h: e[1], n: e[2], t: e[3], a: e[4], ok: !!e[5] || e[0] < 21, av: 10 })),
  sem: [["Ligar para o contador", "financas", 0.5], ["Comprar o presente", "marido", 1], ["Escolher o próximo livro", "conhecimento", 0.5]].map((m, i) => ({ id: 900 + i, t: m[0], a: m[1], n: m[2] })),
};
const TEMAS = { brasa: ["Brasa", "#F4A27E", "#F6CD82", "#2A0F07", "campos"], ametista: ["Ametista", "#F5A3D3", "#A5B8FF", "#1B0F2A", "bruma"], meianoite: ["Meia-noite", "#7DD3FC", "#B4BCFF", "#06152B", "cidade"], grafite: ["Grafite", "#FBC25E", "#E4E4E7", "#1C1405", "janela"], petroleo: ["Petróleo", "#74EBCB", "#9CC9FF", "#03211A", "cachoeira"] };
let tema = "brasa", fundo = "campos", pCeu = 0, rafC;
let modo = innerWidth >= 1000 ? "pc" : "cel", prox = 1000, aba = "hoje", visao = "dia", dia = HOJE, agVer = "nova", venceu = false;
window.claude?.hot?.snapshot?.(() => ({ S, aba, visao, dia, prox }));
const antes = window.claude?.hot?.data; if (antes?.S) ({ S, aba, visao, dia, prox } = antes);

const DS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], DL = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const ds = (d) => (d + 4) % 7; // 01/01/2027 é sexta
const hora = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
const horas = (h) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

/* ---------- avisos ---------- */
let tT; const avisa = (t) => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(tT); tT = setTimeout(() => e.classList.remove("on"), 3200); };
const confete = (el) => { if (calmo) return; const r = el.getBoundingClientRect(); const c = ["#F4A27E", "#F6CD82", "#F3CD6B", "#fff"]; for (let i = 0; i < 34; i++) { const p = document.createElement("i"); p.className = "conf"; const a = Math.random() * 6.28, f = 70 + Math.random() * 170; p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${c[i % 4]};--x:${Math.cos(a) * f}px;--y:${Math.sin(a) * f + 130}px`; document.body.append(p); setTimeout(() => p.remove(), 1400); } };

/* ---------- copo ---------- */
const copo = { c: $("#copo"), nivel: S.agua / 8, vel: 0, onda: 0, jato: 0, t: 0, roda: false };
function pintaCopo() {
  const c = copo.c, r = c.getBoundingClientRect(), esc0 = c.offsetWidth ? 1 : 0; if (!esc0) return;
  const W = c.offsetWidth, H = c.offsetHeight, k = Math.min(3, (devicePixelRatio || 1) * 1.3);
  if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const gh = Math.min(H - 22, W * 1.02), topo = (H - gh) / 2 + 4, base = topo + gh, cx = W / 2, rt = gh * 0.365, rb = gh * 0.272, el = 0.13;
  const lar = (y) => rt + (rb - rt) * ((y - topo) / gh);
  const fundo = base - gh * 0.085, yA = fundo - (fundo - topo - gh * 0.07) * copo.nivel;
  // sombra e cáustica
  let q = g.createRadialGradient(cx, base + 1, 2, cx, base + 1, rb * 1.7); q.addColorStop(0, "rgba(90,160,255,.4)"); q.addColorStop(1, "rgba(0,0,20,0)");
  g.save(); g.translate(0, (base + 1) * 0.86); g.scale(1, 0.14); g.fillStyle = q; g.beginPath(); g.arc(cx, base + 1, rb * 1.7, 0, 7); g.restore(); g.save(); g.translate(cx, base); g.scale(1, 0.15); q = g.createRadialGradient(0, 0, 2, 0, 0, rb * 1.6); q.addColorStop(0, "rgba(80,150,255,.45)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rb * 1.6, 0, 7); g.fill(); g.restore();
  // corpo de vidro
  const corpo = () => { g.beginPath(); g.moveTo(cx - rt, topo); g.lineTo(cx - rb, base - 7); g.quadraticCurveTo(cx - rb + 1, base, cx - rb + 9, base + rb * el * 0.5); g.quadraticCurveTo(cx, base + rb * el * 1.1, cx + rb - 9, base + rb * el * 0.5); g.quadraticCurveTo(cx + rb - 1, base, cx + rb, base - 7); g.lineTo(cx + rt, topo); g.ellipse(cx, topo, rt, rt * el, 0, 0, Math.PI, false); g.closePath(); };
  corpo(); q = g.createLinearGradient(cx - rt, 0, cx + rt, 0); [[0, .34], [.07, .1], [.5, .04], [.93, .1], [1, .32]].forEach(([p, a]) => q.addColorStop(p, `rgba(225,238,255,${a})`)); g.fillStyle = q; g.fill();
  // água
  if (copo.nivel > 0.005) {
    const m = 4, xa = (y) => lar(y) - m, A = copo.onda * 5, t = copo.t;
    const sup = (u) => yA + Math.sin(u * 5 + t * 9) * A + Math.sin(u * 9 - t * 12) * A * 0.45;
    const L = xa(yA), F = xa(fundo);
    g.beginPath(); g.moveTo(cx - L, sup(-1)); for (let i = 0; i <= 24; i++) { const u = -1 + i / 12; g.lineTo(cx + u * L, sup(u) + Math.sqrt(Math.max(0, 1 - u * u)) * L * el * 0.92); }
    g.lineTo(cx + F, fundo); g.ellipse(cx, fundo, F, F * el, 0, 0, Math.PI, false); g.closePath();
    q = g.createLinearGradient(0, yA, 0, fundo + 6); q.addColorStop(0, "#5aa6f6"); q.addColorStop(.45, "#2f78dd"); q.addColorStop(1, "#1a4fae"); g.fillStyle = q; g.fill();
    q = g.createLinearGradient(cx - L, 0, cx + L, 0);[[0, "rgba(6,28,90,.6)"], [.13, "rgba(140,205,255,.38)"], [.3, "rgba(255,255,255,0)"], [.7, "rgba(255,255,255,.05)"], [.9, "rgba(150,215,255,.45)"], [1, "rgba(6,28,90,.6)"]].forEach((s) => q.addColorStop(...s)); g.fillStyle = q; g.fill();
    // superfície
    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, u = Math.cos(a); g.lineTo(cx + u * L, sup(u) + Math.sin(a) * L * el * 0.92); } g.closePath();
    q = g.createLinearGradient(cx - L, yA - 8, cx + L, yA + 8); q.addColorStop(0, "#bfe0ff"); q.addColorStop(.5, "#5fa9f3"); q.addColorStop(1, "#d6ecff"); g.fillStyle = q; g.fill(); g.strokeStyle = "rgba(235,247,255,.85)"; g.lineWidth = 1.1; g.stroke();
    // bolhas
    g.strokeStyle = "rgba(235,247,255,.7)"; g.lineWidth = .8; for (let i = 0; i < 15; i++) { const h = fundo - yA, s = ((i * 0.618 + t * (0.05 + copo.onda * .9)) % 1), y = fundo - s * h, x = cx + Math.sin(i * 7.3 + t * 2) * L * .62, rr = .8 + (i % 4) * .55; if (h > 14 && y > yA + 9) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); } }
  }
  // jato
  if (copo.jato > 0.02) { const l = 3.4 * copo.jato; q = g.createLinearGradient(cx - l, 0, cx + l, 0); q.addColorStop(0, "rgba(120,185,255,.75)"); q.addColorStop(.45, "rgba(240,250,255,.95)"); q.addColorStop(1, "rgba(90,160,240,.8)"); g.fillStyle = q; g.beginPath(); g.moveTo(cx - l * 1.25, 0); g.lineTo(cx + l * 1.25, 0); g.lineTo(cx + l * .8 + Math.sin(copo.t * 30), yA + 5); g.lineTo(cx - l * .8 + Math.sin(copo.t * 30), yA + 5); g.fill(); }
  // base grossa e reflexos
  q = g.createLinearGradient(0, fundo, 0, base + 4); q.addColorStop(0, "rgba(190,220,255,.25)"); q.addColorStop(.5, "rgba(255,255,255,.62)"); q.addColorStop(1, "rgba(120,170,235,.35)"); g.fillStyle = q; g.beginPath(); g.ellipse(cx, fundo, rb, rb * el, 0, 0, Math.PI); g.lineTo(cx - rb, base - 5); g.quadraticCurveTo(cx, base + rb * el * 2.1, cx + rb, base - 5); g.closePath(); g.fill();
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, fundo + 1, rb * .9, rb * el * .85, 0, .25, Math.PI - .25); g.stroke();
  const faixa = (u, w, a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(cx + rt * u, topo + rt * el + 5); g.lineTo(cx + rt * (u + w), topo + rt * el + 5); g.lineTo(cx + rb * (u + w * .8), base - 15); g.lineTo(cx + rb * (u + .01), base - 15); g.fill(); };
  faixa(-.8, .13, .32); faixa(-.61, .035, .22); faixa(.78, .05, .4);
  g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.moveTo(cx - rt, topo); g.lineTo(cx - rb, base - 7); g.moveTo(cx + rt, topo); g.lineTo(cx + rb, base - 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.ellipse(cx, topo, rt, rt * el, 0, 0, 7); g.stroke(); g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(cx, topo + 2, rt - 4, rt * el - 2, 0, 0, 7); g.stroke();
}
let ult = 0;
function laço(ts) {
  const dt = Math.min(.04, (ts - ult) / 1000 || .016); ult = ts; const alvo = S.agua / 8;
  copo.t += dt; copo.vel += (alvo - copo.nivel) * 26 * dt; copo.vel *= Math.exp(-5.2 * dt); copo.nivel = lim(copo.nivel + copo.vel * dt * 2, 0, 1.03);
  copo.onda *= Math.exp(-1.5 * dt); copo.jato = Math.abs(alvo - copo.nivel) > .02 && alvo > copo.nivel ? Math.min(1, copo.jato + dt * 9) : copo.jato * Math.exp(-14 * dt);
  pintaCopo();
  if (copo.onda > .02 || copo.jato > .02 || Math.abs(alvo - copo.nivel) > .002) requestAnimationFrame(laço); else { copo.roda = false; copo.nivel = alvo; copo.onda = 0; copo.jato = 0; pintaCopo(); }
}
const mexe = (f) => { if (calmo) { copo.nivel = S.agua / 8; return pintaCopo(); } copo.onda = Math.min(1, copo.onda + f); if (!copo.roda) { copo.roda = true; ult = performance.now(); requestAnimationFrame(laço); } };
$("#aguaMais").onclick = () => { if (S.agua >= 12) return; S.agua = Math.min(8, S.agua + 1); mexe(.85); tudo(); };
$("#aguaMenos").onclick = () => { S.agua = Math.max(0, S.agua - 1); mexe(.4); tudo(); };
copo.c.onclick = () => mexe(.6);

/* ---------- lua ---------- */
const N = 300, alb = new Float32Array(N * N), nx = new Float32Array(N * N), ny = new Float32Array(N * N), nz = new Float32Array(N * N);
{
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tab = Array.from({ length: 4096 }, rnd), v = (x, y) => tab[((x & 63) + (y & 63) * 64)];
  const ruido = (x, y) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (v(a, b) * (1 - u) + v(a + 1, b) * u) * (1 - w) + (v(a, b + 1) * (1 - u) + v(a + 1, b + 1) * u) * w; };
  const fbm = (x, y) => { let r = 0, a = .5; for (let i = 0; i < 5; i++) { r += a * ruido(x, y); x *= 2.03; y *= 2.03; a *= .5; } return r; };
  const cr = Array.from({ length: 150 }, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .97; return [Math.cos(a) * r, Math.sin(a) * r, .008 + Math.pow(rnd(), 7) * .1]; });
  const alt = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * 2 - 1, y = (j / (N - 1)) * 2 - 1, k = j * N + i; if (x * x + y * y > 1.02) continue;
    const mar = lim((fbm(x * 1.7 + 5, y * 1.7 + 9) - .47) * 5.5 + (x < .25 && y < .35 ? .28 : -.12), 0, 1), f = fbm(x * 9 + 3, y * 9);
    let h = f * .022, a = .84 - mar * .36 + (f - .5) * .3;
    for (const [cx, cy, r] of cr) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1.5) { const b = d < 1 ? d * d - 1 : 0, bd = Math.exp(-((d - 1) ** 2) * 22); h += (b * .6 + bd * .5) * r * .3; a += bd * .09 - (d < 1 ? .05 : 0); } else if (r > .06 && d < 6) a += .06 * (1 - d / 7) * (ruido(Math.atan2(y - cy, x - cx) * 6 + 20, 3) > .55 ? 1 : .2); }
    alt[k] = h; alb[k] = a;
  }
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const x = (i / (N - 1)) * 2 - 1, y = (j / (N - 1)) * 2 - 1, k = j * N + i, z2 = 1 - x * x - y * y; if (z2 <= 0) continue; const e = N / 2.2; nx[k] = x - (alt[k + 1] - alt[k - 1]) * e * .5; ny[k] = y - (alt[k + N] - alt[k - N]) * e * .5; nz[k] = Math.sqrt(z2); }
}
const disco = document.createElement("canvas"); disco.width = disco.height = N;
function pintaLua() {
  const f = lim(S.sono / 7, .06, 1), al = Math.acos(lim(2 * f - 1, -1, 1)), lx = Math.sin(al), lz = Math.cos(al), g = disco.getContext("2d"), im = g.createImageData(N, N), D = im.data;
  for (let k = 0; k < N * N; k++) { const z = nz[k]; if (!z) continue; const p = nx[k] * lx - ny[k] * .06 + z * lz, l = p > 0 ? Math.min(1, Math.pow(p, .55)) : 0, c = alb[k] * (l * 1.0 + .035) * 250, o = k * 4; D[o] = c * 1.0; D[o + 1] = c * .985; D[o + 2] = c * .965 + 5; D[o + 3] = z < .17 ? z / .17 * 255 : 255; }
  g.putImageData(im, 0, 0);
  const c = $("#lua"), W = c.offsetWidth, H = c.offsetHeight; if (!W) return; const k = Math.min(3, (devicePixelRatio || 1) * 1.3); c.width = W * k; c.height = H * k; const x = c.getContext("2d"); x.scale(k, k);
  const e = Math.min(W / 200, H / 170), r = 50 * e, cx = W / 2, cy = H / 2 + 12 * e; const h = x.createRadialGradient(cx, cy, r * .9, cx, cy, r * 1.7); h.addColorStop(0, `rgba(205,210,255,${.34 * f})`); h.addColorStop(1, "rgba(205,210,255,0)"); x.fillStyle = h; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high"; x.drawImage(disco, cx - r, cy - r, r * 2, r * 2);
}
const polar = (a, r = 74) => [100 + Math.sin(a) * r, 97 - Math.cos(a) * r], A0 = -2.1, A1 = 2.1;
const arco = (a, b) => { const p = polar(a), q = polar(b); return `M${p}A74 74 0 ${b - a > Math.PI ? 1 : 0} 1 ${q}`; };
$("#lt").setAttribute("d", arco(A0, A1));
function pintaSono() {
  const a = A0 + (A1 - A0) * S.sono / 10; $("#lp").setAttribute("d", arco(A0, Math.max(a, A0 + .01))); const p = polar(a), k = $("#lk"); k.setAttribute("transform", `translate(${p})`); k.setAttribute("aria-valuenow", S.sono); k.setAttribute("aria-valuetext", horas(S.sono));
  $("#sonoV").textContent = horas(S.sono); $("#sonoT").textContent = S.sono >= 7 ? "Boa noite de sono." : S.sono >= 6 ? "Quase na meta." : "Noite curta. Vá com calma."; pintaLua();
}
{
  const k = $("#lk"), svg = $("#luasvg");
  const mv = (e) => { const r = svg.getBoundingClientRect(), z = Math.min(r.width / 200, r.height / 170), x = (e.clientX - r.left - r.width / 2) / z, y = (e.clientY - r.top - r.height / 2) / z - 12; S.sono = Math.round((lim(Math.atan2(x, -y), A0, A1) - A0) / (A1 - A0) * 40) / 4; tudo(); };
  k.onpointerdown = (e) => { k.setPointerCapture(e.pointerId); k.style.cursor = "grabbing"; k.onpointermove = mv; e.preventDefault(); };
  k.onpointerup = k.onpointercancel = () => { k.onpointermove = null; k.style.cursor = "grab"; };
  k.onkeydown = (e) => { const d = { ArrowUp: .25, ArrowRight: .25, ArrowDown: -.25, ArrowLeft: -.25 }[e.key]; if (d) { e.preventDefault(); S.sono = lim(S.sono + d, 0, 10); tudo(); } };
}

/* ---------- deslizar ---------- */
{
  const t = $("#trilho"); let x0 = null, p = 0, moveu = false;
  const muda = (v) => { S.treino = v; if (v) { $("#cTreino").classList.remove("feito"); void t.offsetWidth; $("#cTreino").classList.add("feito"); } tudo(); };
  t.onpointerdown = (e) => { if (S.treino) return; x0 = e.clientX; moveu = false; t.setPointerCapture(e.pointerId); t.classList.remove("solto"); };
  t.onpointermove = (e) => { if (x0 === null) return; const w = t.getBoundingClientRect().width; p = lim((e.clientX - x0) / (w * .8), 0, 1); if (Math.abs(e.clientX - x0) > 6) moveu = true; t.style.setProperty("--p", p); };
  t.onpointerup = t.onpointercancel = () => { if (x0 === null) return; x0 = null; t.classList.add("solto"); if (moveu) { if (p > .7) muda(true); else t.style.setProperty("--p", 0); } p = 0; };
  t.onclick = () => { if (moveu) { moveu = false; return; } muda(!S.treino); };
}

/* ---------- fundo e tema ---------- */
const foto = () => fundo === "campos" || !!FUNDOS.arte[fundo];
function pintaCeu() { if (foto()) return; const w = innerWidth / innerHeight, L = Math.min(160, 120 * w), x = lim(FUNDOS.info[fundo][2] - L / 2, 0, 160 - L); $("#cs").innerHTML = `<svg viewBox="${x} 0 ${L} 120" preserveAspectRatio="xMidYMin slice">${FUNDOS.cena[fundo](pCeu)}</svg>`; }
function clareia(p) { cancelAnimationFrame(rafC); const a = pCeu, t0 = performance.now(); if (calmo || foto()) { pCeu = p; return pintaCeu(); } let u = 0; const f = (t) => { const k = lim((t - t0) / 1600, 0, 1); if (t - u > 45 || k === 1) { u = t; pCeu = a + (p - a) * k * (2 - k); pintaCeu(); } if (k < 1) rafC = requestAnimationFrame(f); }; rafC = requestAnimationFrame(f); }
function veste() {
  const t = TEMAS[tema], r = document.documentElement.style; r.setProperty("--acc", t[1]); r.setProperty("--acc2", t[2]); r.setProperty("--ink", t[3]);
  const A = FUNDOS.arte[fundo], im = $$("#ceu > img"); (A ? ["noite", "amanhecer", "dia"].map((l) => A.pasta + l + ".webp") : ["noite", "amanhecer", "por"].map((l) => `img/cena-${l}.webp`)).forEach((s, i) => { if (im[i].getAttribute("src") !== s) im[i].src = s; im[i].style.objectPosition = `50% ${A ? A.py : "27%"}`; im[i].style.filter = A ? `brightness(${A.luz3[i]})` : ""; });
  $("#ceu").classList.toggle("esb", !foto()); $(".flor").classList.toggle("esb", fundo !== "campos"); pintaCeu();
  $("#tms").innerHTML = Object.entries(TEMAS).map(([k, v]) => `<button data-tm="${k}" aria-pressed="${k === tema}" style="--a:${v[1]};--b:${v[2]}"><i></i>${v[0]}</button>`).join("");
  $("#fds").innerHTML = Object.entries(FUNDOS.info).map(([k, v]) => `<button data-fd="${k}" aria-pressed="${k === fundo}">${k === "campos" || FUNDOS.arte[k] ? `<img src="${FUNDOS.arte[k] ? FUNDOS.arte[k].pasta + "dia" : "img/cena-por"}.webp" alt="">` : `<svg viewBox="0 18 160 74" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${FUNDOS.cena[k](.6)}</svg>`}<span>${v[0]}</span></button>`).join("");
}
$("#dMais").addEventListener("click", (e) => { const t = e.target.closest("[data-tm]"), f = e.target.closest("[data-fd]"); if (!t && !f) return; if (t) { tema = t.dataset.tm; fundo = TEMAS[tema][4]; } else fundo = f.dataset.fd; pCeu = Math.max(0, ultP) / 100; const y = $("#dMais").scrollTop; veste(); tudo(); $("#dMais").scrollTop = y; $(t ? `[data-tm="${tema}"]` : `[data-fd="${fundo}"]`).focus({ preventScroll: true }); });

/* ---------- hoje ---------- */
const itens = () => [...S.top.map((t) => +t[2]), Math.min(1, S.agua / 8), Math.min(1, S.sono / 7), +S.treino, ...S.hab.map((h) => +h[3])];
let pMostra = 0, rafP;
function sobe(p) { cancelAnimationFrame(rafP); const i = pMostra, t0 = performance.now(); if (calmo || document.hidden) { pMostra = p; $("#pct").textContent = p; return; } const f = (t) => { const k = lim((t - t0) / 700, 0, 1); pMostra = Math.round(i + (p - i) * (1 - (1 - k) ** 3)); $("#pct").textContent = pMostra; if (k < 1) rafP = requestAnimationFrame(f); }; rafP = requestAnimationFrame(f); }
let ultP = -1;
const listar = (el, L, tipo) => { el.innerHTML = L.map((x, i) => `<li><button class="item" data-i="${i}" aria-pressed="${tipo ? x[3] : x[2]}"><span class="bola">${ic("ok")}</span><span>${esc(x[0])}${tipo ? `<small>${S.dificil ? "mínima: " + x[2] : x[1]}</small>` : ""}</span></button></li>`).join(""); };
function hoje() {
  const I = itens(), p = Math.round(I.reduce((a, b) => a + b, 0) / I.length * 100), falta = I.filter((x) => x < 1).length;
  if (p !== ultP) { ultP = p; sobe(p); const C = 2 * Math.PI * 84;["#arco", "#arcoG"].forEach((s) => { $(s).style.strokeDasharray = C; $(s).style.strokeDashoffset = C * (1 - Math.max(p, .5) / 100); }); $("#anelrot").setAttribute("aria-label", `${p}% do dia concluído`); $("#c1").style.opacity = lim((p - 18) / 34, 0, 1); $("#c2").style.opacity = lim((p - 58) / 40, 0, 1); clareia(p / 100); }
  $("#frase").textContent = aba === "agenda" ? titAg() : aba === "vida" ? "Como está cada área?" : aba === "ano" ? "5 de 6 metas no ritmo." : falta === 0 ? "Dia completo." : p < 50 ? `Em movimento. Faltam ${falta}.` : `Passou da metade. ${falta === 1 ? "Falta 1" : "Faltam " + falta}.`;
  $("#data").textContent = "quinta, 21 de janeiro";
  $("#aguaN").textContent = `${S.agua} de 8`; $("#treinoN").textContent = `${S.treino ? 4 : 3} de 5 na semana`;
  $("#treinoV").textContent = S.dificil ? "Caminhada, 15 minutos" : "Corrida, 40 minutos";
  const t = $("#trilho"); t.setAttribute("aria-pressed", S.treino); if (t.classList.contains("solto")) t.style.setProperty("--p", S.treino ? 1 : 0); t.querySelector("span").textContent = S.treino ? "Feito" : modo === "pc" ? "Deslize ao concluir" : "Deslize"; t.querySelector("u").innerHTML = ic(S.treino ? "ok" : "seta");
  $("#top3N").textContent = `${S.top.filter((x) => x[2]).length} de 3`; $("#habN").textContent = `${S.hab.filter((x) => x[3]).length} de 4`;
  const D = $("#dificil"); D.setAttribute("aria-pressed", S.dificil); D.classList.toggle("on", S.dificil); D.textContent = S.dificil ? "Versão mínima" : "Dia difícil?";
  const v = S.top[0][2] && S.treino && S.hab[0][3] && S.hab[1][3], n = 4 + +v;
  $("#segs").innerHTML = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("");
  const I0 = FUNDOS.info[fundo]; $("#florR").textContent = `Rodada 2 · ${I0[3]}`; $("#florT").textContent = v ? I0[5] : "4 de 5 dias"; $("#florS").textContent = v ? `Rodada vencida. ${I0[6]}` : `${I0[4]} Se não der, você fica onde está.`;
  const kt = fundo + n; if (fundo !== "campos" && $("#kt").dataset.k !== kt) { $("#kt").dataset.k = kt; $("#kt").innerHTML = FUNDOS.quadro(fundo, n, false) + FUNDOS.quadro(fundo, n, true); }
  $("#aMuda").style.cssText = `left:72%;height:62%;opacity:${v ? 0 : 1};transform:scale(${v ? 1.25 : 1})`; $("#aArv").style.cssText = `left:72%;height:96%;opacity:${v ? 1 : 0};transform:scale(${v ? 1 : .62})`;
  if (v && !venceu) { confete($(".flor")); avisa(`Dia vencido. ${FUNDOS.info[fundo][5]}`); } venceu = v;
  const no = S.notas.filter(Boolean); $("#notaVida").textContent = no.length === 8 ? Math.round(no.reduce((a, b) => a + b) / 8 * 10) : `${no.length}/8`;
}
const troca = (el, L, k, tipo) => (el.onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const x = L()[b.dataset.i]; x[k] = !x[k]; b.setAttribute("aria-pressed", x[k]); tudo(); });
troca($("#top3"), () => S.top, 2); troca($("#habs"), () => S.hab, 3, 1);
$("#dificil").onclick = () => { S.dificil = !S.dificil; listar($("#habs"), S.hab, 1); tudo(); avisa(S.dificil ? "Hoje vale a versão mínima. Ela conta igual para o dia." : "De volta à versão completa."); };

/* ---------- agenda ---------- */
const doDia = (d) => S.ev.filter((e) => e.d === d).sort((a, b) => a.h - b.h || b.n - a.n);
const clE = (e) => `ev${e.ok ? " ok" : ""}`, stE = (e) => `--c:${COR[e.a]}`;
let H0 = 6, H1 = 22; // a grade abre mais cedo ou mais tarde se houver compromisso
const limites = () => { H0 = Math.min(6, ...S.ev.map((e) => Math.floor(e.h))); H1 = Math.min(24, Math.max(22, ...S.ev.map((e) => Math.ceil(e.h + e.n)))); };
function fitas() {
  limites(); const x = (h) => lim((h - H0) / (H1 - H0) * 100, 0, 100);
  $("#fita").innerHTML = [6, 8, 10, 12, 14, 16, 18, 20].map((h) => `<span class="h" style="left:${x(h)}%">${h}h</span>`).join("") + `<div class="bg"></div>` + doDia(HOJE).map((e) => `<button class="${clE(e)}" data-e="${e.id}" style="${stE(e)};left:${x(e.h)}%;width:calc(${x(e.h + e.n) - x(e.h)}% - 3px)"><span class="tt">${esc(e.t)}</span></button>`).join("") + `<i class="agora" style="left:${x(AGORA)}%"></i>`;
  const L = doDia(HOJE).filter((e) => e.h + e.n > AGORA); $("#prox").innerHTML = L.map((e) => `<button class="${clE(e)}" data-e="${e.id}" style="${stE(e)}"><time>${hora(e.h)}</time><span class="tt">${esc(e.t)}</span></button>`).join("") || "<p>Nada mais marcado para hoje.</p>";
}
const titAg = () => visao === "mes" ? "Janeiro de 2027" : visao === "semana" ? (() => { const a = dia - ds(dia); return `${Math.max(1, a)} a ${Math.min(31, a + 6)} de janeiro`; })() : dia === HOJE ? `Hoje, ${doDia(dia).filter((e) => e.h + e.n > AGORA).length} pela frente` : `${DL[ds(dia)]}, ${dia} de jan`.replace(/^./, (c) => c.toUpperCase());
function coluna(d, ph) {
  const L = doDia(d), fim = []; L.forEach((e) => { let c = fim.findIndex((f) => f <= e.h); if (c < 0) c = fim.length; fim[c] = e.h + e.n; e._c = c; }); L.forEach((e) => { e._t = 1 + Math.max(...L.filter((o) => o.h < e.h + e.n && e.h < o.h + o.n).map((o) => o._c)); });
  return `<div class="col${d === HOJE ? " hoje" : ""}" data-d="${d}" style="height:${(H1 - H0 + 1) * ph}px">${Array.from({ length: H1 - H0 + 1 }, (_, i) => `<i class="ln" style="top:${i * ph}px"></i>`).join("")}${L.map((e) => { const al = e.n * ph - 3; return `<button class="${clE(e)}${al < 40 ? " curto" : ""}" data-e="${e.id}" style="${stE(e)};top:${(e.h - H0) * ph}px;height:${al}px;left:calc(${100 / e._t * e._c}% + 3px);width:calc(${100 / e._t}% - 6px)"><span class="tt">${esc(e.t)}</span>${visao === "dia" ? `<small>${hora(e.h)}${al < 40 ? "" : " às " + hora(e.h + e.n)}</small>` : ""}</button>`; }).join("")}${d === HOJE ? `<i class="agora" style="top:${(AGORA - H0) * ph}px"></i>` : ""}</div>`;
}
const eixo = (ph) => `<div class="horas">${Array.from({ length: H1 - H0 }, (_, i) => `<span style="top:${(i + 1) * ph}px">${H0 + i + 1}:00</span>`).join("")}</div>`;
let PH = 52;
function agenda() {
  const X = $("#agx"), pc = $("#app").classList.contains("pc"), rol = X.scrollTop;
  $$("#agv button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === visao));
  $("#passo").style.display = $("#agv").style.display = $(".lado").style.display = agVer === "antiga" ? "none" : "";
  if (agVer === "antiga") { X.innerHTML = `<div class="velha"><img src="img/antiga-agenda.webp" alt="Agenda antiga: calendário de papel"></div>`; return; }
  if (visao === "dia") { PH = 56; X.innerHTML = `<div class="grade" style="grid-template-columns:48px 1fr;padding-top:12px">${eixo(PH)}${coluna(dia, PH)}</div>`; }
  else if (visao === "semana" && !pc) {
    const a = dia - ds(dia); X.innerHTML = `<div class="slista">${Array.from({ length: 7 }, (_, i) => a + i).filter((d) => d > 0 && d < 32).map((d) => { const L = doDia(d); return `<section class="${d === HOJE ? "hoje" : ""}"><div class="d"><button data-ir="${d}">${DL[ds(d)].replace(/^./, (c) => c.toUpperCase())}, ${d}${d === HOJE ? "<small>hoje</small>" : ""}</button><button class="b q" data-novo="${d}" aria-label="Novo compromisso em ${d} de janeiro">${ic("soma")}</button></div>${L.length ? `<div class="prox">${L.map((e) => `<button class="${clE(e)}" data-e="${e.id}" style="${stE(e)}"><time>${hora(e.h)}</time><span class="tt">${esc(e.t)}</span></button>`).join("")}</div>` : "<p>Dia livre</p>"}</section>`; }).join("")}</div>`;
  }
  else if (visao === "semana") {
    PH = 44; const a = dia - ds(dia), D = Array.from({ length: 7 }, (_, i) => a + i), gt = "48px repeat(7,minmax(0,1fr))";
    X.innerHTML = `<div class="semr"><div><div class="diasem" style="grid-template-columns:${gt}"><span></span>${D.map((d) => d > 0 && d < 32 ? `<button class="${d === HOJE ? "hoje" : ""}" data-ir="${d}">${DS[ds(d)]}<b>${d}</b></button>` : "<span></span>").join("")}</div><div class="grade" style="grid-template-columns:${gt};padding-top:10px">${eixo(PH)}${D.map((d) => coluna(d, PH)).join("")}</div></div></div>`;
  } else {
    X.innerHTML = `<div class="mes">${DS.map((d) => `<span>${d}</span>`).join("")}${Array.from({ length: 5 }, () => `<i class="cd fora0"></i>`).join("")}${Array.from({ length: 31 }, (_, i) => { const d = i + 1, L = doDia(d), p = d < HOJE ? [.5, .8, .35, .9, .7, .2, 1, .6, .75, .95, .4, .85, 1, .55, .9, .3, .8, .7, 1, .9][i] : d === HOJE ? ultP / 100 : 0; return `<button class="cd${d === HOJE ? " hoje" : ""}" data-ir="${d}" style="--p:${p}" aria-label="${d} de janeiro, ${L.length} compromissos"><b>${d}</b>${pc ? L.slice(0, 2).map((e) => `<span class="cp ${clE(e)}" style="${stE(e)}">${esc(e.t)}</span>`).join("") : `<span class="pt">${L.map((e) => `<i style="${stE(e)}"></i>`).join("")}</span>`}</button>`; }).join("")}</div>`;
  }
  X.scrollTop = rol; $("#sem").innerHTML = S.sem.map((m) => `<div class="m"><span>${esc(m.t)}<small>${NOMEA[m.a]}</small></span><button class="b" data-enc="${m.id}">Definir horário</button></div>`).join("") || "<p>Tudo tem horário.</p>"; $("#semN").textContent = S.sem.length || "";
  $("#dica").textContent = visao === "mes" ? "Quanto mais aceso o dia, mais você concluiu." : pc ? "Clique num horário vazio para marcar. Arraste para mudar a hora ou o dia." : visao === "dia" ? "Toque num horário vazio para marcar ali." : "Toque num compromisso para editar.";
}
const livre = (d, n) => { const L = S.ev.filter((e) => e.d === d); for (let h = d === HOJE ? Math.ceil(AGORA * 2) / 2 : 8; h + n <= H1; h += .5) if (!L.some((e) => e.h < h + n && h < e.h + e.n)) return h; return null; };
$("#agv").onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) { visao = b.dataset.v; anima("#agx"); tudo(); mostraAgora(); } };
const anda = (s) => { if (visao === "mes") return avisa("A prévia mostra só janeiro."); dia = lim(dia + s * (visao === "semana" ? 7 : 1), 1, 31); anima("#agx"); tudo(); };
$("#ant").onclick = () => anda(-1); $("#prx").onclick = () => anda(1); $("#hj").onclick = () => { dia = HOJE; tudo(); mostraAgora(); };
const anima = (s) => { if (!calmo) $(s).animate([{ opacity: .2, translate: "18px 0" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }); };
const mostraAgora = () => { if ($("#app").classList.contains("pc")) $("#agx").scrollTop = visao === "mes" ? 0 : (AGORA - H0 - 1.5) * PH; };
/* ---------- editor do compromisso ---------- */
const pH = (v) => { const m = /^(\d\d):(\d\d)/.exec(v || ""); return m ? +m[1] + m[2] / 60 : null; };
$("#eA").innerHTML = `<option value="livre">Escolher depois</option>` + AREAS.map((a) => `<option value="${a[0]}">${a[1]}</option>`).join("");
let ed = null; // { alvo, tipo: "novo" | "ev" | "sem", n, av }
function pintaEd() {
  const i = pH($("#eI").value), f = pH($("#eF").value); ed.n = i !== null && f !== null ? f - i : null;
  $$("#eN button").forEach((b) => b.setAttribute("aria-pressed", ed.n !== null && Math.abs(b.dataset.n - ed.n) < .01)); $$("#eV button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === ed.av));
  $("#eAv").textContent = ed.av < 0 ? "Sem aviso para este compromisso." : i === null ? "" : `O Cerne avisa às ${hora((i - ed.av / 60 + 24) % 24)}.`; $("#eE").textContent = "";
}
function abreEd(tipo, alvo, d, h) {
  ed = { tipo, alvo, av: alvo?.av ?? 10 }; const n = alvo?.n ?? 1; if (h == null) h = alvo?.h ?? livre(d, n) ?? 9;
  $("#dEt").textContent = tipo === "novo" ? "Novo compromisso" : tipo === "sem" ? "Definir horário" : "Editar compromisso";
  $("#eT").value = alvo?.t ?? ""; $("#eD").value = `2027-01-${String(d).padStart(2, "0")}`; $("#eA").value = alvo?.a ?? "livre"; $("#eI").value = hora(h); $("#eF").value = hora(Math.min(23.75, h + n));
  $("#dEa").innerHTML = tipo === "ev" ? `<button class="b" data-m="ok">${alvo.ok ? "Reabrir" : "Marcar como feito"}</button><button class="b" data-m="x">Tirar o horário</button><button class="b" data-m="del">Excluir</button>` : "";
  pintaEd(); $("#dEv").showModal(); if (tipo === "novo" && matchMedia("(hover:hover)").matches) $("#eT").focus(); else $("#dEv [data-fecha]").focus();
}
const abreEv = (id) => { const e = S.ev.find((x) => x.id == id); if (e) abreEd("ev", e, e.d, e.h); };
$("#eI").onchange = () => { const i = pH($("#eI").value); if (i !== null && ed.n > 0) $("#eF").value = hora(Math.min(23.75, i + ed.n)); pintaEd(); };
$("#eF").onchange = pintaEd;
$("#eN").onclick = (e) => { const n = e.target.dataset.n, i = pH($("#eI").value); if (n && i !== null) { $("#eF").value = hora(Math.min(23.75, i + +n)); pintaEd(); } };
$("#eV").onclick = (e) => { const v = e.target.dataset.v; if (v !== undefined) { ed.av = +v; pintaEd(); } };
$("#fEv").onsubmit = (x) => {
  x.preventDefault(); const t = $("#eT").value.trim(), d = +$("#eD").value.slice(8), i = pH($("#eI").value), f = pH($("#eF").value);
  const err = !t ? ["Diga o que é o compromisso.", "#eT"] : !d ? ["Escolha o dia.", "#eD"] : i === null ? ["Escolha a hora em que começa.", "#eI"] : f === null || f <= i ? ["O fim precisa ser depois do começo.", "#eF"] : null;
  if (err) { $("#eE").textContent = err[0]; $(err[1]).focus(); return; }
  const v = { t, d, h: i, n: f - i, a: $("#eA").value, av: ed.av };
  if (ed.tipo === "ev") Object.assign(ed.alvo, v); else { if (ed.tipo === "sem") S.sem = S.sem.filter((m) => m !== ed.alvo); S.ev.push({ id: ed.alvo?.id ?? ++prox, ok: false, ...v }); }
  $("#dEv").close(); if (aba === "agenda" && visao !== "mes") dia = d; tudo(); avisa(`${t}: ${d === HOJE ? "hoje" : DS[ds(d)] + ", " + d}, das ${hora(i)} às ${hora(f)}`);
};
$("#dEa").onclick = (x) => { const m = x.target.dataset.m, e = ed.alvo; if (!m) return; if (m === "ok") e.ok = !e.ok; else S.ev = S.ev.filter((o) => o !== e); if (m === "x") S.sem.push({ id: e.id, t: e.t, a: e.a, n: e.n, av: e.av }); $("#dEv").close(); tudo(); avisa(m === "ok" ? (e.ok ? `${e.t}: feito` : `${e.t}: reaberto`) : m === "x" ? `${e.t}: agora sem horário` : `${e.t}: excluído`); };
{
  let a = null;
  $("#agx").addEventListener("pointerdown", (e) => { const b = e.target.closest(".col [data-e]"); if (!b || e.pointerType !== "mouse" || e.button) return; const v = S.ev.find((x) => x.id == b.dataset.e); a = { b, v, x: e.clientX, y: e.clientY, h: v.h, d: v.d, m: false, z: b.getBoundingClientRect().height / b.offsetHeight }; e.preventDefault(); });
  addEventListener("pointermove", (e) => { if (!a) return; const dy = (e.clientY - a.y) / a.z; if (!a.m && Math.hypot(e.clientX - a.x, dy) < 5) return; a.m = true; a.b.classList.add("arr"); a.h = lim(Math.round((a.v.h + dy / PH) * 4) / 4, H0, H1 - a.v.n); a.b.style.top = (a.h - H0) * PH + "px"; const c = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList.contains("col")); if (c && c !== a.b.parentNode) { c.append(a.b); a.b.style.left = "3px"; a.b.style.width = "calc(100% - 6px)"; a.d = +c.dataset.d; } const s = a.b.querySelector("small"); if (s) s.textContent = hora(a.h); });
  addEventListener("pointerup", () => { if (!a) return; const x = a; a = null; if (x.m) { x.v.h = x.h; x.v.d = x.d; tudo(); avisa(`${x.v.t}: ${DS[ds(x.d)]}, ${hora(x.h)}`); const nao = (c) => c.stopPropagation(); addEventListener("click", nao, true); setTimeout(() => removeEventListener("click", nao, true), 60); } });
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-e]"); if (b) return abreEv(b.dataset.e);
  const nv = e.target.closest("[data-novo]"); if (nv) return abreEd("novo", null, +nv.dataset.novo || (aba === "agenda" ? dia : HOJE));
  const en = e.target.closest("[data-enc]"); if (en) return abreEd("sem", S.sem.find((m) => m.id == en.dataset.enc), visao === "dia" && dia >= HOJE ? dia : HOJE);
  const co = e.target.closest(".col"); if (co) { const q = co.getBoundingClientRect(); return abreEd("novo", null, +co.dataset.d, lim(H0 + Math.floor((e.clientY - q.top) / q.height * (H1 - H0 + 1) * 2) / 2, H0, 23)); } const i = e.target.closest("[data-ir]"); if (i) { dia = +i.dataset.ir; visao = "dia"; anima("#agx"); tudo(); } });

/* ---------- frase vira compromisso ---------- */
function entende(txt) {
  return txt.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    let d = null, h = null, r = s;
    const tira = (re, f) => { const m = r.match(re); if (m) { f(m); r = r.replace(m[0], " "); } };
    tira(/(?:^|\s)(?:às|as|a)?\s*(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?=\s|$)/i, (m) => { const v = +m[1] + (+(m[2] || m[3] || 0)) / 60; if (v < 24) h = v; });
    tira(/(?:^|\s)hoje(?=\s|$)/i, () => (d = HOJE)); tira(/(?:^|\s)amanh[ãa](?=\s|$)/i, () => (d = HOJE + 1)); tira(/(?:^|\s)dia\s+(\d{1,2})(?=\s|$)/i, (m) => (d = +m[1]));
    if (d === null) tira(/(?:^|\s)(?:na\s+|no\s+)?(domingo|dom|segunda|seg|terça|terca|ter|quarta|qua|quinta|qui|sexta|sex|sábado|sabado|sáb|sab)(?:-feira)?(?=\s|$)/i, (m) => { const i = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"].indexOf(m[1].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 3)); d = HOJE + ((i - ds(HOJE) + 7) % 7 || 7); });
    r = r.replace(/\s+/g, " ").trim() || "Compromisso"; r = r[0].toUpperCase() + r.slice(1); return { t: r, d, h };
  });
}
const captura = (f, i) => ($(f).onsubmit = (e) => { e.preventDefault(); const L = entende($(i).value); if (!L.length) return $(i).focus(); const fala = L.map((x) => { if (x.h !== null) { const d = lim(x.d ?? HOJE, 1, 31); S.ev.push({ id: ++prox, d, h: x.h, n: Math.min(1, 24 - x.h), t: x.t, a: "livre", ok: false, av: 10 }); return `${x.t}: ${d === HOJE ? "hoje" : DS[ds(d)] + ", " + d + " jan"}, ${hora(x.h)}`; } S.sem.push({ id: ++prox, t: x.t, a: "livre", n: .5 }); return `${x.t}: sem horário`; }); $(i).value = ""; tudo(); avisa(fala.join(" · ")); });
captura("#cap", "#capt"); captura("#cap2", "#capt2");

/* ---------- roda da vida ---------- */
const R0 = 52, R1 = 172, pt = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
const setor = (i, r0, r1, f = .028) => { const a = i * Math.PI / 4 + f, b = (i + 1) * Math.PI / 4 - f, g = (r) => f * (R1 - r) / r * .7, a0 = a + g(r0), b0 = b - g(r0), a1 = a + g(r1), b1 = b - g(r1); return `M${pt(a0, r0)}L${pt(a1, r1)}A${r1} ${r1} 0 0 1 ${pt(b1, r1)}L${pt(b0, r0)}A${r0} ${r0} 0 0 0 ${pt(a0, r0)}Z`; };
const raio = (n) => R0 + (R1 - R0) * n / 10;
$("#roda").innerHTML = `<defs>${AREAS.map(([k, , c], i) => `<radialGradient id="f${k}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R1}"><stop offset=".28" stop-color="color-mix(in srgb,${c} 72%,#000)"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="color-mix(in srgb,${c} 62%,#fff)"/></radialGradient>`).join("")}<radialGradient id="vz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R1}"><stop offset=".3" stop-color="#fff" stop-opacity=".03"/><stop offset=".92" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></radialGradient><radialGradient id="mi" cx=".4" cy=".3"><stop stop-color="#3a3048"/><stop offset="1" stop-color="#120d1a"/></radialGradient><linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<circle r="${R1 + 9}" fill="rgba(14,9,20,.5)" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><circle r="${R1 + 4}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7"/>
${AREAS.map(([k, n], i) => { const m = (i + .5) * Math.PI / 4, x = Math.sin(m) * 232, y = -Math.cos(m) * 217; return `<path d="${setor(i, R0, R1)}" fill="url(#vz)" stroke="#fff" stroke-opacity=".42"/><path class="fat" id="p${i}" fill="url(#f${k})"/><path id="b${i}" class="fat" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/><path d="M${pt(m - .3, raio(S.antes[i]))}A${raio(S.antes[i])} ${raio(S.antes[i])} 0 0 1 ${pt(m + .3, raio(S.antes[i]))}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/><path d="M${pt(m - .27, R1 - 9)}A${R1 - 9} ${R1 - 9} 0 0 1 ${pt(m + .02, R1 - 9)}" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" fill="none"/><g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g transform="translate(-13 -20) scale(1.08)" fill="none" stroke="#F7F4FB" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</g><text y="22" font-size="15">${n === "Conhecimento" ? "Conhecim." : n}</text></g>`; }).join("")}
<circle r="${R0 - 5}" fill="url(#mi)" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/><path d="M-32 -20A38 38 0 0 1 8 -37" stroke="#fff" stroke-opacity=".6" stroke-width="3.4" stroke-linecap="round" fill="none"/><text id="rn" y="7" font-size="34" style="font-weight:600"></text><text id="rl" y="24" font-size="13"></text>`;
function vida() {
  const ok = S.notas.filter(Boolean).length;
  AREAS.forEach((_, i) => { const n = S.notas[i], r = raio(n || .15), m = (i + .5) * Math.PI / 4; const p = $("#p" + i); p.setAttribute("d", setor(i, R0, r)); p.style.opacity = n ? .94 : 0; const b = $("#b" + i); b.setAttribute("d", `M${pt(m - .34, r - 2)}A${r} ${r} 0 0 1 ${pt(m + .34, r - 2)}`); b.style.opacity = n ? 1 : 0; });
  $("#rn").textContent = ok === 8 ? Math.round(S.notas.reduce((a, b) => a + b) / 8 * 10) : `${ok}/8`; $("#rl").textContent = ok === 8 ? "nota de vida" : "avaliadas"; $("#avN").textContent = `${ok} de 8`;
  $("#arl").innerHTML = AREAS.map(([k, n, c], i) => { const v = S.notas[i], d = v - S.antes[i]; return `<div class="ar" style="--c:${c}"><span class="ic">${ic(k)}</span><span class="n">${n}<small>${!v ? "última: " + S.antes[i] : d > 0 ? `subiu ${d}` : d < 0 ? `caiu ${-d}` : "igual à última"}</small></span><button class="b q" data-n="${i}" data-s="-1" aria-label="Diminuir ${n}">${ic("menos")}</button><output>${v || "–"}</output><button class="b q" data-n="${i}" data-s="1" aria-label="Aumentar ${n}">${ic("soma")}</button></div>`; }).join("");
  const q = S.notas.map((v, i) => [v - S.antes[i], v, AREAS[i][1]]).filter((x) => x[1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
  $("#concl").textContent = ok < 8 ? `Faltam ${8 - ok} para fechar a avaliação do mês.` : q[0] < 0 ? `${q[2]} foi a que mais caiu. Que tal uma missão nela no Top 3 de amanhã?` : "Nenhuma área caiu desde a última avaliação.";
}
$("#arl").onclick = (e) => { const b = e.target.closest("[data-n]"); if (!b) return; const i = +b.dataset.n, s = +b.dataset.s; S.notas[i] = S.notas[i] ? lim(S.notas[i] + s, 1, 10) : S.antes[i]; tudo(); $(`[data-n="${i}"][data-s="${s}"]`)?.focus({ preventScroll: true }); };
{
  const v = $("#roda"); let i = null;
  const le = (e) => { const r = v.getBoundingClientRect(), z = Math.min(r.width / 544, r.height / 488); return [(e.clientX - r.left - r.width / 2) / z, (e.clientY - r.top - r.height / 2) / z]; };
  const poe = (x, y) => { S.notas[i] = lim(Math.round((Math.hypot(x, y) - R0) / (R1 - R0) * 10), 1, 10); tudo(); };
  v.onpointerdown = (e) => { const [x, y] = le(e), r = Math.hypot(x, y); if (r < R0 - 8 || r > R1 + 14) return; i = Math.floor(((Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)); v.setPointerCapture(e.pointerId); poe(x, y); };
  v.onpointermove = (e) => { if (i !== null) poe(...le(e)); }; v.onpointerup = v.onpointercancel = () => { i = null; };
}

/* ---------- ano ---------- */
$("#ms").innerHTML = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].map((m) => `<span>${m}</span>`).join("");
$("#anosvg").innerHTML = Array.from({ length: 365 }, (_, i) => { const p = i < 20 ? 8 + ((i * 7919) % 17) : i === 20 ? 26 : 12; return `<rect x="${i * 3}" y="${26 - p}" width="1.9" height="${p}" fill="${i < 20 ? "var(--acc)" : i === 20 ? "#fff" : "rgba(255,255,255,.26)"}"/>`; }).join("");

/* ---------- meu 2027 ---------- */
$("#mts").innerHTML = [["corpo", "Correr 1.000 km", 62, 1000, "62 de 1.000 km"], ["conhecimento", "Ler 24 livros", 2, 24, "2 de 24 livros"], ["financas", "Guardar R$ 24.000", 1800, 24000, "R$ 1.800"], ["pai", "Brincar em 100 noites", 9, 100, "9 de 100 noites"], ["fe", "Orar em 300 dias", 19, 300, "19 de 300 dias"], ["marido", "24 jantares a dois", 1, 24, "1 de 24"]].map(([a, t, v, m, x]) => { const p = v / m * 100, ok = p >= 21 / 365 * 100; return `<div class="mt" style="--c:${COR[a]}"><span class="ic">${ic(a)}</span><span>${t}<small>${x} · ${ok ? "no ritmo" : "um pouco atrás"}</small></span><b>${Math.round(p)}%</b><div class="tubo"><i style="width:calc(${p}% - 2px)"></i><u style="left:${21 / 365 * 100}%"></u></div></div>`; }).join("");
const consist = () => { $("#cg").innerHTML = ["Treino", "Oração", "Leitura", "Foco", "Sono", "Água"].map((n, k) => { let f = 0; const c = Array.from({ length: 31 }, (_, i) => { if (i >= 21) return "<i></i>"; const z = (i * 37 + k * 53 + i * i * 7) % 100, t = [72, 94, 66, 58, 62, 80][k], e = i === 20 ? (k === 1 ? "f" : "x") : z < t - 14 ? "f" : z < t ? "m" : "x"; if (e !== "x") f++; return `<i class="${e}${i === 20 ? " h" : ""}"></i>`; }).join(""); return `<span>${n}</span>${modo === "pc" ? c : ""}<em>${Math.round(f / 21 * 100)}%</em>${modo === "pc" ? "" : c}`; }).join(""); };
$("#bm").innerHTML = "jan fev mar abr mai jun jul ago set out nov dez".split(" ").map((m, i) => `<div><i class="${i ? "" : "f"}" style="${i ? "" : "height:72%"}"></i>${innerWidth < 700 ? m[0] : m}</div>`).join("");

/* ---------- casca ---------- */
$("#abas").innerHTML = [["hoje", "sol", "Hoje"], ["agenda", "agenda", "Agenda"], ["vida", "vida", "Vida"], ["ano", "alvo", "2027"]].map(([k, i, n]) => `<button data-a="${k}">${ic(i)}${n}</button>`).join("");
$("#btMais").innerHTML = ic("mais"); $("#aguaMenos").innerHTML = ic("menos"); $("#ant").innerHTML = ic("esq"); $("#prx").innerHTML = ic("seta"); $$(".captura .b").forEach((b) => (b.innerHTML = ic("enviar"))); $$("[data-novo]").forEach((b) => (b.innerHTML = ic("soma") + "Compromisso")); $$("[data-fecha]").forEach((b) => { b.innerHTML = ic("fechar"); b.onclick = () => b.closest("dialog").close(); });
$$("dialog").forEach((d) => (d.onclick = (e) => { if (e.target === d) d.close(); }));
const vai = (a) => { aba = a; $$(".vista").forEach((v) => v.classList.toggle("on", v.id === a)); $$("#abas button").forEach((b) => b.dataset.a === a ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")); tudo(); if (a === "hoje") pintaCopo(); if (a === "agenda") mostraAgora(); scrollTo(0, 0); };
$("#abas").onclick = (e) => { const b = e.target.closest("[data-a]"); if (b) vai(b.dataset.a); };
$("#verAg").onclick = () => { visao = "dia"; dia = HOJE; vai("agenda"); };
$("#btMais").onclick = () => $("#dMais").showModal();
const sel = (s, x) => $$(s + " button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.x === x));
$("#sApp").onclick = (e) => { const x = e.target.dataset.x; if (!x) return; sel("#sApp", x); if (x === "antigo") { $("#dMais").close(); $("#antigo").classList.add("on"); } };
$("#voltar").onclick = () => { $("#antigo").classList.remove("on"); sel("#sApp", "novo"); };
$("#sAg").onclick = (e) => { const x = e.target.dataset.x; if (!x) return; agVer = x; sel("#sAg", x); $("#dMais").close(); vai("agenda"); };
function tudo() { hoje(); fitas(); pintaSono(); if (aba === "agenda") agenda(); if (aba === "vida") vida(); }

function cabe() {
  const A = $("#app"), M = $("#moldura"), pc = modo === "pc"; A.className = modo; $$("#tam button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === modo));
  if (pc) { const w = document.documentElement.clientWidth, z = Math.min(1, w / 1180), alt = Math.max(732, (innerHeight - 56) / z); A.style.width = w / z + "px"; A.style.setProperty("--alt", (z < 1 ? 740 : alt) + "px"); A.style.transform = z < 1 ? `scale(${z})` : ""; M.style.height = z < 1 ? 740 * z + "px" : ""; }
  else { A.style.width = A.style.transform = M.style.height = ""; }
  consist(); tudo(); pintaCopo(); pintaCeu();
}
$("#tam").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { modo = b.dataset.t; cabe(); if (modo === "pc" && innerWidth < 700) avisa("Vire o celular de lado para ver maior."); if (aba === "agenda") mostraAgora(); } };
let lw = innerWidth; addEventListener("resize", () => { if (innerWidth !== lw || modo === "pc") { lw = innerWidth; cabe(); } });

/* brilho e inclinação no computador */
if (matchMedia("(hover:hover)").matches && !calmo) $$(".v").forEach((c) => { c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%"); if (c.classList.contains("tilt") && !e.buttons) { c.style.setProperty("--ry", (x - .5) * 9 + "deg"); c.style.setProperty("--rx", (.5 - y) * 7 + "deg"); } }); c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); }); });

listar($("#top3"), S.top); listar($("#habs"), S.hab, 1);
vai(aba); cabe(); veste();
}
