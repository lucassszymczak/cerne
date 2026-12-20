import { HashRouter, Route, Routes } from "react-router-dom";
import { ProvedorSessao, useSessao } from "./app/sessao";
import { Login } from "./app/Login";
import { Casca } from "./app/Casca";
import { useJogo } from "./app/dados";
import { Hoje } from "./telas/Hoje";
import { Missoes } from "./telas/Missoes";
import { DetalheMissao, DetalheProjeto } from "./telas/Detalhes";
import { Largada } from "./telas/Largada";
import { EmObra } from "./telas/EmObra";

function Telas() {
  const jogo = useJogo();
  return (
    <Casca jogo={jogo}>
      {jogo && (
        <Routes>
          <Route path="/" element={<Hoje jogo={jogo} />} />
          <Route path="/missoes" element={<Missoes jogo={jogo} />} />
          <Route path="/missoes/:id" element={<DetalheMissao jogo={jogo} />} />
          <Route path="/projetos/:id" element={<DetalheProjeto jogo={jogo} />} />
          <Route path="/largada" element={<Largada jogo={jogo} />} />
          <Route path="/foco" element={<EmObra titulo="Foco" etapa="Etapa 3" />} />
          <Route path="/escrever" element={<EmObra titulo="Escrever" etapa="Etapa 4" />} />
          <Route path="/temporada" element={<EmObra titulo="Temporada" etapa="Etapa 5" />} />
          <Route path="/loja" element={<EmObra titulo="Loja" etapa="Etapa 5" />} />
          <Route path="/aparencia" element={<EmObra titulo="Aparência" etapa="Etapa 5" />} />
          <Route path="/ajustes" element={<EmObra titulo="Ajustes" etapa="Etapa 5" />} />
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
        <div className="fundo" aria-hidden="true" />
        <Rotas />
      </ProvedorSessao>
    </HashRouter>
  );
}
