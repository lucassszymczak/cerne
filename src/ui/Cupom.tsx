// Cupom de papel kraft (Etapa 6): a imagem vem em branco e o app escreve por
// cima, em Courier Prime 700, cor --tinta, girado em -13° como o papel.
// Abaixo de 80 px de largura, só "50%".
import "@fontsource/courier-prime/latin-700.css";

const SRC = `${import.meta.env.BASE_URL}objetos/cupom.webp`;

export function Cupom({ largura, className }: { largura: number; className?: string }) {
  const altura = Math.round((largura * 538) / 768);
  const grande = Math.max(14, Math.round(largura * 0.2));
  const pequeno = Math.max(11, Math.round(largura * 0.055));
  return (
    <span className={`cupom${className ? ` ${className}` : ""}`} style={{ width: largura, height: altura }} aria-hidden="true">
      <img src={SRC} alt="" width={largura} height={altura} decoding="async" draggable={false} />
      <span className="cupom-texto">
        <b style={{ fontSize: grande, lineHeight: 1 }}>50%</b>
        {largura >= 80 && (
          <small style={{ fontSize: pequeno, lineHeight: 1.15 }}>
            {largura >= 180 ? "metade do preço" : <>metade<br />do preço</>}
          </small>
        )}
      </span>
    </span>
  );
}
