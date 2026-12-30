# Novo Cerne · painel em vidro e agenda nova

> **Atualização de 29/12:** a estreia passou para terça, 05/01, e a T1 vai de 03/01 a 01/05, com 17 rodadas. As datas abaixo são as de antes.
>
> **Quando:** de 29/12/2026 a 09/01/2027, antes da estreia da Temporada 1 (domingo, 10/01).
>
> **Para começar:** leia o `CLAUDE.md` (seção **Novo Cerne**), este documento e abra `design/novo-cerne/prototipo/index.html` no navegador. Depois comece pela Etapa 1.
>
> **Onde está:** na branch `estudio/novo-cerne`, que parte da `mvp` (`8e46c07`) e só acrescenta este documento, `design/novo-cerne/` e as mudanças no `CLAUDE.md`. Nenhum código do app mudou.
>
> **Como trazer:** crie a branch de trabalho a partir da `mvp` e junte o material: `git fetch origin && git checkout -b novo-cerne origin/mvp && git merge origin/estudio/novo-cerne`.

## 1. Objetivo e público

- **Público:** só o Lucas. iPhone durante o dia, computador (Windows, navegador) no trabalho.
- **Objetivo:** abrir o Cerne e entender o dia em 5 segundos: quanto já foi, o que falta e qual é o próximo compromisso. Registrar algo com 1 toque e ver o objeto reagir.
- **Decisões do Lucas (28 e 29/12):**
  1. O Cerne evolui; não é um app novo. Um botão alterna entre **Antigo Cerne** e **Novo Cerne** até ele decidir qual fica.
  2. A agenda é toda nova e tem **botão próprio** (nova ou antiga).
  3. O cartão grande **acompanha o cenário**: a árvore nos campos e uma cena própria em cada um dos outros fundos (`docs/novo-cerne-fundos.md`).
  4. No anel do dia, todos os itens têm **o mesmo peso**.
  5. **No celular, nada se acessa deslizando para o lado.**
  6. Todo compromisso tem **hora de começar e de terminar, escolhidas por ele**.
  7. **Nenhuma ligação com o calendário do iPhone**, nem para trazer nem para mandar. Quem avisa é o próprio Cerne.
  8. Tudo antes de 10/01.

## 2. Referência visual

- **`design/novo-cerne/prototipo/`** (HTML, CSS e JS puros) é a especificação: medidas, cores, movimentos e textos. Os dados são de exemplo; nunca copie para o código.
- **`design/novo-cerne/*.jpg`**: cada tela no celular (390 px) e no computador (1440 × 810).
- O copo, a lua e a roda são desenhados por código em `prototipo/app.js` (blocos `copo`, `lua` e `roda da vida`). Porte essas funções para TypeScript em vez de redesenhar.
- Quando o protótipo e este texto divergirem, vale este texto. Na dúvida, pergunte ao Lucas.

| Arquivo | Tela |
|---|---|
| `01-hoje` | Hoje, com o dia em andamento |
| `02-hoje-dia-completo` | Hoje em 100%, com a árvore adulta |
| `03-agenda-dia`, `04-agenda-semana`, `05-agenda-mes` | Agenda nova |
| `06-editar-compromisso` | Editor do compromisso |
| `07-vida` | Roda da Vida com notas |
| `08-meu-2027` | Metas, consistência, dinheiro e revisão |
| `09-versoes` | Escolha da versão, do tema e do fundo |
| `10-cenas-do-cartao` | As 10 cenas do cartão grande |

## 3. Stack

A mesma: Vite, React 18, TypeScript, Supabase. **Nenhuma biblioteca nova**, nenhum serviço pago, nenhuma IA. Canvas 2D para copo e lua, SVG para anel, roda e tênis, CSS para o resto.

## 4. Como organizar o código

O objetivo é poder apagar uma das versões depois sem mexer na outra.

- **Tudo o que é novo mora em `src/novo/`** (telas, componentes, `novo.css`). As classes ficam dentro de `.novo`, para o CSS não vazar.
- **`src/telas/` e `src/app/Casca.tsx` não mudam**, a não ser pelo botão de versão em Ajustes e pela escolha da casca em `App.tsx`.
- **Regras ficam em `src/jogo/`** como funções puras com teste, e servem às duas versões. Reaproveite `valorNoDia`, `cartoesDoHoje`, `top3`, `consistenciaDoMes`, `leituraDosDados`, `planoDinheiro`, `diaVencido` e as demais. Não duplique regra.
- **Gravações passam por `src/app/acoes.ts`** e pela fila de sincronização. O Novo Cerne funciona offline como o Antigo.
- **Versão em uso:** `src/app/versao.ts`, no mesmo molde de `modoJogo.ts`: vale na hora, fica no aparelho (`localStorage`, para não piscar ao abrir) e em `preferencias`.
- Carregue `src/novo/` com `lazy`, para o Antigo não ficar mais pesado.

