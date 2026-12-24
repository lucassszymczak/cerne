// Ajustes › Avisos (Janela 1, design/janela1/02-ajustes-avisos): permissão deste aparelho,
// antecedência padrão, avisos fixos, como chega e os aparelhos que recebem.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconChevronRight, IconClock } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import {
  endpointDesteAparelho, estadoDoAparelho, permitirAvisos, prepararAvisos, removerAparelho, testarAvisos,
  type EstadoAvisos, type ResultadoTeste,
} from "../app/avisos";
import { ANTECEDENCIAS, horariosDoFixo, prefsAvisos, TEXTO_FIXO, type TipoFixo } from "../jogo";
import { IconeBrilho } from "../ui/Icones";
import { Marca } from "../ui/Marca";
import { NOME_AREA } from "../ui/textos";
import "./avisos.css";

export type Inscricao = { id: string; endpoint: string; aparelho: string; criado_em?: string; ultimo_envio_em?: string | null };

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const rotuloAntecedencia = (m: number) => (m === 0 ? "Na hora" : m === 60 ? "1 hora" : `${m} min`);

export const FRASE_PERMISSAO = "Para avisar na hora certa, o Cerne precisa da sua permissão. Ele só manda o que estiver ligado nesta tela.";
export const FRASE_INSTALAR = "Instale pelo Safari: Compartilhar › Adicionar à Tela de Início.";
export const FRASE_NEGADO = "Os avisos estão bloqueados nos Ajustes do iPhone, em Notificações › Cerne.";

