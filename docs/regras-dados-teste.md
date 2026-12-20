# Regras do jogo: dados de teste e casos testados

Etapa 1 do MVP (20/12/2026). O motor fica em `src/jogo/` (funções puras, sem tela nem servidor). Os testes estão em `tests/jogo/motor.test.ts`, e os dados abaixo em `tests/jogo/dados.ts`. Para rodar: `npm test`.

## Conjunto de dados

- **Temporada 1:** de domingo, 03/01/2027, a sábado, 27/03/2027 (84 dias, 12 rodadas). Semanas leves 4 (24 a 30/01) e 8 (21 a 27/02).
- **Rotinas do Lucas:**

  | Rotina | Área | Conta para o dia | Combo (ordem) | Completa · mínima |
  |---|---|---|---|---|
  | Treino | Corpo | sim | Manhã (1) | o treino · 15 min |
  | Oração | Fé | sim | Manhã (2) | a oração · 5 min |
  | Leitura | Conhecimento | sim | Manhã (3) | 20 páginas · 2 páginas |
  | Conversa sem tela | Marido | não | Noite (1) | 30 min · 10 min |
  | Brincar com os filhos | Pai | não | Noite (2) | 30 min · 10 min |

- **Marcos:** semana 4 com 3 rodadas, semana 8 com 6 e semana 12 com 9.
- **"Dia vencido completo"** nos testes: as 3 rotinas da manhã na versão completa, às 07:00, e uma missão principal (Trabalho) concluída às 10:00.
- Horários sempre no fuso de São Paulo.

## Casos testados (critério 4)

| Regra | Casos | Resultado esperado |
|---|---|---|
| Dia vencido | principal + rotina mínima; versão mínima; sem principal; 2 de 3 rotinas; Leitura com 1 e com 2 páginas; combo da noite não exigido | vence só com a principal e as 3 rotinas (1 página não conta; 2 contam) |
| Dia vencido com coringa | dia vazio + coringa | vencido "pelo coringa" |
| Top 3 | posições 1 e 2 no dia, posição 1 em outro dia | a posição 1 do dia é a principal |
| XP básico | rotina, missão, principal | +1, +3 e +5 (no lugar de +3), cada um na sua área |
| Combo | manhã completa (3); manhã incompleta (2); noite completa (2) | +2; nada; +1 |
| Foco | 90, 45, 34 e 9 minutos | +9, +4, +3 e 0 |
| Escrita | 99, 100 e 350 palavras; página sem área | 0, +1, +3 na área escolhida; sem área, ainda não conta |
| Projeto | fase concluída + projeto concluído | +10 e +25 na área do projeto |
| Missão de projeto | missão sem área, ligada a projeto | herda a área do projeto |
| Teto de 40 | projeto 25 + foco 9 + página 10 | conta 40 (a página entra com 6); "Teto do dia atingido" |
| Coringa e XP | dia só com coringa | 0 XP |
| Nível | 0, 119, 120 e 538 XP | nível 1 (faltam 120), 1 (falta 1), 2, 4 (faltam 62) |
| Rodada | domingo e sábado; 4 e 5 dias vencidos; 2 dias no meio e depois da semana | domingo a sábado; vence com 5; em andamento até sábado, perdida depois |
| Semana leve | 3 dias na rodada 4; 3 dias na rodada 3 | vence na 4; perde na 3 |
| Rodada com coringa | 4 dias + 1 coringa | vencida |
| Passe | 2, 3, 6 e 9 rodadas; marco já liberado com 2 | libera 4, 8 e 12 na hora certa; liberado não volta |
| Prêmio | 12, 9, 8 e 0 rodadas | completa com 9 ou mais; mínima com menos |
| Ouro | 5 dias + 1 coringa + 1 rodada + 1 projeto | 60 + 30 + 50 |
| Ouro dos marcos | 4; 4 e 8; 4, 8 e 12 | +100; +250; +250 (o 12 é a viagem) |
| Ouro do baú | +20, +40, cupom e baú fechado | só os abertos com ouro: +60 |
| Pré-temporada | semana antes de 03/01 vencida, projeto em 02/01 | 0 ouro; sem rodada |
| Saldo | 199 para 200; 200 para 200; gasto maior que o ganho | não resgata (falta 1); resgata; saldo 0, nunca negativo |
| Desfazer resgate | desfeito; 23h59 e 24h01 depois | devolve o ouro; desfaz só até 24 h |
| Baú | rodada perdida; com e sem ritual; domingo seguinte | só com rodada vencida; sem ritual, abre no domingo |
| Sorteio do baú | 5 aberturas da mesma semana; 52 semanas | sempre o mesmo prêmio; sempre um dos 3, e os 3 aparecem |
| Cupom | 50, 80 e 75 de preço; validade; resgate desfeito | 25, 40 e 38; vale até 27/03; volta se o resgate for desfeito |
| Coringas | 2 usados em janeiro; fevereiro; hoje, ontem e anteontem; dia já vencido | sem coringa em janeiro, 2 em fevereiro; só hoje ou ontem; não em dia vencido |
| Fase da árvore | 0 a 5 dias; semana leve 0 a 3; coringa; rodada perdida com 0 e com 4 | semente, broto, muda, árvore; leve: 0, 1, 2, 3; coringa conta; perdida vira muda |
| Espécie | com escolha, sem escolha, nenhuma | a escolhida; repete a última; nenhuma antes da abertura |
| Estação | rodadas 1 a 12 | verão 1–3, outono 4–6, inverno 7–9, primavera 10–12; muda nas 4, 7 e 10 |
| % por rotina | Treino em 4 dias da semana | 4 de 7 = 57% |
| Fim da T1 | 9 vencidas e 3 perdidas | 9 árvores, 3 mudas, prêmio completo, os 3 marcos |

## Escolhas onde a regra não dizia (para o Lucas conferir)

1. **Coringa no mês:** conta pelo mês do dia coberto. Um coringa usado em 01/02 para cobrir 31/01 conta como de janeiro.
2. **Coringa: quando usar.** Segui o `CLAUDE.md` ("no próprio dia ou no seguinte"). O `roteiro.md` diz "até o fechamento do dia".
3. **Bônus do combo por área:** o bônus vai 1 a 1 para as áreas, na ordem do combo. Na manhã, +2 vira Corpo +1 e Fé +1.
4. **Missão principal fora do dia:** conta para o dia vencido se for concluída até o fim do dia planejado. Os +5 valem quando a missão estava na posição 1, em qualquer dia.
5. **Teto de 40:** vale a ordem em que o XP foi ganho; o que passa do teto fica de fora.
6. **Baú:** os 3 prêmios têm a mesma chance (1 em 3).
7. **% por rotina:** dias feitos de 7, arredondado.
8. **Nível:** soma o XP de todas as temporadas (sem a pré-temporada). Na T1 isso não muda nada; vale decidir antes da T2 se o nível recomeça a cada temporada.
