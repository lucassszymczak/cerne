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
