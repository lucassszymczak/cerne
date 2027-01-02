// Anotações e links do compromisso (02/01/2027): o campo do editor, os botões dos links e o sinal na agenda.
import { useLayoutEffect, useRef } from "react";
import { IconExternalLink, IconNote } from "@tabler/icons-react";
import { linksDoTexto } from "../../jogo";

export const ANOTACAO_MAX = 2000;
const ALTURA_MAX = 240;

/** Campo de várias linhas: começa com 3 linhas e cresce com o texto até 240 px; depois rola dentro dele. */
export function CampoAnotacao({ valor, mudar }: { valor: string; mudar: (t: string) => void }) {
  const campo = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(ALTURA_MAX, el.scrollHeight + 2)}px`;
    el.style.overflowY = el.scrollHeight + 2 > ALTURA_MAX ? "auto" : "hidden";
  }, [valor]);
  const links = linksDoTexto(valor);
  return (
    <div className="n-campo n-anot">
      <label htmlFor="n-anotacao">Anotações e links</label>
      <textarea id="n-anotacao" ref={campo} name="notas" rows={3} maxLength={ANOTACAO_MAX} value={valor}
        placeholder="Endereço, pauta, link da reunião…" onChange={(e) => mudar(e.target.value)} />
      {links.length > 0 && (
        <ul className="n-links-anot" aria-label="Links da anotação">
          {links.map((l) => (
            <li key={l.url}>
              <a className="n-b" href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>
                <IconExternalLink size={20} stroke={1.8} aria-hidden="true" /><span>{l.rotulo}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * O nome do compromisso com um ícone pequeno de anotação, só quando cabe sem cortar o nome.
 * Mede na hora de desenhar e quando o espaço muda: se o ícone cortar o nome (de lado ou embaixo), some.
 */
export function NomeComNota({ titulo, nota }: { titulo: string; nota: boolean }) {
  const ic = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = ic.current;
    const nome = el?.parentElement;
    if (!el || !nome) return;
    const ev = nome.closest(".n-ev") as HTMLElement | null;
    const medir = () => {
      el.style.display = "none";
      const alto = ev?.scrollHeight ?? 0;
      const cortado = nome.scrollWidth > nome.clientWidth + 1;
      el.style.display = "";
      const corta = cortado || nome.scrollWidth > nome.clientWidth + 1 || (!!ev && ev.scrollHeight > alto + 1);
      el.style.display = corta ? "none" : "";
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(nome);
    return () => ro.disconnect();
  }, [titulo, nota]);
  return <>{titulo}{nota && <IconNote ref={ic} className="n-nota-ic" size={16} stroke={1.8} aria-hidden="true" />}</>;
}
