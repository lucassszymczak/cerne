// Motor da máquina na tela (porte do modelo design/novo-cerne/maquina/index.html, que é a referência):
// cada gancho gira em volta do próprio eixo, do descanso até o ponto da batida, e a letra só aparece
// no papel quando ele bate; o som começa junto com o gancho (a batida está a 50 ms do começo do corte).
// Fica fora do React: a cada tecla só o parágrafo do cursor é refeito e o canvas só desenha enquanto
// algo se move. Nada de filter ou shadowBlur no canvas; resolução no máximo 2×.
import { anguloDoGancho, batidaDe, BATIDA, deveTocarSino, GANCHOS, SINO_DEPOIS_S, TECLAS, TEMPO } from "./regras";
import type { SomDaMaquina } from "./som";
import type { OpcoesMaquina } from "./opcoes";

export interface Elementos {
  raiz: HTMLElement; palco: HTMLElement; carro: HTMLElement; papel: HTMLElement; txt: HTMLElement;
  ent: HTMLTextAreaElement | null; maqT: HTMLElement; maqF: HTMLElement; cCar: HTMLImageElement; cBar: HTMLImageElement;
  curva: HTMLElement; leque: HTMLCanvasElement; tecs: HTMLCanvasElement;
}

type Foto = "leque" | "haste" | "cabeca" | "guia" | "fitaE" | "fitaD" | "frente";
const FOTOS: Foto[] = ["leque", "haste", "cabeca", "guia", "fitaE", "fitaD", "frente"];
/** Recortes da foto desenhados nos dois canvas: [x, y, largura, altura]. */
const CX = [370, 225, 415, 255], TX = [250, 485, 670, 265];
const LH = 32;

type Voo = { i: number; t: number; maior: boolean; k: string };
type Aperto = { t: number; b?: boolean; x?: number; y?: number; r?: number };
type Tela = { el: HTMLCanvasElement; d: number; q: number[] };

const esc = (c: string) => (c === "<" ? "&lt;" : c === "&" ? "&amp;" : c === ">" ? "&gt;" : c);
/** Um sorteio fixo por posição e letra: a fita gasta falha sempre no mesmo lugar. */
const fixo = (i: number, c: string) => { const n = Math.sin(i * 12.9898 + c.charCodeAt(0) * 78.233) * 43758.5453; return n - Math.floor(n); };

export const reduzirAnimacoes = () =>
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduzir === "sim";

export class MotorDaMaquina {
  private e: Elementos;
  private som: SomDaMaquina;
  private o: OpcoesMaquina;
  private fotos = {} as Record<Foto, HTMLImageElement>;
  private k = 0.5;
  private voo: Voo[] = [];
  private press: Aperto[] = [];
  private raf = 0;
  private fita = 0;
  private cesto = 0;
  private telas: { leque?: Tela; tecs?: Tela } = {};
  private antes = "";
  private olhar = 0;
  private ant = { l: 0, x: 0 };
  private batida = -1;
  private ew = 0; private eh = 0; private mk = 0;
  private pausa = 0;
  private dig = false;
  private dois = false;
  private paragrafos: { el: HTMLDivElement; chave: string }[] = [];
  private ultimaTecla: number | null = null;
  private desligar: (() => void)[] = [];
  /** A máquina não pôde ser desenhada (sem as imagens): a tela segue na cena Folha. */
  semImagens = false;
  aoMudar: (texto: string, agora: number, antes: number | null) => void = () => {};
  aoSemImagens: () => void = () => {};

