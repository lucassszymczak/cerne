// Loja: saldo, prêmio da temporada, cupons do baú, recompensas com resgate
// (desfazer em até 24 h), histórico e edição dos itens.
import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import { useConfirmar } from "../ui/Confirmar";
import type { ItemLoja, Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { desfazerResgate, resgatar, salvarItemLoja } from "../app/acoes";
import { Moeda } from "../ui/Icones";
import { NumeroQueSobe } from "../ui/ouro";
import { Cupom } from "../ui/Cupom";
import {
  FRASES_TRAVA, OURO, cupomDisponivel, diaLocal, podeDesfazer, podeResgatar, precoComCupom, rodadasPremioCompleto, versaoDoPremio,
} from "../jogo";
import { dataCurta, diaMes, numero } from "../ui/textos";

export default function Loja({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const [params, setParams] = useSearchParams();
  const saldo = jogo.ouro.saldo;
  const cupons = jogo.cupons.filter((c) => cupomDisponivel(c, jogo.resgates, jogo.hoje)).sort((a, b) => a.valido_ate.localeCompare(b.valido_ate));
  const [cupomId, setCupomId] = useState<string | null>(() => params.get("cupom"));
  const cupom = cupons.find((c) => c.id === cupomId) ?? null;
  const [confirmar, setConfirmar] = useState<ItemLoja | null>(null);
  const [editando, setEditando] = useState(() => params.get("editar") === "1");
  const itens = jogo.lojaItens.filter((i) => i.ativo).sort((a, b) => a.preco - b.preco || a.nome.localeCompare(b.nome));
  useEffect(() => {
    if (params.get("cupom") || params.get("editar")) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const marco12 = jogo.marcos.find((m) => m.semana === 12);
  const premioCompleto = rodadasPremioCompleto(jogo.rodadasTotal);
  const historico = [...jogo.resgates].sort((a, b) => b.resgatado_em.localeCompare(a.resgatado_em));
  const nomeItem = (id: string) => jogo.lojaItens.find((i) => i.id === id)?.nome ?? "Item";
  const minima = marco12?.recompensa_minima ? marco12.recompensa_minima.charAt(0).toLowerCase() + marco12.recompensa_minima.slice(1) : null;

  return (
    <>
      <section className="cartao" aria-labelledby="t-saldo">
        <div className="cartao-cab">
          <span className="legenda" id="t-saldo">Seu saldo</span>
          <button type="button" className="link" onClick={() => setEditando(true)}>Editar loja</button>
        </div>
        <div className="loja-saldo">
          <span data-saldo-ouro style={{ display: "inline-flex" }}><Moeda tamanho={40} reflexo /></span>
          <span className="dot ouro-num" aria-label={`${saldo} ouro`}><NumeroQueSobe valor={saldo} /></span>
          <span className="apoio">ouro</span>
        </div>
        <span className="legenda">Dia vencido +{OURO.diaVencido} · rodada vencida +{OURO.rodadaVencida} · projeto concluído +{OURO.projetoConcluido} · marcos e baús.</span>
      </section>

      <section className="cartao premio" aria-labelledby="t-premio">
        <span className="legenda ouro-txt" id="t-premio">Prêmio da temporada</span>
        <h2 className="premio-nome">{marco12?.recompensa || "Defina o prêmio em Ajustes"}</h2>
        <div className="barra-ouro" role="img" aria-label={`${jogo.vencidas} de ${premioCompleto} rodadas vencidas`}>
          <div style={{ width: `${Math.min(100, (jogo.vencidas / premioCompleto) * 100)}%` }} />
        </div>
        <span className="apoio">
          Com {premioCompleto} rodadas vencidas, a versão completa.{minima ? ` Com menos, ${minima}.` : ""}{" "}
          {jogo.vencidas} de {premioCompleto} rodadas vencidas · hoje, versão {versaoDoPremio(jogo.vencidas, jogo.rodadasTotal) === "completa" ? "completa" : "mínima"} · não custa ouro · libera em {diaMes(jogo.temporada.fim)}.
        </span>
      </section>

      {cupons.length > 0 && (
        <section className="cartao" aria-labelledby="t-cupons">
          <h2 id="t-cupons">Cupons</h2>
          {cupons.map((c) => (
            <div key={c.id} className="loja-cupom">
              <Cupom largura={120} />
              <div className="loja-cupom-texto">
                <span className="peso-500">Metade do preço de um item</span>
                <span className="legenda">do baú · vale até {dataCurta(c.valido_ate)}</span>
              </div>
              <button type="button" className={`pilula${cupomId === c.id ? " ativa" : ""}`} aria-pressed={cupomId === c.id}
                onClick={() => setCupomId(cupomId === c.id ? null : c.id)}>{cupomId === c.id ? "Cupom em uso" : "Usar cupom"}</button>
            </div>
          ))}
          {cupom && <span className="legenda">Os preços abaixo já estão pela metade, arredondados para cima. O cupom vale para um resgate.</span>}
        </section>
      )}

      <section className="cartao t-recomp" aria-labelledby="t-recomp">
        <h2 id="t-recomp">Recompensas</h2>
        {itens.length === 0 && <span className="apoio">Nenhuma recompensa. Toque em Editar loja para criar.</span>}
        <div className="lista">
          {itens.map((i) => {
            const r = podeResgatar(saldo, i.preco, !!cupom);
            return (
              <div key={i.id} className="linha-loja">
                <div>
                  <span className="peso-500">{i.nome}</span>
                  <span className="ouro-txt">
                    {cupom ? <><s className="riscado">{numero(i.preco)}</s> {numero(precoComCupom(i.preco))} ouro</> : `${numero(i.preco)} ouro`}
                  </span>
                </div>
                {r.pode
                  ? <button type="button" className="botao" disabled={!sync} onClick={() => setConfirmar(i)}>Resgatar</button>
                  : <span className="apoio lado">faltam {numero(r.faltam)} ouro</span>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="cartao t-hist" aria-labelledby="t-hist">
        <h2 id="t-hist">Histórico</h2>
        {historico.length === 0 && <span className="apoio">Seus resgates aparecem aqui.</span>}
        <div className="lista">
          {historico.map((r) => (
            <div key={r.id} className="linha-loja">
              <div>
                <span className={r.desfeito_em ? "riscado" : undefined}>{nomeItem(r.item_id)} · {dataCurta(diaLocal(r.resgatado_em))}</span>
                <span className="legenda">{r.desfeito_em ? "desfeito: o ouro voltou" : r.cupom_id ? "com cupom" : "resgatado"}</span>
              </div>
              <div className="lado-acoes">
                {!r.desfeito_em && <span className="ouro-txt">−{numero(r.preco_pago)} ouro</span>}
                {sync && podeDesfazer(r, jogo.agora) && (
                  <button type="button" className="link" onClick={() => desfazerResgate(sync, r.id, r.cupom_id)}>Desfazer</button>
                )}
              </div>
            </div>
          ))}
        </div>
        {historico.some((r) => podeDesfazer(r, jogo.agora)) && <span className="legenda">Dá para desfazer um resgate por 24 horas. O cupom usado volta junto.</span>}
      </section>

      {confirmar && sync && (
        <Confirmar item={confirmar} preco={cupom ? precoComCupom(confirmar.preco) : confirmar.preco} saldo={saldo} comCupom={!!cupom}
          fechar={() => setConfirmar(null)}
          ok={async () => {
            await resgatar(sync, confirmar.id, cupom ? precoComCupom(confirmar.preco) : confirmar.preco, cupom?.id ?? null);
            setConfirmar(null);
            setCupomId(null);
          }} />
      )}
      {editando && sync && <EditarLoja itens={jogo.lojaItens} resgates={jogo.resgates} fechar={() => setEditando(false)} />}
    </>
  );
}

function useEsc(fechar: () => void) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
}

function Confirmar({ item, preco, saldo, comCupom, fechar, ok }: {
  item: ItemLoja; preco: number; saldo: number; comCupom: boolean; fechar: () => void; ok: () => Promise<void>;
}) {
  const [enviando, setEnviando] = useState(false);
  useEsc(fechar);
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="folha" role="alertdialog" aria-modal="true" aria-labelledby="t-conf" aria-describedby="d-conf">
        <h2 id="t-conf">Resgatar {item.nome} por {numero(preco)} ouro?</h2>
        <span className="apoio" id="d-conf">
          {comCupom ? `Com o cupom, de ${numero(item.preco)} por ${numero(preco)}. ` : ""}Seu saldo fica em {numero(saldo - preco)} ouro. Dá para desfazer por 24 horas.
        </span>
        <div className="botoes">
          <button type="button" className="botao crescer" onClick={fechar}>Cancelar</button>
          <button type="button" className="botao botao-principal crescer" autoFocus disabled={enviando}
            onClick={async () => { setEnviando(true); await ok(); }}>Confirmar</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function EditarLoja({ itens, resgates, fechar }: { itens: ItemLoja[]; resgates: { item_id: string }[]; fechar: () => void }) {
  const { sync } = useSessao();
  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");
  useEsc(fechar);
  if (!sync) return null;
  const adicionar = async (e: FormEvent) => {
    e.preventDefault();
    const p = Number(preco);
    if (!nome.trim() || !(p > 0)) return;
    await salvarItemLoja(sync, { nome, preco: p, ativo: true });
    setNome("");
    setPreco("");
  };
  const lista = [...itens].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.preco - b.preco);
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="folha folha-alta" role="dialog" aria-modal="true" aria-labelledby="t-edit">
        <div className="folha-cab">
          <h2 id="t-edit">Editar loja</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <div className="lista">
          {lista.map((i) => <LinhaEditar key={i.id} item={i} resgatado={resgates.some((r) => r.item_id === i.id)} />)}
        </div>
        <form className="linha-nova" onSubmit={adicionar}>
          <div className="crescer"><label className="rotulo" htmlFor="ln-nome">Nova recompensa</label>
            <input id="ln-nome" className="campo" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Cinema com a família" /></div>
          <div><label className="rotulo" htmlFor="ln-preco">Ouro</label>
            <input id="ln-preco" className="campo campo-preco" inputMode="numeric" value={preco} onChange={(e) => setPreco(e.target.value.replace(/\D/g, ""))} /></div>
          <button type="submit" className="redondo" aria-label="Adicionar recompensa" disabled={!nome.trim() || !Number(preco)}><IconPlus size={20} stroke={2} /></button>
        </form>
        <span className="legenda">"Tirar da loja" esconde o item. Os resgates continuam no histórico.</span>
      </div>
    </div>,
    document.body,
  );
}

function LinhaEditar({ item, resgatado }: { item: ItemLoja; resgatado: boolean }) {
  const { sync } = useSessao();
  const confirmar = useConfirmar();
  const [nome, setNome] = useState(item.nome);
  const [preco, setPreco] = useState(String(item.preco));
  const mudou = nome.trim() !== item.nome || Number(preco) !== item.preco;
  if (!sync) return null;
  return (
    <div className="linha-editar">
      <label className="so-leitor" htmlFor={`n-${item.id}`}>Nome</label>
      <input id={`n-${item.id}`} className="campo crescer" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} />
      <label className="so-leitor" htmlFor={`p-${item.id}`}>Preço em ouro de {item.nome}</label>
      <input id={`p-${item.id}`} className="campo campo-preco" inputMode="numeric" value={preco} onChange={(e) => setPreco(e.target.value.replace(/\D/g, ""))} />
      {mudou
        ? <button type="button" className="pilula ativa" disabled={!nome.trim() || !Number(preco)} onClick={() => salvarItemLoja(sync, { id: item.id, nome, preco: Number(preco), ativo: item.ativo })}>Salvar</button>
        : <button type="button" className="pilula" onClick={() => salvarItemLoja(sync, { ...item, ativo: !item.ativo })}>{item.ativo ? "Tirar da loja" : "Voltar"}</button>}
      {/* só se apaga o que nunca foi resgatado */}
      {!mudou && !resgatado && (
        <button type="button" className="redondo pequeno" aria-label={`Apagar ${item.nome}`} onClick={async () => {
          if (!(await confirmar({ titulo: `Apagar ${item.nome}?`, texto: "Ninguém resgatou este item ainda, então nada no ouro muda.", acao: "Apagar" }))) return;
          await sync.apagar("loja_itens", item.id);
        }}><IconTrash size={18} stroke={1.8} /></button>
      )}
      {resgatado && <span className="trava-frase linha-inteira">{FRASES_TRAVA.itemResgatado}</span>}
    </div>
  );
}
