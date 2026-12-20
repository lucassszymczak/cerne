# Prompt para o Claude Code — Cerne (ex-Planner, versão jogo), MVP

> O repositório `lucassszymczak/cerne` já traz tudo, colocado pelo estúdio em 20/12:
> - `CLAUDE.md` na raiz;
> - em `docs/`: `roteiro.md` (decisões e roteiro), este prompt (`prompt-mvp.md`) e `proxima-temporada.md`;
> - em `public/floresta/`: a arte da floresta (4 estações nas 5 luzes e a araucária completa);
> - em `design/`: as telas aprovadas, exportadas do canvas "Telas do Cerne · MVP". Cada tela tem a imagem (`.jpg`, em dobro) e o HTML com os valores exatos de CSS (`html/`).
>   - `design/mvp/`: as 12 telas do MVP;
>   - `design/temas/`: o Hoje nos 5 temas e depois de vencer o dia;
>   - `design/agenda-janela1/`: a Agenda, que **não** entra no MVP (Janela 1).
>
> As telas são a especificação visual; os números e textos são exemplos. Para começar, o Lucas cola: "Clone lucassszymczak/cerne, leia o docs/prompt-mvp.md e comece pela Etapa 0."

Você vai criar do zero o **Cerne**, o app pessoal do Lucas que transforma a vida em temporadas de 12 semanas, em que cada rodada planta uma árvore, e entregar o **MVP** entre 28/12/2026 e 02/01/2027. A Temporada 1 começa no domingo, 03/01/2027, e essa data não muda: se uma etapa atrasar, o que não couber vai para a Janela 1. A semana do app vai de domingo a sábado.

Leia primeiro o `CLAUDE.md`. Ele tem as regras que não se negociam: regras do jogo (preset Equilibrado), roda da vida, dados e RLS, máquina de escrever, identidade, efeitos, acessibilidade e o que não fazer.

## 1. Objetivo e público

- **Público:** só o Lucas. Ele usa o iPhone durante o dia e o computador (Windows, navegador) no trabalho, e dá cerca de 10 minutos por dia ao sistema.
- **Objetivo:** ao abrir, o Lucas vê a saudação e o Top 3 de hoje, e começa um bloco de foco com 1 toque. Ele sabe se o dia está vencido e quanto falta para vencer a rodada. À noite, fecha o dia e escreve na máquina de escrever. Na Temporada, vê a árvore da rodada crescer e a floresta da temporada se formar.
- **Rotina de uso:**
  - abertura de 2 min depois do treino da manhã;
  - blocos de foco durante o dia;
  - captura pelo Atalho;
  - fechamento à noite (humor, energia e três linhas escritas);
  - página livre no Escrever quando quiser;
  - fim de rodada na sexta ou no sábado.
- **Fora do MVP (ver o `CLAUDE.md`):**
  - Janela 1: Agenda (Mês, Folha do dia, Semana e Mural) com lembretes por notificação, Apex, contas recorrentes, agenda .ics;
  - Janela 2: Duet, widgets, álbum de conquistas, Biblioteca, PDF datilografado e "Levar ao mentor", loja de sementes;
  - as 5 espécies adiadas, quando a arte ficar pronta (só arquivos);
  - fim da T1: balanceador e brasão;
  - próxima temporada: a lista de `docs/proxima-temporada.md`.

## 2. Stack recomendada (a mais simples que resolve)

- **Vite + React 18 + TypeScript + React Router (`HashRouter`):** é a mesma stack do Apex, então o Lucas já conhece o fluxo.
- **Supabase** (`@supabase/supabase-js`): login por código de 6 dígitos, Postgres com RLS e a Edge Function `captura`. É o que sincroniza celular e computador, e o plano gratuito atende um usuário.
- **`idb`** para cache local e fila de alterações (offline primeiro). **`vite-plugin-pwa`** para instalar e abrir offline.
- **Apoio:**
  - `@fontsource/outfit`, a fonte Doto (só algarismos) e `@fontsource/courier-prime`, conforme o `CLAUDE.md`;
  - `@tabler/icons-react`;
  - `date-fns` (pt-BR, semana de domingo a sábado: `weekStartsOn: 0`, nunca a semana ISO).
