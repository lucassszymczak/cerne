// Caixa de frase (seção 10): "dentista ter 16h, ligar pro pai" vira compromisso,
// missão ou item da Caixa de entrada. Mostra o que entendeu, com "Desfazer".
import { useState, type FormEvent } from "react";
import { IconArrowUp } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import { novoId } from "../../app/acoes";
import { DURACAO_NOVO, entenderFrase, resumoDaFrase } from "../../jogo";
import type { Jogo } from "../../app/dados";

export function CaixaFrase({ jogo, avisar }: { jogo: Jogo; avisar: (t: string, acao?: { nome: string; fazer: () => void }) => void }) {
  const { sync } = useSessao();
  const [texto, setTexto] = useState("");
  const padrao = (jogo.preferencias as { antecedencia_padrao_min?: number }).antecedencia_padrao_min ?? 10;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const itens = entenderFrase(texto, jogo.hoje);
    if (!sync || !itens.length) return;
    const ids: string[] = [];
    for (const i of itens) {
      const id = novoId(); ids.push(id);
      if (i.tipo === "compromisso") void sync.gravar("missoes", { id, titulo: i.titulo, status: "aberta", origem: "manual", data_planejada: i.dia, hora: i.hora, duracao_min: DURACAO_NOVO, antecedencia_min: padrao });
      else if (i.tipo === "missao") void sync.gravar("missoes", { id, titulo: i.titulo, status: "aberta", origem: "manual", data_planejada: i.dia });
      else void sync.gravar("missoes", { id, titulo: i.titulo, status: "entrada", origem: "manual" });
    }
    setTexto("");
    avisar(itens.map(resumoDaFrase).join(" · "), { nome: "Desfazer", fazer: () => ids.forEach((id) => void sync.apagar("missoes", id)) });
  };
  return (
    <form className="n-frase" onSubmit={enviar}>
      <label className="so-leitor" htmlFor="n-frase-txt">Escreva o que precisa fazer, com dia e hora se tiver</label>
      <input id="n-frase-txt" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="dentista ter 16h, ligar pro pai" autoComplete="off" enterKeyHint="send" />
      <button type="submit" className="n-b n-q" aria-label="Anotar" disabled={!texto.trim()}><IconArrowUp size={20} stroke={2} aria-hidden="true" /></button>
    </form>
  );
}
