import { HashRouter, Route, Routes } from "react-router-dom";
import { ProvedorSessao, useSessao } from "./app/sessao";
import { Login } from "./app/Login";
import { Fundacao } from "./app/Fundacao";

function Rotas() {
  const { carregando, sessao } = useSessao();
  if (carregando) return null;
  if (!sessao) return <Login />;
  return (
    <Routes>
      <Route path="*" element={<Fundacao />} />
    </Routes>
  );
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
