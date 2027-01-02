import { TelaConta } from "./telas/Contas";
import { lazy, Suspense } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { ProvedorSessao, useSessao } from "./app/sessao";
import { Login, TrazendoSuasCoisas } from "./app/Login";
import { Casca } from "./app/Casca";
import { useJogo } from "./app/dados";
import { Hoje } from "./telas/Hoje";
import { Missoes } from "./telas/Missoes";
import { DetalheMissao, DetalheProjeto } from "./telas/Detalhes";
import { Largada } from "./telas/Largada";
import { Temporada } from "./telas/Temporada";
import { TelaBau } from "./telas/ArvoreEBau";
import { VigiaConquistas } from "./app/conquistas";
import { SincronizarAparencia } from "./app/SincronizarAparencia";
import { SoComJogo } from "./telas/Planner";
import { TelaCartoes } from "./telas/Cartoes";
import { Metas, NovaMeta } from "./telas/Metas";
import { Agenda } from "./telas/Agenda";
import { Dinheiro } from "./telas/Dinheiro";
import { Revisao } from "./telas/Revisao";

// A máquina de escrever (e a Courier Prime) só carrega quando a tela abre.
const Escrever = lazy(() => import("./telas/Escrever"));
const Aparencia = lazy(() => import("./telas/Aparencia"));
const Ajustes = lazy(() => import("./telas/Ajustes"));
const FlorestaCheia = lazy(() => import("./telas/FlorestaCheia"));
const Carregando = () => <main className="conteudo estreito" aria-busy="true" />;
// Novo Cerne: só carrega quando a versão nova está em uso, para o Antigo não ficar mais pesado.
const CascaNova = lazy(() => import("./novo/CascaNova"));
const HojeNovo = lazy(() => import("./novo/HojeNovo"));
const VidaNova = lazy(() => import("./novo/vida/Vida"));
const AnoNovo = lazy(() => import("./novo/ano/Ano"));
const AgendaNova = lazy(() => import("./novo/agenda/AgendaNova"));
// Novo Cerne, Etapa 3: a máquina de escrever própria (imagens e som só baixam quando a tela abre)
const EscreverNovo = lazy(() => import("./novo/maquina/EscreverNovo"));
// Novo Cerne, Etapa 4: a Biblioteca (só no Novo; carregada quando abre)
const Diario = lazy(() => import("./novo/diario/Diario"));
const BibliotecaNova = lazy(() => import("./novo/biblioteca/Biblioteca"));
import { Foco } from "./telas/Foco";
import { Abertura, Fechamento, FimDeRodada } from "./telas/Rituais";
import { PrimeiroAcesso } from "./telas/PrimeiroAcesso";
import { ProvedorCelebrar } from "./ui/Celebrar";
import { ProvedorConfirmar } from "./ui/Confirmar";
import { useEstadoSync } from "./app/sessao";
import { useVersoes } from "./app/versao";
import type { ReactNode } from "react";

