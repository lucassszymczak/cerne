// Cartão "Escrever" no Hoje do Novo Cerne: as palavras de hoje, uma tira de papel com o fim da última
// frase (na letra escolhida) e o atalho para a página. Não entra na conta do anel do dia.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { Jogo } from "../../app/dados";
import { contarPalavras, META_PADRAO } from "../../ui/maquina";
import { BotaoInfo } from "../info/BotaoInfo";
import { Numero } from "../objetos/Objetos";
import { COR_PAPEL, corDaTinta, FAMILIA, opcoesDe } from "./opcoes";
import { carregarLetra } from "./papel";

/** O fim da última frase, cortado numa palavra: "…a primeira frase veio inteira." */
export function fimDaUltimaFrase(texto: string, max = 30) {
  const t = texto.trim().split("\n").map((l) => l.trim()).filter(Boolean).pop() ?? "";
  if (t.length <= max) return t;
  const corte = t.slice(-max);
  const i = corte.indexOf(" ");
  return `…${i >= 0 && i < corte.length - 1 ? corte.slice(i + 1) : corte}`;
}

export function CartaoEscrever({ jogo }: { jogo: Jogo }) {
  const pagina = jogo.paginas.find((p) => p.data === jogo.hoje);
  const texto = pagina?.texto ?? "";
  const palavras = contarPalavras(texto);
  const meta = jogo.preferencias.meta_palavras ?? META_PADRAO;
  const o = opcoesDe(jogo.preferencias.escrever_efeitos);
  const fim = fimDaUltimaFrase(texto);
  useEffect(() => { if (fim) void carregarLetra(o.letra); }, [o.letra, fim]);
  return (
    <section className="n-v n-escr" aria-labelledby="n-t-escr">
      <div className="n-tl"><h2 id="n-t-escr" className="n-carta-t"><Link to="/escrever">Escrever</Link></h2><BotaoInfo jogo={jogo} tema="escrever" nome="Escrever" /></div>
      <Numero valor={palavras} comp={`de ${meta} palavras`} />
      {fim && (
        <p className="n-escr-tira" style={{ background: COR_PAPEL[o.papel], color: corDaTinta(o), fontFamily: `${FAMILIA[o.letra]},"Courier New",monospace` }}>
          <span>{fim}</span>
        </p>
      )}
      <Link to="/escrever" className="n-b" aria-label={palavras ? "Continuar a página" : "Escrever a página"}>
        <span className="n-longo">{palavras ? "Continuar a página" : "Escrever a página"}</span><span className="n-curto">{palavras ? "Continuar" : "Escrever"}</span>
      </Link>
    </section>
  );
}
