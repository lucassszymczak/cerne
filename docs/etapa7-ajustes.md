# Etapa 7 · Ajustes: mudar tudo num só lugar, sem reescrever o passado

> **Quando começar:** depois da Etapa 6, aprovada em 20/12.
>
> **Onde está:** este documento fica no ramo `estudio/etapa7`. O ramo parte do último commit da `mvp` (e13d7ad) e só acrescenta este arquivo e algumas mudanças no `CLAUDE.md`.
>
> **Como trazer:** na branch `mvp`, rode `git fetch origin estudio/etapa7 && git merge origin/estudio/etapa7`.

**O pedido do Lucas (20/12):** um menu de configuração para tudo (temporada, missão, projeto…), pensado como um todo.

As regras de sempre continuam:
- trabalhe na branch `mvp`;
- pare ao fim de cada parte;
- faça commit e push só quando o Lucas pedir.

**Nenhuma regra de pontuação muda.** A etapa cria a tela de Ajustes e protege o histórico.

## 1. O que o estúdio encontrou no código (e13d7ad)

1. **No celular, Ajustes não tem porta de entrada.**
   - Só o menu lateral do computador leva a `/ajustes`.
   - No celular, o topo (`Topo`, em `Casca.tsx`) tem só `+` e a paleta.
   - Por isso o Lucas não achou as configurações.
2. **Mudar um ajuste reescreve o passado.** O placar é calculado a partir dos registros, e isso está certo. O problema é que o cálculo usa as rotinas **como estão hoje** para todos os dias:
   - `statusDoDia` (`src/jogo/dia.ts`) usa `rotinasMinimas(r.rotinas)`. Trocar a rotina mínima, criar uma rotina que conta para o dia ou mudar a quantidade mínima da Leitura muda o resultado de dias já jogados.
   - `xp.ts` (linha 46) soma o XP só das rotinas com `ativa`. Desativar uma rotina apaga todo o XP que ela já deu.
   - O bônus de combo usa a composição atual do combo.
   - Apagar uma rotina apaga os registros dela (`on delete cascade`).
   - Em `DetalheMissao`, "Apagar" e "Reabrir" funcionam em missão feita de qualquer data. Também dá para mudar a área, a data e a posição no Top 3 de uma missão feita. Tudo isso tira XP ou muda dias passados.
   - Em `AjustesTemporada`, o fim é digitado, mas a temporada tem 12 rodadas, então o fim deveria ser calculado. O início e as semanas leves mudam a qualquer momento, o que refaz rodadas já jogadas.

   **Efeito:**
   - um dia vencido pode virar não vencido;
   - uma árvore adulta pode voltar a ser muda;
   - XP e ouro podem cair.

   Isso fere três regras: "XP nunca cai", "nada se perde" e "rodada perdida vira muda e fica".
3. **Faltam edições em vários lugares:**
   - projeto (nome, objetivo, data de fim, entrega mínima, primeira ação e fases) só se lê;
   - combos não se criam nem se reordenam;
   - missões feitas e arquivadas não aparecem em lista nenhuma;
   - projeto arquivado não volta;
   - coringa usado por engano não se desfaz;
   - não dá para registrar a rotina esquecida de ontem.

## 2. Decisões (estúdio, 20/12, confirmadas pelo Lucas)

1. **Uma porta só para os ajustes.**
   - No celular, a engrenagem (Ajustes) entra no lugar da paleta no topo do Hoje.
   - Aparência passa a ser o primeiro item de Ajustes e continua abrindo pelo sol da Floresta.
   - No computador, o menu lateral fica como está.
2. **Editar onde se vê, e tudo também em Ajustes.**
   - Tocar numa missão, num projeto, numa rotina ou num item da loja abre o detalhe editável.
   - Ajustes reúne tudo e leva às mesmas telas, sem duplicar formulários.
