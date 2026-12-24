# Etapa 8 · Planner completo: o planner sempre ligado e o jogo opcional

> **Quando começar:** depois da Etapa 7, aprovada em 23/12.
>
> **Onde está:** no ramo `estudio/etapa8`, que parte do último commit da `mvp` (c1b9f47). Ele acrescenta:
> - este documento;
> - as telas aprovadas em `design/etapa8/` (imagem e HTML de cada uma);
> - mudanças no `CLAUDE.md`.
>
> **Como trazer:** na branch `mvp`, rode `git fetch origin estudio/etapa8 && git merge origin/estudio/etapa8`.

## O pedido do Lucas (21/12) e as decisões dele

O Lucas viu um quarto vídeo de referência, um planner do ano. Ele quer a organização desse vídeo dentro do Cerne e um botão para ligar e desligar o jogo, deixando só o planner. As decisões:

1. **Duas camadas.** O **planner** fica sempre ligado. O **jogo** tem um interruptor em Ajustes.
2. **Jogo desligado só esconde.** A temporada continua contando por trás. Ao religar, o placar e a floresta aparecem em dia.
3. **Dias sem** conta os dias no mês, nunca dias seguidos. Escorregar não zera nada.
4. **Cartões novos:** Sono, Água e Dias sem, além de Treino, Oração, Leitura e Foco.
5. **Tudo entra antes da estreia**, e a T1 passou para **10/01 a 03/04/2027**.
   - O Lucas muda a data em Ajustes › Temporada e prêmios: início 10/01 e fim 03/04.
   - Antes de começar, confira no banco. Se a T1 ainda estiver em 03/01, avise o Lucas e não mude por conta própria.

**Telas aprovadas em 23/12:** `design/etapa8/`, com 11 telas. As mesmas estão no canvas "Telas do Cerne", página "Etapa 8 · Planner completo". O HTML de cada tela tem os valores exatos. Os dados são de exemplo, numa quarta, 20/01.

| Arquivo | Tela |
|---|---|
| `01-hoje-jogo-desligado` | Hoje só com o planner |
| `02-hoje-jogo-ligado` | Hoje com o jogo |
| `03-cartoes-abertos` | cada cartão aberto, com tudo o que mostra |
| `04-metas-do-ano` | Metas de 2027 |
| `05-nova-meta` | criar uma meta |
| `06-agenda-mes-consistencia` | Agenda › Mês, com a consistência do mês |
| `07-dinheiro` | Dinheiro |
| `08-revisao-do-mes` | Revisão do mês |
| `09-mais` | a folha "Mais" da barra de baixo |
| `10-ajustes` | Ajustes com os grupos novos |
| `11-ajustes-cards-do-seu-dia` | Ajustes › Cartões do seu dia |

As regras de sempre continuam:
- trabalhe na branch `mvp` e pare ao fim de cada parte;
- faça commit e push só quando o Lucas pedir;
- aplique SQL só com o OK do Lucas;
- não use IA dentro do app;
- **o passado não muda.** Nada desta etapa pode alterar XP, ouro, dia vencido, rodada, passe ou fase de árvore de dias passados.

**Três ajustes sobre as telas:**
- No Ajustes, o item se chama **"Cartões do seu dia"**, o termo padronizado. O desenho escreve "Cards".
- Nos horários de hoje, o fechamento aparece às **19:00**, a hora em que ele já abre no app (`Rituais.tsx`). O desenho mostra 21:30.
- A Semana e a Folha do dia seguem as telas de `design/agenda-janela1/`, sem bilhetes nem sino, que são da Janela 1.

## 1. Dados (parte 8a)

Escreva a migração no mesmo padrão das tabelas atuais. Em toda tabela nova:
- trigger `vence_mais_recente` e trigger `marcar_recebido`;
- coluna `sincronizado_em` e índice de sincronização;
- RLS forçado com a política `so_o_dono`;
- grants, `revoke` do `anon` e Realtime.

**Antes de aplicar**, mostre ao Lucas em 2 linhas o que muda. Por exemplo: "guarda metas, dinheiro do mês, o tipo de cada rotina e as preferências do planner". Aplique só depois do OK dele.