  constructor(e: Elementos, som: SomDaMaquina, o: OpcoesMaquina, texto: string) {
    this.e = e; this.som = som; this.o = o;
    const base = `${import.meta.env.BASE_URL}maquina/`;
    for (const f of FOTOS) {
      const i = new Image();
      i.decoding = "async";
      i.onload = () => this.pede();
      i.onerror = () => { if (!this.semImagens) { this.semImagens = true; this.aoSemImagens(); } };
      i.src = `${base}${f}.webp`;
      this.fotos[f] = i;
    }
    if (e.ent) {
      e.ent.value = this.antes = texto;
      e.ent.selectionStart = e.ent.selectionEnd = texto.length;
      const ent = e.ent;
      const ouvir = <K extends keyof HTMLElementEventMap>(alvo: HTMLElement, tipo: K, f: (ev: HTMLElementEventMap[K]) => void, op?: AddEventListenerOptions) => {
        alvo.addEventListener(tipo, f as EventListener, op);
        this.desligar.push(() => alvo.removeEventListener(tipo, f as EventListener, op));
      };
      ouvir(ent, "input", () => this.mudou());
      for (const t of ["keyup", "click", "select"] as const)
        ouvir(ent, t, () => { if (ent.value === this.antes) { this.batida = -1; this.render(); this.ant = this.arruma(); } });
      let ty0: [number, number] | null = null;
      ouvir(e.palco, "touchstart", (ev) => { ty0 = [ev.touches[0].clientY, this.olhar]; }, { passive: true });
      ouvir(e.palco, "touchmove", (ev) => {
        if (!ty0) return;
        this.olhar = Math.max(-40, Math.min(e.txt.offsetHeight || 0, ty0[1] + ev.touches[0].clientY - ty0[0]));
        this.arruma();
      }, { passive: true });
      ouvir(e.palco, "wheel", (ev) => { this.olhar = Math.max(-40, Math.min(e.txt.offsetHeight, this.olhar - ev.deltaY)); this.arruma(); }, { passive: true });
    } else this.antes = texto;
    this.render();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { this.ew = 0; this.ant = this.arruma(); }) : null;
    ro?.observe(e.palco);
    this.desligar.push(() => ro?.disconnect());
    void document.fonts?.ready.then(() => { this.ew = 0; this.ant = this.arruma(); });
  }

  destruir() {
    this.desligar.forEach((f) => f());
    cancelAnimationFrame(this.raf);
    clearTimeout(this.pausa);
  }

  private get maquina() { return this.o.cena === "maquina" && !this.semImagens; }
  private get calmo() { return reduzirAnimacoes(); }
  private get texto() { return this.e.ent ? this.e.ent.value : this.antes; }

  /** Troca de opção: refaz o papel e a posição. */
  definir(o: OpcoesMaquina) {
    this.o = o;
    this.batida = -1;
    this.paragrafos.forEach((p) => { p.chave = ""; });
    this.render();
    this.ew = 0;
    this.ant = this.arruma(false, true);
  }

  /** Texto que chegou de fora (outro aparelho): entra se não é o que está aqui. */
  definirTexto(t: string) {
    if (t === this.texto) return;
    if (this.e.ent) {
      const c = this.e.ent.selectionEnd ?? t.length;
      this.e.ent.value = t;
      this.e.ent.selectionStart = this.e.ent.selectionEnd = Math.min(c, t.length);
    }
    this.antes = t;
    this.batida = -1;
    this.render();
    this.ant = this.arruma();
  }

  /** O teclado mudou a altura útil: refaz a posição. */
  reposicionar() { this.ew = 0; this.ant = this.arruma(); }

  // ---------- texto no papel: só o parágrafo do cursor é refeito ----------
  private htmlDoParagrafo(t: string, base: number, cursor: number) {
    const gasta = this.o.fita === "gasta";
    let o = "";
    for (let j = 0; j <= t.length; j++) {
      if (j === cursor) o += '<span class="nm-cur"></span>';
      if (j === t.length) break;
      const i = base + j, k = t[j];
      if (i === this.batida && k.trim()) o += `<span class="nm-bate" style="--g:${(Math.random() * 2 - 1).toFixed(2)}deg">${esc(k)}</span>`;
      else if (gasta && k.trim()) o += `<i style="opacity:${(0.82 + fixo(i, k) * 0.18).toFixed(2)};top:${((fixo(i + 9, k) - 0.5) * 1.6).toFixed(1)}px">${esc(k)}</i>`;
      else o += esc(k);
    }
    return o + "\u200b";
  }

  render() {
    const v = this.texto;
    const c = this.e.ent ? (this.e.ent.selectionEnd ?? v.length) : -1;
    const partes = v.split("\n");
    const txt = this.e.txt;
    while (this.paragrafos.length < partes.length) {
      const el = document.createElement("div");
      txt.appendChild(el);
      this.paragrafos.push({ el, chave: "" });
    }
    while (this.paragrafos.length > partes.length) this.paragrafos.pop()!.el.remove();
    let base = 0;
    partes.forEach((t, n) => {
      const cur = c >= base && c <= base + t.length ? c - base : -1;
      const temBatida = this.batida >= base && this.batida < base + t.length;
      const chave = cur >= 0 || temBatida ? `*${Math.random()}` : `${base}|${t}`;
      const p = this.paragrafos[n];
      if (p.chave !== chave) {
        p.el.innerHTML = this.htmlDoParagrafo(t, base, cur);
        p.chave = chave;
      }
      base += t.length + 1;
    });
  }

  // ---------- a máquina: fotos em camadas, na medida da foto (1152 × 864) ----------
  private ok(i?: HTMLImageElement) { return !!i && i.complete && i.naturalWidth > 0; }

  private monta(W: number, Y: number) {
    const k = this.k, e = this.e;
    e.raiz.style.setProperty("--k", String(k));
    const topo = Y - 240 * k;
    for (const [el, z] of [[e.maqT, 0], [e.maqF, 2]] as const)
      el.style.cssText = `position:absolute;left:50%;top:${topo}px;width:${1152 * k}px;height:${864 * k}px;margin-left:${-576 * k}px;pointer-events:none;z-index:${z}`;
    e.cCar.style.cssText = `left:${W / 2 - 576 * k}px;top:${topo}px;width:${1152 * k}px`;
    e.cBar.style.cssText = `left:${W / 2 - 298 * k}px;top:${Y - 51 - 16 * k}px;width:${600 * k}px`;
    e.curva.style.top = `${Y - 34 * k}px`;
    e.curva.style.height = `${58 * k}px`;
    const d = Math.min(2, window.devicePixelRatio || 1);
    for (const [nome, el, q] of [["leque", e.leque, CX], ["tecs", e.tecs, TX]] as const) {
      el.width = Math.round(q[2] * k * d);
      el.height = Math.round(q[3] * k * d);
      el.style.cssText = `left:${q[0] * k}px;top:${q[1] * k}px;width:${q[2] * k}px;height:${q[3] * k}px`;
      this.telas[nome] = { el, d: d * k, q };
    }
    this.pede();
  }

  private pede() { if (!this.raf) this.raf = requestAnimationFrame(() => this.quadro()); }

  private ctx(t: Tela) {
    const x = t.el.getContext("2d");
    if (!x) return null;
    x.setTransform(t.d, 0, 0, t.d, -t.q[0] * t.d, -t.q[1] * t.d);
    x.clearRect(t.q[0], t.q[1], t.q[2], t.q[3]);
    x.imageSmoothingQuality = "high";
    return x;
  }

  private gancho(x: CanvasRenderingContext2D, v: Voo, f: number, al: number) {
    const F = this.fotos;
    if (!this.ok(F.haste) || !this.ok(F.cabeca)) return;
    const g = GANCHOS[v.i], e = g[0], h = [(g[2][0] + g[3][0]) / 2, (g[2][1] + g[3][1]) / 2], c = Math.cos(f), n = Math.sin(f), dy = this.cesto * 3 * (1 - n);
    // giro de verdade: do descanso ao ponto de batida, em volta do eixo
    const hx = e[0] + (h[0] - e[0]) * c + (BATIDA[0] - e[0]) * n, hy = e[1] + dy + (h[1] - e[1]) * c + (BATIDA[1] - e[1]) * n;
    const ex = e[0], ey = e[1] + dy, L = Math.hypot(hx - ex, hy - ey), z = 0.2226 * (1 + 0.32 * Math.sin(2 * f)), lado = v.i > 18 ? -1 : 1;
    x.save(); x.globalAlpha = al; x.translate(ex, ey); x.rotate(Math.atan2(hy - ey, hx - ex) + Math.PI / 2);
    // a haste estica com a distância; a cabeça mantém a proporção
    x.save(); x.scale(z * lado, L / 503); x.drawImage(F.haste, -44.5, -444); x.restore();
    x.translate(0, -L); x.scale(z * lado, z); x.drawImage(F.cabeca, -44.5, -71);
    if (al === 1) {
      x.scale(-1, 1); x.fillStyle = "rgba(30,26,24,.92)"; x.font = '700 26px "Courier Prime",monospace'; x.textAlign = "center"; x.textBaseline = "middle";
      const M = v.k.toUpperCase();
      if (M !== v.k) x.fillText(M, 4, -24);
      x.fillText(v.k, 5, 18);
    }
    x.restore();
  }

  private quadro() {
    this.raf = 0;
    const L = this.telas.leque, T = this.telas.tecs, F = this.fotos;
    if (!this.maquina || !L || !T) return;
    const agora = performance.now();
    this.voo = this.voo.filter((v) => anguloDoGancho(agora - v.t) >= 0);
    this.press = this.press.filter((p) => agora - p.t < 130);
    const ja = this.voo.filter((v) => agora >= v.t);
    this.fita = ja.reduce((m, v) => Math.max(m, Math.sin(anguloDoGancho(agora - v.t))), 0);
    this.cesto = this.voo.some((v) => v.maior) ? Math.min(1, this.cesto + 0.5) : Math.max(0, this.cesto - 0.34);
    const x = this.ctx(L);
    if (x) {
      if (this.ok(F.leque)) {
        x.drawImage(F.leque, CX[0], CX[1] + this.cesto * 3);
        // o lugar do gancho no leque fica vazio enquanto ele voa
        x.globalCompositeOperation = "destination-out"; x.lineCap = "butt";
        for (const v of ja) {
          const g = GANCHOS[v.i], p = (a: number[], b: number[], w: number) => { x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); };
          const pe = g[3], t = g[2], q = [pe[0] + (pe[0] - t[0]) * 0.5, pe[1] + (pe[1] - t[1]) * 0.5 + 3];
          p(g[1], t, 4.6); p(t, q, 9);
        }
        x.globalCompositeOperation = "source-over";
      }
      // fita: sobe e cobre a letra na hora da batida
      const up = this.fita * 17;
      if (up > 0.5) { x.fillStyle = "#17161a"; x.fillRect(544, 253 - up, 66, 16); x.fillStyle = "#a11c17"; x.fillRect(544, 268 - up, 66, 13); }
      for (const [i, a, b] of [["fitaE", 395, 1], ["fitaD", 604, -1]] as const)
        if (this.ok(F[i])) { x.save(); const c = b > 0 ? 395 : 759; x.transform(1, (-b * up) / 150, 0, 1, 0, (b * up * c) / 150); x.drawImage(F[i], a, 245); x.restore(); }
      if (this.ok(F.guia)) x.drawImage(F.guia, 530, 240);
      for (const v of ja) {
        const u = agora - v.t, f = anguloDoGancho(u), f0 = anguloDoGancho(Math.max(0, u - 9));
        if (f0 >= 0 && Math.abs(f0 - f) > 0.12) this.gancho(x, v, f0, 0.3); // rastro curto do movimento
        this.gancho(x, v, f, 1);
      }
    }
    // teclas e barra de espaço que afundam
    const y = this.ctx(T);
    if (y && this.ok(F.frente)) for (const p of this.press) {
      const u = (agora - p.t) / 130, a = Math.sin((Math.min(1, u * 1.6) * Math.PI) / 2) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1);
      y.save(); y.beginPath();
      if (p.b) { if (y.roundRect) y.roundRect(343, 707, 468, 37, 14); else y.rect(343, 707, 468, 37); }
      else y.ellipse(p.x!, p.y! + 3, p.r! + 1, p.r! * 0.98, 0, 0, 7);
      y.fillStyle = "#0c0b0c"; y.fill(); y.clip();
      const o = p.b ? [340, 700, 474, 50] : [p.x! - p.r! - 3, p.y! - p.r! - 3, p.r! * 2 + 6, p.r! * 2 + 10];
      y.drawImage(F.frente, o[0], o[1], o[2], o[3], o[0] + 0.6 * a, o[1] + 5 * a, o[2] - 1.2 * a, o[3]);
      y.fillStyle = `rgba(0,0,0,${0.26 * a})`; y.fillRect(o[0], o[1], o[2], o[3] + 8);
      y.restore();
    }
    if (this.voo.length || this.press.length || this.cesto > 0) this.pede();
  }

  private aperta(c: string, maior = false) {
    const t = performance.now();
    if (c === " ") this.press.push({ b: true, t });
    else {
      const q = TECLAS[c];
      if (q) this.press.push({ x: q[0], y: q[1], r: 20, t });
      if (maior) this.press.push({ x: 298, y: 675, r: 24, t });
    }
  }

  /** Solta os ganchos da letra; a letra no papel espera a batida do último. */
  private bate(ch: string) {
    this.dois = false;
    if (!this.maquina || this.calmo) { this.e.raiz.style.setProperty("--esp", "0ms"); return; }
    const b = batidaDe(ch);
    this.dois = b.acento;
    this.e.raiz.style.setProperty("--esp", `${b.esperaMs}ms`);
    let t = performance.now();
    b.teclas.forEach((c, n) => {
      const i = b.ganchos[n];
      this.aperta(c, b.maiuscula);
      if (i < 0) return;
      this.voo = this.voo.filter((v) => v.i !== i);
      this.voo.push({ i, t, maior: b.maiuscula, k: c });
      t += TEMPO.acento;
    });
    this.pede();
  }

  // ---------- posição: a linha de impressão fica no ponto da batida ----------
  private arruma(volta = false, centro?: boolean) {
    const e = this.e, P = e.palco;
    centro = centro || !this.dig || this.calmo;
    const W = P.clientWidth, H = P.clientHeight, pc = window.innerWidth >= 1024, maq = this.maquina;
    this.k = pc ? Math.min(W / 800, (H * 0.6) / 560, 1) : Math.min(W / 716, 0.62);
    const k = this.k;
    const est = getComputedStyle(P), pl = parseFloat(est.getPropertyValue("--pl")) || 32, pr = parseFloat(est.getPropertyValue("--pr")) || 16;
    const pw = maq ? 535 * k : Math.min(W - 32, 640);
    e.raiz.style.setProperty("--pw", `${pw}px`);
    const cur = e.txt.querySelector<HTMLElement>(".nm-cur");
    const cx = cur ? cur.offsetLeft + pl - (this.o.pauta === "sim" ? pl : 0) : pl;
    const cy = cur ? Math.round(cur.offsetTop / LH) * LH + 80 : 80 + Math.max(0, e.txt.offsetHeight - LH);
    const base = maq ? (H > 560 * k + 150 ? 560 * k + (pc ? 16 : 12) : Math.min(240 * k + 8, H * 0.5)) : 0;
    const Y = H - base; // linha de impressão
    let ty: number;
    if (maq) {
      ty = Y - cy - LH / 2 + this.olhar;
      e.papel.style.height = `${cy + LH / 2 + 23 * k - this.olhar}px`;
      e.papel.style.minHeight = "0";
    } else if (e.ent) {
      ty = Math.min(24, H - 72 - cy - LH) + this.olhar;
      e.papel.style.minHeight = e.papel.style.height = "";
    } else {
      // leitura: a folha desce do topo e rola com o dedo ou a roda
      ty = 24 + Math.min(0, this.olhar);
      e.papel.style.minHeight = e.papel.style.height = "";
    }
    e.papel.style.transform = `translateY(${ty}px)`;
    if (maq) {
      if (this.ew !== W || this.eh !== H || this.mk !== k) { this.monta(W, Y); this.ew = W; this.eh = H; this.mk = k; }
      const fonte = parseFloat(getComputedStyle(e.papel).fontSize), xx = (W - pw) / 2 + cx - (centro || !cy ? 0 : 0.3 * fonte), dx = centro ? 0 : W / 2 - xx;
      e.carro.classList.toggle("volta", !!volta && !this.calmo);
      e.carro.style.transform = `translateX(${dx}px)`;
    } else { e.carro.style.transform = ""; this.ew = 0; }
    return { l: cy, x: cx, larg: pw - pl - pr, pl };
  }

  private correCarro(v: number) {
    const [vi, vd] = this.som.tempoDoCarro(v);
    this.e.raiz.style.setProperty("--vi", `${vi}s`);
    this.e.raiz.style.setProperty("--vd", `${vd}s`);
  }

  /** Abriu a página do dia vazia: o som do papel entrando. */
  papel() { this.som.tocar("papel"); }

  private mudou() {
    const ent = this.e.ent!;
    this.dig = true;
    const v = ent.value, ins = v.length - this.antes.length, fimSel = ent.selectionEnd ?? v.length;
    this.olhar = 0;
    const nova = ins > 0 ? v.slice(fimSel - ins, fimSel) : "";
    const calmo = this.calmo;
    this.batida = !calmo && ins > 0 && ins <= 3 && !nova.includes("\n") ? fimSel - 1 : -1;
    if (nova.trim() && ins <= 3) this.bate(nova.trim().slice(-1));
    else { this.dois = false; this.e.raiz.style.setProperty("--esp", "0ms"); }
    this.render();
    const cw = parseFloat(getComputedStyle(this.e.papel).fontSize) * 0.6, ent2 = nova.includes("\n"), p = this.arruma(false);
    const quebra = ins > 0 && !ent2 && p.l > this.ant.l;
    if (ins < 0) this.som.tocar("apagar");
    else if (ent2) { this.correCarro(this.som.tocar("retorno")); this.arruma(true); }
    else if (ins > 0) {
      if (!nova.trim()) this.som.tocar("espaco");
      else if (this.dois) { this.som.tocar("tecla", 0.6); this.som.tocar("tecla", 1, TEMPO.acento / 1000); }
      else this.som.tocar("tecla");
      if (quebra) { this.correCarro(this.o.ret === "toda" ? this.som.tocar("retorno", 0.7) : 0); this.arruma(true); }
      // o sino começa 90 ms depois da letra, sem baixar o volume
      if (this.o.sino !== "nao" && deveTocarSino({ linha: this.ant.l, x: this.ant.x - p.pl }, { linha: p.l, x: p.x - p.pl }, p.larg, cw))
        this.som.tocar(this.o.sino, 1, SINO_DEPOIS_S);
    }
    if (ins > 0 && !ent2 && nova.slice(-1) === " " && this.maquina && !calmo) { this.aperta(" "); this.pede(); }
    clearTimeout(this.pausa);
    // parou de escrever por 1,5 s: o carro volta ao centro para ler
    this.pausa = window.setTimeout(() => { this.dig = false; this.arruma(); }, 1500);
    this.ant = p;
    const agora = Date.now(), ultima = this.ultimaTecla;
    this.ultimaTecla = agora;
    this.antes = v;
    this.aoMudar(v, agora, ultima);
  }
}
