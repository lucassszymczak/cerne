# Janela 1 · Avisos, Mural, Contas, Apex e Agenda no iPhone

> **Quando começar:** agora. A Etapa 8 foi concluída em 23/12. A Janela 1 estava marcada para a semana leve 4 (31/01 a 06/02), mas o Lucas decidiu em 24/12 fazer tudo antes da estreia.
>
> **Onde está:** no ramo `estudio/janela1`, que parte do último commit da `mvp` (15a06b7). Ele acrescenta:
> - este documento;
> - as telas novas aprovadas em `design/janela1/` (imagem e HTML de cada uma);
> - mudanças no `CLAUDE.md`.
>
> **Como trazer:** na branch `mvp`, rode `git fetch origin estudio/janela1 && git merge origin/estudio/janela1`.
>
> **Prazo:** o que estiver aprovado pelo Lucas até **07/01** entra na estreia de 10/01. O que não estiver espera a semana leve 4 (31/01 a 06/02), desligado no app até lá.

## O pedido do Lucas (24/12) e as decisões dele

1. **Quando:** agora, antes da estreia. A temporada começa com o app completo e não muda durante as rodadas.
2. **Treino do Apex:** marca sozinho o cartão escolhido (versão completa) e dá **+3 XP em Corpo**. O teto de 40 XP por dia continua valendo. A regra de XP é nova e foi aprovada pelo Lucas em 24/12.
3. **Acesso ao Apex:** só leitura, com um acesso próprio. No projeto `apexrun` entram **apenas** um papel do banco que não pode escrever e uma visão com data, modalidade, duração e distância. Nada muda nas tabelas, nas funções ou no app do Apex.
4. **Agenda no iPhone:** entram os blocos de foco e as missões com hora, com os títulos.
5. **Avisos fixos:** abertura de manhã, fechamento às 19:00, fim de rodada na sexta e Revisão do mês.

**Telas novas aprovadas em 24/12:** `design/janela1/`. As mesmas estão no canvas "Telas do Cerne", página "Janela 1 · telas novas". O HTML de cada tela tem os valores exatos. Os dados são de exemplo, numa quarta, 20/01. Nomes e valores de contas são exemplos: nunca copie para o código.

| Arquivo | Tela |
|---|---|
| `01-novo-bilhete` | Novo bilhete (pelo `+` da Agenda e do Mural) |
| `02-ajustes-avisos` | Ajustes › Avisos, com o pedido de permissão |
| `03-dinheiro-contas-do-mes` | Dinheiro com as Contas do mês |
| `04-nova-conta` | Nova conta e editar conta |
| `05-ajustes-treinos-do-apex` | Ajustes › Treinos do Apex |
| `06-ajustes-agenda-no-iphone` | Ajustes › Agenda no iPhone |

**Telas aprovadas em 18/12 que continuam valendo:** `design/agenda-janela1/`. Delas, agora entram:
- os bilhetes no Mês;
- o bilhete fixado e o sino na Folha do dia;
- o Mural inteiro;
- os bilhetes inteiros na Agenda do computador.

Com o jogo desligado, somem dessas telas o visto de dia vencido e a linha "rodada 3 · dia 18 de 84", como já acontece na Etapa 8.

**As regras de sempre continuam:**
- trabalhe na branch `mvp` e pare ao fim de cada parte;
- faça commit e push só quando o Lucas pedir;
- aplique SQL só com o OK do Lucas, inclusive o do Apex;
- não use IA nem serviço pago dentro do app;
- **o passado não muda:** nada desta janela pode alterar XP, ouro, dia vencido, rodada, passe ou fase de árvore de dias anteriores ao prazo de correção (hoje e ontem);
- nenhum número do jogo aparece com o modo jogo desligado;
- nenhuma chave secreta no front, no repositório, no chat ou em log.

## 0. Antes de tudo

### Acertos da Etapa 8
Faça estes 4 acertos se ainda não foram feitos:
1. Carregar a Courier Prime 400 no app inteiro. Hoje a Revisão do mês e a Agenda usam a 700, e o texto sai em negrito.
2. No editor do cartão Sono, travar o nome, com cadeado e a frase "O Sono precisa começar com 'Sono' para ter Deitei e Acordei".
3. No Hoje do computador, o título "Seu dia" não pode quebrar linha.
4. Os itens 2 e 3 do Top 3 ficam riscados quando concluídos, como em `design/etapa8`.