/** "hoje, 07:00", "ontem, 19:00" ou "20/01, 07:00", pelo relógio de São Paulo. */
function quando(iso: string, hoje: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const dia = `${p.year}-${p.month}-${p.day}`;
  const ontem = new Date(Date.parse(hoje + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
  return `${dia === hoje ? "hoje" : dia === ontem ? "ontem" : ddmm(dia)}, ${p.hour}:${p.minute}`;
}

/**
 * O estado deste aparelho e o pedido de permissão. O pedido só sai no toque: o que
 * o toque precisa (service worker e chave) é preparado antes.
 */
export function usePermissaoAvisos() {
  const { sync } = useSessao();
  const [estado, setEstado] = useState<EstadoAvisos | null>(null);
  const [pronto, setPronto] = useState<Awaited<ReturnType<typeof prepararAvisos>>>(null);
  useEffect(() => {
    let vivo = true;
    void estadoDoAparelho().then((e) => vivo && setEstado(e), () => vivo && setEstado("sem-suporte"));
    void prepararAvisos().then((p) => vivo && setPronto(p));
    return () => { vivo = false; };
  }, []);
  const permitir = async () => {
    if (!sync || !pronto) return estado ?? "pedir";
    const novo = await permitirAvisos(sync, pronto);
    setEstado(novo);
    return novo;
  };
  return { estado, podePedir: !!pronto, permitir };
}

/** O cartão do topo: pedir, instalar, bloqueado ou ligado (com "Testar"). */
function CartaoPermissao({ jogo }: { jogo: Jogo }) {
  const { estado, podePedir, permitir } = usePermissaoAvisos();
  const [teste, setTeste] = useState<ResultadoTeste | "enviando" | null>(null);
  const inscricoes = jogo.tabelas.push_inscricoes as unknown as Inscricao[];
  const esta = inscricoes.find((i) => i.endpoint === endpointDesteAparelho());
  const nome = esta?.aparelho ?? (/iPhone/.test(navigator.userAgent) ? "iPhone" : "aparelho");
  if (estado === "ligado") {
    const desde = esta?.criado_em ? `desde ${ddmm(esta.criado_em)}` : null;
    const ultimo = esta?.ultimo_envio_em ? `último aviso ${quando(esta.ultimo_envio_em, jogo.hoje)}` : null;
    return (
      <section className="cartao" aria-labelledby="t-av-ligado">
        <div className="cartao-cab">
          <div style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
            <h2 id="t-av-ligado" className="av-titulo-linha">Avisos ligados neste {nome === "iPhone" ? "iPhone" : "aparelho"}</h2>
            {(desde || ultimo) && <span className="apoio">{[desde, ultimo].filter(Boolean).join(" · ")}</span>}
          </div>
          <button type="button" className="botao" disabled={teste === "enviando"} onClick={async () => { setTeste("enviando"); setTeste(await testarAvisos()); }}>Testar</button>
        </div>
        {teste && teste !== "enviando" && (
          <span className="apoio" role="status">
            {teste === "enviado" ? "Enviado. Chega em até 1 minuto."
              : teste === "limite" ? "Já foram 5 testes nesta hora. Tente mais tarde."
              : teste === "sem-aparelho" ? "Este aparelho ainda está sincronizando. Tente de novo em alguns segundos."
              : "Não deu para enviar agora. Confira a internet e tente de novo."}
          </span>
        )}
      </section>
    );
  }
  return (
    <section className="cartao" aria-labelledby="t-av-perm">
      <div className="cartao-cab"><div><IconeBrilho nome="sino" tamanho={30} /><h2 id="t-av-perm">Avisos neste {nome === "iPhone" ? "iPhone" : "aparelho"}</h2></div></div>
      <span className="av-texto">{FRASE_PERMISSAO}</span>
      {estado === "instalar" ? (
        <span className="apoio" role="status">{FRASE_INSTALAR}</span>
      ) : estado === "negado" ? (
        <span className="apoio" role="status">{FRASE_NEGADO}</span>
      ) : estado === "sem-suporte" ? (
        <span className="apoio" role="status">Este navegador não recebe avisos. No iPhone, use o Cerne instalado na Tela de Início.</span>
      ) : (
        <button type="button" className="botao botao-principal" disabled={estado === null || !podePedir} onClick={() => void permitir()}>Permitir avisos</button>
      )}
      <span className="legenda">Funciona com o Cerne instalado na Tela de Início, no iOS 16.4 ou mais novo. Ainda não instalou? No Safari: Compartilhar › Adicionar à Tela de Início.</span>
    </section>
  );
}

const DESCRICAO: Record<TipoFixo, string> = {
  abertura: "montar o Top 3 do dia",
  fechamento: "humor, energia e três linhas",
  rodada: "sexta, quando o ritual abre",
  mes: "no penúltimo dia do mês",
};

export default function AjustesAvisos({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const p = jogo.preferencias as Record<string, unknown>;
  const fixos = prefsAvisos(p.avisos);
  const antecedencia = (p.antecedencia_padrao_min as number | undefined) ?? 10;
  const gravar = (d: Record<string, unknown>) => sync && void sync.gravar("preferencias", { id: sync.userId, ...d });
  const mudarFixo = (t: TipoFixo, d: Partial<{ ligado: boolean; hora: string }>) => gravar({ avisos: { ...fixos, [t]: { ...fixos[t], ...d } } });
  const inscricoes = jogo.tabelas.push_inscricoes as unknown as Inscricao[];
  const esteEndpoint = endpointDesteAparelho();
  // "Como chega": a próxima missão com aviso, se houver; senão, só o formato
  const proxima = jogo.missoes
    .filter((m) => (m as { lembrar_em?: string | null }).lembrar_em && m.status !== "feita" && m.status !== "arquivada")
    .sort((a, b) => String((a as { lembrar_em?: string }).lembrar_em).localeCompare(String((b as { lembrar_em?: string }).lembrar_em)))
    .find((m) => Date.parse(String((m as { lembrar_em?: string }).lembrar_em)) >= jogo.agora.getTime());
  const exemplo = proxima
    ? { titulo: proxima.titulo, corpo: [(proxima as { hora?: string | null }).hora ? `às ${(proxima as { hora?: string }).hora!.slice(0, 5)}` : null, proxima.area ? NOME_AREA[proxima.area] : null].filter(Boolean).join(" · ") }
    : { titulo: "O nome da missão", corpo: "a hora · a área" };
  const nomeFixo = (t: TipoFixo) => (t === "rodada" && !ligado ? "Revisão da semana" : TEXTO_FIXO[t].titulo);

  return (
    <>
      <CartaoPermissao jogo={jogo} />

      <section className="cartao" aria-labelledby="t-av-antes">
        <h2 id="t-av-antes">Missões e bilhetes</h2>
        <span className="apoio" id="d-av-antes">Quanto tempo antes avisar, quando eles têm hora.</span>
        <div className="chips-quebra" role="radiogroup" aria-labelledby="t-av-antes" aria-describedby="d-av-antes">
          {ANTECEDENCIAS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={antecedencia === m} className={`pilula${antecedencia === m ? " ativa" : ""}`}
              onClick={() => gravar({ antecedencia_padrao_min: m })}>{rotuloAntecedencia(m)}</button>
          ))}
        </div>
        <span className="legenda">Vale para os novos. Cada missão ou bilhete pode mudar o seu.</span>
      </section>

      <section className="cartao" aria-labelledby="t-av-fixos">
        <h2 id="t-av-fixos">Avisos fixos</h2>
        <div className="av-fixos">
          {(Object.keys(fixos) as TipoFixo[]).map((t) => (
            <div key={t} className="av-fixo">
              <div className="av-fixo-nome"><span>{nomeFixo(t)}</span><span className="legenda">{DESCRICAO[t]}</span></div>
              <label className="pilula av-hora">
                <IconClock size={15} stroke={1.9} aria-hidden="true" />
                {t === "rodada" && <span aria-hidden="true">sex</span>}
                <span className="so-leitor">Hora de {nomeFixo(t)}</span>
                <select value={fixos[t].hora} disabled={!fixos[t].ligado} onChange={(e) => mudarFixo(t, { hora: e.target.value })}>
                  {horariosDoFixo(t).map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </label>
              <button type="button" role="switch" aria-checked={fixos[t].ligado} aria-label={nomeFixo(t)} className="interruptor"
                onClick={() => mudarFixo(t, { ligado: !fixos[t].ligado })}><span /></button>
            </div>
          ))}
        </div>
        <span className="legenda">{ligado
          ? "Um aviso fixo não chega se o ritual já foi feito. Com o modo jogo desligado, o fim de rodada avisa a Revisão da semana. Nenhum aviso se repete."
          : "Um aviso fixo não chega se o ritual já foi feito. Nenhum aviso se repete."}</span>
        <Link to="/dinheiro" className="av-link">
          <div><span>Contas do mês</span><span className="legenda">cada conta tem o próprio aviso, em Dinheiro</span></div>
          <IconChevronRight size={18} stroke={2} aria-hidden="true" />
        </Link>
      </section>

      <section className="cartao" aria-labelledby="t-av-chega">
        <h2 id="t-av-chega">Como chega</h2>
        {[{ ...exemplo, quando: proxima ? quando(String((proxima as { lembrar_em?: string }).lembrar_em), jogo.hoje) : "na hora" },
          { titulo: TEXTO_FIXO.fechamento.titulo, corpo: TEXTO_FIXO.fechamento.corpo, quando: `às ${fixos.fechamento.hora}` }].map((n, i) => (
          <div key={i} className="av-exemplo" aria-label={`Exemplo de aviso: ${n.titulo}, ${n.corpo}`}>
            <span className="av-exemplo-icone"><Marca tamanho={26} /></span>
            <div>
              <div className="av-exemplo-topo"><span>Cerne</span><span className="legenda">{n.quando}</span></div>
              <b>{n.titulo}</b>
              <span className="apoio">{n.corpo}</span>
            </div>
          </div>
        ))}
        <span className="legenda">Na tela bloqueada aparece o título. Valores de contas nunca aparecem.</span>
      </section>

      <section className="cartao" aria-labelledby="t-av-aparelhos">
        <h2 id="t-av-aparelhos">Aparelhos que recebem</h2>
        {inscricoes.length === 0 ? (
          <span className="apoio">Nenhum aparelho ainda.</span>
        ) : (
          <ul className="av-aparelhos">
            {inscricoes.map((i) => (
              <li key={i.id}>
                <div><span>{i.aparelho}</span><span className="legenda">{[i.endpoint === esteEndpoint ? "este aparelho" : null, i.criado_em ? `desde ${ddmm(i.criado_em)}` : null].filter(Boolean).join(" · ")}</span></div>
                <button type="button" className="botao" onClick={() => sync && void removerAparelho(sync, i)} aria-label={`Remover ${i.aparelho}`}>Remover</button>
              </li>
            ))}
          </ul>
        )}
        <span className="legenda">Cada aparelho pede a permissão uma vez.</span>
      </section>
    </>
  );
}

/** Resumo da linha em Ajustes. */
export function useResumoAvisos(jogo: Jogo) {
  const [estado, setEstado] = useState<EstadoAvisos | null>(null);
  useEffect(() => { void estadoDoAparelho().then(setEstado, () => setEstado("sem-suporte")); }, []);
  const n = (jogo.tabelas.push_inscricoes ?? []).length;
  if (estado === "ligado") return n > 1 ? `ligados · ${n} aparelhos` : "ligados neste aparelho";
  return n ? `${n === 1 ? "1 aparelho" : `${n} aparelhos`} · desligados aqui` : "desligados";
}

/**
 * "Avisar no celular", na missão e no + da Agenda (e nos bilhetes, na J1b).
 * `antecedencia` nula = aviso desligado. Se este aparelho ainda não recebe avisos,
 * ligar mostra a linha de explicação e o pedido só sai no toque em "Permitir avisos".
 */
export function AvisarNoCelular({ antecedencia, mudar, padrao, hora }: { antecedencia: number | null; mudar: (v: number | null) => void; padrao: number; hora?: string | null }) {
  const { estado, podePedir, permitir } = usePermissaoAvisos();
  const ligado = antecedencia != null;
  return (
    <div className="av-campo">
      <div className="linha-interruptor">
        <span className="av-fixo-nome">
          <span id="av-celular">Avisar no celular</span>
          {ligado && hora && <span className="legenda">{resumoAviso(hora, antecedencia!)}</span>}
        </span>
        <button type="button" role="switch" aria-checked={ligado} aria-labelledby="av-celular" className="interruptor"
          onClick={() => mudar(ligado ? null : padrao)}><span /></button>
      </div>
      {ligado && (
        <div className="chips-quebra" role="radiogroup" aria-label="Quanto tempo antes">
          {ANTECEDENCIAS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={antecedencia === m} className={`pilula${antecedencia === m ? " ativa" : ""}`}
              onClick={() => mudar(m)}>{rotuloAntecedencia(m)}</button>
          ))}
        </div>
      )}
      {ligado && estado && estado !== "ligado" && (
        estado === "pedir" ? (
          <div className="av-campo">
            <span className="apoio">{FRASE_PERMISSAO}</span>
            <button type="button" className="botao" disabled={!podePedir} onClick={() => void permitir()}>Permitir avisos</button>
          </div>
        ) : (
          <span className="apoio" role="status">{estado === "instalar" ? FRASE_INSTALAR : estado === "negado" ? FRASE_NEGADO : "Este navegador não recebe avisos."}</span>
        )
      )}
    </div>
  );
}

/** "às 13:50, 10 minutos antes" ou "às 14:00, na hora". */
export function resumoAviso(hora: string, antes: number) {
  const [h, m] = hora.slice(0, 5).split(":").map(Number);
  const t = (((h * 60 + m - antes) % 1440) + 1440) % 1440;
  const hhmm = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  return `às ${hhmm}, ${antes === 0 ? "na hora" : antes === 60 ? "1 hora antes" : `${antes} minutos antes`}`;
}

/** Se este aparelho já recebe avisos, o padrão de algo novo com hora é avisar. */
export function useAvisoLigadoPorPadrao() {
  const [ligado, setLigado] = useState(false);
  useEffect(() => { void estadoDoAparelho().then((e) => setLigado(e === "ligado"), () => undefined); }, []);
  return ligado;
}