- **Som:** Web Audio API, sem arquivos e sem biblioteca.
- **Transições entre telas:** View Transitions API onde houver; fade simples onde não houver.
- **Testes:** Vitest + Testing Library. RLS testado com dois usuários sintéticos.
- **Deploy:** GitHub Actions publicando `dist/` no GitHub Pages, com `base: '/cerne/'`.
- **Imagens da floresta:** arquivos WebP prontos em `public/floresta/`. Nenhuma biblioteca de imagem nem 3D: a cena é feita com `<img>`, máscara CSS e camadas de cor.

## 3. Mapa de telas

- **Celular:** barra inferior com Hoje, Missões, Foco, Escrever e Temporada. A Loja é uma aba dentro de Temporada e também abre pelo cartão de ouro do Hoje.
- **Computador (1024 px ou mais):** menu lateral com:
  - o nome e o botão "Anotar rápido ⌘K";
  - Hoje, Missões, Foco, Escrever, Temporada e Loja;
  - as 8 áreas com o nível de cada uma;
  - Ajustes no rodapé.
- **Anotar rápido em todas as telas:** botão `+`; no computador, também `⌘K`/`Ctrl+K` e a tecla N.

### Hoje: "o que fazer agora", em cartões

1. **Topo:** marca, `+` (Anotar rápido) e paleta (abre Aparência). O botão de calendário da Agenda só entra na Janela 1.
2. **Saudação:** "Bom dia, Lucas" (ou tarde e noite), a data e "Rodada 3 de 12 · dia 18 de 84 da temporada". Mostra "Pré-temporada" e "Semana leve" quando for o caso.
3. **Consistência:** grade da temporada (12 × 7) e 3 números: dias vencidos em %, dias da rodada e rodadas vencidas.
4. **Top 3 de hoje:**
   - o item 1 é a missão principal, com o botão "Começar foco · 90 min" e o secundário "45 min";
   - os itens 2 e 3 são linhas numeradas;
   - sem missão principal, mostra "Escolha o Top 3 de hoje", que leva à abertura.
5. **Seu dia:** medidor de XP (meia-lua de 0 ao teto de 40), "Missão principal" e "Rotina mínima (2 de 3)", o controle "Deslize para concluir a missão" e o que falta, por escrito. Ao vencer, o aviso "Dia vencido · +10 ouro".
6. **Rotinas:**
   - a rotina com quantidade em destaque (Leitura: número, 20 segmentos, "+1 página", "+5 páginas", "Desfazer");
   - as demais em linhas, separadas por combo da manhã, combo da noite e avulsas;
   - Completa/Mínima, "N de 7" e play.
7. **Placar:** nível e ouro (o ouro leva à Loja), barra de XP e a rodada em 7 círculos, de domingo a sábado ("2 de 5 · faltam 3").
8. **Projetos:** as 3 vagas, cada uma com anel e "fase 2 de 4"; a vaga livre leva ao ritual de largada.
9. **Ritual da vez:**
   - "Abertura" pela manhã, até ser concluída;
   - "Fechamento" a partir das 19h;
   - "Fim de rodada" de sexta, a partir das 12h, até sábado;
   - "Abertura da temporada" em 03/01, com a escolha da primeira árvore;
   - "Chegou o outono" (e o inverno e a primavera) na abertura do domingo em que a estação muda.

Ação principal: **Começar foco**.

### Missões

- **Anotar rápido** no topo: Enter envia para a Caixa de entrada.
- **Filtros (chips):** Caixa de entrada (com contagem), Hoje, Abertas, Projetos e Fila de ideias.
- **Triagem:** cada item pede a área (8 chips) e o destino: Top 3 de hoje, outro dia, projeto, fila de ideias ou apagar.
- **Missão:** título, notas, área, data, projeto e fase, "Colocar no Top 3" (posição 1, 2 ou 3) e "Focar nesta missão".
- **Projetos:**
  - as 3 vagas;
  - "Iniciar largada" só com vaga livre; sem vaga, explica e oferece a fila;
  - detalhe com fases, missões, data de fim, "Concluir fase" e "Concluir projeto" (pede o aprendizado em uma linha);
  - "Arquivar".
- **Ritual de largada (4 passos):**
  1. objetivo;
  2. data de fim e entrega mínima;
  3. fases (de 2 a 6);
  4. primeira ação de até 2 minutos, que vira missão de hoje.

  A área é obrigatória.
- **Fila de ideias:** título e nota; "Promover a projeto" abre a largada.

