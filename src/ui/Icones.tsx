// Ícones com brilho (desenhos próprios do estúdio, design/mvp): degradê do tema e reflexo no topo.
import { useId, useState, type ReactNode } from "react";

type Forma = (fill: string) => ReactNode;

const FORMAS = {
  livro: (f) => (
    <g fill={f}>
      <path d="M5 9.5c4.2-2.4 8.6-2.2 12.4 0.8v18.4c-3.8-2.9-8.2-3.1-12.4-0.9z" />
      <path d="M31 9.5c-4.2-2.4-8.6-2.2-12.4 0.8v18.4c3.8-2.9 8.2-3.1 12.4-0.9z" />
    </g>
  ),
  halter: (f) => (
    <g fill={f}>
      <rect x="3" y="10.5" width="5.5" height="15" rx="2.75" />
      <rect x="8" y="13" width="3.5" height="10" rx="1.75" />
      <rect x="11" y="16.3" width="14" height="3.4" rx="1.7" />
      <rect x="24.5" y="13" width="3.5" height="10" rx="1.75" />
      <rect x="27.5" y="10.5" width="5.5" height="15" rx="2.75" />
    </g>
  ),
  chama: (f) => <path fill={f} d="M18 4c1.6 5.4 9 8.6 9 16.2a9 9 0 0 1-18 0c0-4.4 2.3-7 4.5-8.8 0 3.4 1.2 5.6 3.4 5.9-1-4.6-0.4-9.2 1.1-13.3z" />,
  paiEFilho: (f) => (
    <g fill={f}>
      <circle cx="13" cy="10.5" r="4.8" />
      <path d="M5 30c0-6 3.4-10.4 8-10.4s8 4.4 8 10.4z" />
      <circle cx="25.5" cy="16" r="3.7" />
      <path d="M19.5 30c0-4.8 2.6-8 6-8s6 3.2 6 8z" />
    </g>
  ),
  balao: (f) => <path fill={f} d="M8 7h20a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H17l-7 5.5V25H8a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4z" />,
  bandeira: (f) => (
    <g fill={f}>
      <path d="M9 5h3v27H9z" />
      <path d="M12 6c5-2.5 8 2.5 15 0v12c-7 2.5-10-2.5-15 0z" />
    </g>
  ),
  lua: (f) => <path fill={f} d="M23.5 4.5A13.5 13.5 0 1 0 31.5 24 11 11 0 0 1 23.5 4.5z" />,
  alvo: (f) => (
    <g>
      <circle cx="18" cy="18" r="14" fill={f} />
      <circle cx="18" cy="18" r="9" fill="rgba(0,0,0,0.22)" />
      <circle cx="18" cy="18" r="4.5" fill={f} />
    </g>
  ),
  cronometro: (f) => (
    <g fill={f}>
      <circle cx="18" cy="20.5" r="12" />
      <rect x="15" y="3" width="6" height="4.5" rx="2" />
    </g>
  ),
  carteira: (f) => <path fill={f} fillRule="evenodd" d="M7 9h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4zm11 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" />,
  gota: (f) => <path fill={f} d="M18 3.5c5.6 7 10.5 12.6 10.5 18.4A10.5 10.5 0 0 1 7.5 21.9C7.5 16.1 12.4 10.5 18 3.5z" />,
  proibido: (f) => (
    <g fill="none" stroke={f} strokeWidth="4.2" strokeLinecap="round">
      <circle cx="18" cy="18" r="12.5" />
      <path d="M9.6 9.6l16.8 16.8" />
    </g>
  ),
  folha: (f) => <path fill={f} d="M9 4h13l6 6v20a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />,
  // Janela 1 (design/janela1/02-ajustes-avisos)
  sino: (f) => (
    <g fill={f}>
      <path d="M18 4a9.5 9.5 0 0 1 9.5 9.5V21l3 4.5H5.5l3-4.5v-7.5A9.5 9.5 0 0 1 18 4z" />
      <path d="M14 28.5h8a4 4 0 0 1-8 0z" />
    </g>
  ),
  sol: (f) => (
    <g fill={f} stroke={f}>
      <circle cx="18" cy="18" r="7.5" />
      <path d="M18 3.5v4M18 28.5v4M3.5 18h4M28.5 18h4M7.7 7.7l2.8 2.8M25.5 25.5l2.8 2.8M7.7 28.3l2.8-2.8M25.5 10.5l2.8-2.8" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
} satisfies Record<string, Forma>;

export type NomeIcone = keyof typeof FORMAS;

export function IconeBrilho({ nome, tamanho = 30 }: { nome: NomeIcone; tamanho?: number }) {
  const id = useId().replace(/:/g, "");
  const forma: Forma = FORMAS[nome];
  // o reflexo cobre só o miolo nos ícones de alvo e sol, como no desenho
  const reflexo = nome === "alvo" ? <circle cx="18" cy="18" r="14" fill={`url(#h${id})`} />
    : nome === "sol" ? <circle cx="18" cy="18" r="7.5" fill={`url(#h${id})`} />
    : forma(`url(#h${id})`);
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 36 36" aria-hidden="true" className="icone-brilho">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--acc)" }} />
          <stop offset="1" style={{ stopColor: "var(--acc2)" }} />
        </linearGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {forma(`url(#g${id})`)}
      {reflexo}
    </svg>
  );
}

