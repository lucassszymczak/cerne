// Entrada. A principal é "Conectar este aparelho": o aparelho conectado gera um código de 8 algarismos
// (Ajustes › Aparelhos) e este aparelho ganha uma sessão própria, sem e-mail.
// O e-mail com código de 6 dígitos fica como chave reserva, para quem não tem outro aparelho conectado
// (sem link: no iPhone, o app instalado abriria o link no Safari, que guarda outra sessão).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Marca } from "../ui/Marca";
import { confirmarCodigo, ErroParear, pedirCodigo, usarCodigo } from "./sessao";
import { supabase } from "../dados/supabase";
import "./entrada.css";

export const ERRO_CODIGO_APARELHO = "Esse código não vale mais. Gere outro no aparelho conectado.";
export const FRASE_SAFARI = "No iPhone, digite o código no Cerne instalado: o Safari guarda outra sessão.";

/** Safari do iPhone fora do app instalado. */
export function noSafariDoIphone(nav: Navigator = navigator, standalone = typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches) {
  return /iPhone|iPod/.test(nav.userAgent) && !(nav as Navigator & { standalone?: boolean }).standalone && !standalone;
}

const fundo = `${import.meta.env.BASE_URL}floresta/verao/cena-por.webp`;

export function Login() {
  const [modo, setModo] = useState<"aparelho" | "email">("aparelho");
  return (
    <main className="entrada" style={{ ["--entrada-fundo" as string]: `url("${fundo}")` }}>
      <div className="entrada-marca">
        <span className="entrada-selo"><Marca tamanho={30} /></span>
        <div>
          <h1>Cerne</h1>
          <span>Cada rodada planta uma árvore.</span>
        </div>
      </div>
      {modo === "aparelho" ? <ConectarAparelho porEmail={() => setModo("email")} /> : <EntrarPorEmail voltar={() => setModo("aparelho")} />}
    </main>
  );
}