Ação principal: **Anotar rápido**.

### Foco

- **Escolha:** 90 ou 45 min, ligado a uma missão, rotina ou projeto (ou foco livre, com a área).
- **Durante o bloco:**
  - timer de cozinha (veja o `CLAUDE.md`): mostrador de 0 a 90, botão que encaixa em 45 ou 90 e volta girando até o zero, o tempo em Doto, a missão ou rotina e a área;
  - "Sessões da semana" com o XP de cada bloco;
  - "Pausar/Continuar" (principal) e "Encerrar" (secundário);
  - interruptores "Manter a tela acesa" (padrão ligado, Wake Lock) e "Som no fim".
- **Tempo:** calculado pelo horário de término gravado. Recarregar, bloquear a tela ou trocar de aba não perde tempo. Se acabar com o app em segundo plano, ao voltar aparece "Bloco concluído às 10:25".
- **Bloco encerrado antes do fim:** conta os minutos inteiros de 10 em 10 (34 min = +3 XP), dentro do teto do dia.
- **Bloco ligado a uma rotina em minutos:** soma os minutos na rotina.
- **Fim do bloco:** XP ganho (o número sobe), "Concluir missão?" e "Próximo bloco".

Ação principal: **Iniciar bloco**.

### Escrever

- **A página de hoje** na máquina de escrever, conforme o `CLAUDE.md`: folha, Courier Prime, efeitos com interruptores, contador de palavras, meta de 300, tempo e XP.
- **Barra da folha:** data, interruptor de som sempre à vista, "Tela cheia" e "Fechar a página".
- **"Fechar a página":** pede a área do XP (8 chips) e mostra o XP ganho. A página continua editável no mesmo dia.
- **Histórico:** lista de páginas por data, com o número de palavras. Abrir uma página antiga mostra a folha só para leitura.

Ação principal: **Fechar a página**.

### Temporada (com a aba Loja)

**Aba Temporada**
- **Floresta no topo** (veja o `CLAUDE.md`, seções Floresta): a cena realista da temporada atrás do título e das abas, na luz do tema em uso, com as árvores plantadas e a da rodada marcada "Esta rodada".
  - Por cima, o cartão "Esta rodada": espécie e fase, "2 de 5 dias vencidos · faltam 3 para virar árvore", 5 segmentos, árvores adultas e o link "Ver a floresta".
  - "Ver a floresta" abre a **tela cheia**: voltar, título, estação e luz, botão de sol (Aparência), fileira das 5 luzes para trocar na hora e o mesmo cartão embaixo.
- **Passe:** 12 rodadas, marcos 4, 8 e 12 com a recompensa escrita, semanas leves marcadas e "Faltam 2 rodadas vencidas para o marco da semana 8".
- **Rodadas:** tabela com dias vencidos, resultado e ouro ganho.
- **Consistência:** grade 12 × 7.
- **Roda da vida:** o corte do tronco com as 8 áreas (cada anel são 40 XP) e a tabela de XP e nível.
- **Coringas:** "1 de 2 usados em janeiro", com "Usar coringa" para hoje ou ontem (se não vencidos).
- **Fim de rodada** (de sexta a sábado), em 6 passos:
  1. placar e ouro da semana;
  2. % de cada rotina na semana, em barras;
  3. "O que funcionou?" e "O que travou?";
  4. missão principal de domingo;
  5. árvore da próxima rodada (tela Árvore da rodada, abaixo);
  6. com a rodada vencida, o baú (+20 ouro, +40 ouro ou cupom de metade do preço), com confete. Sem o ritual, o baú abre no domingo.

**Árvore da rodada** (passo 5 do fim de rodada; também na abertura de domingo, se ninguém escolheu)
- Prévia grande da espécie escolhida, nome, nome científico, como ela fica na estação em que a rodada acontece ("No outono: …") e o que muda ao longo do ano.
- As 4 fases em miniatura, com a regra escrita.
- Grade das 6 espécies livres; a escolhida com borda `--acc`. Sem arte, silhueta tracejada e "arte em produção", sem poder ser escolhida. No lançamento só a araucária tem arte (decisão de 18/12), então ela já vem escolhida.
- Linha bloqueada: "Mais espécies na loja de sementes, por 150 ouro cada. Chega na Janela 2."
- Botão principal "Plantar araucária no domingo" e a regra: "Sem escolha até a abertura de domingo, nasce de novo a última espécie plantada."

