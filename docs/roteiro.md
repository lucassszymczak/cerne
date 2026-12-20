# Cerne (ex-Planner Jogo) — decisões e roteiro do MVP (dez/2026)

**Status:**
- Roteiro aprovado em 17/12, com as regras do preset Equilibrado e as escolhas sobre o vídeo de referência (seção 9).
- Em 18/12:
  - visual trocado para vidro escuro com 5 temas (seção 10);
  - Agenda, mural e lembretes aprovados para a Janela 1 (seção 11);
  - **nome Cerne, com a floresta realista no lugar do cume** (seção 13);
  - **semana de domingo a sábado, T1 a partir de 03/01 e estações simuladas dentro da temporada** (seção 13). As datas antigas das seções 9 a 12 (4/1, 25 a 31/1, 22 a 28/2) valem só como histórico.
- Em 20/12: repositório `lucassszymczak/cerne` criado pelo Lucas (privado), com o kit do estúdio no primeiro commit: regras, roteiro, prompt do MVP, arte da floresta e telas exportadas. A obra começa em 28/12 no Claude Code.

Produção: `Planner_CLAUDE-md_2026-12`, `Planner_Prompt-ClaudeCode-MVP_2026-12` e `Cerne_Kit-prompts-arte_2026-12`. Os nomes dos arquivos continuam com "Planner" para não quebrar as referências.
**Projeto pessoal.** Origem: Livro de decisões do Planner (escolhas de 17/12/2026).

## 1. Decisões do livro

**Fundamentos**
- Ponto de partida: app novo do zero
- Tema: temporadas esportivas
- Mapa da vida: roda da vida (8 áreas)
- Pontos: dia vencido + duas moedas (XP e ouro)
- Lançamento: MVP em 7 dias

**Mecânicas**
- Motor: passe de temporada, níveis e XP, álbum de conquistas
- Projetos: ritual de largada + 3 vagas
- Foco: bloco de 90 min + blocos na agenda
- Rotinas: combos, N de 7, versão mínima
- Recompensas: loja real, prêmio de temporada, baú surpresa
- Dia ruim: sem punição, coringas, semana leve
- Rituais: abertura e fechamento, fim de rodada, fim de temporada

**Forma**
- Plataforma: app próprio instalável (GitHub Pages + Supabase grátis)
- Visual: vidro escuro + jogo, 5 temas, Brasa como padrão (seção 10; até 17/12 era executivo + jogo)
- Tela Hoje: uma coisa só + painel de jogo
- Identidade: ficha de atributos + brasão por temporada
- Comemoração: microanimações + confete

**Integrações**
- Captura: Atalho do iPhone + falar com o Duet
- Avisos: agenda assinada (.ics), push do app, widget do Claude
- XP automático: treinos do Apex, minutos de foco, contas em dia
- Automação: funções agendadas do Supabase, rotinas do Claude e do Duet, Atalhos
- Claude e Duet: quebra-projetos, mestre do jogo, balanceador

**Respostas rápidas:** Planner das 4 fases: não lembra · calendário do iPhone: iCloud · tempo por dia: 10 min · quem joga: só ele · plano do Claude: Pro.

## 2. O que o estúdio conferiu e ajustou