3. **O passado não muda.**
   - Nenhum ajuste altera, nos dias anteriores ao prazo de correção: dia vencido, XP (total e por área), ouro, rodada, passe ou fase de árvore.
   - Os campos de uma rotina que contam no placar **valem a partir do dia em que mudam**: área, se conta para o dia, quantidades e unidade, combo e ordem no combo, e se está ativa.
   - O nome e os textos das versões completa e mínima são só texto: mudam em todo o histórico.
4. **Prazo de correção: hoje e ontem**, o mesmo do coringa. O nome é "prazo de correção", para não confundir com as janelas de obra.
   - Dentro do prazo, dá para:
     - marcar ou desmarcar rotinas;
     - concluir ou reabrir missões;
     - escolher a missão principal de ontem, se ontem ficou sem;
     - desfazer um coringa.
   - Fora do prazo, o que já rendeu XP ou ouro fica só para ver.
   - Se ontem pertence a uma rodada cujo baú já foi aberto, ontem fica travado.
   - Se ontem já tinha missão principal, ela não troca: só pode ser concluída. Trocar depois por uma tarefa já feita seria o caminho fácil.
5. **Só se apaga o que nunca rendeu nada:** missão não feita, ideia da fila, rotina sem registro e item da loja sem resgate. O resto se desativa, se arquiva ou sai da loja.
6. **As regras do jogo não viram ajuste.**
   - XP, teto, metas, ouro, níveis e passe aparecem em "Como o jogo conta", só para leitura.
   - Essa tela é gerada a partir das constantes de `src/jogo/`.
   - A revisão dos pesos é o balanceador do fim da T1.
7. **Temporada:**
   - o fim é calculado: início + 83 dias, sempre um sábado;
   - o início só muda antes de a temporada começar;
   - semana leve só pode ser marcada ou desmarcada em semanas que ainda não começaram;
   - as recompensas dos marcos e do prêmio mudam a qualquer momento (o destino da viagem é escolhido até a semana 8).

## 3. Parte 7a · Travas e passado protegido (lógica, sem tela nova)

### Versões das rotinas (tabela nova)

**Antes de aplicar a migração:**
1. Grave o SQL abaixo em `supabase/migrations/<data>_rotinas_versoes.sql`.
2. Mostre ao Lucas, em uma linha, o que ele faz: "guarda a regra de cada rotina por data, para a rotina mínima poder mudar sem mexer nos dias passados".
3. Aplique só depois do OK dele.

```sql
-- Etapa 7: cada dia conta pela regra da rotina que valia naquele dia.
create table public.rotinas_versoes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rotina_id uuid not null references public.rotinas on delete cascade,
  vale_de date not null,
  area public.area not null,
  quantidade_completa numeric,
  quantidade_minima numeric,
  unidade text check (unidade in ('paginas', 'min', 'km', 'vezes')),
  conta_para_o_dia boolean not null,
  combo_id uuid references public.combos on delete set null,
  ordem_no_combo smallint,
  ativa boolean not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (rotina_id, vale_de),
  check ((unidade is null) = (quantidade_completa is null and quantidade_minima is null))
);

-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
create trigger rotinas_versoes_lww before update on public.rotinas_versoes
  for each row execute function public.vence_mais_recente();
alter table public.rotinas_versoes add column sincronizado_em timestamptz not null default now();
create trigger rotinas_versoes_recebido before insert or update on public.rotinas_versoes
  for each row execute function public.marcar_recebido();
create index rotinas_versoes_sync on public.rotinas_versoes (user_id, sincronizado_em);
alter table public.rotinas_versoes enable row level security;
alter table public.rotinas_versoes force row level security;
create policy so_o_dono on public.rotinas_versoes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.rotinas_versoes to authenticated;
revoke all on public.rotinas_versoes from anon;
alter publication supabase_realtime add table public.rotinas_versoes;

-- Versão inicial de cada rotina que já existe: vale desde o dia em que ela foi criada
-- (ou desde o primeiro registro, se for mais antigo).
insert into public.rotinas_versoes (id, user_id, rotina_id, vale_de, area, quantidade_completa,
  quantidade_minima, unidade, conta_para_o_dia, combo_id, ordem_no_combo, ativa)
select gen_random_uuid(), r.user_id, r.id,
  least((r.criado_em at time zone 'America/Sao_Paulo')::date,
        coalesce((select min(g.data) from public.rotinas_registro g where g.rotina_id = r.id), 'infinity'::date)),
  r.area, r.quantidade_completa, r.quantidade_minima, r.unidade, r.conta_para_o_dia,
  r.combo_id, r.ordem_no_combo, r.ativa
from public.rotinas r;
```