**Aba Loja**
- Saldo de ouro e itens com preço. A loja já vem com os 6 itens do Lucas (veja o `CLAUDE.md`).
- Cupons do baú no topo, com "Usar cupom": o item mostra o preço cortado e a metade.
- "Resgatar" com confirmação ("Resgatar Livro novo por 200 ouro?") e desfazer em até 24 h.
- Histórico de resgates.
- "Editar loja".
- Prêmio da temporada no topo, com o progresso do marco 12.

### Rituais (abrem do Hoje)

- **Abertura (2 min):**
  1. triar a Caixa de entrada;
  2. montar o Top 3 de hoje.
- **Fechamento (1 a 3 min):**
  1. humor (5 carinhas desenhadas, com palavras);
  2. energia (controle de arrastar);
  3. três linhas na máquina de escrever;
  4. status do dia, com "Usar coringa" se fizer sentido.

### Aparência (paleta no Hoje, sol da Floresta e rodapé do menu)

- **Luz da cena:** 5 opções, cada uma com a miniatura do cenário, "Tema · luz" e descrição: Brasa · pôr do sol (padrão), Ametista · amanhecer, Meia-noite · noite, Petróleo · neblina, Grafite · chuva. A troca vale na hora para o app e para a floresta, e fica salva.
- **Estação:** Verão (rodadas 1–3), Outono (4–6), Inverno (7–9) e Primavera (10–12), com a atual marcada. Só informa: muda sozinha dentro da temporada, e toda temporada recomeça no verão.
- Interruptor "Reduzir animações".

### Ajustes (ícone no Hoje e no rodapé do menu)

- **Rotinas:** criar e editar versões, área, meta numérica (completa, mínima e unidade), "conta para o dia" (de 1 a 3), combos e ordem.
- **Temporada:** datas, semanas leves, recompensas dos marcos e prêmio. A T1 já vem configurada.
- **Escrever:** interruptores dos efeitos e meta de palavras.
- **Captura:** gerar ou revogar o token e o passo a passo do Atalho.
- **Foco:** duração padrão, som e tela acesa.
- **Dados:** "Baixar meus dados" (JSON) e "Importar backup".
- **Conta e Sobre:** versão, última sincronização e espaço usado no plano gratuito.

### Primeiro acesso

- Login com e-mail e código.
- Configuração em 4 passos. Tudo já vem preenchido com a lista do Lucas (veja o `CLAUDE.md`); ele só confere e ajusta:
  1. rotina mínima: Treino, Oração e Leitura, com as versões completa e mínima;
  2. combos: manhã (Treino → Oração → Leitura) e noite (Conversa sem tela e Brincar com os filhos);
  3. conferir os 6 itens da loja, que já vêm preenchidos;
  4. conferir os marcos, que já vêm preenchidos: semana 4 (+100 ouro e uma conquista), semana 8 (+150 ouro e uma conquista) e o prêmio da temporada (viagem em família, para lazer ou para uma prova de corrida de rua).
- A T1 vem pré-configurada: de domingo, 03/01, a sábado, 27/03/2027, com as semanas leves 4 (24 a 30/01) e 8 (21 a 27/02). Antes de 03/01, o app está em pré-temporada e a floresta mostra só o cenário vazio. Na abertura da temporada, em 03/01, o Lucas escolhe a primeira árvore.

## 4. Componentes e comportamentos

- **Base visual:** tokens dos 5 temas em `src/ui/temas.css`, trocados por `data-tema` na raiz; cartão de vidro, barra flutuante e botões como componentes únicos.
- **Componentes:** os do `CLAUDE.md` (cartão de vidro, saudação, grade de consistência, Top 3, medidor do dia, deslizar para concluir, status do dia, rotina com quantidade, linha de rotina, placar, anel de projeto, floresta, árvore da rodada, passe, roda da vida, timer de cozinha, ritual, carinhas de humor, energia em segmentos, item da loja, interruptor, seletor de luz, ícones com brilho, aviso de conquista, confete e botões).
- **`Floresta`:** componente único, usado no topo da Temporada e na tela cheia. Recebe a luz, a estação, a lista de plantios com a fase de cada um e o tamanho da área. A montagem segue o `CLAUDE.md` (posição pela grade de 12 lugares, altura pela perspectiva, luz em camadas com máscara, bruma, sombras).
- **`MaquinaDeEscrever`:** componente único, com as propriedades modo (`pagina`, `fechamento`, `leitura`), meta e efeitos. Usado em Escrever, no fechamento e na tela cheia.
- **Motor do jogo em `src/jogo/`:** funções puras, sem React nem Supabase. Recebem os registros e devolvem:
  - dia vencido;
  - Top 3;
  - XP do dia, com teto e por área, incluindo a escrita;
  - níveis;
  - rodada;
  - passe;
  - ouro e saldo;
  - coringas disponíveis;
  - % por rotina na semana;
  - fase da árvore de cada rodada e estação de cada rodada.

  A interface só lê o resultado.
