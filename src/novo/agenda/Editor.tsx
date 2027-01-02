// Editor do compromisso (tela 06): os quatro caminhos abrem aqui.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { IconX } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import { arquivarMissao, concluirMissao, novoId } from "../../app/acoes";
import { estadoDoAparelho } from "../../app/avisos";
import {
  AREAS, DURACOES_COMPROMISSO, DURACAO_NOVO, avisoDeConflito, duracaoDe, emHora, emMin, erroDoCompromisso, fraseDoAviso,
  mudarComeco, mudarDuracao, mudarFim, rotuloDuracao, travaDaMissao, type Area, type Dia, type FormCompromisso,
} from "../../jogo";
import { NOME_AREA } from "../../ui/textos";
import type { Jogo } from "../../app/dados";
import { corDaArea } from "../areas";
import { itensDoDia, type MissaoAg } from "./itens";
import { CampoAnotacao } from "./Anotacao";

export interface AbrirEditor { missao?: MissaoAg; dia?: Dia; hora?: string }
const AVISOS: { v: number | null; nome: string }[] = [{ v: 0, nome: "Na hora" }, { v: 10, nome: "10 min" }, { v: 30, nome: "30 min" }, { v: 60, nome: "1 h" }, { v: null, nome: "Não avisar" }];