/** Moeda dourada: o ouro, igual em todos os temas. */
const OBJETOS = `${import.meta.env.BASE_URL}objetos/`;

/**
 * Moeda do ouro (Etapa 6). Abaixo de 24 px, o desenho em SVG (a foto vira
 * borrão); de 24 a 64 px, `moeda-128.webp`; de 65 px para cima, `moeda.webp`.
 * Sempre `aria-hidden`: a palavra "ouro" fica ao lado.
 * - `girar`: gira uma vez em 900 ms (rotateY) com um reflexo passando;
 * - `surgir`: cresce de 0,4 a 1 em 300 ms antes de girar;
 * - `reflexo`: só o reflexo passando, uma vez.
 * Para repetir o efeito, troque a `key`. Com movimento reduzido, fica parada.
 */
export function Moeda({ tamanho = 30, girar = false, surgir = false, reflexo = false }: { tamanho?: number; girar?: boolean; surgir?: boolean; reflexo?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  // sem a imagem (sem internet e fora do cache, ou arquivo com erro), a moeda desenhada
  if (tamanho < 24 || falhou) return <MoedaSvg tamanho={tamanho} />;
  const src = `${OBJETOS}${tamanho <= 64 ? "moeda-128" : "moeda"}.webp`;
  const cls = ["moeda", girar && "gira", surgir && "surge", reflexo && "reflete"].filter(Boolean).join(" ");
  return (
    <span className={cls} style={{ width: tamanho, height: tamanho, ["--moeda-img" as string]: `url("${src}")` }} aria-hidden="true">
      <span className="moeda-face">
        <img src={src} alt="" width={tamanho} height={tamanho} decoding="async" draggable={false} onError={() => setFalhou(true)} />
        {(girar || reflexo) && <span className="moeda-reflexo" />}
      </span>
    </span>
  );
}

export function MoedaSvg({ tamanho }: { tamanho: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 36 36" aria-hidden="true" className="icone-brilho">
      <defs>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE6A3" />
          <stop offset="0.55" stopColor="#F3CD6B" />
          <stop offset="1" stopColor="#C8963A" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="15" fill={`url(#c${id})`} />
      <circle cx="18" cy="18" r="10.5" fill="none" stroke="#FFF4D2" strokeOpacity="0.7" strokeWidth="1.6" />
      <path d="M14 18l3 3 5.5-6" fill="none" stroke="#7A5418" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Ícones da navegação (contorno 1,8, do desenho). */
const NAV = {
  hoje: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></>,
  missoes: <path d="M4 6h1M4 12h1M4 18h1M9 6h11M9 12h11M9 18h11" />,
  foco: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M10 2h4" /></>,
  escrever: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  agenda: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  metas: <><path d="M6 21V4" /><path d="M6 5c4-2 7 2 12 0v8c-5 2-8-2-12 0" /></>,
  mais: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  dinheiro: <><rect x="3" y="6.5" width="18" height="11" rx="2.5" /><circle cx="12" cy="12" r="2.6" /></>,
  revisao: <><path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M9 12h6M9 16h4" /></>,
  loja: <><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11z" /><path d="M5.5 14v6h13v-6" /></>,
  temporada: (
    <>
      <path d="M12 21V11.5" />
      <path d="M12 15.5c-2.8-.2-5.3-2.2-6.6-5.2M12 15.5c2.8-.2 5.3-2.2 6.6-5.2" />
      <path d="M12 12.5c-1.7-.2-3.2-1.4-4-3.2M12 12.5c1.7-.2 3.2-1.4 4-3.2" />
      <path d="M3 10.3h5M16 10.3h5M6.4 8.4h3.6M14 8.4h3.6" />
    </>
  ),
};
export type NomeNav = keyof typeof NAV;

export function IconeNav({ nome, tamanho = 21 }: { nome: NomeNav; tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {NAV[nome]}
    </svg>
  );
}