- **`preferencias` ganha:**
  - `modo_jogo boolean not null default true`;
  - `nome text not null default 'Lucas'`, de 1 a 40 caracteres;
  - `cartoes_hoje jsonb not null default '[]'`: lista ordenada de ids de rotina ou `"foco"`; vazia quer dizer todos os cartões ativos na ordem padrão;
  - `numeros_hoje jsonb not null default '[]'`: os 2 números escolhidos (veja a parte 8b);
  - `meta_foco_min smallint not null default 90`, de 15 a 600.
- **`rotinas` ganha** `tipo text not null default 'fazer' check (tipo in ('fazer', 'evitar'))`.
  - O tipo não muda depois de criado. A trava fica no app.
  - O `check` de `unidade` aceita também `copos`, em `rotinas` e em `rotinas_versoes`.
- **`rotinas_registro` ganha** `detalhe jsonb` (opcional). No Sono, guarda `{"deitou":"23:20","acordou":"06:30"}`.
- **`missoes` ganha** `hora time` (opcional).
- **`metas`, tabela nova:**
  - colunas:
    - `ano smallint`;
    - `area public.area`;
    - `titulo text`;
    - `contagem text`, com `check` em `manual`, `rotina_dias`, `rotina_soma`, `foco_horas`, `dinheiro` e `projetos`;
    - `rotina_id` (referencia `rotinas`, `on delete set null`);
    - `alvo numeric > 0`;
    - `unidade text`;
    - `progresso_manual numeric not null default 0`;
    - `ordem smallint`;
    - `arquivada boolean not null default false`.
  - O progresso é calculado e nunca guardado. A exceção é o manual.
- **`metas_temporada`, tabela nova:**
  - colunas: `temporada_id`, `meta_id` (`on delete cascade`) e `unique (temporada_id, meta_id)`;
  - no máximo 3 por temporada, com trava no app e no banco, como o limite de projetos ativos.
- **`projetos` ganha** `meta_id` (opcional, `on delete set null`).
- **`dinheiro_meses`, tabela nova:**
  - colunas: `mes date` (sempre o dia 1) e `guardado numeric(12,2) >= 0`;
  - `unique (user_id, mes)`.
- **`rituais.tipo` aceita também `mes`** (Revisão do mês).
  - A `data` é o dia 1 do mês revisado.
  - As `notas` guardam `{deu_certo, travou, repetir, nota}`.
- **Sincronização, backup e testes:**
  - `TABELAS`: as novas entram depois das tabelas de que dependem;
  - "Baixar meus dados" e "Importar backup" levam todas;
  - importar um backup antigo continua funcionando;
  - RLS de cada tabela nova testado com os dois usuários sintéticos.

## 2. Parte 8a · Modo jogo, navegação e Ajustes

**Interruptor**
- Um contexto único (`useModoJogo()`) lê `preferencias.modo_jogo`. A troca vale na hora e fica também no aparelho, como o tema, para não piscar ao abrir.

**Jogo desligado: o que some**
- XP, nível, ouro, Loja, baú, cupom, passe, rodada, dia vencido, coringa e a grade dos dias vencidos.
- Floresta, Roda da vida, aba Temporada, confete, aviso de conquista e "Árvore que cresce".
- **Nenhum desses números ou palavras aparece em tela nenhuma.** Um teste percorre Hoje, Agenda, Missões, Foco, Escrever, Ajustes, Mais, os rituais e o Corrigir ontem procurando por eles.
- Abrir `/temporada`, `/loja`, `/floresta` ou `/bau/...` com o jogo desligado mostra a linha "Esta tela é do modo jogo, que está desligado." e um botão secundário "Ligar o modo jogo".

**Jogo desligado: o que continua**
- Tudo é calculado a partir dos registros, então a temporada segue contando. Ao religar, placar e floresta aparecem em dia, e os baús das rodadas vencidas ficam esperando para abrir.
- As conquistas continuam sendo registradas, mas sem aviso.

**Rituais com o jogo desligado**
- O fim de rodada vira **Revisão da semana**: "% de cada rotina na semana", "O que funcionou?", "O que travou?" e a missão principal de domingo. Sem placar, árvore nem baú. O registro continua sendo o `rituais` de tipo `rodada`.
- Na abertura da temporada, a primeira árvore é a araucária, sem perguntar.
- O Corrigir ontem continua funcionando, sem coringa e sem a palavra "vencido". Mostra "feitos".

**Navegação (decisão de 21/12)**
- **Celular:**
  - barra com Hoje · Agenda · Metas · Escrever · Mais;
  - "Mais" abre uma folha de vidro escuro com Missões, Foco, Dinheiro e Revisão do mês e, com o jogo ligado, Temporada e Loja (tela `09-mais`);
  - durante um bloco de foco, a navegação continua sumindo.