### Datas da T1
Confira no banco. Em 24/12, a T1 ainda ia de 03/01 a 27/03. Ela deve ir de **10/01 a 03/04**. Se ainda estiver errada, avise o Lucas para mudar em Ajustes › Temporada e prêmios, e não mude por conta própria.

### Etapa 0 técnica
Confira na documentação oficial e registre em `docs/janela1-etapa0.md`, com a fonte, antes de escrever o código de cada parte:
- Web Push no iPhone: o app precisa estar instalado na Tela de Início (iOS 16.4 ou mais novo), e a permissão só pode ser pedida num toque do usuário;
- uma biblioteca de Web Push que rode nas Edge Functions do Supabase (Deno), sem custo;
- `pg_cron` e `pg_net` no plano gratuito, e o Vault para guardar o segredo que o agendamento envia;
- conexão de um papel próprio do Postgres pelo pooler do Supabase, para a parte J1d;
- formato iCalendar (RFC 5545) e a assinatura no app Calendário do iOS 26.

Se algo não funcionar como este documento supõe, pare e explique ao Lucas em 2 linhas, com a alternativa.

## 1. Dados (no início da J1a)

Uma migração nova no projeto `cerne`, no mesmo padrão das tabelas atuais:
- triggers `vence_mais_recente` e `marcar_recebido`;
- `sincronizado_em` e índice de sincronização;
- RLS forçado com `so_o_dono`;
- grants, `revoke` do `anon` e Realtime.

Exceções: `avisos_enviados` e `tokens_agenda` só existem no servidor e entram em `SO_NO_SERVIDOR`. As tabelas novas que vão ao aparelho entram em `TABELAS`, na ordem das chaves, e no "Baixar meus dados" e no "Importar backup".

**Antes de aplicar**, mostre ao Lucas em 2 linhas o que muda. Por exemplo: "guarda bilhetes, contas do mês, treinos que vieram do Apex, os aparelhos que recebem avisos e as preferências de aviso". Aplique só depois do OK dele.

**Campos novos**
- `missoes`:
  - `lembrar_em` (timestamptz, opcional): a hora exata do aviso, calculada pelo app como data + hora − antecedência, no fuso America/Sao_Paulo;
  - `antecedencia_min` (smallint de 0 a 120, opcional);
  - `conta_id` (uuid, opcional, `references contas on delete set null`);
  - `competencia` (date, opcional, sempre o dia 1);
  - único por `(user_id, conta_id, competencia)` quando `conta_id` não é nulo.
- `preferencias`:
  - `avisos` (jsonb). Padrão: abertura ligada às 07:00, fechamento às 19:00, rodada às 12:00 e Revisão do mês às 12:00, todos ligados;
  - `antecedencia_padrao_min` (smallint de 0 a 120, padrão 10);
  - `apex_ativo` (boolean, padrão `false`);
  - `apex_rotina_id` (uuid, opcional, `references rotinas on delete set null`);
  - `apex_desde` (date, opcional);
  - `apex_ultima_busca` (timestamptz, opcional).

**Tabelas novas**
- `notas` (bilhetes):
  - `titulo` (1 a 120), `texto` (até 1.000, opcional);
  - `cor` (`amarelo`, `kraft`, `azul`, `salvia`) e `area` (opcional);
  - `data` e `hora` (opcionais);
  - `lembrar_em` e `antecedencia_min` (opcionais);
  - `fixada` (boolean), `posicao` (smallint) e `missao_id` (opcional, `on delete set null`);
  - `arquivada`, mais `criado_em` e `atualizado_em`.
- `contas`:
  - `nome` (1 a 60) e `dia_vencimento` (1 a 31);
  - `valor` (numeric ≥ 0, opcional);
  - `avisar_dias` (0 a 10, padrão 2) e `hora_aviso` (time, padrão 09:00);
  - `ativa` (padrão `true`).