## 5. Dados

Uma migração, no padrão das atuais (RLS forçado `so_o_dono`, triggers, grants, `revoke` do `anon`, Realtime, `TABELAS`, backup e importação). **Mostre ao Lucas em 2 linhas o que muda e aplique só depois do OK dele.** Só acrescenta; não altera nem apaga nada que existe.

- `preferencias`:
  - `versao_app` text, `antigo` ou `novo`, padrão `antigo`;
  - `versao_agenda` text, `antiga` ou `nova`, padrão `antiga`;
  - `dia_dificil` date, opcional (vale só se for hoje);
  - `fundo` text, opcional (vazio = o fundo do tema; veja `docs/novo-cerne-fundos.md`).
- `missoes`:
  - `duracao_min` smallint, de 5 a 1440, opcional. Missão com hora e sem duração aparece com 30 minutos.
- `avaliacoes_vida` (nova): `mes` (date, sempre dia 1), `area`, `nota` (smallint de 1 a 10). Única por usuário, mês e área; id por `idDe(userId, "vida", mes, area)`.

**Compromisso não é tabela nova:** é uma missão com `data_planejada` e `hora`. Assim, o que foi marcado numa agenda aparece na outra.

## 6. Versões

- **Onde se troca:**
  - no Novo, botão **"…"**, primeiro bloco (`09-versoes`);
  - no Antigo, em Ajustes, no topo, a linha "Versão do Cerne", com os mesmos dois seletores.
- **Seletores:** App (Novo Cerne, Antigo Cerne) e Agenda (Agenda nova, Agenda antiga). Os quatro pares funcionam. A agenda nova dentro do Antigo usa a casca e o fundo do Antigo; a antiga dentro do Novo usa a casca do Novo.
- **Texto:** "Os dados são os mesmos nas duas versões. Trocar não apaga nada."
- Trocar mantém a tela equivalente aberta (Hoje com Hoje, Agenda com Agenda) e não recarrega a página.
- **Rotas:** as atuais continuam, porque os avisos já apontam para elas. `/` mostra o Hoje da versão em uso; `/agenda...`, a agenda da versão em uso. Rotas novas: `/vida` e `/ano`. No Antigo, `/vida` abre a Temporada e `/ano` abre as Metas.

## 7. Casca do Novo Cerne

- **Abas:** Hoje, Agenda, Vida e 2027 (o ano atual). No celular, barra flutuante embaixo com ícone e nome; no computador, pílula no topo à direita.
- **Topo:** a data e a frase da tela, em Outfit 600 (30 px no celular, 38 px no computador). Ao lado da data, quando houver: "3 para triar" (Caixa de entrada) e o ritual da vez ("Abrir o dia", "Fechar o dia", "Fim de rodada", "Revisão do mês"), como pílulas que abrem as telas de hoje.
- **Botão "…":** versões; Missões, Foco, Escrever, Mural; Temporada e Loja (só com o jogo ligado); Ajustes; e o estado da sincronização.
- **Telas que não mudam** (Missões, Foco, Escrever, Mural, Temporada, Loja, Dinheiro, Revisão, Metas, Ajustes, rituais) abrem dentro da casca nova, sobre a paisagem, com um botão de voltar.
- **Paisagem:** ocupa o fundo inteiro e muda com o anel do dia. Duas imagens já existentes empilhadas, da estação atual: `public/floresta/<estacao>/cena-amanhecer.webp` e `cena-por.webp` (a noite saiu em 29/12: ficava sempre coberta).
  - O dia já começa com luz e clareia até 100% (decisão do Lucas, 29/12). Opacidade do amanhecer: 1, sempre. Da luz do dia (`cena-por`): `0,45 + (p / 100) × 0,55`, entre 0 e 1. `p` é a % do dia.
  - Passagem de 1,6 s só na opacidade. Sem véu por cima: veja `docs/novo-cerne-luz.md`.
  - A partir de 900 px, use `cena-<luz>-larga.webp` quando o arquivo existir; até lá, a vertical, como no protótipo.
