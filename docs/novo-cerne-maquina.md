# Novo Cerne · Etapa 3: máquina de escrever (30/12/2026)

Tela Escrever própria do Novo Cerne, com uma máquina verde-oliva realista, os ganchos saindo do lugar e o som gravado de uma Hermes 3000. O Antigo Cerne, a página do dia já salva, as regras de XP e o banco não mudam.

**Quando:** depois das Etapas 1 e 2 da revisão visual (prazo delas: 02/01). Se não estiver aprovada até 04/01, a estreia de 05/01 sai com a tela Escrever atual, e esta entra logo depois.

**Comportamento de referência:** `design/novo-cerne/maquina/index.html` (o modelo do estúdio, testado). Em dúvida, vale o que ele faz. Não copie os controles do estúdio: "Lento", "Digitar", "Ouvir uma linha" e o painel branco.

## Arquivos prontos (não gere nem trate imagem ou som)
- `public/maquina/*.webp`: 10 camadas da máquina, na medida da foto (1152 × 864).
- `public/maquina/hermes.flac`: todos os sons num arquivo só (374 KB).
- `design/novo-cerne/maquina/maquina.json`: os 38 ganchos (eixo, saída, cabeça, ponta), o centro de cada tecla, os tempos do movimento e os cortes do som.
- `design/novo-cerne/maquina/som.js`: som calculado, de reserva.

## Escolhas do Lucas (o padrão)
Cena Máquina · folha Creme lisa · letra Special Elite · tinta preta, fita nova · som Hermes 3000, sino claro, carro volta em toda linha · entrada por um cartão no Hoje.

## 1. Tela Escrever (`src/novo/maquina/`)
- No Novo Cerne, `/escrever` abre esta tela; no Antigo, a de hoje. Carregamento sob demanda.
- Reaproveite `usePagina` (texto, tempo, salvar a cada 5 s e ao sair), as medidas, `FecharPagina` (8 áreas), o histórico e a leitura de páginas antigas. Só o visual é novo.
- Fundo: sempre a paisagem Mesa (`public/fundos/mesa`), com a luz do relógio da revisão visual, seja qual for o fundo escolhido em Aparência.
- Topo: data em pílula, botão de som (ligado ou desligado) e botão "Opções". Embaixo, o cartão de medidas: palavras em 28 com "de 300 palavras" em 13, minutos e XP, a barra de 30 partes e "Fechar a página" (principal). No computador, o cartão fica à direita, com 400 px.
- Com o modo jogo desligado, nenhum XP aparece.
- Com o teclado do iPhone aberto, a máquina fica logo acima dele (`visualViewport`) e o cartão de medidas some. A barra de navegação some enquanto o campo está em foco.
- Páginas anteriores ficam em "Opções", junto da meta de palavras.
- A máquina e a folha ficam fora dos testes de escala de fonte e de grade de 8. O resto da tela segue a revisão visual.

## 2. Movimento
- **Camadas, de trás para a frente:** trilho; carro; folha; barra do papel; frente com teclado; leque; fita, guia e ganchos.
- **Gancho:** gira em volta do próprio eixo, do descanso ao ponto da batida: 52 ms para subir, 14 parado, 92 para voltar. O lugar dele no leque fica vazio enquanto voa. A letra só aparece no papel quando ele bate.
- **Letra com acento:** dois ganchos, 46 ms entre um e outro. **Maiúscula:** o cesto desce. **Ç** tem gancho e tecla próprios.
- **Fita:** sobe e cobre a letra na batida. **Teclas e barra de espaço:** afundam.
- **Carro:** anda com a folha a cada letra; ao parar de escrever por 1,5 s, volta ao centro para ler. No fim da linha e no Enter, corre de volta no tempo exato do som (`carro_s`: quando começa e quanto dura).
- **Fluidez:** 60 quadros por segundo digitando rápido. No canvas, nada de `filter` ou `shadowBlur`, resolução no máximo 2×, e só desenhe enquanto algo se move. Refaça só o parágrafo do cursor, como a máquina atual já faz.
- **"Reduzir animações":** sem ganchos, sem carro e sem batida; o texto aparece direto. O som continua.

