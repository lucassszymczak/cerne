// Tela provisória da Etapa 0: prova o login, o cache no aparelho, a fila e o
// Realtime. O Hoje de verdade chega na Etapa 2.
import { useEffect, useState, type FormEvent } from "react";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { Marca } from "../ui/Marca";
import { IndicadorSync } from "../ui/IndicadorSync";
import { sair, useEstadoSync, useSessao } from "./sessao";
import type { Linha } from "../dados/tabelas";

interface Missao extends Linha {
  titulo: string;
  status: string;
}

export function Fundacao() {
  const { sessao, sync } = useSessao();
  const estado = useEstadoSync(sync);
  const [itens, setItens] = useState<Missao[]>([]);
  const [titulo, setTitulo] = useState("");

  useEffect(() => {
    if (!sync) return;
    const ler = async () => {
      const todas = await sync.listar<Missao>("missoes");
      setItens(todas.filter((m) => m.status === "entrada").sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? "")));
    };
    void ler();
    return sync.assinar(() => void ler());
  }, [sync]);

  async function anotar(e: FormEvent) {
    e.preventDefault();
    const t = titulo.trim();
    if (!t || !sync) return;
    setTitulo("");
    await sync.gravar("missoes", { id: crypto.randomUUID(), titulo: t, status: "entrada", origem: "manual" });
  }

  return (
    <main className="tela">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 40, height: 40, borderRadius: 14, background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.16)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Marca />
          </span>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 600, fontSize: 16, lineHeight: "20px" }}>Cerne</span>
            <span className="legenda">Pré-temporada</span>
          </div>
        </div>
        <button className="link" type="button" onClick={() => void sair()}>Sair</button>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: "6px 2px 0" }}>
        <h1>{saudacao()}, Lucas</h1>
        <span className="apoio">{sessao?.user.email}</span>
        <IndicadorSync estado={estado} />
      </div>

      <section className="cartao" aria-labelledby="t-entrada" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 id="t-entrada">Caixa de entrada</h2>
        <form onSubmit={anotar} style={{ display: "flex", gap: 8 }}>
          <label htmlFor="anotar" className="so-leitor">Anotar rápido</label>
          <input id="anotar" className="campo" placeholder="Anotar rápido" value={titulo} onChange={(e) => setTitulo(e.target.value)} enterKeyHint="send" />
          <button className="botao botao-principal" type="submit" aria-label="Anotar" style={{ padding: 0, width: 48, flexShrink: 0 }}>
            <IconPlus size={20} stroke={1.8} />
          </button>
        </form>
        {itens.length === 0 ? (
          <p className="apoio" style={{ margin: 0 }}>Caixa de entrada vazia.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {itens.map((m) => (
              <li key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 44 }}>
                <span>{m.titulo}</span>
                <button className="botao" type="button" aria-label={`Apagar ${m.titulo}`} onClick={() => void sync?.apagar("missoes", m.id)} style={{ width: 44, minHeight: 44, padding: 0, border: 0, background: "transparent" }}>
                  <IconTrash size={20} stroke={1.8} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="legenda" style={{ margin: 0 }}>
          Teste da Etapa 0: anote algo aqui e veja aparecer no outro aparelho. Funciona sem internet e envia ao reconectar.
        </p>
      </section>
    </main>
  );
}

function saudacao(h = new Date().getHours()) {
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}