- **Temas e fundos:** os 5 temas continuam, e cada um traz a cor de destaque (`--acc`, `--acc2`, `--ink`) e o próprio fundo. São 10 fundos, com troca livre em Aparência. Tudo em `docs/novo-cerne-fundos.md`. As imagens acima são as do fundo `campos`.
- **⌘K, Ctrl+K e N** continuam abrindo o Anotar rápido.

## 8. Hoje

**Celular, nesta ordem:** anel e leitura dos dados; Água e Sono lado a lado; Treino na largura toda; Top 3 e hábitos; floresta; agenda de hoje; barra do ano. **Tudo rola só para baixo.**

**Computador:** tudo numa tela, sem rolagem, a partir de 1180 × 730. Abaixo disso, a página rola para baixo. Grade do protótipo: anel à esquerda, três objetos no meio, floresta embaixo deles, Top 3 e hábitos à direita, agenda e ano embaixo.

### Anel do dia
- Função pura `anelDoDia(cartoes, dados, top3, hoje, diaDificil)` em `src/jogo/anel.ts`. Devolve `{ pct, faltam, total }`.
- **Itens:** os cartões escolhidos para o Hoje e as missões do Top 3 que existem. **Média simples, todos com o mesmo peso.**
- **Valor de cada item, de 0 a 1:**
  - missão: 1 se feita;
  - sim ou não e "dias sem": 1 se feito (a versão mínima vale 1);
  - quantidade, sono e foco: valor ÷ meta, até 1. Em "dia difícil", a meta é a quantidade mínima, quando houver.
- `faltam` é quantos itens estão abaixo de 1.
- O anel **não muda nenhuma regra do jogo**. Dia vencido, XP e ouro continuam como estão.
- **Frase:** sem itens, "Escolha seu Top 3."; 0%, "Dia novo. Faltam N."; abaixo de 50%, "Em movimento. Faltam N."; de 50% em diante, "Passou da metade. Faltam N."; 100%, "Dia completo." Com um item, "Falta 1."

### Leitura dos dados e nota de vida
- A frase vem de `leituraDosDados` do cartão Sono. Sem dados suficientes, tente os outros cartões; se nenhum tiver, use a frase padrão que já existe.
- "Nota de vida": a da última avaliação completa. Sem avaliação completa, "5/8" (áreas já avaliadas no mês). Tocar abre a Vida.
- **"Dia difícil?"** grava `dia_dificil = hoje`, troca os textos para a versão mínima e avisa "Hoje vale a versão mínima. Ela conta igual para o dia." Tocar de novo desfaz. Não gasta coringa.

### Objetos
| Objeto | Qual cartão | Como reage |
|---|---|---|
| Copo | o cartão em `copos` | "+ 1 copo": jato, onda e o nível sobe. "−" desce. Meta e quantidade vêm da rotina |
| Lua | o cartão Sono (`ehSono`) | arrastar a bolinha muda as horas, em passos de 15 min; a fase acompanha (cheia ao bater a meta). Setas do teclado fazem o mesmo |
| Tênis | o primeiro cartão de sim ou não da área Corpo | deslizar conclui na versão completa (na mínima, em dia difícil); o tênis dá um passo. Tocar ou Enter também conclui, e de novo desfaz |

- **Sono:** o app guarda deitar e acordar. Ao arrastar, mantenha a hora de acordar (a de hoje, senão a última registrada, senão 06:00) e calcule a de deitar. Tocar no número abre os dois campos de hora. Grave só ao soltar, com `gravarSono`.
- Se um cartão não existir no Hoje do Lucas, o objeto some e os outros ocupam o espaço. Os demais cartões vão para **Hábitos**.
- Tocar no nome do objeto abre o detalhe do cartão, que já existe (`/cartoes/:id`).
- **Tênis:** imagem `public/objetos/tenis.webp` (29/12), com as cores fixas em todos os temas. O SVG do protótipo saiu.

### Top 3 e hábitos
- Top 3: os três lugares. Lugar vazio mostra "Escolher missão" e leva à escolha que já existe. O item 1 traz "principal" embaixo.
- Hábitos: tocar no círculo marca na versão completa (ou mínima, em dia difícil) e de novo desmarca; tocar no nome abre o detalhe. Hábito de quantidade mostra o andamento ("6 de 20 páginas").
- **Caixa de frase**, no fim do cartão: veja a seção 10.