**No app:**
- **Regra de um dia:** `rotinasNoDia(rotinas, versoes, dia)` devolve, para cada rotina, os campos da versão mais recente com `vale_de ≤ dia`. Sem nenhuma versão até aquele dia, a rotina não existia e fica de fora.
  - Essa função entra em todo cálculo por dia: `statusDoDia`, XP de rotinas, bônus de combo, `rotinaNaSemana`, porcentagens do fim de rodada e grade de consistência.
  - `Registros` ganha `versoes`.
- **Ao gravar:**
  - Toda mudança nos campos que contam grava duas coisas: a rotina (estado atual, que as telas usam) e a versão com `vale_de = hoje`.
  - Se já existe versão de hoje, reaproveite o `id` dela. Editar duas vezes no mesmo dia não pode duplicar nem bater no `unique`.
  - Rotina nova nasce com a primeira versão em `vale_de = hoje`.
  - As rotinas do primeiro acesso também nascem com versão.
- **Sincronização e backup:**
  - em `TABELAS`, `rotinas_versoes` entra logo depois de `rotinas`;
  - "Baixar meus dados" e "Importar backup" levam a tabela;
  - um backup antigo, sem a tabela, cria na importação a versão inicial de cada rotina, pelo mesmo critério do SQL.

### Prazo de correção

Função pura `podeCorrigir(dia, hoje, baus)` em `src/jogo/`. Ela devolve `{ pode, motivo }`:
- `pode` é verdadeiro quando `dia` é hoje ou ontem, pelo fuso America/Sao_Paulo, e o baú da rodada de `dia` ainda não foi aberto (`baus.aberto_em` nulo);
- `motivo` traz a frase pronta da seção 6.

A mesma regra serve às travas abaixo e à tela Corrigir ontem (parte 7b).

### Travas nas telas que já existem

- **Missão (`DetalheMissao`):**
  - Missão feita com `feita_em` antes de ontem:
    - não tem Apagar nem Reabrir;
    - área, data, projeto, fase e Top 3 aparecem como texto, com cadeado e a frase do porquê;
    - título e notas continuam editáveis.
  - Missão não feita: tudo livre.
  - Apagar só existe para missão não feita.
- **Concluir a missão principal de ontem** (dentro do prazo): grave `feita_em` em ontem, às 21:00 (America/Sao_Paulo). Assim ela conta no dia certo (`principalConcluida` exige `feita_em ≤ dia`) e o XP entra no teto de ontem.
- **Rotina:** com registros, "Apagar" vira "Desativar", com a frase da seção 6. Sem registros, pode apagar.
- **Projeto:** apagar só ideia da fila. Projeto com fase concluída não se apaga.
- **Loja:** item com resgate não se apaga, só sai da loja ("Tirar da loja"). Um item sem resgate pode ser apagado.
- **Temporada (`AjustesTemporada`):**
  - fim calculado e mostrado como texto;
  - início travado depois que a temporada começa;
  - semanas leves que já começaram, travadas.
- **Confirmações:** troque os `window.confirm` pela confirmação em vidro escuro do app, que diz em uma linha o que vai acontecer.

### Testes (um por regra, em `src/jogo/`)

