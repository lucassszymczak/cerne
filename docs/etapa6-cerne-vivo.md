# Etapa 6 · Cerne vivo — objetos realistas e movimento

> Comece só depois de o Lucas aprovar a Etapa 5. Os arquivos do estúdio estão no ramo `estudio/etapa6`, que parte do último commit da Etapa 5 e só acrescenta arquivos novos (`public/objetos/`, `public/floresta/efeitos/`, este documento) e três frases no `CLAUDE.md`. Para trazer: `git fetch origin estudio/etapa6 && git merge origin/estudio/etapa6` na branch `mvp`.

Pedido do Lucas em 20/12: o baú desenhado ficou "artificial". Os objetos do jogo passam a ser realistas, no mesmo estilo da floresta, e a floresta e os prêmios ganham movimento. **Nenhuma regra do jogo muda.** As regras de sempre continuam: branch `mvp`, pausa ao fim de cada parte, commit e push só quando o Lucas pedir.

## 1. Decisões do Lucas (20/12), já aplicadas no `CLAUDE.md` deste ramo

- **Imagens realistas:** na Floresta e nos objetos do jogo (baú, moedas e cupom). Abaixo de 24 px, a moeda continua desenhada em SVG, porque a imagem vira um borrão.
- **Movimento:** a interface continua com brilho fixo (nada pisca nem pulsa sozinho). Na Floresta e nos momentos de prêmio há movimento lento, descrito abaixo. Tudo para com "Reduzir animações" ou `prefers-reduced-motion`.
- **Baú escolhido:** pinho de araucária com cantoneiras de cobre.

## 2. Arquivos prontos (só usar; não tratar imagem)

Todos em `public/objetos/`, WebP com transparência, gerados pelo Lucas no Gemini e recortados pelo estúdio.

| Arquivo | Tamanho | Uso |
|---|---|---|
| `bau-fechado.webp` | 768 × 636 | Baú antes de abrir |
| `bau-entreaberto.webp` | 768 × 636 | Tampa erguida, luz dourada pela fresta |
| `bau-aberto.webp` | 768 × 636 | Tampa aberta, vazio por dentro, com luz |
| `moeda.webp` | 512 × 511 | Moeda de frente (anéis de tronco), de 65 px para cima |
| `moeda-128.webp` | 128 × 128 | A mesma moeda, de 24 a 64 px e nas moedas que voam |
| `moedas-pilha.webp` | 768 × 553 | Prêmio de ouro saindo do baú; saldo da Loja |
| `cupom.webp` | 768 × 538 | Cupom de papel kraft, em branco |