- **Topo do Hoje:** `+`, calendário (Agenda) e engrenagem (Ajustes). A paleta sai, e Aparência fica dentro de Ajustes e no sol da Floresta.
- **Computador:** menu lateral com Hoje, Agenda, Metas do ano, Dinheiro, Revisão do mês, Missões, Foco, Escrever e, com o jogo ligado, Temporada e Loja.

**Ajustes (tela `10-ajustes`)**
- **Grupos:**
  - **Planner:** Seu nome, Cartões do seu dia, Números do Hoje, Metas do ano e Corrigir ontem (que sai do grupo Jogo);
  - **Jogo:** o interruptor **Modo jogo** no topo, com os itens que já existem embaixo. Desligado, o grupo mostra só o interruptor e a linha "Desligado: XP, ouro, rodadas e floresta ficam escondidos. A temporada continua contando.";
  - **Seu conteúdo** e **Aparelho:** como estão.
- **Seu nome:** um campo. O Hoje diz "Bom dia, <nome>".

**Pausa 8a:** prints do Hoje atual, do Ajustes e da folha Mais, com o jogo ligado e desligado, e os testes passando.

## 3. Parte 8b · Hoje novo e cartões do seu dia

**Hoje** (telas `01` e `02`; ordem na seção Telas e organização do `CLAUDE.md`)
1. **Saudação:**
   - "Bom dia, Lucas";
   - com o jogo ligado, a linha "Rodada 2 de 12 · dia 11 de 84 da temporada".
2. **Números do dia:**
   - "feitos hoje" e "dia do ano", sempre;
   - os 2 números escolhidos em Ajustes;
   - a barra do ano.
3. **Caixa de entrada:** a linha "N para triar na Caixa de entrada" aparece só quando há itens.
4. **Metas de 2027:** um anel por área que tem metas, com a média das porcentagens. Tocar abre Metas do ano.
5. **Top 3 de hoje:**
   - o item 1 ganha o **"Deslize para concluir a missão"**, que sai do cartão Seu dia;
   - "Começar foco · 90 min" continua sendo o único botão principal da tela;
   - embaixo, os **horários de hoje**: missões com hora, blocos de foco do dia e "19:00 · Fechamento do dia".
6. **[jogo] Seu dia:** o medidor de meia-lua e o status do dia vencido, como já existe, sem o deslizar.
7. **Cartões do seu dia:** grade de 2 colunas no celular e 3 no computador. Tocar abre o cartão inteiro (tela `03`). Se o número de cartões for ímpar, o último ocupa a largura toda.
8. **[jogo] Placar.**
9. **Projetos:** cada um mostra "meta: <título>" quando está ligado a uma meta.
10. **Ritual da vez.**

**Feitos hoje**
- Os itens são os cartões do Hoje mais as missões do Top 3 de hoje.
- Um item conta como feito com a versão mínima ou a completa. No Foco, isso quer dizer pelo menos um bloco concluído.
- É só informação, nunca condição.

**Cartões** (cada um é uma rotina e usa a versão do dia, de `rotinas_versoes`)
- **Quantidade:** Leitura (`paginas`), Água (`copos`), Sono (`min`, mostrado em horas) e outros que o Lucas criar.
  - Botões rápidos: +1, +5 e +10 páginas; +1 copo e +2 (garrafa).
  - Cheio quando bate a completa; meio quando bate só a mínima.
- **Sono:**
  - dois campos de hora, "Deitei" e "Acordei";
  - a noite é registrada **no dia em que você acorda**;
  - a quantidade é a diferença, atravessando a meia-noite (23:20 → 06:30 = 430 min = 7h10);
  - padrão: completa 7h30 e mínima 6h.
- **Sim ou não:** Treino e Oração, com os botões "Completa" e "Mínima" e os 7 círculos da semana (cheio: completa; "M": mínima).
- **Dias sem** (tipo `evitar`):
  - "Hoje fiquei sem" grava o registro do dia, como versão completa;
  - "Escorreguei" só apaga o registro de hoje, se houver;
  - mostra "17 de 20 dias em janeiro", os quadrados do mês e os marcos de total no mês (7, 15, 21 e 30 dias);
  - **nenhuma função calcula dias seguidos**;
  - conta XP como qualquer rotina feita (+1), sem regra nova.