### Cartão grande
**O que segue vale para o fundo `campos`.** As cenas dos outros 9 fundos estão em `docs/novo-cerne-fundos.md`.
- Mostra a rodada: espécie, "4 de 5 dias", a frase do que falta e um segmento por dia da meta (3 na semana leve).
- Use as imagens e a regra de fase que já existem. A árvore da rodada ao centro-direita; as adultas já ganhas, menores, ao fundo (até 3).
- **Dia vencido:** a árvore muda de fase (escala e opacidade), o segmento acende, aviso "Dia vencido." e confete só nos casos já previstos no `CLAUDE.md`.
- Tocar abre a Floresta. Na pré-temporada: "Sua primeira árvore começa em 03/01."
- **Modo jogo desligado:** o cartão vira "Metas de 2027", com as 3 metas em foco e a % de cada uma. Nenhum número do jogo aparece no Novo Cerne.

### Agenda de hoje e barra do ano
- Computador: fita das 6h às 22h, com a linha de agora. Celular: lista do que falta hoje e o botão "+ Compromisso". Tocar num item abre o editor.
- Ano: uma barrinha por dia. Altura pela % do anel naquele dia; sem registro, baixa e cinza; hoje em branco. "faltam N dias". Calcule uma vez e guarde em memória.

## 9. Agenda nova

**Visões:** Dia, Semana e Mês, com voltar, Hoje e avançar, e o botão principal **"+ Compromisso"**. O app lembra a última visão no aparelho.

- **Dia:** grade de horas, 56 px por hora, das 6h às 22h. Abre mais cedo ou mais tarde se houver compromisso fora disso. Compromissos no mesmo horário dividem a largura. Linha de agora.
- **Semana, computador:** 7 colunas, de domingo a sábado. **Semana, celular:** lista por dia, um embaixo do outro, cada um com seu "+". Nada de colunas que rolam para o lado.
- **Mês:** o dia acende conforme a % do anel. No computador, até 2 compromissos e "+N"; no celular, pontos na cor da área. Tocar abre o Dia.
- **Sem horário:** missões abertas sem hora do período visto e, depois, as sem dia (até 20, com "Ver todas"). Cada uma com **"Definir horário"**, que abre o editor já com o próximo horário livre sugerido.
- **Também aparecem, só para ver:** blocos de foco e bilhetes com hora. Tocar abre a tela de origem.
- **Cor** pela área, sempre com o nome escrito. Sem área: cinza. Feito: riscado.

### Marcar e mudar o horário
Quatro caminhos, todos no mesmo editor (`06-editar-compromisso`):
1. "+ Compromisso";
2. tocar num horário vazio (já vem com aquela hora, de 30 em 30 min);
3. "Definir horário" numa missão sem hora;
4. tocar num compromisso.

**Campos:** O que é; Dia; Área (padrão "Escolher depois"); **Começa** e **Termina** (campos de hora do aparelho, de 5 em 5 min); Duração (30 min, 1 h, 1h30, 2 h); Avisar no celular (Na hora, 10 min, 30 min, 1 h, Não avisar).

- Mudar o começo mantém a duração. Mudar a duração ajusta o fim. Mudar o fim recalcula a duração.
- Novo compromisso começa com 1 hora e com `antecedencia_padrao_min`.
- Embaixo do aviso, a hora exata: "O Cerne avisa às 13:50."
- **Erros, escritos ao lado do botão:** "Diga o que é o compromisso.", "Escolha o dia.", "Escolha a hora em que começa.", "O fim precisa ser depois do começo."
- Horário ocupado não impede: mostre "Você já tem Reunião da equipe às 09:00." e deixe salvar.
- **Editar** traz também "Marcar como feito", "Tirar o horário" e "Excluir".
  - Excluir arquiva a missão e oferece "Desfazer".
  - Compromisso feito antes do prazo de correção (hoje e ontem) fica só para ver.
- **Arrastar com o mouse** muda a hora (de 15 em 15 min) e o dia, mantendo a duração, com "Desfazer". No toque não há arraste, para não brigar com a rolagem.

### Avisos
- Use o que já existe: `lembrar_em`, a função `avisos` e o push do app. Mudou dia, hora ou antecedência, o app recalcula. Sem hora, feito ou arquivado, não avisa.
- Se os avisos estiverem desligados no aparelho, o editor mostra "Os avisos estão desligados neste aparelho." com "Ligar", que abre Ajustes › Avisos.

