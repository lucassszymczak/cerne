# Novo Cerne · fundos por tema e cenas do cartão grande

> Complementa `docs/novo-cerne.md` (decisões do Lucas em 29/12). Onde os dois divergirem sobre paisagem, tema e cartão grande, **vale este**.
>
> Referência: `design/novo-cerne/prototipo/` (arquivo `fundos.js`, menu "…") e `design/novo-cerne/10-cenas-do-cartao.jpg`. Fora os campos, os desenhos são **esboços**: valem a composição, os passos, os textos e o movimento. A arte final é realista e vem do estúdio.

## 1. O que o Lucas decidiu

1. Entram **10 fundos**. Cada um vai do amanhecer ao dia completo, conforme o anel (a noite saiu em 29/12).
2. **Cada tema traz o próprio fundo.** Em Aparência, ele pode trocar só o fundo e manter a cor.
3. O **cartão grande acompanha o cenário**: cada fundo tem uma cena própria de avanço.

## 2. Fundos

| Slug | Nome | Tema que o traz |
|---|---|---|
| `campos` | Campos de araucárias | Brasa |
| `bruma` | Serra com bruma | Ametista |
| `cidade` | Cidade vista do alto | Meia-noite |
| `janela` | Janela com chuva | Grafite |
| `cachoeira` | Mata e cachoeira | Petróleo |
| `lago` | Lago na serra | – |
| `mar` | Mar calmo | – |
| `estrada` | Estrada na serra | – |
| `mesa` | Mesa de trabalho | – |
| `sala` | Sala no alto do prédio | – |

- **Dado:** `preferencias.fundo` (text, opcional, um dos slugs). Vazio = o fundo do tema. Entra na mesma migração da Etapa 1, com o OK do Lucas.
- **Escolher um tema** limpa `fundo` e traz o cenário dele. **Escolher um fundo** não mexe na cor.
- Vale na hora, fica no aparelho e em `preferencias`, como o tema. Só o Novo Cerne usa; o Antigo ignora.
- **Onde se escolhe:** no "…", depois das versões, e em Ajustes › Aparência. Temas em 5 botões; fundos em miniaturas, 2 por linha no celular.

### Arquivos
`public/fundos/<slug>/`, em WebP, entregues pelo estúdio. O Code só copia.
- `amanhecer.webp`, `dia.webp`: verticais, mesmo enquadramento. O app não usa mais `noite.webp`; ela só existe nos fundos do lote 1.
- `amanhecer-larga.webp`, `dia-larga.webp`: para o computador.
- `cartao.webp` e, quando houver, `cartao-fim.webp`: a cena do cartão.
- `cena.json`: os pontos da cena (seção 3).

O fundo `campos` continua em `public/floresta/<estacao>/`, e é o único que muda com a estação.

### Regras
- As opacidades são as de `docs/novo-cerne.md`: amanhecer `0,25 + (p / 35) × 0,75`; dia `(p − 45) / 50`. O dia já começa clareando (29/12).
- **Fundo sem arte aparece em Aparência com "arte em produção"** e não pode ser escolhido. Se for o do tema, o app usa os campos com a cor do tema. Quando os arquivos chegarem, ele passa a valer sozinho.
- **Computador:** usa a versão larga (`<luz>-larga.webp`; nos campos, `cena-<luz>-larga.webp` da estação). Campos sem a larga da estação usam a larga do verão. Só na falta das duas entra a vertical ampliada.
- **Leitura:** sem véu sobre a paisagem; ela vem do vidro e da sombra do cabeçalho (`docs/novo-cerne-luz.md`). O texto precisa de 4,5:1 em 0%, 50% e 100%, nos 10 fundos.
- **Peso:** carregue só o fundo em uso (3 imagens e as da cena). Miniaturas próprias, de até 15 KB. Nada disso entra no cache inicial do app; guarde ao usar.
- Trocar de fundo: passagem de 0,7 s.

## 3. Cenas do cartão grande

A cena mostra **a rodada da semana**: um passo por dia vencido, cinco passos. A regra do jogo não muda. **A árvore da rodada continua crescendo na Floresta, seja qual for a cena.**

| Fundo | Linha de cima | O que avança a cada dia | Falta 1 dia | Rodada vencida |
|---|---|---|---|---|
| `campos` | araucária | a árvore muda de fase (já existe) | Vença hoje e a muda vira árvore. | **Virou árvore.** Ela fica na sua floresta. |
| `lago` | rumo ao cume | uma luz a mais na trilha da montanha | Vença hoje e chegue ao cume. | **Chegou ao cume.** A bandeira está lá em cima. |
| `bruma` | trilha do refúgio | uma lanterna a mais na crista | Vença hoje e chegue ao refúgio. | **Chegou ao refúgio.** A luz da casa está acesa. |
| `mar` | rumo ao farol | o veleiro passa por mais uma boia | Vença hoje e chegue ao farol. | **O farol acendeu.** Travessia completa. |
| `cachoeira` | travessia do rio | mais uma pedra acesa | Vença hoje e chegue à cachoeira. | **Chegou à cachoeira.** As cinco pedras ficaram para trás. |
| `estrada` | 5 km até a chegada | mais um quilômetro | Vença hoje e cruze a chegada. | **Cruzou a chegada.** Cinco quilômetros, cinco dias. |
| `cidade` | a torre | mais um andar aceso | Vença hoje e acenda o último andar. | **Torre acesa.** Os cinco andares estão acesos. |
| `janela` | a chuva passando | menos chuva, e a planta cresce | Vença hoje e o sol abre. | **O sol abriu.** E a planta cresceu na janela. |
| `mesa` | o caderno da semana | mais um visto à caneta | Vença hoje e feche a página. | **Página fechada.** Cinco vistos à caneta. |
| `sala` | as luzes da sala | mais uma luminária acesa | Vença hoje e acenda a última luz. | **Sala acesa.** As cinco luzes estão acesas. |

