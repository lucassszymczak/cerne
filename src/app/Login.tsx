// Entrar com e-mail e código de 6 dígitos (sem link: no iPhone, o app instalado
// abriria o link no Safari, que guarda outra sessão).
import { useState, type FormEvent } from "react";
import { Marca } from "../ui/Marca";
import { confirmarCodigo, pedirCodigo } from "./sessao";
import { supabase } from "../dados/supabase";

export function Login() {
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
    <main className="tela" style={{ minHeight: "100dvh", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 2px" }}>
        <span
          style={{
            width: 52, height: 52, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.16)",
          }}
        >
          <Marca tamanho={34} />
        </span>
        <div>
          <h1 style={{ fontWeight: 600 }}>Cerne</h1>
          <span className="apoio">Cada rodada planta uma árvore.</span>
        </div>
      </div>

      <form className="cartao" onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h2>{etapa === "email" ? "Entrar" : "Digite o código"}</h2>
        {etapa === "email" ? (
          <div>
            <label className="rotulo" htmlFor="email">E-mail</label>
            <input
              id="email" className="campo" type="email" inputMode="email" autoComplete="email" required
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
            <p className="legenda" style={{ margin: "8px 0 0" }}>Você recebe um código de 6 dígitos por e-mail.</p>
          </div>
        ) : (
          <div>
            <label className="rotulo" htmlFor="codigo">Código enviado para {email}</label>
            <input
              id="codigo" className="campo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
              maxLength={6} required value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              style={{ fontSize: 24, letterSpacing: ".3em", textAlign: "center" }}
            />
          </div>
        )}
        {erro && <p role="alert" className="apoio" style={{ margin: 0, color: "var(--tx)" }}>{erro}</p>}
        {!supabase && (
          <p className="apoio" style={{ margin: 0 }}>
            O servidor ainda não foi criado. O login funciona depois do projeto "cerne" no Supabase.
          </p>
        )}
        <button className="botao botao-principal" type="submit" disabled={ocupado || !supabase}>
          {etapa === "email" ? "Enviar código" : "Entrar"}
        </button>
        {etapa === "codigo" && (
          <button type="button" className="link" onClick={() => { setEtapa("email"); setCodigo(""); }}>
            Trocar e-mail ou pedir outro código
          </button>
        )}
      </form>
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