- **Os 3 quadros do baú têm a mesma caixa:** empilhados no mesmo lugar e no mesmo tamanho, a troca não dá salto.
- **O cupom vem em branco.** O app escreve por cima, em Courier Prime 700, cor `--tinta` (#1D1C1A, contraste acima de 7:1 sobre o kraft):
  - "50%" grande e, embaixo, "metade do preço" pequeno;
  - centro do texto em 59,6% da largura e 45,8% da altura da imagem;
  - texto girado em −13°, igual ao papel.
- **Sombra e brilho são do app:** as imagens não trazem sombra. Desenhe a sombra de contato (elipse escura, como a das árvores) e o brilho dourado atrás do baú.
- **Clima (Lote 2, pronto em 20/12),** em `public/floresta/efeitos/`, os dois sobre preto puro, para usar com `mix-blend-mode: screen` (o preto some e só a luz fica):

  | Arquivo | Tamanho | Como é |
  |---|---|---|
  | `gotas-vidro.webp` | 756 × 1344, o mesmo dos cenários | Gotas e trilhas escorridas em branco |
  | `neblina.webp` | 1024 × 576 | Faixa de névoa, emendada sem costura na horizontal (pode repetir lado a lado) e apagada em cima e embaixo |

  Se um arquivo faltar, a camada dele não aparece e nada quebra.

## 3. Parte 6a · Objetos e prêmios

### Moeda
- O componente `Moeda` decide pelo tamanho:
  - menos de 24 px: o SVG atual;
  - de 24 a 64 px: `moeda-128.webp`;
  - 65 px ou mais: `moeda.webp`.
- Sempre `aria-hidden`, com a palavra "ouro" ao lado, como hoje. Vale para Hoje, Loja, aviso de dia vencido e baú.
- **Moeda que gira:** `rotateY` de 0 a 360° em 900 ms, com um reflexo claro passando por cima (faixa em degradê com `mix-blend-mode: screen`, mascarada pela própria moeda). Ela gira uma vez quando o ouro entra; nunca em repetição.
- **"Dia vencido · +10 ouro":**
  - a moeda do aviso surge (escala de 0,4 a 1, 300 ms) e gira uma vez;
  - se o saldo de ouro estiver visível na tela, uma moeda pequena voa até ele em arco (600 ms) e o número conta até o novo valor (o efeito de 400 ms que já existe).
- **Loja:** a moeda do saldo recebe um reflexo passando uma vez quando a tela abre.

### Baú (substitui o SVG em `ArvoreEBau.tsx`)
- Os 3 quadros ficam empilhados numa caixa de 230 px de largura no celular e 260 px no computador, na proporção 768 × 636. Por trás, a sombra de contato e um brilho dourado (`radial-gradient` em `--acc2`), com opacidade 0 enquanto o baú está fechado.
- **Sequência ao tocar "Abrir o baú"** (cerca de 1,9 s):

  | Tempo | O que acontece |
  |---|---|
  | 0 a 360 ms | O baú treme: 3 oscilações de ±2,5° com origem embaixo no centro |
  | 360 a 600 ms | Troca para `entreaberto` (fade de 120 ms); o brilho de trás vai de 0 a 0,8; tremor leve |
  | 600 a 900 ms | Clarão: círculo dourado que cresce de 0,6 a 1,6 e some em 300 ms. No meio dele, troca para `aberto` (fade de 100 ms), e o baú dá um pulo de escala 1 → 1,04 → 1 em 280 ms |
  | 700 a 1.300 ms | **Ouro:** 8 moedas (`moeda-128.webp`, 28 a 36 px) saltam de dentro do baú em arcos (40 ms entre uma e outra), girando em `rotateY`, sobem de 120 a 180 px e somem. A pilha (`moedas-pilha.webp`, 150 px) aparece no lugar do prêmio, de escala 0,6 a 1, com um leve passo além do tamanho final. **Cupom:** o cupom sobe de dentro do baú, de +40 a −110 px, girado em −13°, com um balanço curto |
  | 1.300 a 1.900 ms | "+40 ouro" (ou "Cupom de metade do preço") aparece embaixo. O confete e o aviso de conquista continuam como hoje |

- Baú já aberto (voltar à tela): mostra direto o quadro `aberto` com o prêmio, sem animação.
- Com "Reduzir animações": quadro `aberto` e prêmio direto, sem tremor, clarão nem voo.

### Cupom
- Sempre que aparece (baú, "cupons guardados" na Loja), usa `cupom.webp` com o texto do app por cima.
- Na lista da Loja, o cupom fica com 120 px de largura. Abaixo de 80 px, o texto some e só fica "50%".

## 4. Parte 6b · Floresta viva

Animações só de `transform` e `opacity`, nada de animar filtros. Tudo para quando a Floresta sai da tela (`IntersectionObserver` → `animation-play-state: paused`) e com a aba oculta.

### Árvores balançando
- Envolva `.fl-camadas` num `div.fl-balanco`. O espelhamento continua no `.fl-camadas`; o balanço fica no envoltório. Sombra de contato, sombra comprida e etiqueta **não** balançam.
- Animação `skewX` com `transform-origin: 50% 100%`: a base fica parada e a copa anda mais. Vai e volta (`alternate`), com `ease-in-out`.

  | Fase | Amplitude |
  |---|---|
  | Árvore | ±0,6° |
  | Muda | ±0,9° |
  | Broto | ±1,2° |
  | Semente | parada |

- Duração de 4,5 a 7 s e atraso negativo, os dois tirados da coluna `variacao`, para cada árvore ter seu ritmo.
- Ajuste pela luz: na chuva, amplitude × 1,6 e duração × 0,8; na neblina, amplitude × 0,6.
- Só as árvores da temporada atual balançam; as de temporadas anteriores ficam paradas.

### Árvore que muda de fase
- Guarde no aparelho (`localStorage`) a última fase vista de cada rodada. Ao abrir a Temporada ou a Floresta, se a fase atual for maior que a vista, a mudança anima uma vez e depois é registrada. Ela não repete ao recarregar.
- **Animação (1,1 s):**
  - a imagem antiga some em 400 ms;
  - a nova cresce do chão: `scaleY` de 0,55 → 1,04 → 1 e `scaleX` de 0,8 → 1, com origem na base;
  - na base, um sopro de terra: 3 elipses marrom-escuras que crescem e somem em 500 ms;
  - 10 pontos de luz de 3 px em `--acc2` sobem de 40 a 80 px e somem em 900 ms.
- **Estação nova** (domingo das rodadas 4, 7 e 10): o cenário e as variantes trocam em 1,2 s, com a mesma regra de "visto uma vez".

### Chuva com sensação de molhado (luz de chuva)
- **Duas camadas de riscos** (sem o arquivo, a técnica de hoje):

  | Camada | Riscos | Opacidade | Volta inteira |
  |---|---|---|---|
  | Longe | finos | 0,35 | 12 s |
  | Perto | mais longos | 0,6 | 6 s |

  Ambas levemente inclinadas, no mesmo ângulo.
- **Respingos no chão:** 12 pontos abaixo do horizonte. Cada um é uma elipse que cresce de 0 a 8 px e some em 400 ms, em tempos alternados.
- **Gotas no vidro:**
  - `gotas-vidro.webp` com `screen` a 35%: sobre a cena, enquadrado como o cenário (cobre a área, alinhado ao topo), e sobre o cartão "Esta rodada", com o mesmo arquivo recortado pelo cartão;
  - 3 ou 4 gotas que escorrem devagar (um risco claro de 2 px de largura descendo 60 a 120 px em 4 a 7 s), sempre, mesmo sem o arquivo.
- **Árvores molhadas:**
  - no filtro da chuva: brilho −4% e contraste +5%;
  - na camada `fl-brilho`: um degradê frio em `screen` (de rgba(200,215,235,.25) no alto à esquerda até transparente), que dá o brilho de folha molhada.

### Neblina
- Duas faixas de `neblina.webp`, em alturas diferentes da faixa do meio (entre as árvores), com `screen` de 30% e de 45%.
- Em cada faixa, a imagem se repete lado a lado numa tira com o dobro da largura. A tira anda de 0 a −50% em loop contínuo, sem ida e volta: uma em 60 s, a outra em 90 s, em sentidos opostos. Como a imagem emenda sem costura, a volta do loop não aparece.

### Noite
- 6 vaga-lumes abaixo do horizonte: pontos de 3 px em #E9F59A, com brilho em `box-shadow`.
- Cada um percorre um caminho de 12 a 20 s e acende e apaga devagar, de 0 a 0,9 e de volta, em 3 a 5 s. Nunca pisca rápido.

### Pôr do sol e amanhecer
- 14 partículas de poeira dourada (de 1,5 a 2,5 px, rgba(255,220,170,.5)) flutuando devagar no feixe de luz: à direita no pôr do sol, no alto no amanhecer.

## 5. Critérios de aceite

1. **Baú:** os 3 quadros substituem o SVG, sem salto entre eles. A sequência segue a tabela, e o baú já aberto aparece aberto.
2. **Moeda:** realista de 24 px para cima, SVG abaixo disso. Gira uma vez quando o ouro entra e voa até o saldo quando ele está visível.
3. **Cupom:** realista, com "50%" e "metade do preço" alinhados ao papel, no baú e na Loja.
4. **Balanço:** as árvores balançam com a base e as sombras paradas, cada uma no seu ritmo, com a amplitude da fase.
5. **Mudança de fase e de estação:** anima uma vez e não repete ao recarregar.
6. **Chuva:** duas camadas, respingos, gotas no vidro, gotas escorrendo e árvores com brilho de molhado.
7. **Clima:** neblina passando sem emenda visível, vaga-lumes à noite e poeira no pôr do sol e no amanhecer.
8. **Desempenho:** a Floresta pausa fora da tela e com a aba oculta. A rolagem do Hoje e da Temporada fica fluida num iPhone recente, e o Lighthouse continua com Performance de 85 ou mais.
9. **Reduzir animações:** com o interruptor ou `prefers-reduced-motion`, tudo fica parado no estado final, inclusive a chuva, a neblina e as partículas.
10. **Contraste:** o texto sobre o cupom e sobre a cena continua em 4,5:1 ou mais.

## 6. Execução, com pausa

- **6a · Objetos e prêmios** (moeda, baú, cupom e as animações deles). Pausa, com vídeo curto ou sequência de prints do baú abrindo, no celular.
- **6b · Floresta viva** (balanço, mudança de fase, chuva, neblina, noite e poeira). Pausa, com prints das 5 luzes e um vídeo curto do balanço e da chuva.
- **Prazo:** a Temporada 1 começa em 03/01 de qualquer jeito. Se a 6b não estiver aprovada até 02/01, o app estreia com a 6a e a 6b entra logo depois, sem mexer na data.