1. Desativar uma rotina com histórico não muda XP total, XP por área, dias vencidos, rodadas, ouro nem fase de árvore de nenhum dia antes de hoje.
2. Trocar a rotina mínima hoje: os dias anteriores mantêm o resultado, e hoje usa a regra nova.
3. Criar hoje uma rotina que conta para o dia não muda os dias anteriores.
4. Mudar a quantidade mínima da Leitura muda só de hoje em diante.
5. Tirar uma rotina de um combo não muda o bônus de combo dos dias anteriores.
6. `podeCorrigir`: hoje e ontem sim; anteontem não; ontem com o baú da rodada já aberto, não.
7. A missão principal de ontem concluída hoje, pelo prazo de correção, deixa ontem vencido, e o XP dela entra no dia de ontem, dentro do teto de ontem.
8. Missão feita há mais de um dia não pode ser apagada nem reaberta (pela função que a tela usa).
9. Temporada: o fim é sempre o início + 83 dias, e uma semana leve que já começou não muda.
10. Importar um backup sem `rotinas_versoes` cria as versões iniciais, e o placar fica igual ao de antes da importação.
11. RLS de `rotinas_versoes` com os dois usuários sintéticos: um não lê nem grava as versões do outro.

**Pausa 7a:** mostre ao Lucas os testes passando e 3 prints:
- uma missão feita antiga, travada;
- uma rotina com histórico, com o botão "Desativar";
- a temporada com o fim calculado.

## 4. Parte 7b · A tela Ajustes

### Entrada

- **Celular:** engrenagem `IconSettings` (Tabler, 20 px, traço 1,8) no `Topo`, no lugar da paleta, com `aria-label="Ajustes"`.
  - Na Janela 1, a ordem do topo será: `+`, calendário e engrenagem.
- **Computador:** o menu lateral continua com Aparência e Ajustes.

### Organização

**No celular:** uma lista de grupos. Cada linha abre uma subtela, que tem "Voltar" no topo.

**No computador (1024 px ou mais):**
- a lista fica à esquerda, com 340 px;
- a subtela fica à direita;
- `/ajustes` abre com Temporada à direita.

| Grupo | Linha | Resumo à direita (exemplo) | Abre |
|---|---|---|---|
| Jogo | Temporada e prêmios | T1 · 10/01 a 03/04 · viagem em família | `/ajustes/temporada` |
| | Rotinas e combos | 3 contam para o dia · 2 combos | `/ajustes/rotinas` |
| | Corrigir ontem | sáb, 19 dez | `/ajustes/corrigir/<ontem>` |
| | Coringas | 0 de 2 usados em dezembro | `/ajustes/coringas` |
| | Árvore da rodada | Araucária | `/ajustes/arvore` |
| | Loja | 6 recompensas | editor da Loja |
| | Como o jogo conta | XP, ouro, rodadas e floresta | `/ajustes/regras` |
| Seu conteúdo | Missões | caixa, abertas, feitas e arquivadas | `/missoes` |
| | Projetos | 2 ativos · 3 na fila | `/missoes?ver=projetos` |
| | Páginas do diário | 12 páginas | histórico de Escrever |
| Aparelho | Aparência | Brasa · pôr do sol | `/aparencia` |
| | Foco e som | bloco de 90 min · som ligado | `/ajustes/foco` |
| | Escrever | meta de 300 palavras | `/ajustes/escrever` |
| | Captura pelo Atalho | ligada ou "sem token" | `/ajustes/captura` |
| | Dados | baixar e importar backup | `/ajustes/dados` |
| | Conta e sobre | e-mail · Cerne x.y | `/ajustes/conta` |

- Os resumos são calculados, nunca fixos.
- "Corrigir ontem" some quando o prazo está fechado (baú aberto).
- "Árvore da rodada" aparece só a partir do início da temporada.

### Subtelas novas ou mudadas

