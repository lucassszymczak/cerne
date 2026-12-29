// Janela 1 · J1e: Ajustes › Agenda no iPhone (design/janela1/06).
// Fora de Ajustes desde o Novo Cerne, Etapa 2 (decisão do Lucas, 29/12/2026): sem uso, como a função
// `agenda` e a tabela tokens_agenda. A limpeza fica para quando ele escolher a versão final.
import { useEffect, useState } from "react";
import { IconCalendar, IconLink, IconRefresh } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { linkLocal, linkWebcal, listarTokensAgenda, trocarLinkAgenda, type TokenAgenda } from "../app/agendaIphone";
import { eventosDaAgenda, partesLocais } from "../jogo";
import { useConfirmar } from "../ui/Confirmar";
import { dataCurta } from "../ui/textos";

const ddmm = (iso: string) => { const d = partesLocais(new Date(iso)).dia; return `${d.slice(8, 10)}/${d.slice(5, 7)}`; };
const comPrazo = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, nao) => setTimeout(() => nao(new Error("demorou")), 8000))]);

/** Resumo na lista de Ajustes. */
export function useResumoAgenda() {
  const [resumo, setResumo] = useState("seus horários no Calendário");
  useEffect(() => {
    let vivo = true;
    comPrazo(listarTokensAgenda()).then((t) => vivo && setResumo(t.some((x) => !x.revogado_em) ? "link ativo" : "sem link"), () => undefined);
    return () => { vivo = false; };
  }, []);
  return resumo;
}

/** Como fica hoje no Calendário: os mesmos eventos que a assinatura manda. */
function PreviaDeHoje({ jogo }: { jogo: Jogo }) {
  const blocos = (jogo.tabelas.blocos_foco ?? []) as never[];
  const hoje = eventosDaAgenda(jogo.missoes as never, blocos, jogo.agora).filter((e) => partesLocais(e.inicio).dia === jogo.hoje);
  return (
    <div className="ag-previa" aria-label="Como aparece hoje no Calendário">
      {hoje.length === 0 && <span className="apoio">Nada com hora hoje. Blocos de foco e missões com hora aparecem aqui.</span>}
      {hoje.map((e) => {
        const min = Math.round((e.fim.getTime() - e.inicio.getTime()) / 60000);
        const bloco = e.uid.startsWith("bloco-");
        return (
          <div key={e.uid} className="ag-evento">
            <span className="ag-horas"><b>{partesLocais(e.inicio).hora}</b><span>{partesLocais(e.fim).hora}</span></span>
            <span className="ag-barra" aria-hidden="true" />
            <span className="ag-txt"><b>{e.titulo}</b><span className="apoio">{bloco ? `bloco de ${min} min` : "missão com hora"}</span></span>
          </div>
        );
      })}
    </div>
  );
}

export default function AjustesAgenda({ jogo }: { jogo: Jogo }) {
  const confirmar = useConfirmar();
  const [tokens, setTokens] = useState<TokenAgenda[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const carregar = () => comPrazo(listarTokensAgenda()).then((t) => { setTokens(t); setErro(null); }, () => setErro("Sem internet: o link se configura online."));
  useEffect(() => { void carregar(); }, []);
  const ativo = tokens?.find((t) => !t.revogado_em);
  const aqui = link ?? linkLocal(ativo?.id);
  const novo = async () => {
    try {
      const l = await trocarLinkAgenda(tokens ?? []);
      setLink(l); setCopiado(false);
      await carregar();
      return l;
    } catch {
      setErro("Não deu para criar o link agora. Confira a internet e tente de novo.");
      return null;
    }
  };
  const trocar = async () => {
    const ok = await confirmar({ titulo: "Trocar o link?", texto: "O link antigo para de funcionar na hora. Depois, assine o novo no iPhone.", acao: "Trocar link" });
    return ok ? novo() : null;
  };
  const adicionar = async () => {
    const l = aqui ?? (ativo ? await trocar() : await novo());
    if (l) window.location.href = linkWebcal(l);
  };
  const copiar = async () => {
    if (!aqui) return;
    try { await navigator.clipboard.writeText(aqui); setCopiado(true); } catch { setCopiado(false); }
  };
  return (
    <>
      <section className="cartao" aria-labelledby="t-cal">
        <div className="cartao-cab">
          <h2 id="t-cal" className="ag-titulo"><IconCalendar size={24} stroke={1.8} aria-hidden="true" />Calendário Cerne</h2>
          <span className="pilula estatica">{dataCurta(jogo.hoje)}</span>
        </div>
        <PreviaDeHoje jogo={jogo} />
        <span className="apoio">Assim aparece no app Calendário, ao lado das suas outras agendas.</span>
        <button type="button" className="botao botao-principal" disabled={tokens === null && !!erro} onClick={adicionar}>Adicionar ao Calendário do iPhone</button>
        <div className="botoes ag-botoes">
          <button type="button" className="botao" disabled={!aqui} onClick={copiar}><IconLink size={18} stroke={1.8} aria-hidden="true" />{copiado ? "Copiado" : "Copiar link"}</button>
          <button type="button" className="botao" disabled={!ativo} onClick={() => void trocar()}><IconRefresh size={18} stroke={1.8} aria-hidden="true" />Trocar link</button>
        </div>
        <span className="apoio ag-estado" role="status">
          {erro ?? (tokens === null ? "Conferindo…" : ativo
            ? <><span className="ag-ponto" aria-hidden="true" />Link ativo · criado em {ddmm(ativo.criado_em)}{!aqui && ". Para ver o link, troque por um novo."}</>
            : "Nenhum link ainda. O botão acima cria um.")}
        </span>
        {link && <span className="legenda">Guarde este link só para você: quem tiver o link vê os títulos.</span>}
      </section>
      <section className="cartao" aria-labelledby="t-ag-o-que">
        <h2 id="t-ag-o-que">O que aparece</h2>
        <ul className="ag-lista">
          <li>Blocos de foco, com a missão ou a área.</li>
          <li>Missões com hora, com o título (30 minutos no calendário).</li>
          <li>Dos últimos 30 dias aos próximos 60.</li>
        </ul>
        <span className="apoio">O calendário é só para ver: mudar algo lá não muda o Cerne.</span>
      </section>
      <section className="cartao" aria-labelledby="t-ag-se">
        <h2 id="t-ag-se">Se o botão não abrir</h2>
        <ol className="passo-a-passo">
          <li>Toque em Copiar link.</li>
          <li>No app Calendário, toque em Calendários.</li>
          <li>Toque em Adicionar Calendário e depois em Adicionar Calendário de Assinatura.</li>
          <li>Cole o link e toque em Buscar.</li>
        </ol>
        <span className="apoio">Os nomes podem mudar um pouco conforme a versão do iPhone.</span>
      </section>
      <section className="cartao" aria-label="Quem vê">
        <span>Quem tiver o link vê esses títulos e nada mais do Cerne. Trocar o link desliga o antigo na hora.</span>
        <span className="apoio">O iPhone atualiza sozinho. Uma mudança pode levar até 1 hora para aparecer.</span>
      </section>
    </>
  );
}