### Sem calendário do iPhone
Decisão do Lucas em 29/12. Na Etapa 2, com o OK dele:
- tire a linha "Agenda no iPhone" de Ajustes nas duas versões;
- revogue os links ativos em `tokens_agenda`, para o endereço antigo parar de responder;
- deixe a função `agenda` e a tabela como estão, sem uso. A limpeza fica para quando ele escolher a versão final.

## 10. Frase que vira compromisso

Função pura `entenderFrase(texto, hoje)` em `src/jogo/frase.ts`. Separa por vírgula, ponto e vírgula ou quebra de linha. Sem IA.

- **Hora:** 16h, 16h30, 16:30, "às 16h".
- **Dia:** hoje, amanhã, "dia 25", dom a sáb (curto, por extenso, com "-feira"). Dia da semana é sempre o próximo; se for o de hoje, o da semana que vem. "dia 25" que já passou vai para o mês seguinte.

| Frase | Vira |
|---|---|
| com hora | compromisso de 1 hora no dia (sem dia, hoje), com o aviso padrão |
| com dia, sem hora | missão aberta naquele dia, em "Sem horário" |
| sem dia e sem hora | item na Caixa de entrada |

Mostre sempre o que entendeu, com "Desfazer": "Dentista: ter, 5 jan, 16:00". A caixa aparece no Hoje e na Agenda.

## 11. Vida

- Roda com as 8 áreas na ordem fixa. **A nota é do Lucas**, de 1 a 10: tocar ou arrastar do centro para a borda, ou usar "−" e "+" na lista ao lado. Salva na hora.
- Uma avaliação por mês. Linha pontilhada: a nota do mês anterior avaliado. Setas no topo mostram meses anteriores, só para ver.
- Centro: "5/8 avaliadas" até completar; depois, a nota de vida (média × 10, arredondada).
- **Conclusão:** "Faltam N para fechar a avaliação do mês."; depois, a área que mais caiu, com "Que tal uma missão nela no Top 3 de amanhã?" e o botão "Criar missão" (já com a área); se nenhuma caiu, "Nenhuma área caiu desde a última avaliação."
- A roda de XP continua na Temporada, sem mudança. São medidas diferentes: uma é o que ele sente, a outra é o que ele fez.

## 12. Meu 2027

Só mostra, no visual novo, o que já existe. Nenhuma regra nova além do ritmo.

- **Metas do ano:** barra com a % e um risco branco em `dia do ano ÷ dias do ano`. "no ritmo" se a % da meta alcança o risco; senão, "um pouco atrás". Título: "5 de 6 metas no ritmo." Sem metas: "Crie sua primeira meta de 2027."
- **Consistência do mês:** `consistenciaDoMes`. No celular, uma linha por hábito com os dias cabendo na largura.
- **Dinheiro:** `planoDinheiro`. Tocar abre Dinheiro.
- **Revisão do mês:** quando abre e as 4 perguntas; com a janela aberta, o botão "Fazer a revisão".

## 13. Movimento

| Efeito | Duração |
|---|---|
| Anel e número do dia | 1 s e 0,7 s |
| Paisagem | 1,6 s |
| Água: jato, onda com mola | até parar, cerca de 3 s |
| Tênis: um passo | 0,9 s |
| Muda vira árvore | 0,7 s a 1,1 s |
| Marcar item: a bolinha pula | 0,5 s |
| Fatia da roda | 0,35 s |
| Troca de aba | 0,42 s |
| Cartão inclina e brilha com o mouse (só computador) | 0,5 s |

- Animação só roda enquanto algo se move: o copo parado não gasta bateria.
- Com `prefers-reduced-motion` ou "Reduzir animações", tudo aparece no estado final.
- Nunca anime `filter` nem `backdrop-filter`.

## 14. Celular, acessibilidade e desempenho

- **Nenhuma rolagem lateral em 360, 390 e 430 px**, nem na página nem dentro de cartões.
- Alvos de 44 px. Campos com 16 px ou mais, para o iPhone não dar zoom.
- Contraste de 4,5:1 com a paisagem em 0%, 50% e 100%, nos 5 temas. Registre em `docs/contraste.md`.
- Bolinha do sono e fatias da roda são `slider` de verdade, com setas. Trilho é `button` com `aria-pressed`. O anel tem texto ("23% do dia concluído").
- Só a cor nunca informa: compromisso com nome, meta com "no ritmo" escrito.
- Área segura do iPhone como no `CLAUDE.md`.
- Hoje em até 2 s no 4G, com os dados já no aparelho. Abaixo de 8 MB de imagem na primeira visita.