1. **O app novo substitui o Planner de novembro.** Conferido pelo conector em 17/12: a conta do Supabase tem só o projeto `apexrun` (com a função `garmin`), sem nenhuma tabela do Planner. Também não há repositório público do Planner no GitHub. Não há o que substituir: na Etapa 0 do MVP, com o OK do Lucas, cria-se o projeto `cerne` (região `sa-east-1`), o 2º e último projeto gratuito; em 20/12 a vaga continuava livre. Ele não deve ser criado antes, porque o plano grátis pausa projetos sem uso por 7 dias. O `apexrun` não é tocado. O esquema entra por migrações versionadas no repositório. Do Planner antigo ficam só os tokens visuais e o login por código; ficam fora as folhas do caderno e a foto, os frameworks e o Pomodoro 25/5.
2. **Calendário iCloud.** Não encontrei conector oficial de iCloud para o Claude (Google Agenda tem). [VERIFICAR] Consequência: o briefing do Duet usa os dados do próprio app (missões, blocos, projetos), não os compromissos do iCloud. Os blocos de foco vão do app para o iPhone pelo .ics assinado, não o contrário.
3. **Contas em dia.** O app não lê o calendário do iPhone. Os vencimentos viram missões mensais recorrentes no próprio app, criadas por função agendada; pagar é 1 toque. Os lembretes que já estão no calendário continuam.
4. **Sem chefões.** Não foram escolhidos. O Hoje mostra os 3 projetos ativos com barra de progresso por fases, e o quebra-projetos devolve fases e primeira ação.
5. **Coringa.** Com N de 7, o coringa protege o dia vencido (doença, viagem, plantão): 2 por mês, usados até o fechamento do dia.
6. **Bloco de 90 min.** Não cabe em dia de reunião. Proposta: versão mínima de 45 min, a mesma regra das rotinas.
7. **Plano Pro.** Duet, widget e rotinas consomem o limite do plano. Proposta: 1 briefing por dia + 1 rotina na sexta, sem check-ins de hora em hora.
8. **Muitas recompensas** (passe, níveis, álbum, loja, prêmio, baú, confete). Ficam todas no desenho, mas o MVP leva só o núcleo; o álbum entra na Janela 2. O baú foi adiantado para o MVP pelo Lucas em 18/12 (seção 12).

## 3. Regras do jogo v1 (preset Equilibrado, escolhido pelo Lucas em 17/12)

- **Dia vencido:** missão principal feita + rotina mínima feita.
- **Rodada:** semana de domingo a sábado (mudou em 18/12). Vencida com 5 dias vencidos (3 nas semanas leves 4 e 8).
- **Temporada:** 12 rodadas. T1 de domingo, 3/1, a sábado, 27/3/2027.
- **Passe:** marcos nas semanas 4, 8 e 12, liberados com 3, 6 e 9 rodadas vencidas. O marco da semana 12 é o prêmio da temporada (75% das rodadas).
- **XP** (nunca cai; vai para a área da roda): rotina +1 (combo completo +50%), missão +3, missão principal +5, cada 10 min de foco +1, fase de projeto +10, projeto concluído +25. Teto de 40 XP por dia.
- **Nível:** cada nível custa 100 + 20 × nível atual em XP. O balanceador revisa no fim da T1.
- **Ouro:** dia vencido +10, rodada vencida +30, projeto concluído +50, marco da semana 4 +100, marco da semana 8 +150. Preços da loja definidos pelo Lucas. Referência: uma semana perfeita rende 100 de ouro, fora o baú.
- **Baú:** cada rodada vencida abre um baú com +20 ouro, +40 ouro ou cupom de metade do preço de um item da loja (sorteio fixo por semana).
- **Coringas:** 2 por mês.
- **Projetos:** 3 vagas. Só entra com o ritual de largada (objetivo, data de fim, entrega mínima, primeira ação de 2 min). Ideia nova vai para a fila.
- **Sem punição:** nada se perde, nunca.
- **Confete:** só em rodada vencida, marco do passe e projeto concluído. No resto, microanimações.

**Roda da vida (8 áreas, aprovadas em 17/12):** Trabalho, Conhecimento, Finanças, Corpo, Marido, Pai, Fé, Lazer.
**Área automática:** treino → Corpo; contas → Finanças; missão dentro de projeto herda a área do projeto; captura entra sem área e é definida na abertura do dia, com 1 toque.

## 3a. Presets de regras (avaliados; escolhido: Equilibrado)

Todos mantêm a tabela de XP e o ouro da seção 3, salvo onde indicado. Nas semanas leves (4 e 8), a meta da rodada sempre cai.