- **Efeitos e transições:** exatamente a tabela do `CLAUDE.md`, todos desligados com `prefers-reduced-motion`.
- **Sincronização:**
  - toda gravação vai ao IndexedDB e à fila, depois ao Supabase;
  - Realtime atualiza o outro aparelho;
  - indicador discreto: "Sincronizado há 2 min" ou "Sem internet: N alterações aguardando".
- **Estados vazios com convite:** "Escolha o Top 3 de hoje", "Caixa de entrada vazia", "Vaga livre · iniciar largada" e "Sua primeira página começa aqui".
- **Explicação de termos:** na primeira vez que aparecem Dia vencido, Rodada, Passe, Coringa, Combo, Versão mínima e Top 3, uma linha com "Entendi".

## 5. Responsividade, acessibilidade e desempenho

- **Celular primeiro (de 360 a 430 px).** A partir de 768 px, 2 colunas no Hoje. A partir de 1024 px, menu lateral e grade de 12 colunas. Referência do computador: 1440 px.
- **Acessibilidade:** a seção inteira do `CLAUDE.md`.
- **Desempenho:**
  - JS inicial de até 220 KB gzip; a Courier Prime carrega só na tela Escrever e no fechamento; a Doto vai só com os algarismos;
  - desfoque (`backdrop-filter`) só nos cartões de primeiro nível e na barra; a rolagem do Hoje fica fluida num iPhone recente;
  - o Hoje aparece em menos de 1 s a partir do cache, num iPhone recente;
  - abre offline;
  - digitar na máquina de escrever não trava: até 5.000 palavras sem atraso perceptível (renderize só os parágrafos que mudaram).

## 6. Critérios de aceite (todos verificáveis)

1. Login por código funciona no app instalado no iPhone e no computador. Uma alteração num aparelho aparece no outro em até 5 s, com internet.
2. Sem internet, funcionam:
   - criar e concluir missões;
   - marcar rotinas e somar quantidades;
   - fazer blocos de foco;
   - escrever a página.

   Ao reconectar, tudo sincroniza sem duplicar (teste da fila).
3. O teste de RLS com dois usuários sintéticos prova que um não lê nem grava os dados do outro, em todas as tabelas.
4. **Motor do jogo com teste para cada regra**, usando um conjunto de dados documentado em `docs/regras-dados-teste.md`:
   - dia vencido (com e sem coringa);
   - Top 3 (a posição 1 é a principal);
   - teto de 40 XP;
   - combo +50% arredondado para cima;
   - principal +5 no lugar de +3;
   - foco de 10 em 10 min;
   - escrita +1 a cada 100 palavras, na área escolhida;
   - curva de nível `100 + 20 × n`;
   - rodada com 5 de 7 e com 3 de 7 nas semanas leves;
   - passe com 3, 6 e 9;
   - ouro de 10, 30 e 50, e +100 e +150 nos marcos 4 e 8;
   - baú: só com rodada vencida, sorteio fixo por semana, um dos 3 prêmios, cupom de 50% arredondado para cima, válido até o fim da temporada e devolvido se o resgate for desfeito;
   - prêmio da temporada: versão completa com 9 rodadas vencidas ou mais, versão mínima com menos;
   - fase da árvore: 0 dias, semente; 1 a 2, broto; 3 a 4, muda; rodada vencida, árvore (na semana leve: 0, 1, 2 e 3); o coringa conta; rodada encerrada sem vencer fica como muda; sem escolha, repete a última espécie;
   - rodada de domingo a sábado (nunca a semana ISO);
   - estação pela rodada: 1 a 3 verão, 4 a 6 outono, 7 a 9 inverno, 10 a 12 primavera, recomeçando no verão a cada temporada;
   - saldo nunca negativo;
   - 2 coringas por mês;
   - pré-temporada que não conta;
   - % por rotina na semana.
