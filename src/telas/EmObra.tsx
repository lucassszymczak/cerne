// Telas que chegam nas próximas etapas da obra.
import { Topo } from "../app/Casca";

export function EmObra({ titulo, etapa }: { titulo: string; etapa: string }) {
  return (
    <main className="conteudo estreito" aria-labelledby="t-obra">
      <Topo />
      <div className="saudacao"><h1 id="t-obra">{titulo}</h1></div>
      <section className="cartao vazio">
        <span>Em obra</span>
        <span className="legenda">Chega na {etapa}.</span>
      </section>
    </main>
  );
}