- **Corrigir ontem** (também abre ao tocar no círculo de ontem, na rodada do Placar):
  - **Cabeçalho:** o dia e o status, por exemplo "Dia não vencido · falta Leitura".
  - **Missão principal:**
    - se existe, uma linha com Concluir ou Reabrir;
    - se não existe, "Escolher a missão principal": as missões abertas e as feitas ontem, mais "Nova missão".
  - **Rotinas daquele dia** (pela versão do dia): completa, mínima ou não feita, num grupo de 3 pílulas (`radiogroup`). A Leitura mostra a quantidade, com +1 e +5.
  - **Coringa:**
    - se o dia não está vencido e sobra coringa no mês: "Usar coringa";
    - se o dia está coberto por coringa: "Desfazer coringa".
  - **Rodapé:** o resultado ao vivo, por exemplo "Com isso, sábado fica vencido · +10 ouro".
  - O círculo de hoje leva ao Hoje. Os círculos de dias fora do prazo não abrem nada e têm `aria-label` com o resultado do dia.
- **Coringas:**
  - "2 por mês · N usados em <mês>";
  - a lista dos coringas da temporada, com data;
  - "Desfazer" nos que estão dentro do prazo;
  - "Usar coringa" para hoje ou ontem, como já existe em Temporada.
- **Rotinas e combos:** o que existe hoje, mais combos.
  - **Combos:**
    - criar, com nome e período (manhã ou noite);
    - renomear;
    - tirar uma rotina do combo;
    - reordenar com "Subir" e "Descer" (botões, sem arrastar). O `aria-label` traz o nome da rotina, por exemplo "Subir Treino".
  - Ao salvar uma mudança que conta no placar, aparece a linha "Vale a partir de hoje. Os dias anteriores contam pela regra antiga."
  - Validação: de 1 a 3 rotinas que contam para o dia hoje.
- **Temporada e prêmios** (pedido do Lucas: mudar a data da temporada e os prêmios), com as travas da parte 7a:
  - **Datas:**
    - o início é um campo de data e só aceita um domingo, de hoje em diante;
    - o início muda até a temporada começar e depois fica travado;
    - ao mudar o início, a tela mostra na hora, já recalculados:
      - o fim;
      - as datas das semanas leves;
      - as datas dos marcos 4, 8 e 12;
      - o prazo para escolher o destino da viagem: o sábado da semana 8 ("Escolha o destino até sáb, 27 fev").
  - **Semanas leves:** pílulas de 1 a 12, marcadas ou não. As que já começaram ficam travadas.
  - **Prêmios:** editáveis a qualquer momento, inclusive durante a temporada:
    - marco da semana 4: o texto da recompensa, com "+100 ouro" fixo ao lado;
    - marco da semana 8: o texto da recompensa, com "+150 ouro" fixo ao lado;
    - prêmio da temporada: versão completa (com 9 rodadas ou mais) e versão mínima.
  - **Recompensas da loja:** um link que abre o editor da Loja, para nomes e preços.
  - **Rodapé:** "O ouro dos marcos, as rodadas necessárias e os prêmios do baú são regras do jogo. Veja Como o jogo conta."
- **Árvore da rodada:**
  - mostra a espécie da rodada atual e a da próxima;
  - trocar a espécie da rodada atual usa `plantar`: muda a espécie e mantém a variação;
  - só aparecem espécies com arte;
  - rodadas passadas: só ver.
- **Loja:** abre o mesmo editor da Loja (`EditarLoja`). Não crie um segundo editor.
- **Como o jogo conta:**
  - **conteúdo:**
    - XP de cada coisa e o teto de 40;
    - dia vencido e rotina mínima;
    - rodada (5, ou 3 nas semanas leves) e coringa (2 por mês);
    - ouro de cada coisa;
    - custo dos níveis: "do 1 para o 2: 120 XP; do 2 para o 3: 140 XP…";
    - passe (3, 6 e 9), baú e as fases da árvore;
  - **como fazer:** tudo lido das constantes de `src/jogo/`, nunca escrito à mão;
  - **último parágrafo:** "Estas regras só mudam numa nova versão do app, com a sua decisão."