function ConectarAparelho({ porEmail }: { porEmail: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [focado, setFocado] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const tentado = useRef("");

  async function conectar(c = codigo) {
    if (c.length !== 8 || ocupado) return;
    tentado.current = c;
    setErro(null);
    setOcupado(true);
    try {
      await usarCodigo(c);
      // a sessão nova troca a tela sozinha; "Trazendo suas coisas…" aparece até a primeira sincronização
    } catch (e) {
      setErro(e instanceof ErroParear && e.motivo === "sem-internet" ? "Sem internet. Conectar precisa de conexão." : ERRO_CODIGO_APARELHO);
      setCodigo("");
      setOcupado(false);
      setTimeout(() => campo.current?.focus(), 0);
    }
  }

  // ao completar 8, conecta sozinho (uma vez por código digitado)
  useEffect(() => {
    if (codigo.length === 8 && tentado.current !== codigo) void conectar(codigo);
  }, [codigo]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = (e: FormEvent) => { e.preventDefault(); tentado.current = ""; void conectar(); };
  const casas = Array.from({ length: 8 }, (_, i) => codigo[i] ?? "");

  return (
    <form className="entrada-cartao" onSubmit={enviar} aria-busy={ocupado}>
      <h2>Conectar este aparelho</h2>
      <p>No outro aparelho, abra Ajustes e toque em Aparelhos.</p>
      <label htmlFor="codigo-aparelho" className="entrada-rotulo">Código de 8 algarismos</label>
      <div className={`entrada-casas${focado ? " foco" : ""}`}>
        {casas.map((d, i) => (
          <span key={i} className={`entrada-casa${i === Math.min(codigo.length, 7) && focado ? " atual" : ""}${i === 4 ? " meio" : ""}`} aria-hidden="true">{d}</span>
        ))}
        <input
          ref={campo} id="codigo-aparelho" className="entrada-campo" inputMode="numeric" autoComplete="one-time-code"
          autoFocus value={codigo} readOnly={ocupado} aria-describedby={erro ? "erro-aparelho" : undefined}
          onFocus={() => setFocado(true)} onBlur={() => setFocado(false)}
          onChange={(e) => { setErro(null); setCodigo(e.target.value.replace(/\D/g, "").slice(0, 8)); }}
        />
      </div>
      {erro && <p id="erro-aparelho" role="alert" className="entrada-erro">{erro}</p>}
      {noSafariDoIphone() && <p className="entrada-nota">{FRASE_SAFARI}</p>}
      <button className="entrada-principal" type="submit" disabled={ocupado || codigo.length !== 8 || !supabase}>
        {ocupado ? "Conectando…" : "Conectar"}
      </button>
      <button type="button" className="entrada-link" onClick={porEmail}>Não tenho outro aparelho conectado</button>
    </form>
  );
}

function EntrarPorEmail({ voltar }: { voltar: () => void }) {
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<"email" | "codigo">("email");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setOcupado(true);
    try {
      if (etapa === "email") {
        await pedirCodigo(email.trim());
        setEtapa("codigo");
      } else {
        await confirmarCodigo(email.trim(), codigo.trim());
      }
    } catch (err) {
      setErro(traduzir(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="entrada-cartao" onSubmit={enviar}>
      <h2>{etapa === "email" ? "Entrar por e-mail" : "Digite o código"}</h2>
      {etapa === "email" ? (
        <div>
          <label className="entrada-rotulo" htmlFor="email">E-mail</label>
          <input id="email" className="entrada-texto" type="email" inputMode="email" autoComplete="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <p className="entrada-nota">Você recebe um código de 6 dígitos por e-mail. Use quando não tiver outro aparelho conectado.</p>
        </div>
      ) : (
        <div>
          <label className="entrada-rotulo" htmlFor="codigo">Código enviado para {email}</label>
          <input id="codigo" className="entrada-texto entrada-seis" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
            maxLength={6} required value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
        </div>
      )}
      {erro && <p role="alert" className="entrada-erro">{erro}</p>}
      {!supabase && <p className="entrada-nota">O servidor ainda não foi criado. O login funciona depois do projeto "cerne" no Supabase.</p>}
      <button className="entrada-principal" type="submit" disabled={ocupado || !supabase}>
        {etapa === "email" ? "Enviar código" : "Entrar"}
      </button>
      {etapa === "codigo" && (
        <button type="button" className="entrada-link" onClick={() => { setEtapa("email"); setCodigo(""); }}>Trocar e-mail ou pedir outro código</button>
      )}
      <button type="button" className="entrada-link" onClick={voltar}>Voltar para o código do aparelho</button>
    </form>
  );
}

/** Depois de conectar: até a primeira sincronização, nada de Primeiro acesso nem de tela vazia. */
export function TrazendoSuasCoisas({ online }: { online: boolean }) {
  return (
    <main className="entrada" style={{ ["--entrada-fundo" as string]: `url("${fundo}")` }} aria-busy="true">
      <div className="entrada-cartao entrada-trazendo" role="status" aria-live="polite">
        <span className="entrada-selo"><Marca tamanho={30} /></span>
        <h2>Trazendo suas coisas…</h2>
        <p>{online ? "Este aparelho está buscando o que já existe na sua conta." : "Sem internet. Suas coisas chegam quando a conexão voltar."}</p>
        {online && <span className="entrada-giro" aria-hidden="true" />}
      </div>
    </main>
  );
}

function traduzir(err: unknown): string {
  const msg = String((err as Error)?.message ?? err);
  if (/expired|invalid/i.test(msg)) return "Código inválido ou vencido. Peça outro.";
  if (/rate limit|too many/i.test(msg)) return "Muitos pedidos seguidos. Espere alguns minutos e tente de novo.";
  if (/fetch|network/i.test(msg)) return "Sem internet. O primeiro login precisa de conexão.";
  return "Não deu certo. Tente de novo.";
}