- `treinos_apex`:
  - `apex_id` (text, único por usuário);
  - `data`, `modalidade` (`corrida`, `bike`, `natacao` ou `outro`), `duracao_s` e `distancia_km` (opcional);
  - `conta_xp` (boolean, decidido na hora da importação e nunca recalculado);
  - `rotina_id` (opcional) e `marcou_rotina` (boolean);
  - `importado_em`.
- `push_inscricoes`:
  - `endpoint` (único), `p256dh` e `auth`;
  - `aparelho` (texto curto, por exemplo "iPhone" ou "Computador · Chrome");
  - `falhas` (smallint) e `ultimo_envio_em`.
- `avisos_enviados`:
  - `chave` (text, única por usuário, por exemplo `missao:<id>:<lembrar_em>` ou `fixo:fechamento:2027-01-20`) e `enviado_em`;
  - só o servidor grava; o dono só lê.
- `tokens_agenda`:
  - igual a `tokens_captura`: `hash`, `criado_em` e `revogado_em`;
  - mais `janela_inicio` e `contagem`, para o limite de chamadas.

## 2. Parte J1a · Avisos no celular

Telas: `02-ajustes-avisos`. A linha "Avisos" entra no grupo Aparelho do Ajustes, logo depois de Aparência.

**Chaves (nunca no repositório nem no chat)**
- Gere o par VAPID no terminal.
- A chave **pública** vai para o app como variável de ambiente; ela é pública por natureza.
- A **privada** vai só para os segredos do Supabase (`VAPID_PRIVATE`), direto de uma variável do terminal, sem aparecer na tela.
- O assunto VAPID é o endereço do app (`https://lucassszymczak.github.io/cerne/`).

**Permissão**
- Ajustes › Avisos abre com o cartão "Avisos neste iPhone": uma linha de explicação e o botão principal "Permitir avisos".
- O pedido do navegador só sai depois do toque nesse botão, ou no primeiro "Avisar no celular" ligado numa missão ou bilhete. Nesse caso, o app mostra antes a mesma linha de explicação.
- Sem o app instalado na Tela de Início, o botão dá lugar a "Instale pelo Safari: Compartilhar › Adicionar à Tela de Início".
- Permissão negada: "Os avisos estão bloqueados nos Ajustes do iPhone, em Notificações › Cerne". Nunca insista.
- Depois de permitir, o topo vira "Avisos ligados neste iPhone", com a data e o botão "Testar". O teste manda um aviso só para os aparelhos do Lucas, com limite de 5 por hora.
- "Aparelhos que recebem" lista `push_inscricoes`, com "Remover".

**Service worker**
- Acrescente os eventos `push` e `notificationclick` sem perder o cache atual do PWA, com `importScripts` ou `injectManifest`. Escolha o mais simples e explique ao Lucas em uma linha.
- O toque no aviso abre a tela certa: a missão, o bilhete no Mural, o ritual ou Dinheiro.

**Missões e bilhetes**
- No detalhe da missão e no `+` da Agenda, quando há hora, entra "Avisar no celular", com as pílulas Na hora, 5 min, 10 min, 30 min e 1 hora.
- O padrão vem de `antecedencia_padrao_min`.
- O app recalcula `lembrar_em` quando mudam o dia, a hora ou a antecedência, e apaga quando a missão perde a hora.
- Missão feita ou arquivada não avisa.

**Avisos fixos**
- Cada um tem interruptor e hora:
  - abertura: das 05:00 às 11:00;
  - fechamento: das 19:00 às 23:00, porque o ritual só abre às 19h;
  - fim de rodada: sexta, das 12:00 às 23:00;
  - Revisão do mês: no penúltimo dia do mês, das 06:00 às 22:00.
- O aviso não sai se o ritual já foi feito: abertura e fechamento de hoje, a rodada da semana e a revisão do mês, pelos registros em `rituais`.
- O fim de rodada só avisa dentro de uma temporada. Com o jogo desligado, o texto é "Revisão da semana".
- A linha "Contas do mês" leva a Dinheiro: cada conta tem o próprio aviso.

