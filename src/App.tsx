import { TelaConta } from "./telas/Contas";
import { lazy, Suspense } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { ProvedorSessao, useSessao } from "./app/sessao";
import { Login } from "./app/Login";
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
import { Foco } from "./telas/Foco";
import { Abertura, Fechamento, FimDeRodada } from "./telas/Rituais";
import { PrimeiroAcesso } from "./telas/PrimeiroAcesso";
import { ProvedorCelebrar } from "./ui/Celebrar";
import { ProvedorConfirmar } from "./ui/Confirmar";
import { useEstadoSync } from "./app/sessao";

export function Telas() {
  const jogo = useJogo();
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  // só depois de ouvir o servidor uma vez: num aparelho novo, a lista pode estar a caminho
  if (jogo && !jogo.configurado && estado?.ultimaSync) return <PrimeiroAcesso />;
  return (
    <Casca jogo={jogo}>
      {jogo && <VigiaConquistas jogo={jogo} />}
      {jogo && <SincronizarAparencia jogo={jogo} />}
      {jogo && (
        <Routes>
          <Route path="/" element={<Hoje jogo={jogo} />} />
          <Route path="/missoes" element={<Missoes jogo={jogo} />} />
          <Route path="/missoes/:id" element={<DetalheMissao jogo={jogo} />} />
          <Route path="/projetos/:id" element={<DetalheProjeto jogo={jogo} />} />
          <Route path="/largada" element={<Largada jogo={jogo} />} />
          <Route path="/foco" element={<Foco jogo={jogo} />} />
          <Route path="/ritual/abertura" element={<Abertura jogo={jogo} />} />
          <Route path="/ritual/fechamento" element={<Fechamento jogo={jogo} />} />
          <Route path="/ritual/rodada" element={<FimDeRodada jogo={jogo} />} />
          <Route path="/primeiro-acesso" element={<PrimeiroAcesso />} />
          <Route path="/escrever" element={<Suspense fallback={<Carregando />}><Escrever jogo={jogo} /></Suspense>} />
          <Route path="/escrever/:dia" element={<Suspense fallback={<Carregando />}><Escrever jogo={jogo} /></Suspense>} />
          <Route path="/temporada" element={<SoComJogo><Temporada jogo={jogo} aba="temporada" /></SoComJogo>} />
          <Route path="/loja" element={<SoComJogo><Temporada jogo={jogo} aba="loja" /></SoComJogo>} />
          <Route path="/bau/:domingo" element={<SoComJogo><TelaBau jogo={jogo} /></SoComJogo>} />
          <Route path="/floresta" element={<SoComJogo><Suspense fallback={<Carregando />}><FlorestaCheia jogo={jogo} /></Suspense></SoComJogo>} />
          <Route path="/cartoes" element={<TelaCartoes jogo={jogo} />} />
          <Route path="/cartoes/:id" element={<TelaCartoes jogo={jogo} />} />
          <Route path="/agenda" element={<Agenda jogo={jogo} aba="mes" />} />
          <Route path="/agenda/semana" element={<Agenda jogo={jogo} aba="semana" />} />
          <Route path="/agenda/dia/:dia" element={<Agenda jogo={jogo} aba="dia" />} />
          <Route path="/agenda/mural" element={<Agenda jogo={jogo} aba="mural" />} />
          <Route path="/metas" element={<Metas jogo={jogo} />} />
          <Route path="/metas/nova" element={<NovaMeta jogo={jogo} />} />
          <Route path="/metas/:id" element={<NovaMeta jogo={jogo} />} />
          <Route path="/dinheiro" element={<Dinheiro jogo={jogo} />} />
          <Route path="/dinheiro/contas/:id" element={<TelaConta jogo={jogo} />} />
          <Route path="/revisao" element={<Revisao jogo={jogo} />} />
          <Route path="/aparencia" element={<Suspense fallback={<Carregando />}><Aparencia jogo={jogo} /></Suspense>} />
          <Route path="/ajustes/*" element={<Suspense fallback={<Carregando />}><Ajustes jogo={jogo} /></Suspense>} />
          <Route path="*" element={<Hoje jogo={jogo} />} />
        </Routes>
      )}
    </Casca>
  );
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