5. O banco garante uma única posição 1, 2 e 3 por dia, e nunca 4 projetos ativos. A largada fica bloqueada com explicação, no app e no banco.
6. **Foco:**
   - recarregar a página e trocar de aba não alteram o término (teste com relógio simulado);
   - bloco interrompido conta os minutos inteiros de 10 em 10;
   - o play da rotina abre o bloco ligado a ela;
   - o botão do timer de cozinha só encaixa em 45 ou 90 e volta girando conforme o tempo passa;
   - Wake Lock funciona no iPhone; sem suporte, o interruptor some com uma explicação.
7. **Máquina de escrever:**
   - funciona com o teclado do iPhone (acentos e autocorreção) e no computador;
   - cada interruptor de efeito liga e desliga o que promete;
   - o sino toca quando faltam cerca de 5 caracteres para o fim da linha visível, no celular e no computador;
   - a página salva sozinha a cada 5 s e sobrevive a recarregar sem internet;
   - "Fechar a página" pede a área e soma o XP dentro do teto;
   - com `prefers-reduced-motion`, não há batida nem cursor piscando.
8. **Captura:** um `POST` na função `captura` com o token cria a missão na Caixa de entrada em até 5 s. Token errado ou revogado recebe `401`. O token fica só como hash.
9. Os efeitos seguem a tabela do `CLAUDE.md`. Confete e aviso de conquista aparecem só nos 3 casos, e nunca com `prefers-reduced-motion`.
10. "Baixar meus dados" gera um JSON com todas as tabelas, incluindo as páginas. "Importar backup" restaura sem duplicar.
11. Uma única ação em degradê por tela; nenhum emoji, planta, foto ou ícone de terceiros; tokens só por variável; `--gold` só no ouro. Placar, passe, consistência e status sempre com palavras.
12. Lighthouse no celular: Performance de 85 ou mais, Acessibilidade de 95 ou mais e Boas práticas de 90 ou mais.
13. PWA instalável, com o ícone dos anéis do tronco, `theme-color` igual ao `--bg0` do tema em uso e o título "Cerne".
14. Nenhum contador de dias seguidos, nenhuma perda de XP ou ouro por falha e nenhuma mensagem de cobrança em todo o app.
15. **Temas:** os 5 trocam em Aparência na hora, sem recarregar; a escolha sobrevive a fechar o app e chega ao outro aparelho; o texto passa em 4,5:1 nos 5 (relatório em `docs/contraste.md`). Sem `backdrop-filter`, os cartões ficam opacos e legíveis.
16. **Deslizar para concluir:** funciona por arraste, por toque e pelo teclado (Enter e Espaço), e tocar de novo desfaz. "Reduzir animações" desliga as animações como o `prefers-reduced-motion`.
17. **Floresta:**
    - o topo da Temporada e a tela cheia mostram o cenário da luz do tema em uso e as árvores da temporada na fase certa, com a luz, a bruma e as sombras do `CLAUDE.md`;
    - trocar a luz passa em 700 ms; com "Reduzir animações", troca na hora e a chuva fica parada;
    - só o cenário da luz em uso é baixado ao abrir;
    - sem a arte de uma espécie ou variante, aparece o substituto e nada quebra;
    - escolher a espécie no fim de rodada grava em `plantios` e aparece como semente no domingo;
    - a estação troca no domingo das rodadas 4, 7 e 10; sem o cenário de uma estação, a cena continua na anterior;
    - a araucária adulta usa `arvore-pinhas` nas rodadas 4 a 9 (outono e inverno) e a imagem base nas outras.

## 7. Execução em etapas, com pausa para revisão

Trabalhe numa branch (`mvp`). Ao fim de cada etapa, **pare** e mostre ao Lucas o que mudou: prints do celular e do computador, os critérios atendidos e os pontos em aberto. **Espere o OK antes de seguir.** Não faça commit nem push sem ele pedir.