**Textos comuns**
- Título: "4 de 5 dias". Com a rodada vencida, a frase da tabela, e "Rodada vencida." antes do complemento.
- Quando falta 1 dia: a frase da tabela e "Se não der, você fica onde está."
- Quando faltam mais: "Faltam 3 dias. Um dia que não der não apaga nada."
- Pré-temporada: a cena no passo 0 e "A primeira rodada começa em 03/01."

**Regras**
- **Nunca volta para trás** dentro da rodada. Todo domingo a cena recomeça.
- **Semana leve** (3 dias): os dias 1, 2 e 3 mostram os passos 2, 3 e 5. Em "estrada", a linha de cima vira "até a chegada". Nos complementos, troque o que fala em cinco por "Semana leve completa."
- Coringa conta como dia vencido, como no resto do jogo.
- **Modo jogo desligado:** o cartão vira "Metas de 2027", como em `docs/novo-cerne.md`.
- Os segmentos embaixo do texto ficam sempre, para a informação não depender só da imagem.
- A imagem tem `alt` com o estado: "Trilha da montanha, 4 de 5 luzes acesas".

### Como montar
Um componente só, `CenaDaRodada`, com quatro modos. O `cena.json` de cada fundo diz qual usar.
- **`passos`** (bruma, cidade, janela, cachoeira e os cinco do lote 2: estrada, lago, sala, mar e mesa): seis imagens prontas, `passo-0.webp` a `passo-5.webp`, com as luzes já na imagem. O app mostra só a do passo atual e troca com passagem de 0,7 s. Nada é desenhado por cima.
- **`trilha`** (lago, mar, estrada, mesa): `cartao.webp` com desenho por cima, em SVG, nos pontos do arquivo. Luzes, linha, bandeira, vistos à caneta e brilhos são do código. No mar, o veleiro é uma imagem à parte, `barco.webp`.
- **`revela`** (sala): `cartao.webp` é o começo e `cartao-fim.webp` é o fim, com o mesmo enquadramento. A cada passo, uma máscara mostra mais uma área da imagem final.
- **`arvore`** (campos): o que já existe.

Formato: `{ "modo": "trilha", "pontos": [[x, y], …], "final": { … } }`, com coordenadas de 0 a 1 sobre a imagem. O estúdio escreve esses arquivos ao entregar a arte. **Entrega de 29/12:** os cinco fundos do lote 2 vieram no modo `passos`. Os modos `trilha` e `revela` ficam sem uso; não falta `barco.webp`, `cartao.webp` nem `cartao-fim.webp`.

**Enquadramento**
- **Celular:** a cena em cima, com 204 px, sumindo embaixo; o texto e os segmentos ficam abaixo dela. Nunca texto sobre a ação.
- **Computador:** a cena à direita e o texto à esquerda, sobre o escurecido.

**Movimento:** ao vencer o dia, o passo novo acende em 0,7 s; o veleiro desliza em 1,2 s. O brilho é fixo, sem piscar. Com movimento reduzido, direto no estado final.

## 4. Quando entra

- **Etapa 1:** a coluna `fundo`, a escolha em Aparência, o componente `CenaDaRodada` e os campos funcionando. Os outros 9 fundos aparecem como "arte em produção". **Não espere a arte para fechar a etapa.**
- **Quando a arte chegar:** só arquivos, sem mudar código. O estúdio entrega em lotes: primeiro os 4 dos temas, depois os outros 5, e por fim as versões largas.
- Fundo que não ficar pronto até 09/01 entra depois da estreia. É arte nova, permitida durante a temporada.

## 5. Testes e aceite

1. Tema novo traz o fundo dele; fundo escolhido à mão não muda a cor; tema escolhido depois volta ao fundo do tema.
2. Fundo sem arte não pode ser escolhido e nunca deixa a tela sem imagem.
3. Passos: 0 a 5 na semana normal; 2, 3 e 5 na semana leve; coringa conta.
4. A cena não altera XP, ouro, dia vencido nem a fase da árvore.
5. Trocar de fundo no meio da semana mantém o passo.
6. Só o fundo em uso é baixado.
7. Contraste conferido nos 10 fundos, em 0%, 50% e 100%, e registrado em `docs/contraste.md`.
8. Nenhum texto sobre a ação da cena em 360, 390 e 430 px.