export function Telas() {
  const jogo = useJogo();
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  // só depois de ouvir o servidor uma vez: num aparelho novo, a lista pode estar a caminho
  const versoes = useVersoes();
  // aparelho recém-conectado, ainda vazio: espera a primeira sincronização trazer a conta
  // (assim o Primeiro acesso não cria uma lista inicial por cima da que já existe)
  if (jogo && !jogo.configurado && estado && !estado.ultimaSync) return <TrazendoSuasCoisas online={estado.online} />;
  if (jogo && !jogo.configurado && estado?.ultimaSync) return <PrimeiroAcesso />;
  const novo = versoes.app === "novo";
  const agendaNova = versoes.agenda === "nova";
  const agenda = (j: NonNullable<typeof jogo>, aba: "mes" | "semana" | "dia", visao?: "dia" | "semana" | "mes") =>
    agendaNova ? <Suspense fallback={null}><AgendaNova jogo={j} visao={visao} /></Suspense> : <Agenda jogo={j} aba={aba} />;
  const hoje = (j: NonNullable<typeof jogo>) => (novo ? <Suspense fallback={null}><HojeNovo jogo={j} /></Suspense> : <Hoje jogo={j} />);
  return (
    <CascaDaVez novo={novo} jogo={jogo}>
      {jogo && <VigiaConquistas jogo={jogo} />}
      {jogo && <SincronizarAparencia jogo={jogo} />}
      {jogo && (
        <Routes>
          <Route path="/" element={hoje(jogo)} />
          {/* No Novo Cerne, Vida e 2027 têm telas próprias; no Antigo, Temporada e Metas. */}
          <Route path="/vida" element={novo ? <Suspense fallback={null}><VidaNova jogo={jogo} /></Suspense> : <SoComJogo><Temporada jogo={jogo} aba="temporada" /></SoComJogo>} />
          <Route path="/ano" element={novo ? <Suspense fallback={null}><AnoNovo jogo={jogo} /></Suspense> : <Metas jogo={jogo} />} />
          <Route path="/missoes" element={<Missoes jogo={jogo} />} />
          <Route path="/missoes/:id" element={<DetalheMissao jogo={jogo} />} />
          <Route path="/projetos/:id" element={<DetalheProjeto jogo={jogo} />} />
          <Route path="/largada" element={<Largada jogo={jogo} />} />
          <Route path="/foco" element={<Foco jogo={jogo} />} />
          <Route path="/ritual/abertura" element={<Abertura jogo={jogo} />} />
          <Route path="/ritual/fechamento" element={<Fechamento jogo={jogo} />} />
          <Route path="/ritual/rodada" element={<FimDeRodada jogo={jogo} />} />
          <Route path="/primeiro-acesso" element={<PrimeiroAcesso />} />
          <Route path="/escrever" element={<Suspense fallback={<Carregando />}>{novo ? <EscreverNovo jogo={jogo} /> : <Escrever jogo={jogo} />}</Suspense>} />
          <Route path="/escrever/:dia" element={<Suspense fallback={<Carregando />}>{novo ? <EscreverNovo jogo={jogo} /> : <Escrever jogo={jogo} />}</Suspense>} />
          <Route path="/diario" element={novo ? <Suspense fallback={<Carregando />}><Diario jogo={jogo} /></Suspense> : hoje(jogo)} />
          <Route path="/diario/:dia" element={novo ? <Suspense fallback={<Carregando />}><Diario jogo={jogo} /></Suspense> : hoje(jogo)} />
          <Route path="/biblioteca" element={novo ? <Suspense fallback={<Carregando />}><BibliotecaNova jogo={jogo} /></Suspense> : hoje(jogo)} />
          <Route path="/temporada" element={<SoComJogo><Temporada jogo={jogo} aba="temporada" /></SoComJogo>} />
          <Route path="/loja" element={<SoComJogo><Temporada jogo={jogo} aba="loja" /></SoComJogo>} />
          <Route path="/bau/:domingo" element={<SoComJogo><TelaBau jogo={jogo} /></SoComJogo>} />
          <Route path="/floresta" element={<SoComJogo><Suspense fallback={<Carregando />}><FlorestaCheia jogo={jogo} /></Suspense></SoComJogo>} />
          <Route path="/cartoes" element={<TelaCartoes jogo={jogo} />} />
          <Route path="/cartoes/:id" element={<TelaCartoes jogo={jogo} />} />
          {/* Agenda nova ou antiga, pelo botão próprio. O Mural é o mesmo nas duas. */}
          <Route path="/agenda" element={agenda(jogo, "mes")} />
          <Route path="/agenda/semana" element={agenda(jogo, "semana", "semana")} />
          <Route path="/agenda/semana/:dia" element={agenda(jogo, "semana", "semana")} />
          <Route path="/agenda/mes/:dia" element={agenda(jogo, "mes", "mes")} />
          <Route path="/agenda/dia/:dia" element={agenda(jogo, "dia", "dia")} />
          <Route path="/agenda/mural" element={<Agenda jogo={jogo} aba="mural" />} />
          <Route path="/metas" element={<Metas jogo={jogo} />} />
          <Route path="/metas/nova" element={<NovaMeta jogo={jogo} />} />
          <Route path="/metas/:id" element={<NovaMeta jogo={jogo} />} />
          <Route path="/dinheiro" element={<Dinheiro jogo={jogo} />} />
          <Route path="/dinheiro/contas/:id" element={<TelaConta jogo={jogo} />} />
          <Route path="/revisao" element={<Revisao jogo={jogo} />} />
          <Route path="/aparencia" element={<Suspense fallback={<Carregando />}><Aparencia jogo={jogo} /></Suspense>} />
          <Route path="/ajustes/*" element={<Suspense fallback={<Carregando />}><Ajustes jogo={jogo} /></Suspense>} />
          <Route path="*" element={hoje(jogo)} />
        </Routes>
      )}
    </CascaDaVez>
  );
}

/** Casca do Antigo ou do Novo, conforme a versão em uso. Fica fora de Telas para não remontar. */
function CascaDaVez({ novo, jogo, children }: { novo: boolean; jogo: ReturnType<typeof useJogo>; children: ReactNode }) {
  return novo
    ? <Suspense fallback={null}><CascaNova jogo={jogo}>{children}</CascaNova></Suspense>
    : <Casca jogo={jogo}>{children}</Casca>;
}

function Rotas() {
  const { carregando, sessao } = useSessao();
  if (carregando) return null;
  if (!sessao) return <Login />;
  return <Telas />;
}

export function App() {
  return (
    <HashRouter>
      <ProvedorSessao>
        <ProvedorCelebrar>
          <ProvedorConfirmar>
            <div className="fundo" aria-hidden="true" />
            <Rotas />
          </ProvedorConfirmar>
        </ProvedorCelebrar>
      </ProvedorSessao>
    </HashRouter>
  );
}
