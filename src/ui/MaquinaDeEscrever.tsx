// Máquina de escrever: um textarea invisível capta o teclado (inclusive o do iPhone) e a folha
// mostra o texto em Courier Prime. Só o parágrafo do cursor é refeito a cada tecla.
import "@fontsource/courier-prime/latin-400.css";
import "./maquina.css";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { IconMaximize, IconMinimize, IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { deveTocarSino, insercao, posicaoVisual, somarTempo, type Efeitos } from "./maquina";
import { prepararAudio, retorno, sinoDaLinha, tecla } from "./som";

export type ModoMaquina = "pagina" | "fechamento" | "leitura";

interface Props {
  modo: ModoMaquina;
  valor: string;
  /** Texto novo e os milissegundos de escrita somados nesta tecla. */
  onChange?: (texto: string, msEscrevendo: number) => void;
  efeitos: Efeitos;
  /** Nome do campo para o leitor de tela. */
  rotulo: string;
  /** Barra da folha (só no modo página). */
  titulo?: string;
  onSom?: (ligado: boolean) => void;
  cheia?: boolean;
  onCheia?: (cheia: boolean) => void;
  /** Medidas embaixo da folha. */
  rodape?: ReactNode;
  autoFoco?: boolean;
}

const Paragrafo = memo(function Paragrafo({ t }: { t: string }) {
  return <p>{t || "\u200b"}</p>;
});

type Batida = { inicio: number; fim: number; chave: number; giro: number };

function ParagrafoAtivo({ t, base, cursor, batida, bloco }: { t: string; base: number; cursor: number; batida: Batida | null; bloco: boolean }) {
  const bi = batida ? Math.max(0, batida.inicio - base) : -1;
  const bf = batida ? Math.min(t.length, batida.fim - base) : -1;
  const cortes = [...new Set([0, t.length, cursor, ...(batida && bf > bi ? [bi, bf] : [])])].filter((c) => c >= 0 && c <= t.length).sort((a, b) => a - b);
  const partes: ReactNode[] = [];
  for (let k = 0; k < cortes.length; k++) {
    const c = cortes[k];
    if (c === cursor && bloco) partes.push(<span key="cursor" className="mq-cursor" aria-hidden="true" />);
    const prox = cortes[k + 1];
    if (prox === undefined) break;
    const pedaco = t.slice(c, prox);
    if (batida && c >= bi && prox <= bf) {
      for (let i = 0; i < pedaco.length; i++)
        partes.push(<span key={`b${batida.chave}-${c + i}`} className="mq-bate" style={{ ["--giro" as string]: `${batida.giro}deg` }}>{pedaco[i]}</span>);
    } else partes.push(pedaco);
  }
  return <p>{partes}{!t && "\u200b"}</p>;
}

export function MaquinaDeEscrever({ modo, valor, onChange, efeitos, rotulo, titulo, onSom, cheia = false, onCheia, rodape, autoFoco }: Props) {
  const entrada = useRef<HTMLTextAreaElement>(null);
  const textoRef = useRef<HTMLDivElement>(null);
  const medida = useRef<HTMLSpanElement>(null);
  const [cols, setCols] = useState(30);
  const [caret, setCaret] = useState(valor.length);
  const [focado, setFocado] = useState(false);
  const [batida, setBatida] = useState<Batida | null>(null);
  const ultimaTecla = useRef<number | null>(null);
  const posAntes = useRef<{ linha: number; col: number } | null>(null);
  const chave = useRef(0);
  const leitura = modo === "leitura";
  const idCampo = useId();

  // Caracteres por linha visível: largura útil da folha ÷ largura de um caractere.
  useLayoutEffect(() => {
    const el = textoRef.current;
    const m = medida.current;
    if (!el || !m) return;
    const medir = () => {
      const estilo = getComputedStyle(el);
      const util = el.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      const letra = m.getBoundingClientRect().width / 10;
      if (letra > 0) setCols(Math.max(10, Math.floor(util / letra)));
    };
    medir();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    void document.fonts?.ready.then(medir);
    return () => ro?.disconnect();
  }, [cheia]);

  // Esc sai da tela cheia.
  useEffect(() => {
    if (!cheia) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCheia?.(false); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [cheia, onCheia]);

  // Entrar e sair da tela cheia recria o campo: o cursor volta para onde estava.
  const caretRef = useRef(caret);
  caretRef.current = caret;
  const primeira = useRef(true);
  const jaFocou = useRef(false);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    const el = entrada.current;
    if (!el) return;
    const c = jaFocou.current ? caretRef.current : el.value.length;
    el.focus({ preventScroll: true });
    el.setSelectionRange(c, c);
    setCaret(c);
  }, [cheia]);

  useEffect(() => {
    if (!autoFoco || leitura) return;
    const el = entrada.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    setCaret(el.value.length);
  }, [autoFoco, leitura]);

  const posicao = useCallback((texto: string, c: number) => {
    const ini = texto.lastIndexOf("\n", c - 1) + 1;
    return posicaoVisual(texto.slice(ini, c), cols);
  }, [cols]);

  const lerCaret = () => {
    const el = entrada.current;
    if (!el) return;
    setCaret(el.selectionEnd ?? el.value.length);
    posAntes.current = posicao(el.value, el.selectionEnd ?? el.value.length);
  };

  const mudou = (novo: string, c: number) => {
    const agora = performance.now();
    const ms = somarTempo(0, ultimaTecla.current, agora);
    ultimaTecla.current = agora;
    const ins = insercao(valor, novo);
    const depois = posicao(novo, c);
    if (efeitos.som) {
      if (ins?.texto.includes("\n")) { if (efeitos.sino) retorno(); else tecla(); }
      else tecla();
      if (efeitos.sino && ins && !ins.texto.includes("\n") && deveTocarSino(posAntes.current, depois, cols)) sinoDaLinha();
    }
    if (efeitos.batida && ins && ins.texto.length <= 3 && !ins.texto.includes("\n"))
      setBatida({ inicio: ins.inicio, fim: ins.inicio + ins.texto.length, chave: ++chave.current, giro: Math.round((Math.random() * 2 - 1) * 100) / 100 });
    else setBatida(null);
    posAntes.current = depois;
    setCaret(c);
    onChange?.(novo, ms);
  };

  // Parágrafos e o do cursor.
  const paragrafos = valor.split("\n");
  let ativo = -1;
  let base = 0;
  if (focado && !leitura) {
    let ini = 0;
    for (let i = 0; i < paragrafos.length; i++) {
      const fim = ini + paragrafos[i].length;
      if (caret <= fim) { ativo = i; base = ini; break; }
      ini = fim + 1;
    }
  }
  const bloco = efeitos.cursor && focado;

  const folha = (
    <div className={`mq-folha mq-${modo}${efeitos.textura ? " mq-textura" : ""}${efeitos.cursor ? " mq-com-bloco" : ""}`}>
      <span className="mq-margem" aria-hidden="true" />
      <div ref={textoRef} className="mq-texto" aria-hidden={leitura ? undefined : true}>
        {paragrafos.map((t, i) =>
          i === ativo
            ? <ParagrafoAtivo key={i} t={t} base={base} cursor={caret - base} batida={batida} bloco={bloco} />
            : <Paragrafo key={i} t={t} />,
        )}
        <span ref={medida} className="mq-medida" aria-hidden="true">MMMMMMMMMM</span>
      </div>
      {!leitura && (
        <>
          <label className="so-leitor" htmlFor={idCampo}>{rotulo}</label>
          <textarea
            id={idCampo} ref={entrada} className="mq-entrada" value={valor} spellCheck autoCapitalize="sentences" autoCorrect="on"
            onChange={(e) => mudou(e.target.value, e.target.selectionEnd ?? e.target.value.length)}
            onSelect={lerCaret} onKeyUp={lerCaret}
            onFocus={() => { jaFocou.current = true; setFocado(true); prepararAudio(); lerCaret(); }}
            onBlur={() => { setFocado(false); ultimaTecla.current = null; }}
          />
        </>
      )}
    </div>
  );

  const painel = (
    <section className={`mq-painel mq-painel-${modo}`} aria-label={titulo ?? rotulo}>
      {modo === "pagina" && (
        <div className="mq-barra">
          <span className="mq-titulo">{titulo}</span>
          <div className="mq-acoes">
            <button type="button" className={`pilula${efeitos.som ? " ativa" : ""}`} aria-pressed={efeitos.som} onClick={() => onSom?.(!efeitos.som)}>
              {efeitos.som ? <IconVolume size={18} stroke={1.8} aria-hidden="true" /> : <IconVolumeOff size={18} stroke={1.8} aria-hidden="true" />}
              {efeitos.som ? "Som ligado" : "Som desligado"}
            </button>
            {efeitos.telaCheia && onCheia && (
              <button type="button" className="pilula" onClick={() => onCheia(!cheia)}>
                {cheia ? <IconMinimize size={18} stroke={1.8} aria-hidden="true" /> : <IconMaximize size={18} stroke={1.8} aria-hidden="true" />}
                {cheia ? "Sair · Esc" : "Tela cheia"}
              </button>
            )}
          </div>
        </div>
      )}
      {folha}
      {rodape}
    </section>
  );

  return cheia ? <div className="mq-cheia" role="dialog" aria-modal="true" aria-label="Página em tela cheia">{painel}</div> : painel;
}

export default MaquinaDeEscrever;
