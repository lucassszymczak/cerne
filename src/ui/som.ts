// Sons feitos na hora com a Web Audio API, sem arquivos.
let ctx: AudioContext | null = null;
const audio = () => {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
};

function tom(freq: number, inicio: number, dur: number, vol = 0.12, tipo: OscillatorType = "sine") {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = tipo;
  o.frequency.value = freq;
  const t = a.currentTime + inicio;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Clique curto do botão do timer ao encaixar. */
export const clique = () => tom(1800, 0, 0.05, 0.08, "square");

/** Fim do bloco: três notas suaves, como um sino. */
export function sinoDoFim() {
  tom(880, 0, 0.9);
  tom(1108.7, 0.18, 0.9);
  tom(1318.5, 0.36, 1.4);
}

/** Desbloqueia o áudio no primeiro toque (o iPhone exige um gesto). */
export const prepararAudio = () => void audio();

// ---------- Máquina de escrever ----------
let ruido: AudioBuffer | null = null;
function estalo(freq: number, dur: number, vol: number, inicio = 0) {
  const a = audio();
  if (!a) return;
  if (!ruido) {
    ruido = a.createBuffer(1, Math.floor(a.sampleRate * 0.25), a.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource();
  s.buffer = ruido;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 1.2;
  const g = a.createGain();
  const t = a.currentTime + inicio;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(a.destination);
  s.start(t);
  s.stop(t + dur + 0.02);
}

/** Tecla: ruído curto filtrado, com leve variação. */
export const tecla = () => estalo(2200 + Math.random() * 900, 0.045, 0.35);

/** Sino de fim de linha. */
export function sinoDaLinha() {
  tom(2093, 0, 0.7, 0.09);
  tom(4186, 0, 0.35, 0.03);
}

/** Retorno do carro no Enter: catraca curta e a batida no fim. */
export function retorno() {
  for (let i = 0; i < 5; i++) estalo(1400, 0.025, 0.18, i * 0.028);
  estalo(500, 0.09, 0.5, 0.17);
}