**Função `avisos` (Edge Function)**
- Roda a cada minuto pelo `pg_cron` com `pg_net`. O agendamento manda o cabeçalho `x-cron-secret`.
- O segredo fica no Vault e nos segredos das funções (`CRON_SECRET`), gravado de uma variável do terminal. A migração cria o agendamento lendo o segredo do Vault; o valor nunca entra no repositório.
- `verify_jwt` desligado, e a função só responde com o segredo certo. Para o "Testar", ela aceita o token da sessão do Lucas.
- A cada minuto:
  1. cria as missões das contas (veja J1c);
  2. junta o que venceu: missões e bilhetes com `lembrar_em` entre 30 minutos atrás e agora, e os avisos fixos do minuto. O que ficou mais de 30 minutos para trás não sai mais;
  3. grava a chave em `avisos_enviados` **antes** de enviar. Se a chave já existe, não envia: nenhum aviso se repete;
  4. envia para todas as inscrições do usuário. Resposta 404 ou 410 apaga a inscrição; outro erro soma em `falhas`.
- **Texto do aviso:**
  - título: o nome da missão, do bilhete ou do ritual;
  - corpo: hora e área ("às 14:00 · Finanças") ou a frase do ritual ("Humor, energia e três linhas. Leva 3 minutos.");
  - conta: "vence dia 11", **nunca o valor**;
  - nunca a nota do bilhete nem texto do diário.
- **Log:** só contagens ("3 avisos enviados"). Nunca títulos, endpoints ou chaves.

## 3. Parte J1b · Mural e bilhetes

Telas:
- `design/janela1/01-novo-bilhete`;
- `design/agenda-janela1/01-mes`, `02-folha-do-dia`, `04-mural` e `05-computador`.

Siga a seção Agenda do `CLAUDE.md`.

- **Aba Mural** em `/agenda/mural`, depois de Mês e Semana. É cortiça com moldura de madeira, feita em CSS, com os bilhetes em 2 colunas no celular, levemente tortos e com alfinete.
  - Filtros: Fixados, Todos, Concluídos, área e ordem (Próximos ou Recentes).
  - "Concluídos" são os bilhetes cuja missão ligada foi feita.
- **Novo bilhete:** pelo `+` da Agenda (escolha "Missão" ou "Bilhete") e pelo `+` do Mural.
  - Campos: título, nota, cor, área, dia e hora.
  - Opções: "Avisar no celular", "Fixar no mural" e "É uma tarefa".
  - Botão principal "Colar o bilhete", com a animação de 300 ms da tabela de efeitos.
  - Sem dia, o bilhete fica só no mural.
- **"É uma tarefa"** cria uma missão:
  - título, área e hora do bilhete;
  - o dia do bilhete, ou hoje se não tiver;
  - status aberta, origem manual.

  O bilhete guarda o `missao_id` e mostra a caixa de marcar: marcar ali conclui a missão (+3 XP, como qualquer missão). O aviso fica na missão, e o `lembrar_em` do bilhete fica vazio, para não avisar duas vezes. Com o jogo desligado, o texto não fala em XP.
- **"Virar missão"** no menu do bilhete faz o mesmo para um bilhete já colado.
- **Mês:** no celular, a pontinha colorida no dia; no computador, o bilhete inteiro com o título. Tocar no dia abre a Folha do dia.
- **Folha do dia:** o bilhete fixado do dia ao lado e o sino vermelho nas linhas com aviso.
- **Bilhete** não rende XP sozinho: pode ser arquivado ou apagado. Apagar não apaga a missão ligada.

## 4. Parte J1c · Contas do mês

Telas: `03-dinheiro-contas-do-mes` e `04-nova-conta`.

**Onde fica:** em Dinheiro, entre a meta e o lançamento do mês.

**O que mostra:**
- o total do mês;
- quanto já foi pago e quanto falta;
- a lista do mês, ordenada pelo vencimento.

**Cada linha** traz o círculo de marcar, o nome, o valor e o estado:
- paga: "dia 7 · paga em 05/01";
- missão aberta: "dia 20 · vence hoje · missão aberta desde 18/01";
- ainda sem missão: "dia 25 · aviso em 23/01, 09:00".

Nada de "atrasada" nem de cobrança: conta vencida sem pagar mostra "dia 7 · ainda aberta". Os valores ficam em `--tx`, **nunca em dourado**.