- **Aparência:** a tela que já existe, agora como subtela. A rota `/aparencia` continua.
- **Escrever:** meta de palavras e efeitos, reaproveitando `AjustesDaEscrita`. Hoje ela só existe dentro de Escrever, e o `CLAUDE.md` a pede em Ajustes › Escrever. Ela continua também em Escrever.
- **Foco e som, Captura, Dados, Conta e sobre:** o que já existe, cada um na sua subtela. As seções sanfonadas da tela de Ajustes atual deixam de existir.

### Visual (tokens do `CLAUDE.md`)

- **Grupos:** cartão de vidro de primeiro nível, com o nome do grupo acima, em Outfit 500, 13 px, `--tx2`.
- **Linhas dentro do cartão:**
  - sem vidro próprio;
  - separadas por 1 px rgba(255,255,255,.10);
  - ícone Tabler de 20 px;
  - título 15/21 (500);
  - resumo 13/17, em `--tx2`;
  - chevron à direita;
  - altura mínima de 56 px;
  - ao toque, fundo rgba(255,255,255,.06).
- **Trava:**
  - o valor aparece como texto, com `IconLock` de 16 px em `--tx3`;
  - embaixo, a frase do porquê, em 13 px, `--tx2`;
  - nunca um campo apagado sem explicação.
- **Subtela:**
  - título 32/38;
  - "Voltar" é um link de verdade;
  - ao abrir, o foco vai para o título.
- **Botão principal:** no máximo um por subtela.
- **Salvar:**
  - campos de texto salvam ao sair do campo (padrão `CampoGravado`);
  - formulários com validação têm "Salvar" e mostram "Salvo".

## 5. Parte 7c · Editar onde se vê

- **Projeto** (`DetalheProjeto`, com o botão "Editar"):
  - **Campos:** nome, objetivo, data de fim, entrega mínima e primeira ação.
  - **Área:** fica travada depois da primeira fase concluída, com a frase da seção 6.
  - **Fases:**
    - renomear;
    - "Adicionar fase", até 6;
    - tirar fase não concluída, com no mínimo 2 fases;
    - "Subir" e "Descer" só entre as não concluídas;
    - fase concluída fica como está, porque rendeu +10 XP.
  - **Arquivado:** "Reativar", se houver vaga. Sem vaga, mostra a frase da seção 6. A trava do banco (`limite_projetos_ativos`) continua valendo.
  - **Concluído:** reabrir só dentro do prazo (hoje ou ontem). Depois, só ver.
- **Missões:**
  - **"Feitas":** aba nova, com os últimos 30 dias, das mais recentes para as mais antigas, e "Ver mais".
  - **"Arquivadas":** aba nova, com "Restaurar", que devolve a missão para Abertas.
  - **"Buscar missão":** campo no topo, que filtra pelo título no aparelho, sem servidor.
- **Fila de ideias:** editar nome e nota.

## 6. Textos (use estes)

| Onde | Texto |
|---|---|
| Rotina mínima mudou | Vale a partir de hoje. Os dias anteriores contam pela regra antiga. |
| Desativar rotina | A rotina sai do Hoje a partir de hoje. Os dias anteriores continuam como estão. |
| Rotina com registros | Esta rotina já tem dias registrados. Desative em vez de apagar, para o histórico ficar como está. |
| Missão feita antiga | Feita em <data>. O título e as notas mudam; o resto fica como foi. |
| Fora do prazo | Este dia já fechou. Dá para corrigir só hoje e ontem. |
| Baú aberto | O baú desta rodada já foi aberto, então os dias dela não mudam mais. |
| Ontem já tinha missão principal | A missão principal de ontem já estava escolhida. Ela pode ser concluída, mas não trocada. |
| Início da temporada travado | A temporada já começou. Mudar o início refaria rodadas jogadas. |
| Fim da temporada | Termina no sábado, <data>: 12 rodadas depois do início. |
| Semana leve travada | Esta semana já começou. A meta dela fica como estava. |
| Área do projeto travada | O projeto já tem fase concluída. A área fica, para o XP não trocar de lugar. |
| Item da loja resgatado | Este item já foi resgatado. Tire da loja em vez de apagar. |
| Sem vaga para reativar | As 3 vagas estão ocupadas. Conclua ou arquive um projeto para reativar este. |
| Corrigir ontem (topo) | Marque o que você fez e esqueceu de anotar. Vale para hoje e ontem. |

