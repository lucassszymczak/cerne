// Som da máquina do Novo Cerne (docs/novo-cerne-maquina.md, seção 3): a gravação da Hermes 3000,
// num arquivo só, tocada em trechos com AudioBufferSourceNode.start(quando, início, duração).
// Sem o arquivo, o som calculado (somCalculado.ts), sem aviso de erro.
import { CARRO_S, CORTES, sortearSemRepetir } from "./regras";
import { gerar } from "./somCalculado";
import type { OpcoesMaquina } from "./opcoes";

export type TipoSom = "tecla" | "espaco" | "apagar" | "retorno" | "sino" | "sinosuave" | "papel";

const ARQUIVO = `${import.meta.env.BASE_URL}maquina/hermes.flac`;

export class SomDaMaquina {
  private ac: AudioContext | null = null;
  private saida: GainNode | null = null;
  private real: AudioBuffer | null | "carregando" | "falhou" = null;
  private banco = new Map<string, AudioBuffer>();
  private ultima: Partial<Record<TipoSom, number>> = {};
  ligado = true;
  opcoes: Pick<OpcoesMaquina, "som" | "cena" | "vol"> = { som: "hermes", cena: "maquina", vol: 0.8 };

  /** Cria o áudio no primeiro toque (o iPhone só deixa tocar depois de um gesto). */
  private audio() {
    if (!this.ac) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      this.ac = new C({ latencyHint: "interactive" });
      this.saida = this.ac.createGain();
      const c = this.ac.createDynamicsCompressor();
      c.threshold.value = -9; c.ratio.value = 6; c.attack.value = 0.001; c.release.value = 0.08;
      this.saida.connect(c).connect(this.ac.destination);
    }
    if (this.ac.state !== "running") void this.ac.resume();
    return this.ac;
  }

  /** fetch + decodeAudioData uma vez. */
  carregar() {
    const ac = this.audio();
    if (!ac || this.real !== null) return;
    this.real = "carregando";
    fetch(ARQUIVO).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then((b) => ac.decodeAudioData(b))
      .then((x) => { this.real = x; }, () => { this.real = "falhou"; });
  }

  private usaGravacao() {
    return (this.opcoes.som === "hermes" || this.opcoes.som === "macia") && this.real instanceof AudioBuffer;
  }
  get comGravacao() { return this.usaGravacao(); }

  private calculado(tipo: TipoSom, v: number) {
    const ac = this.ac!;
    const maq = this.opcoes.som === "portatil" || this.opcoes.som === "eletrica" ? this.opcoes.som : "classica";
    const t = tipo === "papel" ? "retorno" : tipo;
    const chave = `${maq}-${t}-${v}`;
    let b = this.banco.get(chave);
    if (!b) {
      const d = gerar(maq, t, v + 1, ac.sampleRate);
      b = ac.createBuffer(1, d.length, ac.sampleRate);
      b.copyToChannel(d as Float32Array<ArrayBuffer>, 0);
      this.banco.set(chave, b);
    }
    return b;
  }

  /** Prepara os sons calculados antes da primeira letra (sem engasgo no primeiro toque). */
  aquecer() {
    if (!this.audio()) return;
    this.carregar();
    if (this.opcoes.som === "hermes" || this.opcoes.som === "macia") return;
    for (let i = 0; i < 6; i++) this.calculado("tecla", i);
    this.calculado("retorno", 0);
  }

  /**
   * Toca um som daqui a `depoisS` segundos. g: volume relativo (a primeira batida do acento sai com 0,6).
   * Devolve qual gravação tocou (para o tempo do carro).
   */
  tocar(tipo: TipoSom, g = 1, depoisS = 0): number {
    if (!this.ligado) return 0;
    const ac = this.audio();
    if (!ac || !this.saida) return 0;
    this.carregar();
    const grav = this.usaGravacao();
    const lista = grav ? CORTES[tipo === "sinosuave" ? "sino" : tipo] : null;
    const n = lista ? lista.length : tipo === "tecla" ? 6 : tipo === "espaco" || tipo === "apagar" ? 3 : 1;
    const v = sortearSemRepetir(n, this.ultima[tipo]);
    this.ultima[tipo] = v;
    const f = ac.createBufferSource(), a = ac.createGain();
    this.saida.gain.value = this.opcoes.vol * 1.3;
    let fim: AudioNode = a;
    const grave = (q: number) => { const p = ac.createBiquadFilter(); p.type = "lowpass"; p.frequency.value = q; p.Q.value = 0.5; fim.connect(p); fim = p; };
    const sino = tipo === "sino" || tipo === "sinosuave";
    if (lista) {
      const [ini, dur] = lista[v];
      // na cena Folha, pula os 36 ms antes da batida: o som sai junto com a letra
      const pula = this.opcoes.cena === "folha" && tipo === "tecla" ? 0.036 : 0;
      f.buffer = this.real as AudioBuffer;
      f.playbackRate.value = sino ? 1 : 1 + (Math.random() - 0.5) * 0.05; // ±2,5%
      if (!sino) g *= 0.88 + Math.random() * 0.24; // ±12%
      if (tipo === "sinosuave") { grave(3600); g *= 0.7; }
      if (this.opcoes.som === "macia") { grave(sino ? 3600 : 1300); g *= sino ? 0.6 : 1.5; }
      a.gain.value = g;
      f.connect(a); fim.connect(this.saida);
      f.start(ac.currentTime + depoisS, ini + pula, dur - pula);
    } else {
      f.buffer = this.calculado(tipo, v);
      a.gain.value = g;
      f.connect(a).connect(this.saida);
      f.start(ac.currentTime + depoisS);
    }
    return grav ? v : 0;
  }

  /** Quando o carro começa a correr e quanto dura, conforme a gravação do retorno que tocou. */
  tempoDoCarro(v: number): [number, number] {
    return this.usaGravacao() ? CARRO_S[v] ?? CARRO_S[0] : [0, 0.34];
  }
}