**Regras (funções puras em `src/jogo/`, com testes):**
- **Vencimento do mês:** o `dia_vencimento`, ou o último dia do mês se ele for mais curto.
- **Dia do aviso:** o vencimento − `avisar_dias`. Pode cair no mês anterior.
- **Missão "Pagar <nome>":** nasce no dia do aviso, na área Finanças. Ela tem:
  - status aberta e origem `recorrente`;
  - `conta_id` e `competencia` (dia 1 do mês do vencimento);
  - data igual ao dia do aviso e hora igual a `hora_aviso`;
  - `lembrar_em` igual ao dia do aviso às `hora_aviso`, com antecedência 0;
  - nas notas, "vence dia D". O valor fica fora do título e do aviso.
- **Quem cria:** a função `avisos`, uma vez por competência (o índice único garante).
  - Conta criada depois do dia do aviso e antes do vencimento: a missão do mês nasce na hora.
  - Conta criada depois do vencimento: começa no mês seguinte.
- **Pagar** é concluir a missão. O círculo em Dinheiro faz o mesmo.
  - Se a missão do mês ainda não existe (pagou antes do aviso), o app cria e conclui na hora.
  - O id da missão é o mesmo nos dois lados: `idDe(userId, "conta", conta_id, competencia)`.
  - O servidor usa a mesma função `idDe`, importada ou copiada com teste de igualdade.
- **Editar a conta** vale da próxima missão em diante. **Pausar** (`ativa = false`) para de criar missões. Missões já criadas ficam como estão.
- **Apagar** só se a conta nunca teve missão concluída. Se teve, ela só pode ser pausada.

## 5. Parte J1d · Treinos do Apex

Tela: `05-ajustes-treinos-do-apex`. A linha "Treinos do Apex" entra no grupo Planner do Ajustes.

**No projeto `apexrun` (só com o OK do Lucas, mostrando o SQL antes)**

Em 24/12 o estúdio conferiu, só lendo:
- os treinos ficam em `public.analise_sync.payload -> 'workouts'`, numa única linha;
- cada treino tem `id`, `date` (AAAA-MM-DD), `modal` (`corrida` ou `bike`), `durationSec`, `distKm` e `updatedAt`;
- `analise_sync` tem RLS ligado e nenhuma política.

Escreva o SQL num arquivo **fora** de `supabase/migrations/`, para nunca ir parar no banco do Cerne: `supabase/apex/cerne_leitor.sql`. Ele:
1. cria o esquema `cerne`, sem acesso para `public`, `anon` e `authenticated`;
2. cria a visão `cerne.treinos` com `id`, `data`, `modalidade`, `duracao_s`, `distancia_km` e `atualizado_em`, só dos últimos 7 dias. Ela filtra a linha de sincronização por `current_setting('cerne.sync_id', true)`;
3. cria o papel `cerne_leitor` com login, sem herança, sem criar nada, com `statement_timeout` de 5 s e com `select` só na visão;
4. grava o `cerne.sync_id` no papel com um bloco `DO` que lê o único `sync_id` existente. Se houver mais de um, o bloco para com erro. **O valor nunca aparece no arquivo, no chat nem em log**;
5. termina com o SQL para desfazer tudo, comentado: apagar a visão, o esquema e o papel.

**Senha do papel**
- Gere no terminal, numa variável.
- Use a mesma variável no `CREATE ROLE` e no segredo `APEX_DB_URL` do Cerne (`supabase secrets set`).
- Ela nunca aparece no chat, no repositório nem em log.
- Se o seu ambiente só aplica SQL por uma ferramenta que mostra o texto, pare e pergunte ao Lucas.

**Prova antes de seguir.** Conectado como `cerne_leitor`, mostre ao Lucas o resultado de cada tentativa:
- ler `cerne.treinos`: funciona;
- ler `public.analise_sync`: negado;
- `insert` ou `update` em qualquer tabela: negado;
- chamar as funções `analise_sync_*`: negado.

Nada mais no `apexrun` muda: nem tabelas, nem funções, nem o app.