- **Foco:**
  - minutos válidos dos blocos de foco do dia, comparados com `meta_foco_min` (padrão 90; muda em Ajustes › Foco e som);
  - botões "Bloco de 45 min" e "Bloco de 90 min", que abrem o Foco.
- **Todo cartão aberto tem:**
  - meta e regra escritas;
  - barras dos últimos 7 dias, de domingo a sábado, com hoje destacado;
  - "Leitura dos seus dados";
  - "Levar ao Claude";
  - lápis para editar.

**Cartões novos.** No primeiro dia depois da etapa, o Hoje mostra uma vez o cartão "Novos cartões: Sono, Água e Dias sem".
- Cada um tem um interruptor para adicionar.
- O Dias sem tem um campo para o nome do hábito ("Dias sem ___").
- As áreas padrão são Corpo, mudáveis.
- Esses cartões nascem sem "conta para o dia" e fora dos combos.
- O app não cria rotinas sem o Lucas confirmar.

**Ajustes › Cartões do seu dia** (tela `11`)
- Interruptor "Mostrar no Hoje" e "Subir"/"Descer" com `aria-label` (sem arrastar). Grava em `cartoes_hoje`.
- "Novo cartão" escolhe o tipo (Quantidade, Sim ou não, Dias sem) e abre o editor de rotina que já existe, com o tipo fixo.
- **Números do Hoje:** escolher exatamente 2 entre:
  - dias sem no mês (de um cartão Dias sem);
  - guardado no ano;
  - soma no ano de uma rotina de quantidade;
  - dias feitos no ano de uma rotina;
  - horas de foco na semana;
  - média de sono em 7 dias.

**Leitura dos seus dados.** Função pura `leituraDosDados(cartao, registros, versoes, hoje)`. Devolve uma frase ou nada. É determinística no dia: a mesma frase o dia todo. Tenta as regras nesta ordem e usa a primeira que passar:

1. **Relação entre dois cartões:** pelo menos 10 dias de cada lado e diferença de 20 pontos percentuais ou mais. Exemplo: "Você treinou em 80% das manhãs depois de dormir 7h ou mais, contra 45% nas outras."
2. **Dia da semana mais fraco:** nas últimas 8 semanas, com pelo menos 4 ocorrências por dia da semana e 25 pontos abaixo da média. Exemplo: "Sexta é o dia em que a leitura mais fica de fora."
3. **Tendência:** as 2 últimas semanas contra as 2 anteriores, com variação de 15% ou mais. Exemplo: "Nas últimas 2 semanas, a água subiu de 5 para 7 copos por dia."
4. **Média de 14 dias contra a meta.** Exemplo: "Média de 6 copos nas últimas 2 semanas, 2 abaixo da meta."

Com menos de 14 dias de registro desde a criação do cartão, a frase é "Com mais uns dias de registro, aparece aqui o que os seus dados mostram." As frases descrevem os dados e nunca cobram.

**Levar ao Claude.** Copia um resumo para a área de transferência e abre `https://claude.ai/new` numa aba nova.
- Se a área de transferência falhar, mostra o texto numa caixa selecionável.
- O resumo tem números, metas e datas, **nunca texto do diário, de missões ou de notas**.
- Modelo de resumo para um cartão:

  > Meu cartão Leitura no Cerne: meta de 20 páginas por dia (mínima 2). Nos últimos 30 dias: feito em 22 dias, média de 11 páginas, dia mais forte sábado, mais fraco sexta. Me ajude a montar um plano simples para ter mais constância.

**Pausa 8b:** prints das telas `01`, `02` e `03` nos temas Brasa e Petróleo, e os testes passando.

## 4. Parte 8c · Metas do ano

**Telas `04` e `05`**
- Uma lista por área com o anel da área e as metas.
- Cada meta mostra a barra, "progresso · como conta" e os botões:
  - **"Plano":** lista os projetos e as rotinas ligados à meta e tem "Novo projeto para esta meta", que abre o ritual de largada já com a meta;
  - **"Levar ao Claude".**
- O botão principal é "Nova meta".

**Progresso**, numa função pura por contagem, sempre no ano da meta:
- `rotina_dias`: dias com registro da rotina (mínima, completa ou "fiquei sem");
- `rotina_soma`: soma das quantidades;
- `foco_horas`: minutos válidos dos blocos de foco **da área da meta**, divididos por 60;
- `dinheiro`: soma de `dinheiro_meses` do ano;
- `projetos`: projetos concluídos ligados à meta;
- `manual`: `progresso_manual`, com +1/−1 e um campo.