| Preset | Dia vencido | Meta da rodada | Prêmio da temporada | Coringas/mês |
|---|---|---|---|---|
| Leve | missão principal **ou** rotina mínima | 4 de 7 (2 nas leves) | 8 de 12 rodadas | 3 |
| Equilibrado | missão principal **e** rotina mínima | 5 de 7 (3 nas leves) | 9 de 12 | 2 |
| Progressivo (recomendado) | missão principal e rotina mínima | 4 de 7 nas semanas 1–3, 5 de 7 nas 5–7, 6 de 7 nas 9–11, 3 de 7 nas leves, 5 de 7 na 12 | 9 de 12 | 2 |
| Desafio | missão principal, rotina mínima e 1 bloco de foco de 45 min ou mais | 6 de 7 (4 nas leves) | 10 de 12 | 1 |
| Entregas | missão principal e rotina mínima | 5 de 7 (3 nas leves) | 9 de 12 + 2 projetos concluídos | 2 |

- **Entregas:** ouro só por projeto (fase +20, projeto concluído +60); fase vale +20 XP e projeto concluído +50 XP.
- **Marcos do passe:** Leve 2/5/8; Equilibrado, Progressivo e Entregas 3/6/9; Desafio 3/7/10 rodadas vencidas.

## 4. Mapa do app (celular primeiro, barra inferior com 5 itens)

| Tela | O que mostra | Ação principal |
|---|---|---|
| Hoje | Cartões: saudação, consistência, Top 3 de hoje, Seu dia (medidor de XP e deslizar para concluir), rotinas (com quantidade e play), placar, projetos com anéis, ritual da vez | Começar foco |
| Missões | Caixa de entrada, triagem, Top 3, projetos (3 vagas + fila de ideias), ritual de largada | Anotar rápido |
| Foco | Cronômetro de 90 ou 45 min ligado a missão, rotina ou projeto | Iniciar bloco |
| Escrever | Máquina de escrever: página do dia, efeitos, palavras, meta e XP; histórico de páginas | Fechar a página |
| Temporada (aba Loja) | Floresta no topo (cartão "Esta rodada" e tela cheia), passe, rodadas, consistência, Roda da vida, coringas; na aba Loja, saldo, recompensas e prêmio | Ritual da vez / Resgatar |

No computador, menu lateral com as 6 seções, as 8 áreas e o nível de cada uma, e "Anotar rápido ⌘K".

- **Rituais** (abrem a partir do Hoje): abertura (2 min), fechamento (1 min), fim de rodada (de sexta, 12h, a sábado; 20 min), fim de temporada.
- **Aparência:** luz da cena (os 5 temas), estação e "Reduzir animações".
- **Ajustes:** áreas, rotinas e combos, tabela de pontos, loja, coringas.

## 5. Jornada de um dia (cerca de 3 min de sistema + 20 min às sextas)

- **Depois do treino:** abertura de 2 min — escolher a missão principal e triar a caixa de entrada.
- **Durante o dia:** blocos de foco; captura pelo Atalho (Siri ou Botão de Ação).
- **À noite:** fechamento de 1 min — conferir rotinas, usar coringa se precisar, ver o dia vencido.
- **Sexta ou sábado:** fim de rodada — placar, ouro, árvore da próxima rodada e planejamento da semana, que começa no domingo.

## 6. Fases e datas

- **MVP (28/12 a 2/1, em 6 etapas):**
  - as 5 telas (Hoje, Missões, Foco, Escrever, Temporada com Loja) e os rituais;
  - regras v1;
  - app instalável, login por código, Supabase e uso offline;
  - Atalho de captura;
  - máquina de escrever;
  - efeitos e transições da seção 9.
  - Visual: vidro escuro com 5 temas (seção 10), Outfit e Doto, sem plantas e sem emoji.
  - Se atrasar, o que não couber vai para a Janela 1; 3/1 não muda.
- **Janela 1 (semana 4, 24 a 30/1):**
  - Agenda: Mês, Folha do dia, Semana e Mural (seção 11);
  - lembretes com notificação no celular (push do app);
  - treinos do Apex viram XP de Corpo;
  - contas recorrentes;
  - .ics dos blocos de foco.