Voz do `CLAUDE.md`: "você", frases curtas, nenhuma exclamação e nenhuma cobrança.

## 7. Critérios de aceite

1. No celular, a engrenagem do topo do Hoje abre Ajustes em 1 toque. No computador, o menu lateral abre Ajustes.
2. Todos os itens da tabela da seção 4 abrem, e os resumos mostram valores reais.
3. Os 11 testes da parte 7a passam, junto com todos os anteriores. O build e o `tsc` passam.
4. Desativar, editar ou criar uma rotina não muda nenhum número de dia anterior: dia vencido, XP total e por área, ouro, rodadas, passe e fase de árvore.
5. Corrigir ontem: marcar a rotina esquecida e concluir a missão principal deixa ontem vencido, com +10 ouro, e o XP entra em ontem. Anteontem não abre.
6. Ontem de uma rodada cujo baú já foi aberto fica travado, com a frase.
7. Missão feita há mais de um dia: sem Apagar e sem Reabrir; título e notas editáveis; o resto, travado com a frase.
8. Rotina com registros: só Desativar. Sem registros: pode apagar.
9. Projeto: campos editáveis; fases de 2 a 6; fase concluída não sai nem muda de ordem; área travada depois da primeira fase concluída; reativar respeita as 3 vagas.
10. Item da loja com resgate: só sai da loja.
11. Temporada e prêmios:
    - o início só aceita domingo, de hoje em diante;
    - ao mudar o início, o fim, as semanas leves, os marcos e o prazo do destino se recalculam na tela;
    - o início fica travado depois que a temporada começa;
    - uma semana leve que já começou fica travada;
    - os prêmios dos marcos e da temporada são editáveis durante a temporada.
12. "Como o jogo conta" mostra os valores das constantes. Um teste compara a tela com `XP`, `OURO` e as funções de nível e rodada.
13. Missões: abas Feitas e Arquivadas, Restaurar e Buscar funcionando.
14. Backup: baixar e importar incluem `rotinas_versoes`. Backup antigo importa sem mudar o placar.
15. Offline: uma correção feita sem internet sincroniza ao reconectar e chega ao outro aparelho.
16. **Acessibilidade:**
    - contraste de 4,5:1 nos 5 temas, inclusive nas frases de trava;
    - alvos de 44 px;
    - `<label>` em todo campo;
    - travas explicadas por escrito, nunca só pela cor ou por um campo apagado;
    - a página inteira funciona pelo teclado.
17. Nenhum `window.confirm` no app.

## 8. Execução, com pausa

1. **7a: travas e passado protegido.**
   - Mostre o SQL e espere o OK antes de aplicar.
   - Pausa com os testes e os 3 prints.
2. **7b: a tela Ajustes.**
   - Pausa com prints no celular e no computador, no Brasa e em mais um tema, destas telas: lista de Ajustes, Temporada e prêmios, Corrigir ontem, Rotinas e combos e Como o jogo conta.
3. **7c: editar onde se vê.**
   - Pausa com prints do projeto em edição e das abas Feitas e Arquivadas.

**Prazo:**
- 7a e 7b entram antes da estreia (10/01). A 7a corrige um erro que mexe no placar.
- Se a 7c não estiver aprovada até 09/01, ela entra na Janela 1.

**Fora desta etapa:**
- Agenda, lembretes e notificações (Janela 1);
- qualquer mudança nas regras de pontuação;
- nome editável na saudação (continua "Lucas");
- loja de sementes (Janela 2).