- **Etapa 0 · Fundação (28/12)**
  - Projeto Vite, deploy no GitHub Pages e PWA básico. O repositório foi criado privado em 20/12, e o GitHub Pages grátis exige repositório público: peça o OK do Lucas antes de mudar a visibilidade.
  - **Supabase:**
    - em 20/12 a conta do Lucas só tinha o projeto `apexrun` (conferido pelo estúdio), e não existe Planner antigo para substituir;
    - mostre que será criado o projeto `cerne` (região `sa-east-1`, plano gratuito) e só crie com o OK dele;
    - para criar o projeto, aplicar as migrações e publicar a função, guie o Lucas no `supabase login` quando precisar, como no Apex;
    - não toque no `apexrun`.
  - SQL das tabelas, do enum `area`, dos índices únicos e do RLS em `supabase/migrations/`. **Mostre para aprovação antes de aplicar.**
  - Login por código, cache local, fila e Realtime. Testes de RLS e da fila.
  - Pausa.
- **Etapa 1 · Motor do jogo (29/12)**
  - `src/jogo/` com todas as regras e os testes do critério 4, mais `docs/regras-dados-teste.md`.
  - Pausa, com a tabela de casos testados.
- **Etapa 2 · Hoje, Missões e Projetos (30/12)**
  - Tokens dos 5 temas (só o Brasa ligado por enquanto), fontes, fundo com brilho, cartão de vidro, menu lateral e barra flutuante, transição entre telas, Anotar rápido em todas as telas.
  - Hoje em cartões (saudação, consistência, Top 3, Seu dia com medidor e deslizar, placar, projetos).
  - Missões (caixa de entrada, triagem, projetos, ritual de largada, fila de ideias).
  - Pausa.
- **Etapa 3 · Rotinas, Foco e rituais (31/12)**
  - Cartões de rotina (quantidade, play, combos, N de 7) e timer de cozinha 90/45 com Wake Lock.
  - Abertura, fechamento (humor, energia, status) e fim de rodada (% por rotina).
  - Primeiro acesso.
  - Pausa.
- **Etapa 4 · Escrever (01/01)**
  - `MaquinaDeEscrever` com efeitos, som, medidas, salvamento e histórico.
  - Uso no fechamento e em tela cheia.
  - Critério 7.
  - Pausa.
- **Etapa 5 · Temporada, Loja, captura e acabamento (02/01)**
  - Floresta (topo e tela cheia), Árvore da rodada, passe, rodadas, Roda da vida, coringas e Loja, com cupons.
  - Baú no fim de rodada e conquistas registradas (o álbum fica para a Janela 2).
  - Aviso de conquista, confete e demais efeitos da tabela.
  - Edge Function `captura` e Ajustes. Exportar e importar.
  - Aparência: luz da cena (os 5 temas), estação e "Reduzir animações".
  - **Se o dia apertar, nesta ordem:** primeiro o app lança só com o Brasa, a luz de pôr do sol (a troca de tema vai para a Janela 1); depois, a tela cheia da floresta vai para a Janela 1 (o topo da Temporada fica); por último, o baú volta para a Janela 2. O resto da etapa vem antes.
  - Acessibilidade (contraste nos 5 temas), Lighthouse e checagem dos 17 critérios.
  - Pausa final.
  - Em 03/01 (domingo) o Lucas abre a Temporada 1.
  - A obra tem um dia a menos desde que a T1 passou para 03/01 (decisão de 18/12): se apertar, vale a ordem de corte acima, sem negociar a data.

## 8. O que o Lucas prepara antes

- O repositório `lucassszymczak/cerne` já existe (criado em 20/12, privado), com o kit do estúdio no primeiro commit.
- Acesso ao painel do Supabase, para aprovar a criação do projeto `cerne` e fazer o `supabase login` quando o Claude Code pedir. A chave secreta (service role) nunca vai para o app nem para o chat.
- A arte já está em `public/floresta/` (as 4 estações nas 5 luzes e a araucária nas 4 fases, com as pinhas). As outras 5 espécies foram adiadas pelo Lucas em 18/12 e entram quando a arte ficar pronta, só como arquivos.
- O iPhone à mão na Etapa 0 (login no app instalado), na Etapa 4 (testar a máquina de escrever com o teclado) e na Etapa 5 (montar o Atalho).
- A lista inicial está completa desde 18/12: rotina mínima, combos, loja, marcos, baú e prêmio da temporada. Tudo vem pré-preenchido no primeiro acesso, para o Lucas só conferir.
- Custo zero: não crie nem sugira serviço pago.