- **Janela 2 (semana 8, 21 a 27/2):**
  - Duet como mestre do jogo (briefing diário) e captura por voz;
  - widgets do Hoje e do bloco de foco;
  - álbum de conquistas;
  - Biblioteca;
  - PDF datilografado e "Levar ao mentor de escrita";
  - loja de sementes (espécies novas por 150 ouro).
- **Arte das estações:** entregue em 18/12 (seção 13).
- **Fim da T1 (27/3):** balanceador (Claude revisa pesos de XP e ouro com os dados), brasão T1, retrospectiva e lista da T2.
- **Quebra-projetos:** desde o primeiro dia, no chat, durante o ritual de largada.

## 7. A verificar

- Conferido em 17/12: o Supabase tem só o `apexrun`; não existe Planner antigo.
- [VERIFICAR] Duet lendo o Supabase pelo conector, com acesso só de leitura.
- [VERIFICAR] Duet e calendário iCloud.
- [VERIFICAR] Widget do Claude: iPhone com iOS 26.4 ou mais novo.
- [VERIFICAR] Limites das funções agendadas no plano grátis do Supabase.

## 8. Aprovações (17/12)

1. Nome do app: Planner, provisório; o estúdio sugere nomes depois. *(Decidido em 18/12: **Cerne**; veja a seção 13.)*
2. As 8 áreas da roda: aprovadas.
3. Regras do jogo: preset Equilibrado.
4. Escopo do MVP e das janelas: aprovado.

Produzidos em 17/12: CLAUDE.md do app e prompt do MVP para o Claude Code, em 6 etapas com pausa para revisão.

## 9. Decisões sobre o vídeo de referência (17/12, noite)

O Lucas trouxe um vídeo de um app de organização ("Life OS"). Gostou das funções, das transições e das ideias de organização. **Não** gostou das plantas nem do visual feminino em pastel. As escolhas foram feitas na "Checklist do vídeo".

- **Visual:** continua o executivo da v1. A página "v2 · união com o vídeo" do canvas de telas não vale mais e será substituída quando as telas forem redesenhadas. *(Substituído em 18/12: veja a seção 10.)*
- **Inserir no MVP:**
  - menu lateral no computador;
  - Anotar rápido em qualquer tela (⌘K);
  - saudação com o resumo do dia;
  - Top 3 de hoje (o item 1 é a missão principal);
  - Hoje em cartões;
  - revisão da semana com % por rotina;
  - diário (humor e energia no fechamento + escrita);
  - rotinas com quantidade;
  - play na rotina;
  - efeitos: cartão que se enche, check animado, aviso de conquista, anéis animados, cartão que reage ao toque, grade de consistência, cume que sobe com as rodadas, energia de arrastar, transição entre telas.
- **Inserir, na Janela 1:** Biblioteca (lista ligada à rotina Leitura, sem estante desenhada). Decidido manter a data de 4/1.
- **Depois (lista da próxima temporada):**
  - personalizar os cartões;
  - metas que contam sozinhas;
  - notas fixadas;
  - calendário da semana;
  - sono, respiração e mural de visão;
  - tela que muda com a hora;
  - linha do tempo do dia.

  Os widgets continuam na Janela 2.
- **Não:**
  - contador de dias seguidos (conflita com o N de 7);
  - dinheiro (o Lucas já tem o projeto de finanças);
  - equilíbrio em 3 áreas (a ficha de 8 já cobre).
- **Máquina de escrever:**
  - **Onde fica:** tela Escrever (diário), fechamento do dia e tela cheia.
  - **Visual:** fonte Courier Prime, com todos os efeitos ligados (som de tecla, sino e retorno, letra com batida, cursor em bloco, papel com textura, tela cheia).
  - **Apagar:** normal.
  - **Medidas:** palavras, meta de 300, tempo e XP. O XP é +1 a cada 100 palavras, e a área é escolhida a cada página.
  - **Depois de escrever:** a página datada no diário entra no MVP; PDF datilografado e "Levar ao mentor de escrita" (copiar texto + link) entram na Janela 1.
- **Navegação:** a Loja passou a ser uma aba de Temporada, para o Escrever caber na barra inferior do celular.