## 15. Testes (um por regra)

1. `anelDoDia`: pesos iguais; água e sono em parte; mínima vale 1; dia difícil; Top 3 com lugar vazio; sem itens.
2. O anel não altera `diaVencido`, XP nem ouro (mesmos registros, mesmos resultados nas duas versões).
3. `entenderFrase`: todos os formatos de hora e dia, várias frases juntas, dia da semana igual ao de hoje, "dia 25" já passado, virada de mês e de ano.
4. Editor: começo mantém duração; fim antes do começo não salva; missão antiga sem duração aparece com 30 min.
5. `lembrar_em` muda ao editar e ao arrastar, e some em "Tirar o horário".
6. Compromissos sobrepostos dividem a largura.
7. Compromisso criado na agenda nova aparece na antiga, e o contrário.
8. Troca de versão: vale na hora, fica no aparelho e chega ao outro; os 4 pares abrem.
9. Modo jogo desligado: a varredura da Etapa 8 cobre todas as telas novas.
10. Vida: nota do mês não muda meses anteriores; média; área que mais caiu.
11. RLS de `avaliacoes_vida` com dois usuários; backup e importação com os campos novos.
12. Os testes atuais continuam passando sem alteração.

## 16. Critérios de aceite

1. No iPhone do Lucas, ele usa Hoje, Agenda, Vida e 2027 sem deslizar para o lado nenhuma vez.
2. Ele cria "Dentista" na sexta, das 16:20 às 17:50, com aviso de 30 min. O compromisso aparece no lugar certo e o aviso chega às 15:50 (±1 min), uma vez só.
3. Ele define horário para uma missão que não tinha, e muda de novo depois.
4. "dentista ter 16h, ligar pro pai" cria um compromisso e um item na Caixa de entrada.
5. Ao concluir tudo, o anel chega a 100, a paisagem fica no pôr do sol e, no dia que faltava para vencer a rodada, a muda vira árvore.
6. No computador (1440 × 810), o Hoje cabe inteiro sem rolar.
7. "Antigo Cerne" volta ao app de hoje, idêntico, com os mesmos dados. Os prints do Antigo antes e depois batem.
8. XP, ouro, nível e dias vencidos são iguais nas duas versões.
9. O link antigo da agenda do iPhone não responde mais.
10. Prints em `docs/novo-cerne/`, no celular e no computador, Brasa e Petróleo, em 0%, 50% e 100% do dia.

## 17. Execução

Trabalhe na branch `novo-cerne`. **Pare ao fim de cada etapa**, mande os prints e espere o OK do Lucas. Commit, push e publicação só quando ele pedir.

**Para ele testar no iPhone:** só a `mvp` e a `main` publicam o app. Ao fim de cada etapa, com os testes passando, peça o OK para levar a `novo-cerne` para a `mvp`. Como o padrão é o Antigo Cerne, a publicação não muda nada até ele tocar no botão.

| Etapa | Até | O que entra |
|---|---|---|
| **1. Base e Hoje** | 02/01 | migração, versões, casca, paisagem, tema e fundo, anel, objetos, Top 3 e hábitos, floresta, agenda de hoje, ano |
| **2. Agenda** | 05/01 | Dia, Semana, Mês, editor, arrastar, sem horário, frase, avisos, fim da agenda no iPhone |
| **3. Vida e 2027** | 08/01 | roda com notas, metas, consistência, dinheiro, revisão |
| **4. Ensaio** | 09/01 | critérios de aceite no iPhone e no computador; o Lucas escolhe com qual versão estreia |

- Na Etapa 1, comece pelo botão de versão e pela casca, para o Lucas já poder abrir no iPhone.
- **Se uma etapa atrasar:** a estreia sai com o Antigo Cerne, e o Novo continua atrás do botão. A data de 10/01 não muda por causa do Novo.
- **Depois da escolha** (não faça agora): apagar a versão recusada, os seletores e, se for o caso, a função `agenda`.

## 18. O que não fazer

- Não mudar regra do jogo, pontuação nem dados que já existem.
- Não contar dias seguidos.
- Não mexer no visual do Antigo Cerne.
- Não copiar arte, textos ou nomes do vídeo de referência.
- Não usar imagem de terceiros.
- Não ler nem escrever no calendário do iPhone, do Google ou do Outlook.
- Não pôr nada que só se alcance deslizando para o lado.