**No Cerne**
- **Função `apex`** (Edge Function, com `verify_jwt`):
  - só atende o usuário do segredo `APEX_CERNE_USER_ID`;
  - CORS só para `https://lucassszymczak.github.io` e o endereço local;
  - lê `cerne.treinos` com `APEX_DB_URL` e devolve só os campos da visão, a partir de uma data (no máximo 7 dias).
- **O app chama a função:**
  - ao abrir;
  - a cada 15 minutos com o app aberto;
  - no botão "Buscar agora".

  O app grava `treinos_apex` pela sincronização de sempre e atualiza `apex_ultima_busca`.
- **Regras (funções puras em `src/jogo/`, com testes):**
  - **Ligar a conexão** grava `apex_desde = ontem`. Treinos com data anterior **nunca** são importados.
  - **XP:** `conta_xp` é verdadeiro só se a data do treino é hoje ou ontem **no momento da importação**. Treino que chega depois disso entra como registro, sem XP ("chegou em 20/01, fora do prazo de correção: só registro, sem XP").
  - **Valor:** cada treino com `conta_xp` dá **+3 XP em Corpo**, dentro do teto de 40 XP por dia, calculado a partir dos registros como todo o XP. Pré-temporada não conta para a T1.
  - **Cartão:** com `apex_rotina_id` definido e `conta_xp` verdadeiro, o treino marca a rotina na **versão completa** naquele dia.
    - Se a mínima já estava marcada, sobe para a completa.
    - Se a completa já estava marcada, não faz nada.
    - Grava `marcou_rotina` e não marca de novo se o Lucas desmarcar depois.
  - **Apagado no Apex:** se o treino era de hoje ou de ontem, sai do Cerne, junto com a marca que ele fez. Treino mais antigo fica.
  - **Modo jogo desligado:** o treino só marca o cartão. Nenhum XP aparece.
- **Primeira configuração:**
  - o cartão sugerido é a primeira rotina ativa da área Corpo que conta para o dia (hoje, "Corrida ou Calistenia");
  - o Lucas confirma a escolha;
  - existe a opção "Nenhum cartão".

## 6. Parte J1e · Agenda no iPhone

Tela: `06-ajustes-agenda-no-iphone`. A linha entra no grupo Aparelho do Ajustes.

**Função `agenda` (Edge Function)**
- `verify_jwt` desligado, porque o Calendário não manda cabeçalho.
- `GET ?t=<token>`, com token de 32 bytes aleatórios guardado só como hash em `tokens_agenda`.
- Token revogado ou errado devolve 404. O limite é de 120 chamadas por hora.
- Responde `text/calendar; charset=utf-8` (RFC 5545), com:
  - `X-WR-CALNAME:Cerne`;
  - `REFRESH-INTERVAL` e `X-PUBLISHED-TTL` de 1 hora;
  - horários em UTC (com `Z`);
  - `UID` estável (`<id>@cerne`);
  - linhas dobradas em 75 bytes, com vírgula, ponto e vírgula e quebra de linha escapados.
- **Eventos**, dos últimos 30 dias aos próximos 60:
  - **blocos de foco:** do início ao fim real, ou ao término previsto se o bloco ainda corre. O título é "Bloco de foco · <título da missão>", ou "Bloco de foco · <área>";
  - **missões com data e hora, não arquivadas:** 30 minutos, com o título;
  - nada de notas, texto de bilhete, diário, valores de conta ou dado do jogo.

**Tela**
- Botão principal "Adicionar ao Calendário do iPhone", que abre o link `webcal://`.
- "Copiar link" e "Trocar link". Trocar revoga o antigo na hora e pede confirmação em vidro escuro.
- O link só aparece por inteiro logo depois de criado. Fica guardado no aparelho que o criou, para o "Copiar link" funcionar ali. Em outro aparelho, a tela diz "Para ver o link, troque por um novo".
- O passo a passo "Se o botão não abrir" segue a tela. Registre na etapa 0 os nomes exatos do iOS 26.

## 7. Testes (um por regra)