## 10. Novo visual: vidro escuro (18/12)

O Lucas achou o visual executivo "pobre" e trouxe um segundo vídeo, de um planner com fundo escuro, cartões de vidro e brilho. A prévia da tela Hoje foi aprovada, e as 8 telas do MVP foram redesenhadas no canvas "Telas do Planner · MVP", página "MVP · telas finais".

- **Direção:** fundo escuro com brilho de cor, cartões de vidro fosco, números em pontos de luz (fonte Doto), medidor do dia, deslizar para concluir, barra de navegação flutuante e ícones com brilho desenhados para o app. É a linha do Liquid Glass da Apple (iOS 26).
- **Temas:** os 5 entram no app (Brasa, Ametista, Meia-noite, Grafite e Petróleo). Brasa é o padrão: vinho e cobre, herdeiro do tijolo da v1.
- **Inserir no MVP:** tela Aparência, para trocar o tema, com "Reduzir animações".
- **Depois (lista da próxima temporada):** desafios de 5 a 30 dias, com coringa; agenda do dia com horários; foto de fundo e ajuste do desfoque.
- **Não:** treinador com IA em cada área e "me conte seu dia" (exigem API paga, contra a regra de custo zero; o Duet cumpre esse papel fora do app); horóscopo.
- **Prazo:** 4/1 continua. O visual pesa mais na Etapa 2. Se a Etapa 5 apertar, o app lança só com o Brasa, e a troca de tema vai para a Janela 1.
- **Ajuste de dados de exemplo:** rotinas feitas e páginas lidas não batiam nas telas anteriores e foram corrigidas.

## 11. Agenda, mural e lembretes (18/12, manhã)

O Lucas trouxe um terceiro vídeo (um calendário de destacar com bilhetes) e pediu agenda, lembretes e anotações num menu separado. Respostas dele:

- **Quando:** Janela 1 (25 a 31/01). Para caber, Biblioteca e PDF datilografado com "Levar ao mentor" passaram para a Janela 2. A estreia de 4/1 não muda.
- **Onde:** botão de calendário no topo do Hoje (no computador, item Agenda no menu). A barra de baixo continua igual.
- **O que entra:** Mês (calendário de parede de destacar, com bilhetes nos dias e a folha do dia), Semana (caderno de espiral), Mural de bilhetes e o timer de cozinha no Foco.
- **Lembretes:** notificação do próprio Planner (push), com o app instalado no iPhone.
- **Decisões do estúdio:**
  - o timer de cozinha entra já no Foco do MVP, porque dá o mesmo trabalho que o anel e evita construir a tela duas vezes; ele encaixa só em 45 ou 90 min, e a regra do bloco não muda;
  - calendário, caderno e cortiça são objetos de papel sobre o vidro escuro, com texto datilografado e cores de caneta; o desenho é próprio (o cume no lugar das montanhas do vídeo); bilhetes em cores sóbrias, sem rosa;
  - regra do mural: bilhete é o que se quer ver na parede; o que precisa ser feito vira missão.
- **Fora:** compromissos do iCloud não aparecem na Agenda. Só seria possível com um link público do calendário, que deixa a agenda visível para quem tiver o link.
- **Saíram da lista da próxima temporada:** notas fixadas, calendário da semana e agenda do dia com horários, que viraram a Agenda.
- **Telas:** canvas "Telas do Planner · MVP", página "Agenda · Janela 1" (Mês, Folha do dia, Semana, Mural e computador).

## 12. Recompensas e baú, definidos pelo Duet (18/12)

O Lucas usou o Duet para editar as telas da Loja e da Temporada e confirmou as mudanças no chat:

