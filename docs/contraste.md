# Contraste nos 5 temas

Medido em 20/12/2026, no build da Etapa 5. Regra: texto com 4,5:1 ou mais (WCAG AA), nos 5 temas.

## 1. Texto sobre os cartões de vidro

Como foi medido: foto da tela de cada tema, com o texto escondido, no ponto mais claro do fundo (onde os dois brilhos do degradê se somam). O cartão de vidro por cima desse ponto é a cor da segunda coluna. `--tx2` e `--tx3` são o `--tx` a 80% e 70%, misturados com o cartão.

| Tema | Fundo no ponto mais claro | Cartão por cima | `--tx` | `--tx2` | `--tx3` | `--acc` | `--acc2` | `--dot` | `--gold` | `--ink sobre --acc` | `--ink sobre --acc2` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Brasa | #722F1E | #583530 | 9,8:1 | 6,9:1 | 5,7:1 | 5,2:1 | 7,1:1 | 6,4:1 | 7,0:1 | 8,8:1 | 11,9:1 |
| Ametista | #5837A0 | #4B3970 | 9,1:1 | 6,5:1 | 5,4:1 | 5,2:1 | 5,1:1 | 6,9:1 | 6,5:1 | 9,6:1 | 9,5:1 |
| Meia-noite | #1A4095 | #2D3E6B | 9,6:1 | 6,8:1 | 5,6:1 | 6,3:1 | 5,8:1 | 8,1:1 | 6,9:1 | 11,0:1 | 10,1:1 |
| Grafite | #424349 | #403F45 | 9,5:1 | 6,8:1 | 5,6:1 | 6,4:1 | 8,2:1 | 6,4:1 | 6,8:1 | 11,3:1 | 14,4:1 |
| Petróleo | #0B5F57 | #254D4C | 8,6:1 | 6,2:1 | 5,2:1 | 6,5:1 | 5,4:1 | 7,4:1 | 6,1:1 | 11,7:1 | 9,9:1 |

PIOR (5.1250971297038905, '--acc2 no Ametista')

Pior caso: `--acc2` no Ametista, 5,1:1. Todos passam.

Botões em degradê: o texto `--ink` sobre as duas pontas do degradê (`--acc` e `--acc2`) fica entre 8,8:1 e 14,4:1.

## 2. Texto sobre a foto da floresta

Topo da Temporada e tela cheia da Floresta, com a cena de inverno na luz de cada tema (pôr do sol, amanhecer, noite, neblina e chuva). Medido no celular (390 × 844) e no computador (1440 × 900), no pixel mais claro atrás de cada texto (98% dos pixels são mais escuros).

O que deixa legível: um véu escuro no alto da cena, atrás do título; e o cartão "Esta rodada" com base mais escura quando fica sobre a foto.

| Tema (luz) | Título e subtítulo · Temporada | Título e subtítulo · tela cheia | Cartão "Esta rodada" (`--tx3`) · Temporada | Cartão (`--tx3`) · tela cheia |
|---|---|---|---|---|
| Brasa (pôr do sol) | 6,6:1 | 7,7:1 | 6,0:1 | 5,4:1 |
| Ametista (amanhecer) | 5,9:1 | 7,6:1 | 6,0:1 | 5,3:1 |
| Meia-noite (noite) | 14,0:1 | 14,9:1 | 7,2:1 | 7,1:1 |
| Grafite (neblina) | 6,7:1 | 9,0:1 | 5,9:1 | 5,2:1 |
| Petróleo (chuva) | 5,4:1 | 8,1:1 | 5,9:1 | 5,2:1 |

Cada célula é o pior valor entre celular e computador. Pior caso: `--tx3` no cartão da tela cheia, no Grafite e no Petróleo, 5,2:1. Todos passam.

## 3. Aparelho sem vidro (sem `backdrop-filter`)

Cartões, abas e botões de luz sobre a cena ficam opacos (fundo a 92%), e o texto passa com folga.

## 4. Lighthouse (celular, build de demonstração)

| Tela | Performance | Acessibilidade | Boas práticas |
|---|---|---|---|
| Hoje | 99 | 100 | 96 |
| Temporada | 100 | 100 | 96 |
| Floresta | 100 | 100 | 96 |
| Loja | 100 | 100 | 96 |
| Ajustes | 100 | 100 | 96 |
| Aparência | 100 | 100 | 96 |

Meta: 85, 95 e 90. O ponto que falta em Boas práticas é o erro no console do build de demonstração, que não tem servidor de verdade.

## Novo Cerne · texto sobre os fundos (29/12/2026)

Como foi medido: o Hoje aberto em 390×844 (celular) e 1440×810 (computador), com o texto escondido; em cada área de texto, o pixel mais claro do fundo (percentil 95) contra o texto (#F7F4FB, ou 84% dele nos textos de apoio). Sem contar a sombra do texto, que só ajuda. O tema não muda o fundo dos campos: os números valem para os 5 temas.

Para passar em 100%, entrou uma camada escura no alto da tela que acompanha a claridade do céu (mínimo de 35%, até 100% com o dia completo). Fica por baixo do véu de sempre.

| Fundo | Dia | Celular (pior texto) | Computador (pior texto) |
|---|---|---|---|
| campos | 0% | 5,3:1 (nota de vida) | 8,7:1 (leitura do dia) |
| campos | 50% | 5,7:1 (leitura do dia) | 6,5:1 (leitura do dia) |
| campos | 100% | 7,1:1 (nota de vida) | 7,5:1 (leitura do dia) |

Os outros 9 fundos (bruma, cidade, janela, cachoeira, lago, mar, estrada, mesa, sala) ainda estão com a arte em produção. Medir cada um quando os arquivos chegarem, do mesmo jeito; até lá, o app mostra os campos no lugar deles.