A porcentagem é `min(100, progresso ÷ alvo)`. O anel da área é a média das metas não arquivadas do ano.

**Projeção** ("Pelo ritmo das últimas semanas, você chega a 140 treinos no ano"):
- só aparece com 28 dias ou mais de dados no ano;
- é o progresso atual mais o ritmo dos últimos 28 dias vezes os dias que faltam.

**Foco da temporada**
- A abertura da temporada ganha o passo "Foco da temporada": escolher de 1 a 3 metas. Se não houver metas, o passo tem um link para criar uma.
- O passo existe com o jogo ligado ou desligado.
- A lista de metas mostra o selo "foco da temporada" e o cartão "Foco da temporada" no topo.

**Projetos ligados a metas**
- O ritual de largada e a edição do projeto ganham o campo opcional "Meta do ano".

**Levar ao Claude de uma meta:**

> Minha meta de 2027: Treinar 150 vezes (área Corpo). Até 20/01: 9 (6%). Faltam 141 em 345 dias. Ligados: rotina Treino. Me ajude a montar um plano de ação por trimestre.

**Pausa 8c:** prints das telas `04` e `05` e de uma abertura com o Foco da temporada.

## 5. Parte 8d · Agenda: Mês, Semana e Folha do dia

As telas `design/agenda-janela1/01-mes`, `02-folha-do-dia`, `03-semana` e `05-computador` valem como estão, com estas mudanças:
- **O Mural e os bilhetes ficam para a Janela 1.** O "+" da Agenda cria uma missão com data e hora.
- **No Mês** (tela `06-agenda-mes-consistencia`):
  - embaixo de cada dia passado, a % dos cartões feitos naquele dia, em vermelho quando for 80% ou mais;
  - com o jogo ligado, continua também o visto vermelho dos dias vencidos;
  - abaixo do calendário vem a **consistência do mês**:
    - seletor de meses;
    - consistência média e dias com 80% ou mais;
    - grade de cartão por dia (cheio: completa ou meta batida; meio: mínima; vazio: não feito; tracejado: hoje);
    - leitura dos dados do mês;
    - a comparação "Janeiro e dezembro", com a % de cada cartão nos dois meses.
- **A grade tem alternativa em tabela:** um botão "Ver em tabela" mostra cartão, % e dias feitos.
- **Contas da consistência:**
  - a % de um cartão é dias feitos ÷ dias do mês até hoje, contando só os dias em que o cartão já existia (pela versão);
  - a % de um dia é cartões feitos ÷ cartões que existiam naquele dia;
  - **nunca "melhor sequência".**
- **Missão com hora:** `missoes.hora` aparece no detalhe da missão e no "+" da Agenda. As missões com hora entram nos horários de hoje e nas linhas da Folha do dia.
- **Movimento:** o "arrancar a folha" do Mês entra, com movimento reduzido respeitado. O "colar o bilhete" fica para a Janela 1.

**Pausa 8d:** prints do Mês, da Semana e da Folha do dia, com o jogo ligado e desligado, e do computador.

## 6. Parte 8e · Dinheiro e Revisão do mês

**Dinheiro (tela `07`)**
- **A meta** é a primeira meta não arquivada do ano com contagem `dinheiro`. Sem uma, a tela mostra "Crie sua meta de guardar" e abre Nova meta já com Finanças e Dinheiro.
- **Mostra:**
  - quanto já guardou;
  - a % da meta e quanto falta;
  - **"Para bater a meta: R$ X por mês nos N meses que faltam"**, em que N conta os meses depois do atual se o mês atual já tem lançamento, ou incluindo o atual se não tem. O valor é arredondado para o real mais próximo.
- **Lançamento:**
  - um por mês, editável até o fim do mês seguinte;
  - botões +R$ 100, +R$ 500 e +R$ 1.000;
  - "Salvar <mês>" é o botão principal.
- **Gráfico mês a mês:**
  - barras que começam no zero;
  - linha do ritmo (alvo ÷ 12);
  - legenda com o eixo e "Lançamentos seus, até <data>";
  - `aria-label` com os valores.
- Valores em dinheiro nunca usam o dourado, que é só do ouro.