1. `lembrar_em`: data + hora − antecedência em America/Sao_Paulo, inclusive passando da meia-noite.
2. Avisos fixos: qual sai em cada minuto, dado o estado de `rituais`:
   - o penúltimo dia de fevereiro de 2027 é 27/02;
   - o fim de rodada só sai numa sexta dentro da temporada;
   - com o jogo desligado, o texto é "Revisão da semana".
3. A mesma chave em `avisos_enviados` nunca envia duas vezes.
4. O texto do aviso de conta não tem valor, e nenhum aviso leva a nota do bilhete.
5. Contas:
   - dia 31 em fevereiro vira 28;
   - aviso que cai no mês anterior;
   - conta criada depois do aviso ou depois do vencimento;
   - conta pausada;
   - o `idDe` do app é igual ao do servidor.
6. Bilhete com "É uma tarefa": cria uma missão e só ela avisa. Marcar no bilhete conclui a missão.
7. Apex:
   - `apex_desde` ignora treinos antigos;
   - `conta_xp` só para hoje e ontem;
   - +3 XP em Corpo respeitando o teto de 40;
   - marca a completa e sobe a mínima;
   - não marca de novo depois de desmarcado;
   - treino apagado sai só dentro do prazo;
   - com o jogo desligado, nenhum XP na tela.
8. `.ics`:
   - escape e dobra de linha;
   - UTC e UID estável;
   - nenhum campo fora da lista;
   - token revogado devolve 404.
9. RLS com dois usuários em `notas`, `contas`, `treinos_apex` e `push_inscricoes`. Em `avisos_enviados`, o dono lê e não grava.
10. Varredura do modo jogo (a da Etapa 8) cobrindo as telas novas.

## 8. Critérios de aceite

1. No iPhone, com o Cerne instalado, "Testar" entrega um aviso em até 1 minuto.
2. Missão com hora 14:00 e 10 minutos de antecedência avisa às 13:50 (±1 minuto), uma vez só.
3. O fechamento avisa às 19:00 só se o fechamento do dia não foi feito.
4. Um bilhete com "É uma tarefa" aparece no Mural, no Mês e na Folha do dia. Marcar no bilhete conclui a missão.
5. Uma conta com vencimento no dia 25, aviso 2 dias antes, às 09:00, gera a missão "Pagar …" no dia 23 com aviso às 09:00. Pagar pelo Dinheiro conclui essa mesma missão.
6. Um treino salvo hoje no Apex aparece no Cerne ao abrir o app (ou em até 15 minutos, com o app aberto). Ele marca o cartão escolhido e soma +3 XP em Corpo. Os 149 treinos antigos não entram.
7. A prova do papel `cerne_leitor` está em `docs/janela1-etapa0.md`: lê só a visão e não escreve em nada.
8. No Calendário do iPhone, a assinatura mostra os blocos de foco e as missões com hora. Depois de "Trocar link", o link antigo para de funcionar.
9. Com o jogo desligado, nenhuma tela nova mostra XP.
10. Nenhuma chave no repositório, no front ou em log. `VAPID_PRIVATE`, `CRON_SECRET`, `APEX_DB_URL` e `APEX_CERNE_USER_ID` ficam só nos segredos do Supabase, e o segredo do agendamento fica no Vault.
11. Os testes passam e os prints estão em `docs/janela1/`, no Brasa e no Petróleo, no celular e no computador.

## 9. Execução e prazo

- **Ordem:** 0 → J1a → J1b → J1c → J1d → J1e. Pare ao fim de cada parte, mande os prints e espere o OK do Lucas.
- **SQL:**
  - a migração do Cerne é mostrada e aprovada no início da J1a;
  - o SQL do Apex é mostrado e aprovado no início da J1d, em separado.
- **Linha de corte:** o que estiver aprovado até **07/01** entra na estreia de 10/01. O resto fica desligado no app (por exemplo, a linha some de Ajustes) e volta na semana leve 4, de 31/01 a 06/02.
- **Se apertar,** corte nesta ordem: primeiro a Agenda no iPhone, depois os Treinos do Apex. Avisos, Mural e Contas são o centro da janela.
- **Fora desta janela:** tudo o que é da Janela 2 (widgets, Biblioteca, PDF datilografado, loja de sementes, Duet), modo claro e mudança de pontuação além do treino do Apex.
