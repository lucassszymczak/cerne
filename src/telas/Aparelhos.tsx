// Ajustes › Aparelhos: o estado da sincronização, "Conectar outro aparelho" (código de 8 algarismos,
// 5 minutos, uma vez) e "Desconectar os outros". Vale para o Antigo e o Novo Cerne.
import { useEffect, useState } from "react";
import { IconCheck, IconCloudUpload, IconDevices, IconRefresh } from "@tabler/icons-react";
import { desconectarOutros, ErroParear, gerarCodigo, useEstadoSync, useSessao, type MotivoParear } from "../app/sessao";
import { textoSync } from "../ui/IndicadorSync";
import { useConfirmar } from "../ui/Confirmar";
import type { EstadoSync } from "../dados/sync";
import "./aparelhos.css";

/** "48217396" → "4821 7396" */
export const codigoComEspaco = (c: string) => `${c.slice(0, 4)} ${c.slice(4)}`;

/** Título e linha do estado, com os textos de textoSync. */
export function estadoDosAparelhos(e: EstadoSync, agora = Date.now()) {
  if (e.pendentes > 0)
    return { titulo: `${e.pendentes} ${e.pendentes === 1 ? "alteração aguardando" : "alterações aguardando"}`, linha: textoSync(e, agora), aguardando: true, buscando: false };
  if (e.online && (e.enviando || !e.ultimaSync))
    return { titulo: "Sincronizando", linha: "Buscando o que mudou nos outros aparelhos.", aguardando: false, buscando: true };
  return { titulo: "Tudo em dia", linha: textoSync(e, agora), aguardando: false, buscando: false };
}

export const FRASE_GERAR: Record<MotivoParear, string> = {
  "sem-internet": "Precisa de internet para gerar o código.",
  limite: "Muitos códigos nesta hora. Tente de novo mais tarde.",
  sessao: "Entre de novo neste aparelho para gerar o código.",
  codigo: "Não deu para gerar o código. Tente de novo.",
  servidor: "Não deu para gerar o código. Tente de novo.",
};

export const FRASE_DESCONECTAR = "Os outros saem da conta. Este continua.";
export const FRASE_UMA_HORA = "O outro aparelho pode levar até 1 hora para sair.";

/** Relógio de 1 em 1 segundo, só enquanto há código na tela. */
function useAgora(ligado: boolean) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    if (!ligado) return;
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ligado]);
  return agora;
}

export function Aparelhos() {
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  const confirmar = useConfirmar();
  const [codigo, setCodigo] = useState<{ codigo: string; expiraEm: Date; desde: number } | null>(null);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const agora = useAgora(!!codigo);

  const total = codigo ? codigo.expiraEm.getTime() - codigo.desde : 1;
  const resta = codigo ? Math.max(0, codigo.expiraEm.getTime() - agora) : 0;
  const venceu = !!codigo && resta <= 0;
  useEffect(() => {
    if (venceu) { setCodigo(null); setAviso("O código venceu. Gere outro quando precisar."); }
  }, [venceu]);

  async function gerar() {
    setErro(null); setAviso(null); setGerando(true);
    try {
      const r = await gerarCodigo();
      setCodigo({ ...r, desde: Date.now() });
    } catch (e) {
      setCodigo(null);
      setErro(FRASE_GERAR[e instanceof ErroParear ? e.motivo : "servidor"]);
    } finally {
      setGerando(false);
    }
  }

  async function desconectar() {
    const ok = await confirmar({ titulo: "Desconectar os outros?", texto: `${FRASE_DESCONECTAR} ${FRASE_UMA_HORA}`, acao: "Desconectar os outros" });
    if (!ok) return;
    setErro(null);
    try {
      await desconectarOutros();
      setAviso(`Pronto. ${FRASE_UMA_HORA}`);
    } catch (e) {
      setErro(e instanceof ErroParear && e.motivo === "sem-internet" ? "Precisa de internet para desconectar os outros." : "Não deu para desconectar agora. Tente de novo.");
    }
  }

  const est = estado ? estadoDosAparelhos(estado) : null;
  const min = Math.floor(resta / 60_000), seg = Math.floor((resta % 60_000) / 1000);

  return (
    <div className="aparelhos">
      {est && (
        <section className="cartao aparelhos-estado" aria-labelledby="ap-estado">
          <span className={`aparelhos-icone${est.aguardando || est.buscando ? "" : " ok"}`} aria-hidden="true">
            {est.aguardando ? <IconCloudUpload size={22} stroke={1.8} /> : est.buscando ? <IconRefresh size={22} stroke={1.8} /> : <IconCheck size={22} stroke={2} />}
          </span>
          <div className="aparelhos-meio">
            <h3 id="ap-estado">{est.titulo}</h3>
            <p className="apoio" role="status" aria-live="polite">{est.linha}</p>
          </div>
          {est.aguardando && (
            <button type="button" className="botao" disabled={!estado?.online || estado.enviando} onClick={() => void sync?.sincronizar({ conferirApagados: true })}>
              Sincronizar agora
            </button>
          )}
        </section>
      )}

      <section className="cartao aparelhos-conectar" aria-labelledby="ap-conectar">
        <h3 id="ap-conectar"><IconDevices size={20} stroke={1.8} aria-hidden="true" /> Conectar outro aparelho</h3>
        {codigo ? (
          <>
            <p className="apoio">No outro aparelho, abra o Cerne e digite:</p>
            <p className="aparelhos-codigo" aria-label={`Código: ${codigoComEspaco(codigo.codigo)}`}>
              {codigo.codigo.split("").map((d, i) => <span key={i} className={i === 4 ? "meio" : undefined} aria-hidden="true">{d}</span>)}
            </p>
            <div className="aparelhos-tempo" role="progressbar" aria-label="Tempo do código" aria-valuemin={0} aria-valuemax={300}
              aria-valuenow={Math.round(resta / 1000)} aria-valuetext={`${min} min e ${seg} s`}>
              <span style={{ width: `${Math.min(100, (resta / total) * 100)}%` }} />
            </div>
            <p className="legenda">Vale por 5 min e serve uma vez só. Faltam {min}:{String(seg).padStart(2, "0")}.</p>
            <button type="button" className="botao" disabled={gerando} onClick={() => void gerar()}>Gerar outro código</button>
          </>
        ) : (
          <>
            <p className="apoio">O aparelho novo entra na sua conta com um código daqui. Sem e-mail.</p>
            <button type="button" className="botao botao-principal" disabled={gerando} onClick={() => void gerar()}>
              {gerando ? "Gerando…" : "Conectar outro aparelho"}
            </button>
          </>
        )}
        {erro && <p role="alert" className="apoio aparelhos-erro">{erro}</p>}
        {aviso && <p role="status" className="apoio">{aviso}</p>}
      </section>

      <section className="cartao aparelhos-sair" aria-labelledby="ap-sair">
        <h3 id="ap-sair">Desconectar os outros</h3>
        <p className="apoio">{FRASE_DESCONECTAR} {FRASE_UMA_HORA}</p>
        <button type="button" className="botao" onClick={() => void desconectar()}>Desconectar os outros</button>
      </section>
    </div>
  );
}