export function EditorCompromisso({ jogo, abrir, fechar, avisar }: {
  jogo: Jogo; abrir: AbrirEditor; fechar: () => void; avisar: (t: string, acao?: { nome: string; fazer: () => void }) => void;
}) {
  const { sync } = useSessao();
  const m = abrir.missao;
  const editando = !!m?.hora; // missão sem hora: "Definir horário" é um compromisso novo para ela
  const padrao = (jogo.preferencias as { antecedencia_padrao_min?: number }).antecedencia_padrao_min ?? 10;
  const [f, setF] = useState<FormCompromisso>(() => {
    const comeco = (m?.hora ?? abrir.hora ?? "").slice(0, 5);
    const duracao = editando ? duracaoDe(m!) : DURACAO_NOVO;
    return { titulo: m?.titulo ?? "", dia: m?.data_planejada ?? abrir.dia ?? jogo.hoje, comeco, fim: comeco ? emHora(emMin(comeco) + duracao) : "", duracao };
  });
  const [area, setArea] = useState<Area | null>(m?.area ?? null);
  // a mesma coluna da tela de Missões: o que se escreve aqui aparece lá, e o contrário também
  const [notas, setNotas] = useState(m?.notas ?? "");
  const [antes, setAntes] = useState<number | null>(editando ? (m!.antecedencia_min ?? null) : padrao);
  const [erro, setErro] = useState<string | null>(null);
  const [avisosAqui, setAvisosAqui] = useState<boolean | null>(null);
  useEffect(() => { void estadoDoAparelho().then((e) => setAvisosAqui(e === "ligado"), () => setAvisosAqui(false)); }, []);
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);

  // compromisso feito antes do prazo de correção (hoje e ontem) fica só para ver
  const soVer = !!m && travaDaMissao(m, jogo.hoje, jogo.baus).travada;
  const conflito = useMemo(() => {
    if (!f.dia || !f.comeco || !f.fim || emMin(f.fim) <= emMin(f.comeco)) return null;
    return avisoDeConflito(itensDoDia(jogo, f.dia).filter((e) => e.tipo === "missao"), emMin(f.comeco), emMin(f.fim), m?.id);
  }, [jogo, f, m?.id]);
  const frase = fraseDoAviso(f.comeco, antes);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const anot = notas.trim() ? notas.trim() : null; // vazio grava nulo
    if (soVer) {
      // feito e fora do prazo de correção: só as anotações mudam (a mesma regra da tela de Missões)
      if (sync && m && anot !== (m.notas?.trim() || null)) { void sync.gravar("missoes", { id: m.id, notas: anot }); avisar("Anotações salvas."); }
      fechar();
      return;
    }
    const er = erroDoCompromisso(f);
    setErro(er);
    if (er || !sync) return;
    const dados = { titulo: f.titulo.trim(), data_planejada: f.dia, hora: f.comeco, duracao_min: f.duracao, area, antecedencia_min: antes, notas: anot };
    if (m) void sync.gravar("missoes", { id: m.id, ...dados, ...(m.status === "entrada" ? { status: "aberta" } : {}) });
    else void sync.gravar("missoes", { id: novoId(), ...dados, status: "aberta", origem: "manual" });
    avisar(editando ? "Compromisso salvo." : "Compromisso marcado.");
    fechar();
  };
  const feito = () => { if (sync && m) void concluirMissao(sync, m.id, m.status !== "feita"); fechar(); };
  const tirarHorario = () => {
    if (!sync || !m) return;
    const antesDe = { hora: m.hora, duracao_min: m.duracao_min ?? null, antecedencia_min: m.antecedencia_min ?? null };
    void sync.gravar("missoes", { id: m.id, hora: null, antecedencia_min: null });
    avisar("Horário tirado. A missão foi para Sem horário.", { nome: "Desfazer", fazer: () => void sync.gravar("missoes", { id: m.id, ...antesDe }) });
    fechar();
  };
  const excluir = () => {
    if (!sync || !m) return;
    const antesDe = { status: m.status, posicao_top3: m.posicao_top3 ?? null };
    void arquivarMissao(sync, m.id);
    avisar("Compromisso excluído.", { nome: "Desfazer", fazer: () => void sync.gravar("missoes", { id: m.id, ...antesDe }) });
    fechar();
  };

  return (
    <div className="n-veu novo" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="n-folha n-editor" role="dialog" aria-modal="true" aria-labelledby="n-t-editor" onSubmit={salvar} noValidate>
        <div className="n-cab">
          <h2 id="n-t-editor" ref={titulo} tabIndex={-1}>{soVer ? "Compromisso feito" : editando ? "Editar compromisso" : m ? "Definir horário" : "Novo compromisso"}</h2>
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button>
        </div>
        <fieldset disabled={soVer} className="n-campos">
          <label className="n-campo">O que é<input name="titulo" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} maxLength={140} autoComplete="off" /></label>
          <label className="n-campo">Dia<input type="date" name="dia" value={f.dia} onChange={(e) => setF({ ...f, dia: e.target.value as Dia })} /></label>
          <div className="n-campo">
            <span id="n-t-area">Área</span>
            <div className="n-chips" role="radiogroup" aria-labelledby="n-t-area">
              <button type="button" role="radio" aria-checked={area == null} onClick={() => setArea(null)}><i style={{ background: corDaArea(null) }} />Escolher depois</button>
              {AREAS.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={area === a} onClick={() => setArea(a)}><i style={{ background: corDaArea(a) }} />{NOME_AREA[a]}</button>
              ))}
            </div>
          </div>
          <div className="n-duas">
            <label className="n-campo">Começa<input type="time" step={300} name="comeco" value={f.comeco} onChange={(e) => setF(mudarComeco(f, e.target.value))} /></label>
            <label className="n-campo">Termina<input type="time" step={300} name="fim" value={f.fim} onChange={(e) => setF(mudarFim(f, e.target.value))} /></label>
          </div>
        </fieldset>
        <CampoAnotacao valor={notas} mudar={setNotas} />
        <fieldset disabled={soVer} className="n-campos">
          <div className="n-campo">
            <span id="n-t-dur">Duração</span>
            <div className="n-chips" role="radiogroup" aria-labelledby="n-t-dur">
              {DURACOES_COMPROMISSO.map((d) => (
                <button key={d} type="button" role="radio" aria-checked={f.duracao === d} onClick={() => setF(mudarDuracao(f, d))}>{rotuloDuracao(d)}</button>
              ))}
              {!DURACOES_COMPROMISSO.includes(f.duracao as never) && <span className="n-chip-fixo">{rotuloDuracao(f.duracao)}</span>}
            </div>
          </div>
          <div className="n-campo">
            <span id="n-t-avisar">Avisar no celular</span>
            <div className="n-chips" role="radiogroup" aria-labelledby="n-t-avisar">
              {AVISOS.map((a) => (
                <button key={a.nome} type="button" role="radio" aria-checked={antes === a.v} onClick={() => setAntes(a.v)}>{a.nome}</button>
              ))}
            </div>
            {frase && <span className="n-sub n-esq">{frase}</span>}
            {antes != null && avisosAqui === false && (
              <span className="n-sub n-esq" role="status">Os avisos estão desligados neste aparelho. <Link to="/ajustes/avisos" className="n-link-in" onClick={fechar}>Ligar</Link></span>
            )}
          </div>
        </fieldset>
        {conflito && !soVer && <p className="n-sub n-esq" role="status">{conflito}</p>}
        {m && editando && !soVer && (
          <div className="n-acoes-sec">
            <button type="button" className="n-b" onClick={feito}>{m.status === "feita" ? "Desmarcar feito" : "Marcar como feito"}</button>
            <button type="button" className="n-b" onClick={tirarHorario}>Tirar o horário</button>
            <button type="button" className="n-b" onClick={excluir}>Excluir</button>
          </div>
        )}
        {(
          <div className="n-salvar">
            {erro && <span className="n-erro" role="alert">{erro}</span>}
            <button type="submit" className="n-b n-principal">Salvar</button>
          </div>
        )}
      </form>
    </div>
  );
}