## 3. Som
- `fetch` + `decodeAudioData` uma vez, no primeiro toque no campo. Toque os trechos com `AudioBufferSourceNode.start(quando, início, duração)`.
- **Letra:** 12 gravações, sorteadas sem repetir a anterior, com ±2,5% de velocidade e ±12% de volume. A batida está a 50 ms do começo do corte: comece o som junto com o gancho, e os dois chegam ao papel no mesmo instante.
- **Na cena Folha:** pule os primeiros 36 ms, para o som sair junto com a letra.
- **Acento:** duas batidas, a primeira com 60% do volume. **Espaço, apagar, volta do carro, sino e papel** têm cortes próprios. "Papel" toca ao abrir a página do dia vazia.
- **Sino:** quando faltam cerca de 5 letras para o fim da linha. Comece-o 90 ms depois do som da letra: tocando junto, a batida o encobre. Não baixe o volume dele (o Lucas achou baixo na primeira versão). A Special Elite não tem largura fixa: meça a posição real do cursor, não conte colunas.
- **Se o arquivo não carregar:** use o som calculado de `som.js`, sem aviso de erro.
- O som não toca com o iPhone no silencioso; o botão de som fica sempre à vista.

## 4. Opções
Folha de vidro escuro, com troca na hora:
- **Cena:** Máquina ou Folha (só o papel).
- **Folha:** Creme, Ofício, Antiga, Kraft, Avião, Noite; lisa ou pautada.
- **Letra:** Special Elite, Courier Prime, Cutive Mono, Plex Mono. Fontes `@fontsource`, licenças livres; baixe só a escolhida.
- **Tinta:** preta, azul, sépia, vermelha, verde; fita nova ou gasta.
- **Som:** Hermes 3000, Hermes abafada (a mesma gravação, grave e baixa), Portátil e Elétrica (calculadas); sino claro, suave ou sem; carro volta em toda linha ou só no Enter; volume.

Guarde tudo em `preferencias.escrever_efeitos.novo` (o campo já é JSON: **sem SQL**). O liga e desliga do som continua sendo `escrever_efeitos.som`, o mesmo do Antigo. Gravar uma opção não pode apagar as outras chaves, e o Antigo tem de ignorar `novo`.

## 5. Cartão "Escrever" no Hoje
- **Celular:** entre Hábitos e a rodada. Título "Escrever"; o número de palavras de hoje em 28 com "de 300 palavras"; uma tira de papel com o fim da última frase, na letra escolhida; botão "Continuar a página" (ou "Escrever a página", com ela vazia).
- **Computador:** ao lado da rodada, que cede uma das três colunas. Abaixo de 1280 px, sem a tira de papel. O Hoje continua cabendo numa tela a partir de 1180 × 730.
- O cartão é só um atalho: não entra na conta do anel do dia.
- "Escrever" continua também na folha do "…".

## 6. Sem internet
Ponha `maquina/**` no `globIgnores` e crie um cache próprio (CacheFirst). Baixe tudo na primeira abertura de Escrever. Sem as imagens, a tela abre na cena Folha.

## Pronto quando
- Digitar "Olá, ação e coração. São 10 horas!" sai certo no celular e no computador, com teclado físico e virtual, e com a autocorreção do iPhone.
- Colar um texto longo, apagar no meio e mover o cursor funcionam.
- Texto escrito no Antigo aparece no Novo, e o contrário, sem perda.
- 60 quadros por segundo digitando rápido, no celular.
- Contraste de 4,5:1 em todo texto, inclusive em cada par de folha e tinta. Par que não passar fica fora da escolha.
- Leitor de tela: o campo tem nome ("Escrever a página de hoje") e a máquina é decorativa.
- Testes novos: escolha sem repetição, sino pela posição real, opções gravadas sem apagar as outras. Suíte, tipos e montagem passando. O Antigo sem mudança.

**Pare e mande os prints:** celular (com e sem teclado) e computador, às 12h e às 21h30; as Opções; e o cartão no Hoje. Não publique na `mvp` sem o OK do Lucas.

## Origem do som
Gravação "supersuper_Typewriter.wav", de supersupernator, no Freesound (https://freesound.org/people/supersupernator/sounds/519622/), uma Hermes 3000, licença Creative Commons 0 (domínio público, sem crédito obrigatório). Escolhida e baixada pelo Lucas em 30/12; cortada pelo estúdio.