**Revisão do mês (tela `08`)**
- **Quando aparece:**
  - fica aberta nos 2 últimos dias do mês e nos 5 primeiros do seguinte;
  - nesse período, aparece como ritual da vez e no "Mais".
- **Perguntas:**
  - "O que deu certo?", "O que travou?" e "Uma coisa que eu quero repetir";
  - as respostas vão em campos de papel: Courier Prime, folha com margem vermelha, sem os sons e efeitos da máquina de escrever;
  - por último, a "Nota do mês", de 1 a 10.
- **Salvar:** salva sozinha, primeiro no aparelho.
- **"<Mês> em números":** consistência média, as somas de até 2 cartões de quantidade e o guardado, se houver meta de dinheiro.
- **Abas por mês:** mostram a nota de cada um.

**Pausa 8e:** prints das telas `07` e `08` e os testes.

## 7. Testes (um por regra)

1. Jogo desligado: nenhuma tela mostra XP, ouro, nível, rodada, "vencido", coringa, baú, Floresta ou Loja.
2. Desligar e religar o jogo não muda nenhum número do placar.
3. Dias sem: conta dias no mês; "Escorreguei" só remove o registro de hoje; não existe contador de dias seguidos.
4. Sono:
   - 23:20 → 06:30 dá 430 min, no dia do acordar;
   - 00:30 → 07:00 dá 390 min.
5. Cartões de quantidade usam a versão do dia para mínima e completa. Mudar a meta hoje não muda ontem.
6. Feitos hoje conta cartões e Top 3, com a mínima valendo.
7. Leitura dos seus dados:
   - cada uma das 4 regras, com os limites;
   - a frase de dados insuficientes;
   - a mesma frase o dia inteiro.
8. Levar ao Claude: o resumo tem números e nenhum texto de diário, missão ou nota.
9. Metas: cada contagem, a projeção só com 28 dias, o anel da área como média e o foco da temporada com no máximo 3 (app e banco).
10. Consistência do mês:
    - os estados de cada célula;
    - a % por cartão e por dia;
    - um cartão criado no meio do mês conta a partir da criação.
11. Dinheiro: quanto falta, o valor por mês nos meses restantes, o arredondamento, um lançamento por mês e o prazo de correção.
12. Revisão do mês: a janela de abertura e uma por mês.
13. RLS das tabelas novas e backup com as tabelas novas; backup antigo importa.

## 8. Critérios de aceite

1. As 11 telas de `design/etapa8/` estão implementadas, com os três ajustes deste documento, no Brasa e nos outros 4 temas.
2. O interruptor Modo jogo esconde e mostra o jogo na hora, sem recarregar e sem mudar nenhum número.
3. No celular, a barra mostra Hoje · Agenda · Metas · Escrever · Mais, e o "Mais" abre a folha da tela `09`.
4. O Hoje segue a ordem do `CLAUDE.md`, e o deslizar está no item 1 do Top 3.
5. Os 7 cartões funcionam: Treino, Oração, Leitura, Foco, Sono, Água e Dias sem. Os novos só aparecem depois que o Lucas confirma.
6. Metas do ano contam sozinhas, e a abertura da temporada escolhe o foco da temporada.
7. A Agenda tem Mês com consistência, Semana e Folha do dia. O Mural ainda não aparece.
8. O Dinheiro e a Revisão do mês funcionam como descrito.
9. Todos os testes anteriores e os novos passam, e o build e o `tsc` também.
10. **Acessibilidade:**
    - contraste de 4,5:1 nos 5 temas;
    - alvos de 44 px;
    - `<label>` em todo campo;
    - gráficos e grades com texto alternativo ou tabela;
    - tudo funciona pelo teclado.
11. **Offline:** registros de cartões, metas, dinheiro e revisão feitos sem internet sincronizam ao reconectar.

## 9. Execução e prazo

**Ordem:** 8a → 8b → 8c → 8d → 8e, com pausa ao fim de cada parte.

**Prazo:**
- A obra fecha em **09/01**, e a T1 estreia em 10/01.
- Se apertar, a Revisão do mês (8e) é a que pode esperar: ela entra no primeiro dia da Janela 1 (31/01), ainda dentro do prazo da revisão de janeiro, que vai de 30/01 a 05/02.

**Fora desta etapa:**
- Mural e bilhetes, avisos no celular, treinos do Apex, contas recorrentes e agenda .ics (Janela 1);
- Biblioteca e loja de sementes (Janela 2);
- modo claro;
- qualquer mudança nas regras de pontuação.