- **Loja inicial:** Café especial 50 · 1 hora de videogame 80 · Livro novo 200 · Acessório de treino 300 · Tarde livre 400 · Jogo novo 500.
- **Marcos:** semana 4, +100 ouro e uma conquista; semana 8, +150 ouro e uma conquista; semana 12, o prêmio da temporada: viagem em família, para lazer ou para uma prova de corrida de rua.
- **Prêmio em duas versões** (aprovado no chat): com 9 rodadas vencidas ou mais, a versão completa (viagem com a prova de corrida e mais dias); com menos, a versão mínima (fim de semana perto de casa). A viagem acontece de qualquer jeito, para a família não perder se o jogo não for bem. O destino é escolhido até a semana 8.
- **Baú:** a cada rodada vencida, +20 ouro, +40 ouro ou cupom de metade do preço de um item. Saiu da Janela 2 e entrou no MVP.
- **Decisões do estúdio:** o sorteio do baú é fixo por semana (não dá para sortear de novo); o cupom vale até o fim da temporada, arredonda para cima e volta se o resgate for desfeito; as conquistas já ficam registradas no MVP, e o álbum que as reúne continua na Janela 2.
- **Prazo:** se a Etapa 5 apertar, primeiro sai a troca de temas e depois o baú (volta para a Janela 2).
- **Economia:** numa temporada boa (cerca de 60 dias e 9 rodadas vencidas), entram perto de 1.400 ouro, mais alguns cupons. A loja inteira custa 1.530: dá para resgatar quase tudo, sem sobrar demais.
- **Rotina mínima** (aprovada no chat): base fixa e saudável, não porcentagem. Pela porcentagem, anotar menos seria o jeito mais fácil de vencer o dia, e os dias cheios virariam derrota. A % de compromissos feitos aparece só como informação.
  - Treino (Corpo): completa, o treino; mínima, 15 min de caminhada ou alongamento.
  - Oração (Fé): completa, a oração; mínima, 5 minutos de oração ou silêncio.
  - Leitura (Conhecimento): completa, 20 páginas; mínima, 2 páginas.
- **Combos** (aprovados no chat): combos dão constância; projetos e missões dão avanço na área específica.
  - Manhã: Treino → Oração → Leitura.
  - Noite: Conversa sem tela (Marido) e Brincar com os filhos (Pai), cada uma com 30 min na completa e 10 min na mínima.
- **Lista inicial completa em 18/12.** Nada mais falta antes da obra de 28/12.

## 13. Cerne: floresta, Roda da vida e luzes (18/12, tarde)

O Lucas trocou a escalada do cume por uma floresta, pediu arte realista, quis escolher a árvore de cada rodada e um nome ligado à Roda da vida.

**Nome: Cerne.**
- O cerne é o miolo do tronco e também "o essencial".
- O corte do tronco é a própria Roda da vida: 8 fatias, e os anéis são o XP.
- Outras opções avaliadas: Giro, Anéis, Eixo, Roda e Ciclo; antes, Rumo, Cume, Trilha, Raiz e Cultivo.
- Marca: anéis de um tronco cortado.
- Repositório, endereço e projeto do Supabase passam a se chamar `cerne` (nada tinha sido criado ainda).

**Floresta (regras).**
- Cada rodada planta uma árvore escolhida pelo Lucas.
- Ela cresce com os dias vencidos: semente no domingo, broto com 1 a 2 dias, muda com 3 a 4, árvore com a rodada vencida.
- Rodada perdida fica como muda: nada morre.
- A escolha é o passo 5 do fim de rodada, que agora tem 6 passos (o baú é o 6). Sem escolha até a abertura de domingo, repete a última espécie.
- A floresta continua de uma temporada para a outra.

**Espécies.** São 6 livres:
- araucária, ipê-amarelo, jabuticabeira, oliveira, jequitibá-rosa e pau-brasil;
- outras chegam pela loja de sementes, por 150 ouro cada, na Janela 2.
- O Lucas pediu para comprar com ouro, mesmo com o aviso do estúdio de que a economia fecha justa (cerca de 1.400 ouro por temporada boa para uma loja de 1.530). O preço de 150 fica entre o videogame (80) e o livro (200) e pode ser ajustado pelo balanceador.

**Arte realista.**
- Escolhida: imagens geradas pelo Lucas no Gemini grátis, com o kit de prompts do estúdio, num estilo que une o detalhe do 3D fotorrealista à luz suave de um render limpo.
- Pelos termos do Google, a imagem é dele.
- O estúdio recorta, limpa a borda, funde o canteiro ao chão e comprime.
- Alternativas avaliadas: fotos de banco, 3D, pintura digital contratada e vetor próprio.
- Primeira espécie pronta em 18/12: a araucária, refeita com a copa em cálice, nas 4 fases.

**Luz e estação.**
- Cada tema é a luz da cena: Brasa = pôr do sol, Ametista = amanhecer, Meia-noite = noite, Petróleo = neblina, Grafite = chuva.
- A estação é simulada dentro de cada temporada (veja a subseção seguinte).
- As árvores florescem e dão frutos na época delas (decisão do Lucas). As épocas foram conferidas em fontes da Embrapa, de jardins botânicos e de prefeituras:
  - ipê-amarelo floresce sem folhas de julho a setembro;
  - jabuticabeira floresce no fim do inverno e dá frutos na primavera, com uma safra menor no verão;
  - oliveira dá azeitonas de fevereiro a abril no Sul;
  - pau-brasil floresce do fim de setembro a outubro;
  - o pinhão da araucária amadurece de abril a agosto;
  - o jequitibá quase não muda à vista.
- **Escopo controlado:**
  - só a árvore adulta tem variante de estação: são 6 imagens a mais no total;
  - cada estação tem 5 cenários;
  - as 4 estações ficaram prontas antes da obra (veja abaixo).

**Telas** (canvas "Telas do Cerne · MVP"):
- novas: Floresta em tela cheia, Floresta no fim da temporada e Árvore da rodada;
- refeitas: Temporada, com a floresta no topo e a Roda da vida no lugar da Ficha, e Aparência, com a luz da cena e a estação;
- o nome Cerne e a marca em todas as telas;
- a araucária no ícone da aba Temporada.

**Estações simuladas e semana de domingo (18/12, fim da tarde).**
- O Lucas esclareceu que as estações são simuladas e cabem na temporada; não seguem os meses reais. Escolheu a ordem do ano (opção 1):
  - verão nas rodadas 1 a 3, outono nas 4 a 6, inverno nas 7 a 9 e primavera nas 10 a 12;
  - a estação muda no domingo das rodadas 4, 7 e 10, com aviso na abertura;
  - toda temporada recomeça no verão.
- A semana do app passou a ir de domingo a sábado:
  - a T1 vai de domingo, 03/01, a sábado, 27/03/2027;
  - semanas leves: 24 a 30/01 (Janela 1) e 21 a 27/02 (Janela 2);
  - o fim de rodada vai de sexta, 12h, a sábado; o baú abre no domingo se o ritual não for feito.
- **Ponto de atenção:** a obra do MVP perde um dia e passa a ser de 28/12 a 02/01. Se apertar, vale a ordem de corte de sempre: primeiro a troca de temas, depois o baú.
- **Arte das estações: entregue em 18/12**, antes dos prazos (23/01, 13/02 e 06/03):
  - 15 cenários novos, feitos editando os de verão na mesma luz, com o enquadramento idêntico;
  - a araucária com pinhas, para o outono e o inverno.
  - A arte da araucária e das 4 estações está completa e serve para todas as temporadas. As variantes do ipê, da jabuticabeira e do pau-brasil ficam com as espécies adiadas.
- Telas atualizadas: Hoje, Agenda, Temporada, Loja, Floresta no fim da temporada (agora na primavera), Árvore da rodada (exemplo da rodada 4, no outono) e Aparência (estações por rodada). A ilustração da Agenda já usa araucárias no lugar do cume.

**Pendências:**
- Arte das outras 5 espécies: **adiada pelo Lucas em 18/12** ("por enquanto, só a araucária"). Elas aparecem com "arte em produção" e não podem ser escolhidas até a arte chegar. Com uma espécie só, o passo 5 do fim de rodada vira 1 toque; fica mesmo assim, porque é o momento de ver a árvore que vem.
- Arte das estações: concluída em 18/12.
