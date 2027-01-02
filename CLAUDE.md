# Cerne (ex-Planner) — regras do projeto (versão jogo, dez/2026)

App pessoal do Lucas que transforma trabalho e vida pessoal em **temporadas de 12 semanas**: missões, rotinas, blocos de foco, escrita e projetos rendem XP e ouro, e a semana é uma rodada que se vence. **Cada rodada planta uma árvore**, e a temporada vira uma floresta. Celular primeiro, também no computador. Publicado no GitHub Pages em `https://lucassszymczak.github.io/cerne/`; conta e sincronização no Supabase.

- **Este app substitui o Planner desenhado em nov/2026**, que não chegou a ser construído. Os documentos `Planner_*_2026-11` servem só de referência (login por código).
- **Roteiro aprovado:** `docs/roteiro.md` (cópia de `PlannerJogo_Decisoes-e-roteiro_2026-12`).
- **Revisões:**
  - 17/12 (noite): entraram as escolhas feitas sobre um vídeo de referência (organização, efeitos, máquina de escrever).
  - **18/12: o visual mudou para vidro escuro com 5 temas**, a partir de um segundo vídeo. Brasa é o tema padrão. Entrou a tela Aparência. A seção Identidade visual abaixo substitui a anterior (tema claro, Newsreader e Inter, cantos de 4 px).
  - **18/12: o Lucas definiu pelo Duet** as recompensas da loja, as dos marcos 4 e 8 e o baú a cada rodada vencida, que passou da Janela 2 para o MVP.
  - **18/12 (manhã): entrou o menu Agenda** (Mês, Folha do dia, Semana e Mural, com lembretes que avisam no celular), a partir de um terceiro vídeo. Vai na Janela 1. O Foco do MVP trocou o anel pelo timer de cozinha.
  - **18/12 (tarde): o app passou a se chamar Cerne.** Mudanças:
    - o cume virou uma **floresta realista**: cada rodada planta uma árvore escolhida pelo Lucas, que cresce a cada dia vencido;
    - a Ficha virou a **Roda da vida** em forma de corte de tronco;
    - cada tema passou a ser também a **luz da cena**;
    - entrou a **estação**, e as árvores florescem e dão frutos na época delas (no fim da tarde, a estação passou a ser simulada dentro da temporada; veja abaixo).

    Veja as seções Floresta (regras) e Floresta (arte realista). Repositório, endereço e projeto do Supabase passam a se chamar `cerne`.
  - **18/12 (fim da tarde):**
    - **a semana passou a ir de domingo a sábado**, e a T1 começa no domingo, 03/01;
    - as estações passaram a ser **simuladas dentro de cada temporada**: verão, outono, inverno e primavera, com 3 rodadas cada.
  - **20/12: objetos realistas e movimento** (Etapa 6, `docs/etapa6-cerne-vivo.md`): baú de pinho com cobre, moeda com anéis de tronco e cupom de papel kraft, no estilo da floresta; árvores balançando, mudança de fase animada, chuva com sensação de molhado, neblina, vaga-lumes e poeira de luz.
  - **20/12 (noite): Ajustes de tudo num só lugar** (Etapa 7, `docs/etapa7-ajustes.md`). Mudanças:
    - a engrenagem entra no topo do Hoje, no lugar da paleta;
    - entra o prazo de correção de hoje e ontem;
    - **o passado não muda:** as regras de uma rotina valem a partir do dia em que mudam (tabela `rotinas_versoes`).
  - **21/12: o Cerne virou um planner completo com o jogo opcional**, a partir de um quarto vídeo (Etapa 8). Mudanças:
    - **duas camadas:** o planner, sempre ligado, e o jogo, com interruptor em Ajustes;
    - entram o Hoje novo, os cartões do seu dia (com Sono, Água e Dias sem), as Metas do ano, a consistência do mês, o Dinheiro e a Revisão do mês;
    - a Agenda (Mês, Semana e Folha do dia) sai da Janela 1 e entra antes da estreia; Mural, bilhetes e lembretes continuam na Janela 1;
    - **a T1 passou para 10/01 a 03/04/2027**, para tudo caber antes da estreia.
  - **22 e 23/12:** a temporada passou a ter de 4 a 26 semanas, decisão do Lucas com o Code na Etapa 7. A Etapa 7 foi aprovada em 23/12. As telas da Etapa 8 foram aprovadas no mesmo dia (`design/etapa8/`), e o prompt está em `docs/etapa8-planner.md`.
  - **24/12: a Etapa 8 foi concluída, e a Janela 1 passou para antes da estreia** (de 24/12 a 07/01; decisão do Lucas). Prompt em `docs/janela1.md`, telas novas em `design/janela1/`. Também ficou decidido:
    - o treino salvo no Apex marca sozinho o cartão escolhido (versão completa) e dá +3 XP em Corpo, só para treinos de hoje e de ontem;
    - o `apexrun` ganha só um acesso de leitura (papel `cerne_leitor` e visão `cerne.treinos`);
    - a agenda assinada no iPhone mostra blocos de foco e missões com hora;
    - os avisos fixos são abertura, fechamento, fim de rodada e Revisão do mês.
  - **24/12 (manhã): a T1 passou a ter 16 rodadas, de 10/01 a 01/05/2027** (decisão do Lucas, em Ajustes › Temporada e prêmios). As semanas leves, os marcos e as estações ficam proporcionais, como a tela mostra. **Os Treinos do Apex (J1d) saíram da Janela 1**, também por decisão do Lucas: o `apexrun` continua intocado.
  - **28 e 29/12: Novo Cerne** (`docs/novo-cerne.md`): painel em vidro com objetos que reagem, anel do dia, paisagem que clareia, Vida com notas e agenda nova, ao lado do app atual. Um botão alterna entre **Antigo Cerne** e **Novo Cerne**, e outro entre a agenda antiga e a nova, até o Lucas escolher. **A agenda no iPhone (.ics) sai de uso:** o Cerne não traz nem manda compromissos para o calendário do iPhone; quem avisa é o próprio Cerne.
  - **29/12 (tarde e noite): estreia antecipada para terça, 05/01/2027, e a T1 passou a ter 17 rodadas, de 03/01 a 01/05/2027** (decisão do Lucas, em Ajustes › Temporada e prêmios). Entraram os 5 fundos do lote 2 e o tênis em imagem. Onde uma linha antiga deste arquivo ainda citar 10/01 como estreia, vale 05/01.
  - **01/01/2027: acabamento das telas secundárias do Novo Cerne** (`docs/novo-cerne-acabamento.md`, feito pelo estúdio e aprovado pelo Lucas): Mural como tela própria do menu "Mais"; Metas do ano e Cartões do seu dia em três colunas no computador; Loja sem rolar; Ajustes com lista e painel rolando cada um no seu lugar; um "Voltar" só; formulários e detalhes numa coluna de 760. O Antigo, as regras e os dados não mudam.
  - **01/01/2027 (noite):** dia vencido com 3 itens da lista do dia, níveis das áreas a 10, 15, 20… XP, Diário separado do Escrever e botões de informação. Instruções em `docs/novo-cerne-dia-diario.md`.

Fale com o Lucas em português do Brasil, de forma curta. Ele não é desenvolvedor: explique cada decisão técnica em uma linha, sem jargão.

## Fases e janelas de obra

- **MVP (28/12/2026 a 02/01/2027):** prompt em `docs/prompt-mvp.md`. Se uma etapa atrasar, o que não couber vai para a Janela 1; a estreia passou para 10/01 (decisão de 21/12) e depois para 05/01 (decisão de 29/12).
- **Etapa 6 · Cerne vivo (depois da Etapa 5, antes de 10/01):** objetos realistas e movimento, em `docs/etapa6-cerne-vivo.md`. Se a parte 6b não estiver aprovada até 09/01, o app estreia com a 6a e a 6b entra logo depois.
- **Etapa 7 · Ajustes (depois da Etapa 6, antes de 10/01):** em `docs/etapa7-ajustes.md`. As partes 7a (travas e passado protegido) e 7b (tela Ajustes) entram antes da estreia. Se a 7c (editar onde se vê) não estiver aprovada até 09/01, entra na Janela 1. Aprovada em 23/12.
- **Etapa 8 · Planner completo (depois da Etapa 7, antes de 10/01):**
  - modo jogo;
  - Hoje novo e cartões do seu dia;
  - Metas do ano;
  - Agenda (Mês com a consistência do mês, Semana e Folha do dia);
  - Dinheiro e Revisão do mês.

  Telas aprovadas em 23/12 em `design/etapa8/`; prompt em `docs/etapa8-planner.md`. Veja a seção Planner e modo jogo.
- **Temporada 1:** de domingo, 03/01, a sábado, 01/05/2027, com **17 rodadas** (decisão do Lucas, 29/12; em 24/12 eram 16, a partir de 10/01). O app estreia na terça, 05/01. Durante a temporada, só correção de erro e arte nova (arquivos).
- **Janela 1 (antecipada em 24/12: de 24/12 a 07/01, antes da estreia):** prompt em `docs/janela1.md`; telas novas em `design/janela1/` e as de 18/12 em `design/agenda-janela1/`.
  - **Avisos no celular** (push do próprio app): missões, bilhetes, contas e os avisos fixos;
  - **Mural e bilhetes** da Agenda (veja a seção Agenda);
  - **contas do mês** em Dinheiro, que viram missões com aviso;
  - **agenda no iPhone** (.ics assinado) com blocos de foco e missões com hora.

  Os **treinos do Apex** saíram da Janela 1 por decisão do Lucas (24/12). Avisos, Mural, Contas e Agenda no iPhone foram entregues em 24/12. O que precisar de acerto depois de 07/01 entra na semana leve 6 (07/02 a 13/02).
- **Janela 2 (semana leve 11 da T1, de 14/03 a 20/03; antes, semana leve 8 de uma temporada de 12):**
  - Duet (só leitura);
  - widgets na Tela de Início (Hoje e bloco de foco);
  - álbum de conquistas (as conquistas já são registradas desde o MVP);
  - PDF datilografado e "Levar ao mentor de escrita";
  - **loja de sementes**: espécies novas por 150 ouro cada, à medida que a arte delas fica pronta.

  A **Biblioteca** saiu da Janela 2: foi entregue no Novo Cerne em 31/12 e 01/01 (veja Novo Cerne › Biblioteca).
- **Arte das estações:** entregue em 18/12, antes da obra: as 4 estações nas 5 luzes e a araucária com pinhas. Já vale para todas as temporadas. As outras 5 espécies, adiadas, entram como arquivo quando ficarem prontas.
- **Fim da T1 (01/05):** balanceador, brasão e retrospectiva.
- **Ideias novas não viram código:** vão para `docs/proxima-temporada.md`. Ela já contém:
  - respiração e mural de visão;
  - linha do tempo do dia com o sol;
  - desafios de 5 a 30 dias, com coringa (do segundo vídeo);
  - foto de fundo e ajuste do desfoque em Aparência.

  Notas fixadas, calendário da semana e agenda do dia com horários saíram desta lista e viraram a Agenda. Personalizar os cartões do Hoje, metas que contam sozinhas e sono também saíram: entraram na Etapa 8 (21/12).
- **Recusados pelo Lucas (não entram):** treinador com IA em cada área, "me conte seu dia" e horóscopo.

## Stack e hospedagem

- **Vite + React 18 + TypeScript**, a mesma do Apex Performance. `HashRouter`, para o GitHub Pages não dar 404 ao recarregar. Repositório próprio `cerne`, deploy pelo GitHub Actions, `base: '/cerne/'`.
- **Supabase**, projeto próprio `cerne`, região `sa-east-1`, plano gratuito.
  - Em 17/12 a conta tinha só o projeto `apexrun`; o `cerne` é o segundo e último projeto gratuito ativo.
  - **Auth por código gerado no app** (decisão do Lucas, 31/12): o aparelho conectado gera, em Ajustes › Aparelhos, um Código do aparelho de 8 algarismos, que vale por 5 minutos e serve uma vez só. O aparelho novo digita o código na entrada ("Conectar este aparelho") e ganha uma sessão própria; nenhuma sessão é copiada entre aparelhos e nenhum e-mail sai nesse caminho.
  - **E-mail com código de 6 dígitos só como reserva**, no link "Não tenho outro aparelho conectado". Sem link mágico: no iPhone, o app instalado abre links no Safari, que guarda outra sessão. Pelo mesmo motivo, o código do aparelho é digitado no app instalado (a entrada avisa no Safari do iPhone).
  - Depois de conectar, a tela "Trazendo suas coisas…" fica até a primeira sincronização terminar; o Primeiro acesso nunca aparece antes dela.
  - "Desconectar os outros" (`signOut` com `scope: "others"`) tira da conta todos os aparelhos menos o atual; o outro pode levar até 1 hora para sair.
  - Postgres com RLS em todas as tabelas.
  - Edge Function `captura` (MVP). As demais entram nas janelas.
  - **Edge Function `parear`** (`verify_jwt = false`; lógica em `supabase/functions/_compartilhado/parear.ts`, testada em `tests/parear.test.ts`):
    - `gerar`: exige a sessão do aparelho conectado e devolve o código e a validade. Limite de 10 códigos por hora, um código vivo por pessoa;
    - `usar`: recebe o código, confere pelo hash e devolve um `token_hash` de entrada (gerado no servidor), que o app troca por sessão com `verifyOtp`. Código errado, vencido ou usado responde "Esse código não vale mais.". Com 5 erros, o código morre;
    - CORS só para `https://lucassszymczak.github.io` e o endereço local; respostas com `Cache-Control: no-store`;
    - nunca registra em log o código, o hash, o token ou o e-mail.
  - O plano gratuito pausa o projeto após 7 dias sem uso. O uso diário evita a pausa; se pausar, retomar pelo painel.
- **Chaves:** o app leva só a URL e a chave pública (anon). Toda proteção está no RLS. Nenhuma chave secreta no front, no repositório ou no chat.
- **Offline primeiro:**
  - IndexedDB (`idb`) como cache e fila de alterações, sincronizada ao reconectar;
  - em conflito, vence o `atualizado_em` mais recente;
  - o texto da máquina de escrever também é salvo primeiro no aparelho.
- **PWA** (`vite-plugin-pwa`): instalável no iPhone e no computador, abre offline.
- **Fontes servidas pelo app (licença OFL, gratuitas):**
  - `@fontsource/outfit` (300, 400, 500 e 600);
  - Doto 800, só para números grandes: `@fontsource/doto` se o pacote existir; senão, o arquivo do Google Fonts em `public/fonts`, só com algarismos, `:`, `%` e `/`;
  - `@fontsource/courier-prime` (400 e 700), só na máquina de escrever.
- **Ícones:** `@tabler/icons-react`, contorno, traço 1,8, de 20 a 21 px. Os ícones com brilho são desenhos próprios em SVG (veja Identidade visual).
- **Datas:** `date-fns` com `pt-BR`, fuso America/Sao_Paulo, semana de domingo a sábado (`weekStartsOn: 0`; nunca a semana ISO).
- **Som:** Web Audio API, gerado no aparelho. Nenhuma biblioteca. Nenhum arquivo de áudio, com uma exceção (decisão do Lucas, 30/12): a gravação da máquina de escrever no Novo Cerne (`public/maquina/hermes.flac`, domínio público).
- **Testes:** Vitest + Testing Library. RLS testado com dois usuários sintéticos.

## Regras do jogo (preset Equilibrado, aprovado pelo Lucas em 17/12)

Estas regras são do Lucas e só mudam com o OK dele. Ficam em funções puras em `src/jogo/`, com um teste para cada uma. **Placar, XP, níveis e ouro são calculados a partir dos registros**: nunca são digitados nem guardados em duplicidade.

- **Dia vencido (regra nova, decisão do Lucas, 01/01/2027; vale de 02/01/2027 em diante):** quaisquer **3 itens da lista do dia** feitos (versão completa ou mínima).
  - **Lista do dia:** a missão principal (sempre) e as rotinas ligadas em Ajustes › O que vence o dia, **quantas ele quiser**. Continuam bastando 3; numa lista com menos de 3 itens, vencem todos.
  - Lista da T1: missão principal, Exercício Físico, Santo Terço, Leitura, Brincar com os filhos e Momento com atenção. Água, Sono e Dias sem Refrigerante ficam fora, mas dão XP.
  - **Missão principal:** a posição 1 do **Top 3 de hoje**. As posições 2 e 3 não entram na lista.
  - Antes de 02/01/2027 vale a regra antiga (principal e todas as marcadas), para o passado não mudar: `LISTA_DO_DIA_DESDE` e `ITENS_PARA_VENCER` em `src/jogo/dia.ts`.
- **Coringa:** 2 por mês civil. Transforma um dia não vencido em vencido (doença, viagem, plantão). Pode ser usado no próprio dia ou no seguinte. Não dá XP, mas conta para a rodada e dá o ouro do dia vencido.
- **Rodada:** semana de **domingo a sábado** (decisão de 18/12). Vencida com **5 dias vencidos** ou mais; nas **semanas leves**, com 3. Numa temporada de 12, as semanas leves são a 4 e a 8; na T1, de 17, são a 6 e a 11.
- **Temporada:** de 4 a 26 rodadas, com início e fim escolhidos em Ajustes (decisão do Lucas, 22/12).
  - As regras foram escritas para 12 rodadas. Em outro tamanho, as estações, os marcos, o prêmio e as semanas leves ficam proporcionais.
  - **A T1 tem 17 rodadas: de 03/01 a 01/05/2027** (decisão do Lucas, 29/12). Proporcionais, como mostra Ajustes › Temporada e prêmios:
    - estações: verão nas rodadas 1 a 5, outono 6 a 9 (a partir de 07/02), inverno 10 a 13 e primavera 14 a 17;
    - semanas leves 6 (07/02 a 13/02) e 11 (14/03 a 20/03);
    - marcos nas semanas 6 (sáb, 13/02; 4 rodadas vencidas) e 11 (sáb, 20/03; 9 vencidas), e o prêmio na semana 17 (sáb, 01/05);
    - versão completa do prêmio com 13 rodadas vencidas ou mais.
- **Pré-temporada:** antes de 03/01 tudo funciona, mas XP, ouro e placar não contam para a T1. Em 03/01 o placar começa do zero; o histórico fica guardado.
- **Passe:** numa temporada de 12, marcos nas semanas 4, 8 e 12, liberados com 3, 6 e 9 rodadas vencidas acumuladas (na T1, de 17, ficam proporcionais; veja acima). Marco liberado não volta a ser bloqueado. Recompensas da T1, definidas pelo Lucas em 18/12:
  - marco da semana 4: **+100 ouro e uma conquista**;
  - marco da semana 8: **+150 ouro e uma conquista**;
  - marco da semana 12, o prêmio da temporada: **viagem em família**, para lazer ou para uma prova de corrida de rua, **em duas versões** (decisão de 18/12):
    - com 9 rodadas vencidas ou mais, a versão completa: a viagem com a prova de corrida e mais dias;
    - com menos, a versão mínima: um fim de semana perto de casa.
    - A viagem acontece de qualquer jeito; o jogo decide o tamanho. O destino é escolhido até a semana 8, para dar tempo de reservar. Se for prova, uma em abril ou maio, e o treino da temporada vira preparação.
- **Baú:** cada rodada vencida abre um baú com 1 de 3 prêmios: **+20 ouro**, **+40 ouro** ou **cupom de metade do preço de um item da loja**.
  - O sorteio é fixo por semana (a semente é o usuário e a semana): recarregar ou abrir de novo mostra o mesmo prêmio.
  - O cupom vale para um resgate até o fim da temporada; o preço cai pela metade, arredondado para cima. Cupom não vira ouro.
  - O baú abre no fim de rodada, ou no domingo seguinte se o ritual não for feito.
- **Conquista:** registro com nome e data, mostrado no aviso de conquista. O álbum que reúne todas chega na Janela 2.
- **XP** (nunca cai):
  - rotina feita: +1 (versão completa ou mínima);
  - combo completo no dia: +50% sobre o XP das rotinas do combo, arredondado para cima;
  - missão concluída: +3; missão principal concluída: +5, no lugar dos +3;
  - foco: +1 a cada 10 minutos concluídos de um bloco (90 min = +9; 45 min = +4);
  - escrita: +1 a cada 100 palavras da página do dia, na área escolhida ao salvar;
  - fase de projeto concluída: +10; projeto concluído: +25;
  - **teto de 40 XP por dia**: o excedente não conta, e o Hoje mostra "Teto do dia atingido".
- **Áreas:** todo XP cai em uma das 8 áreas da roda e soma no total.
- **Nível:** o geral sobe do nível n para o n+1 com `100 + 20 × n` XP. **Cada área tem custo próprio (01/01/2027):** 10 XP para sair do nível 1, 15 no 2, 20 no 3 e assim por diante (`NIVEL_DA_AREA` em `src/jogo/nivel.ts`). Tudo começa no nível 1.
- **Ouro:** +10 por dia vencido, +30 por rodada vencida, +50 por projeto concluído, +100 no marco da semana 4, +150 no da semana 8 e o que sair do baú. Gasto na Loja. O saldo nunca fica negativo, e o resgate só pode ser desfeito em até 24 h (desfazer devolve também o cupom usado).
- **Rotina mínima da T1** ("base saudável", definida em 18/12; editável em Ajustes): a lista atual está em Dia vencido, acima. As versões:
  - Treino (Corpo): completa, o treino; mínima, 15 min de caminhada ou alongamento.
  - Oração (Fé): completa, a oração; mínima, 5 minutos de oração ou silêncio.
  - Leitura (Conhecimento): completa, 20 páginas; mínima, 2 páginas (unidade `paginas`).
  - A porcentagem de compromissos feitos aparece só como informação (fim de rodada e Agenda › Semana), nunca como condição do dia vencido: pela porcentagem, anotar menos seria o jeito mais fácil de vencer.
- **Combos da T1:** dão constância; o avanço numa área específica fica com projetos e missões.
  - Manhã: Treino → Oração → Leitura (as 3 da rotina mínima).
  - Noite: Conversa sem tela (Marido; completa 30 min, mínima 10 min) e Brincar com os filhos (Pai; completa 30 min, mínima 10 min). Desde 01/01/2027 podem entrar na lista do dia.
- **Loja inicial da T1** (editável pelo Lucas): Café especial 50 · 1 hora de videogame 80 · Livro novo 200 · Acessório de treino 300 · Tarde livre 400 · Jogo novo 500.
- **Projetos:** no máximo **3 ativos**.
  - Um projeto só nasce pelo **ritual de largada**: objetivo, data de fim, entrega mínima, primeira ação de até 2 minutos e área.
  - Tem de 2 a 6 fases.
  - Ideias sem largada ficam na **fila de ideias**, sem limite.
  - Arquivar libera a vaga, sem XP.
- **Sem punição:** nada se perde por falhar. Não há sequência de dias, vida, dívida nem mensagem de cobrança. Decisão de 17/12: **nenhum contador de dias seguidos**.
- **O passado não muda** (decisão de 20/12): nenhum ajuste altera, em dias anteriores ao prazo de correção, o dia vencido, o XP (total e por área), o ouro, a rodada, o passe ou a fase de árvore.
  - O que uma rotina conta no placar vale a partir do dia em que muda: área, se conta para o dia, quantidades, combo e se está ativa. Para isso existe `rotinas_versoes`.
  - Só se apaga o que nunca rendeu XP nem ouro. O resto se desativa, se arquiva ou sai da loja.
- **Prazo de correção: hoje e ontem** (o mesmo do coringa). Dentro do prazo, dá para:
  - marcar ou desmarcar rotinas;
  - concluir ou reabrir missões;
  - escolher a missão principal de ontem, se ficou sem (se já tinha, ela não troca);
  - desfazer um coringa.

  Ontem fica travado se o baú da rodada dele já foi aberto. Fora do prazo, o que rendeu XP ou ouro fica só para ver.
- **Semana leve:** as rotinas aparecem com a versão mínima em destaque.
- **Confete:** só em rodada vencida (junto com o baú), marco do passe liberado e projeto concluído. Nos demais casos, microanimação.

## Planner e modo jogo (decisão de 21/12)

O Cerne tem duas camadas. O **planner** está sempre ligado. O **jogo** tem um interruptor.

- **Planner (sempre ligado):** Hoje, Metas do ano, Agenda (Mês, Semana e Folha do dia), Dinheiro, Revisão do mês, Missões e projetos, Foco, Escrever e Ajustes.
- **Jogo (interruptor "Modo jogo" em Ajustes; `preferencias.modo_jogo`, padrão ligado):** XP, nível, ouro, Loja, baú, cupom, passe, rodadas, dia vencido, coringa, grade dos dias vencidos, Floresta, Roda da vida, aba Temporada, confete e aviso de conquista.
  - **Desligado, só esconde** (decisão do Lucas). A temporada continua contando por trás, porque tudo é calculado a partir dos registros. Ao religar, o placar e a floresta aparecem em dia, e os baús das rodadas vencidas ficam esperando para abrir.
  - Com o jogo desligado, nenhum número do jogo aparece em tela nenhuma. O fim de rodada vira **Revisão da semana**: "O que funcionou?", "O que travou?" e a missão principal de domingo, sem placar, árvore nem baú.
  - A troca vale na hora e fica no aparelho e em `preferencias`, como o tema.
- **Cartões do seu dia:** cada cartão é uma rotina (a mesma tabela `rotinas`, com as mesmas versões) ou o Foco (blocos de foco). Tipos:
  - **quantidade:** Leitura (páginas), Água (copos), Sono (horas, a partir da hora em que deitou e acordou) e Foco (minutos, com meta do dia);
  - **sim ou não:** Treino e Oração (versão completa ou mínima);
  - **dias sem** (tipo `evitar`): "Hoje fiquei sem" marca o dia. **Conta dias no mês, nunca dias seguidos** (decisão do Lucas, mantendo a regra de 17/12). "Escorreguei" só desfaz a marca de hoje, sem zerar nada. Os marcos são de total no mês (7, 15, 21 e 30 dias).
  - Todo cartão tem meta, botões rápidos, barras dos últimos 7 dias, "Leitura dos seus dados" e "Levar ao Claude".
  - Quais cartões aparecem no Hoje, e em que ordem, se escolhe em Ajustes › Cartões do seu dia. Cartões da T1: Treino, Oração, Leitura, Foco, Sono, Água e Dias sem (o hábito é escolhido pelo Lucas).
  - Só as rotinas marcadas "conta para o dia" entram no dia vencido. Os outros cartões não mudam o jogo.
- **Leitura dos seus dados:** uma frase calculada no aparelho, sem IA:
  - o dia da semana mais forte e o mais fraco nas últimas 8 semanas;
  - a média dos últimos 14 dias comparada com a meta;
  - a tendência das últimas 4 semanas;
  - a relação entre dois cartões, só com pelo menos 10 dias de cada lado.

  Sem dados suficientes, a frase é "Com mais uns dias de registro, aparece aqui o que os seus dados mostram." A frase descreve os dados e nunca cobra.
- **Levar ao Claude:** copia o resumo do cartão ou da meta (números, metas e datas; nunca o texto do diário) e abre o claude.ai. O app não chama nenhuma API.
- **Metas do ano:** metas por área. A porcentagem conta sozinha, de um destes jeitos:
  - dias feitos de uma rotina;
  - soma de uma rotina (páginas, copos);
  - horas de foco;
  - dinheiro guardado;
  - projetos concluídos ligados à meta;
  - manual.

  O plano de cada meta são os projetos e as rotinas ligados a ela. A abertura de cada temporada escolhe de 1 a 3 metas como **foco da temporada**. O anel de uma área no Hoje é a média das porcentagens das metas dela.
- **Consistência do mês:** uma grade com cada cartão (linhas) em cada dia (colunas).
  - Cada célula fica cheia (versão completa ou meta batida), meia (versão mínima) ou vazia.
  - A porcentagem de cada cartão é dias feitos ÷ dias do mês até hoje.
  - Também mostra a porcentagem do dia, o cartão mais firme e o seletor de meses, para comparar com meses anteriores.
  - Nunca mostra "melhor sequência".
- **Dinheiro:**
  - a meta de guardar no ano é uma meta do ano da área Finanças, do tipo dinheiro;
  - o lançamento é um por mês: "Quanto você guardou em <mês>?";
  - a tela mostra quanto já guardou, a % da meta e quanto falta;
  - mostra também "Para bater a meta: R$ X por mês nos N meses que faltam";
  - gráfico de barras mês a mês, começando no zero, com a linha do ritmo.

  As contas recorrentes entram aqui na Janela 1.
- **Revisão do mês:** 4 perguntas:
  - "O que deu certo?";
  - "O que travou?" (sem culpa, só para entender);
  - "Uma coisa que eu quero repetir";
  - "Nota do mês", de 1 a 10.

  Fica aberta nos 2 últimos dias do mês e nos 5 primeiros do mês seguinte. Abas por mês mostram a nota de cada um. Ela existe com o jogo ligado ou desligado.
- **Feitos hoje:** os itens do dia são os cartões do Hoje mais as missões do Top 3; feitos são os concluídos (a versão mínima conta). É só informação, nunca condição.

## Floresta (regras, decididas em 18/12)

- **Uma árvore por rodada.** A espécie é escolhida no fim de rodada (passo 5) ou na abertura de domingo. Sem escolha até a abertura de domingo, nasce de novo a última espécie plantada. A primeira árvore é escolhida na abertura da temporada; na pré-temporada não se planta.
  - **Abertura sem depender do domingo (02/01/2027):** enquanto a temporada não tem nenhuma árvore (nenhum plantio com rodada a partir do início da temporada), a abertura pergunta a árvore em qualquer dia da rodada, e o plantio fica gravado no domingo que abre a rodada. Com o jogo desligado, a araucária nasce sozinha na mesma condição. O título "Abertura da temporada" e o Foco da temporada vêm na primeira abertura da rodada 1, em qualquer dia (nenhum ritual `abertura` com chave a partir do início da temporada). Barra de passos: árvore, foco, triagem, Top 3.
- **Fase da árvore** (calculada pelos dias vencidos da rodada; nunca guardada):

  | Dias vencidos | Fase | Semana leve (meta 3) |
  |---|---|---|
  | 0 | semente | 0 |
  | 1 a 2 | broto | 1 |
  | 3 a 4 | muda | 2 |
  | rodada vencida (5 ou mais) | árvore adulta | 3 |

  - O coringa conta como dia vencido também aqui.
  - Rodada que termina sem vencer fica na floresta como **muda**, para sempre. Nada morre, seca ou some.
- **Espécies:** 6 livres desde o início: araucária, ipê-amarelo, jabuticabeira, oliveira, jequitibá-rosa e pau-brasil. Outras chegam pela loja de sementes (Janela 2, 150 ouro cada).
  - **No lançamento, só a araucária tem arte** (decisão de 18/12). As outras 5 aparecem na escolha com "arte em produção" e não podem ser escolhidas; ficam disponíveis sozinhas quando a arte chegar, só como arquivo.
- **Estações simuladas (decisão de 18/12):**
  - cada temporada passa pelas 4 estações, com 3 rodadas cada: verão (rodadas 1 a 3), outono (4 a 6), inverno (7 a 9) e primavera (10 a 12);
  - a estação muda no domingo das rodadas 4, 7 e 10; a abertura do dia avisa ("Chegou o outono") e a cena troca suavemente;
  - toda temporada recomeça no verão;
  - a estação muda o cenário e o aspecto de **todas** as árvores da floresta, conforme a tabela da seção Floresta (arte realista). Não tem relação com o calendário real.
- **A floresta continua:** as árvores das temporadas anteriores ficam ao fundo, menores e com bruma. No MVP só existe a T1.
- **Exemplo do fim da T1 (17 rodadas):** 13 rodadas vencidas e 4 perdidas dão 13 árvores e 4 mudas.

## Roda da vida

- **8 áreas fixas, escolhidas pelo Lucas:** Trabalho, Conhecimento, Finanças, Corpo, Marido, Pai, Fé, Lazer.
  - Slugs: `trabalho`, `conhecimento`, `financas`, `corpo`, `marido`, `pai`, `fe`, `lazer`.
  - A ordem é sempre esta.
- **Área automática:**
  - missão de um projeto herda a área do projeto;
  - rotina tem área fixa;
  - bloco de foco herda a área da missão, do projeto ou da rotina (foco livre pede a área com 1 toque);
  - item capturado entra sem área e ganha uma na triagem;
  - a página escrita pede a área ao salvar (8 opções, 1 toque).
- **Roda da vida (antes Ficha):**
  - desenhada como o corte de um tronco: 8 fatias, uma por área, na ordem fixa a partir do topo;
  - cada fatia vai do centro até o XP da área na temporada; cada anel são 40 XP; o miolo é o cerne;
  - sempre acompanhada da tabela Área · XP · Nível (alternativa acessível).

## Dados (modelo proposto; o SQL só é aplicado depois do OK do Lucas)

Todo registro tem `user_id` e RLS "só o dono lê e grava", também no banco. O tipo `area` é um enum com os 8 slugs.

**Tabelas do MVP:**
- `temporadas`: número, início, fim, semanas leves (`int[]`), início da pré-temporada.
- `marcos`: temporada, semana (4, 8, 12), rodadas necessárias (3, 6, 9), recompensa (texto), recompensa mínima (texto, só no marco 12), liberado em.
- `missoes`:
  - título, notas, área (nula na entrada);
  - status (`entrada`, `aberta`, `feita`, `arquivada`);
  - data planejada;
  - posição no Top 3 (`1`, `2`, `3` ou nula; única por usuário, data e posição);
  - projeto, fase;
  - origem (`manual`, `atalho`; depois `duet`, `recorrente`);
  - feita, criada e atualizada em.
  - A missão principal é a posição 1.
- `rotinas`:
  - nome, área;
  - versão completa e versão mínima (texto);
  - meta numérica opcional: quantidade completa, quantidade mínima e unidade (`paginas`, `min`, `km`, `vezes`);
  - conta para o dia, combo, ordem no combo, ativa.
- `combos`: nome, período (`manha`, `noite`).
- `rotinas_registro`: rotina, data, versão (`completa`, `minima`), quantidade.
- `rotinas_versoes` (Etapa 7, SQL em `docs/etapa7-ajustes.md`): rotina, vale de (data), área, quantidades e unidade, conta para o dia, combo, ordem no combo, ativa. Cada dia conta pela versão mais recente com `vale_de` até aquele dia.
- `projetos`: nome, área, objetivo, data de fim, entrega mínima, primeira ação, status (`ativo`, `fila`, `concluido`, `arquivado`), aprendizado, concluído em.
- `fases`: projeto, ordem, título, concluída em.
- `blocos_foco`: início, término previsto, duração (90 ou 45), missão, projeto, rotina, área, concluído, minutos válidos.
- `paginas` (diário): data (única por usuário), texto, palavras, minutos escrevendo, área do XP, atualizada em.
- `checkins`: data, humor (1 a 5), energia (1 a 5).
- `coringas`: data coberta, usado em.
- `loja_itens`: nome, preço, ativo.
- `resgates`: item, preço pago, cupom usado (opcional), resgatado em.
- `baus`: rodada (a data do domingo que a abre), prêmio (`ouro20`, `ouro40`, `cupom`), aberto em. Um por rodada vencida.
- `cupons`: baú de origem, desconto (50%), válido até, usado em, resgate.
- `conquistas`: chave (por exemplo `marco-4-t1`), nome, ganha em.
- `rituais`: tipo (`abertura`, `fechamento`, `rodada`, `temporada`), data ou chave da semana, concluído em, notas.
- `plantios`:
  - colunas: temporada, rodada (a data do domingo que a abre; única por usuário), espécie (slug), variação (`smallint` de 0 a 999, que decide espelho e tamanho), escolhida em;
  - a fase não é guardada: sai dos dias vencidos da rodada.
- **Catálogo de espécies:** fica no código, não no banco (`src/floresta/especies.ts`): slug, nome, nome científico, escala, arquivos por fase, as variantes de cada estação e se a arte já existe.
- `tokens_captura`: hash do token, criado em, revogado em.
- `preferencias`:
  - som, tela acesa no foco, duração padrão do foco;
  - interruptores da máquina de escrever;
  - meta de palavras;
  - **tema** (`brasa`, `ametista`, `meianoite`, `grafite`, `petroleo`; padrão `brasa`) e **reduzir animações**.

**Tabelas e campos da Etapa 8 (o Code escreve o SQL, no mesmo padrão das outras tabelas, e só aplica com o OK do Lucas):**
- `preferencias` ganha:
  - `modo_jogo` (padrão `true`);
  - `nome` (padrão `Lucas`);
  - `cartoes_hoje` (lista ordenada: `foco` ou o id de uma rotina);
  - `numeros_hoje` (os 2 números escolhidos para o topo do Hoje);
  - `meta_foco_min` (padrão 90).
- `rotinas` ganha `tipo` (`fazer` ou `evitar`; padrão `fazer`; não muda depois de criada). A `unidade` aceita também `copos`, em `rotinas` e em `rotinas_versoes`. O Sono usa `min`, mostrado em horas. Decisão do Lucas (29/12): a tela nunca mostra nem pede o Sono em minutos (`horasDoSono`: 0h, 0h45, 7h30); no editor, "Meta da noite" e "Mínimo da noite" com − e + de 15 min, de 1h a 12h, e o mínimo nunca passa da meta. Ajustes › Novo cartão oferece "Sono" enquanto ele não existe, e só cria ao salvar. `horasEMinutos` (Foco) não muda.
- `rotinas_registro` ganha `detalhe` (opcional; no Sono, a hora em que deitou e a hora em que acordou).
- `missoes` ganha `hora` (opcional).
- `metas`:
  - colunas: ano, área, título, contagem (`manual`, `rotina_dias`, `rotina_soma`, `foco_horas`, `dinheiro`, `projetos`), rotina (opcional), alvo, unidade (texto), progresso manual, ordem e arquivada;
  - o progresso é calculado e nunca guardado, menos o manual.
- `metas_temporada`: temporada e meta (o foco da temporada, de 1 a 3).
- `projetos` ganha `meta` (opcional).
- `dinheiro_meses`: mês (o primeiro dia) e valor guardado; um por usuário e mês.
- `rituais.tipo` aceita também `mes` (Revisão do mês). As notas guardam as 4 respostas e a nota de 1 a 10.

**Tabelas e campos da Janela 1** (detalhes em `docs/janela1.md`; o Code escreve o SQL e só aplica com o OK do Lucas):
- `missoes` ganha `lembrar_em` (a hora exata do aviso), `antecedencia_min`, `conta_id` e `competencia` (a missão "Pagar …" de cada conta, uma por mês).
- `preferencias` ganha `avisos` (os 4 avisos fixos, com interruptor e hora) e `antecedencia_padrao_min` (padrão 10). Os campos `apex_*` foram criados, mas ficam sem uso: os treinos do Apex saíram da Janela 1 (24/12).
- `notas` (bilhetes): título, texto, cor (`amarelo`, `kraft`, `azul`, `salvia`), área (opcional), data e hora (opcionais), `lembrar_em`, fixada, posição no mural, missão ligada (opcional), arquivada, criada e atualizada em.
- `contas`: nome, dia do vencimento, valor (opcional), avisar N dias antes (padrão 2), hora do aviso (padrão 09:00), ativa.
- `treinos_apex`: criada na Janela 1 e sem uso, porque os treinos do Apex saíram (24/12).
- `push_inscricoes`: endpoint e chaves do navegador (p256dh e auth), aparelho, falhas. As chaves VAPID ficam só como segredo do Supabase.
- `avisos_enviados` (só o servidor grava) e `tokens_agenda` (só o hash do token), fora do aparelho.
- `codigos_aparelho` (31/12, migração `20261231120000_codigos_aparelho.sql`, SQL aprovado pelo Lucas): só o hash do código, o dono, a validade (5 min) e os erros. RLS ligado e sem política: só a função `parear` (service role) lê e grava, pelas funções `guardar_codigo_aparelho` e `usar_codigo_aparelho`. Fica fora da sincronização (`FORA_DO_APP` em `tests/rls.test.ts`).

**Tabelas da Biblioteca** (31/12, migração `20261231180000_biblioteca.sql`, SQL aprovado pelo Lucas):
- `livros`: título (1 a 200), autor, páginas (pode ficar vazio), página atual, status (`quero`, `lendo`, `lido`), modelo (um dos 12 de lombada e capa, escolhido quando o livro entra), começado em, terminado em (só e sempre no `lido`);
- `metas_leitura`: ano e número de livros, uma por ano (`idDe(userId, "meta-leitura", ano)`);
- `paginas.no_livro` (a página entra no "livro que estou escrevendo") e `preferencias.livro_titulo` (até 80 caracteres; vazio = "O livro que estou escrevendo").

**Tabelas da Janela 2:**
- `especies_liberadas` (loja de sementes): espécie, preço pago, liberada em.

**Outras regras:**
- Configurações › Dados: "Baixar meus dados" (JSON, com as páginas do diário) e "Importar backup", desde o MVP.
- Nunca registrar em log o conteúdo de missões, notas, projetos ou páginas.

## Captura pelo Atalho do iPhone (MVP)

- **Edge Function `captura`:** `POST` com `Authorization: Bearer <token pessoal>` e corpo `{ "titulo": "..." }`. Cria uma missão com status `entrada` e origem `atalho`. Responde `201` sem devolver dados.
- **Token:** gerado em Ajustes e mostrado uma única vez; guardado só como hash; pode ser revogado. Limite de 60 chamadas por hora.
- **Ajustes › Captura:** passo a passo de uma tela para montar o Atalho, com o endereço e o token para copiar.
- **Anotar rápido** existe em todas as telas: o botão `+` e, no computador, `⌘K` (`Ctrl+K` no Windows) e a tecla N.

## Máquina de escrever

É o componente `MaquinaDeEscrever`, reutilizado em três lugares:
- **Escrever:** a página do dia (diário) e o histórico de páginas por data;
- **Fechamento do dia:** três linhas livres;
- **Tela cheia:** só a folha.

**Folha**
- Papel `--papel` (#F6F1E6) com textura sutil feita em CSS, sem imagem; raio 14 e sombra suave.
- Margem vermelha a 24 px (rgba(163,69,42,.45)), em todos os temas.
- Texto em Courier Prime 19/30, cor `--tinta` (#1D1C1A).
- A folha fica num painel de vidro escuro (rgba(8,6,12,.55), raio 28) com a barra "Página do dia", "Som ligado" e "Tela cheia".

**Digitação**
- Um `textarea` invisível cobre a folha e capta o teclado, inclusive o do iPhone. O texto aparece letra por letra em `<span>`.
- Autocorreção e acentos do iPhone são aceitos pelo evento `input`.

**Efeitos.** Todos vêm ligados, e cada um tem um interruptor em Ajustes › Escrever:
- som de tecla: ruído curto filtrado, gerado pela Web Audio;
- sino quando faltam cerca de 5 caracteres para o fim da linha visível (a largura muda entre celular e computador) e som de retorno no Enter;
- letra com batida: 140 ms, de −3 px a 0, rotação aleatória de até 1°;
- cursor em bloco piscando a cada 1 s;
- papel com textura;
- tela cheia (Esc sai).

**Apagar:** normal (escolha do Lucas).

**Medidas embaixo da folha**
- Contador de palavras.
- Meta do dia: 300 palavras, ajustável, numa barra de 30 segmentos que acendem em `--acc`.
- Tempo escrevendo: conta só os intervalos de até 60 s entre teclas.
- XP da página: +1 a cada 100 palavras.

**Salvar**
- Salva sozinho a cada 5 s e ao sair, primeiro no aparelho e depois no Supabase.
- Uma página por dia.
- Ao tocar em "Fechar a página", o app pede a área do XP (8 opções) e mostra o XP ganho, que entra no teto diário.

**Depois de escrever**
- **MVP:** a página fica datada no Diário.
- **Janela 2:**
  - "PDF datilografado": impressão em CSS, A4, mesma folha e mesma fonte, sem serviço externo;
  - "Levar ao mentor de escrita": botão "Copiar texto" mais um link para claude.ai. Sem nenhuma API dentro do app.

**Movimento reduzido:** com `prefers-reduced-motion` ou "Reduzir animações", a letra não dá batida e o cursor não pisca.

**Som:** o app não consegue saber se o iPhone está no silencioso. O interruptor de som fica sempre à vista na barra da folha.

## Identidade visual

Projeto pessoal, direção **vidro escuro + jogo**, aprovada pelo Lucas em 18/12 a partir de um segundo vídeo de referência: fundo escuro com brilho de cor, cartões de vidro fosco, números em pontos de luz, medidor e controles grandes. É a mesma linha do Liquid Glass da Apple (iOS 26). Sem emoji nem ícones de terceiros. **Imagens realistas na Floresta e nos objetos do jogo** (baú, moedas e cupom; decisão de 20/12): árvores, cenários e objetos gerados pelo Lucas para o app e tratados pelo estúdio. Abaixo de 24 px, a moeda continua desenhada em SVG. Nada da Cresol nem da Oracle Capital.

A referência visual são as telas do canvas "Telas do Cerne · MVP", página "MVP · telas finais" (inclui Floresta, Floresta no fim da temporada e Árvore da rodada). A página "Temas e estados" mostra os 5 temas, e a página "Etapa 8 · Planner completo" mostra o planner com o jogo ligado e desligado. No repositório, as telas estão exportadas em `design/`: a imagem de cada uma e o HTML com os valores exatos (`design/<grupo>/html/`).

### Temas

São 5 temas, todos escuros. **Brasa é o padrão.** O Lucas troca em Aparência; a troca vale na hora, fica no aparelho (`localStorage`, para não piscar ao abrir) e em `preferencias`, para chegar ao outro aparelho.

O tema é um atributo na raiz (`<html data-tema="brasa">`) que troca as variáveis. Os componentes usam só variáveis, nunca o hex solto.

**Cada tema é também a luz da cena da Floresta:** Brasa = pôr do sol (padrão), Ametista = amanhecer, Meia-noite = noite, Petróleo = neblina, Grafite = chuva. Em Aparência a escolha aparece como "Luz da cena".

| Token | Brasa (padrão) | Ametista | Meia-noite | Grafite | Petróleo | Uso |
|---|---|---|---|---|---|---|
| `--bg0` | #120807 | #0E0820 | #060B19 | #0A0A0C | #03110F | Fundo base |
| `--bg1` | #3B1610 | #2A1653 | #0F2148 | #24252B | #0A302B | Topo do degradê do fundo |
| `--glowA` | rgba(163,69,42,.62) | rgba(139,92,246,.55) | rgba(37,99,235,.55) | rgba(161,161,170,.28) | rgba(13,148,136,.55) | Brilho 1 do fundo |
| `--glowB` | rgba(234,140,70,.32) | rgba(236,72,153,.38) | rgba(34,211,238,.30) | rgba(245,158,11,.26) | rgba(74,222,128,.22) | Brilho 2 do fundo |
| `--acc` | #F4A27E | #F5A3D3 | #7DD3FC | #FBC25E | #74EBCB | Ação, XP, vencido, item ativo |
| `--acc2` | #F6CD82 | #A5B8FF | #B4BCFF | #E4E4E7 | #9CC9FF | Par do degradê de ação; quantidades |
| `--dot` | #FFB98A | #F4D66E | #86F3FF | #FBC25E | #A8F5D8 | Números em pontos de luz |
| `--ink` | #2A0F07 | #1B0F2A | #06152B | #1C1405 | #03211A | Texto sobre `--acc` |

**Comuns a todos os temas:**
- `--tx` #F7F4FB: texto principal;
- `--tx2` rgba(247,244,251,.80): apoio;
- `--tx3` rgba(247,244,251,.70): legendas, com 12 px no mínimo;
- `--gold` #F3CD6B: **só** o ouro, sempre com a palavra "ouro" ou a moeda;
- `--papel` #F6F1E6 e `--tinta` #1D1C1A: folha da máquina de escrever.

**Fundo:** `linear-gradient(180deg, var(--bg1), var(--bg0) 46%)` com 4 brilhos em `radial-gradient` de `--glowA` e `--glowB` (alto à direita, esquerda a 30%, direita a 65%, embaixo à esquerda). O fundo fica parado enquanto a tela rola (camada `position: fixed`).

### Vidro

- **Cartão:** `linear-gradient(180deg, rgba(255,255,255,.11), rgba(255,255,255,.045))` sobre uma base escura rgba(10,6,14,.45), que garante o contraste do texto mesmo sobre o brilho mais forte; borda de 1 px rgba(255,255,255,.14), reflexo `inset 0 1px 0 rgba(255,255,255,.16)`, sombra `0 24px 40px -28px rgba(0,0,0,.7)`, `backdrop-filter: blur(22px) saturate(150%)`, raio 26, padding 18.
- **Cartão interno** (item 1 do Top 3, Leitura): rgba(255,255,255,.06), raio 20. Em destaque: borda `--acc` e brilho `0 0 24px -10px var(--acc)`.
- **Vidro escuro** (painel da máquina de escrever, confirmações): rgba(8,6,12,.55), raio 28.
- **Barra inferior flutuante:** rgba(16,12,28,.55), `blur(26px) saturate(170%)`, raio 33, a 14 px das laterais e 18 px do fundo, mais a área segura.
- **Sem suporte a `backdrop-filter`:** o cartão vira opaco (rgba(30,22,40,.92)), e o texto continua legível.
- **Limite:** desfoque só nos cartões de primeiro nível e na barra. Nunca vidro com desfoque dentro de vidro com desfoque.

### Tipografia

- **Outfit 300, 400, 500 e 600:** toda a interface.
  - Título de tela 32/38 (500; 36/42 no computador).
  - Título de cartão 18/24 (500).
  - Corpo 15/21; apoio 13/17; legenda 12/16.
  - Números de painel (81%, 2/5) em 300, 38/44, com o complemento menor em `--tx2`.
- **Doto 800 (pontos de luz):** só números grandes de jogo, de 32 px para cima: XP do medidor (64), cronômetro (62), páginas (44), nível e ouro (40). Cor `--dot` (o ouro em `--gold`), com `text-shadow: 0 0 14px` da mesma cor.
- **Courier Prime 400:** só na folha da máquina de escrever. Ela é o "papel", não a interface.
- Mínimo de 12 px.

### Espaço e forma

- Múltiplos de 4. Entre cartões, 14; padding do cartão, 18; dentro do cartão, de 10 a 14 entre linhas.
- **Raios:** cartão 26, cartão interno 20, campo 16, botão 24 (altura 48, nunca menos de 44), pílula 999, quadrado da grade 6.
- **Botão principal:** degradê `linear-gradient(135deg, var(--acc), var(--acc2))`, texto `--ink` em 600, brilho `0 10px 28px -10px var(--acc)`. **Só um por tela.**
- **Botão secundário:** vidro rgba(255,255,255,.08) com borda rgba(255,255,255,.18) e texto `--tx`.
- **Pílula:** rgba(255,255,255,.08), borda .13, 13 px. Ativa: borda e texto `--acc`.

### Ícones

- **Interface:** Tabler, contorno, traço 1,8, de 20 a 21 px.
- **Ícones com brilho:** desenhos próprios em SVG, de 28 a 36 px, com degradê `--acc` → `--acc2` e reflexo branco no topo. Mudam de cor com o tema.
  - Livro (Leitura), halter (Treino), chama (Oração), pai e filho (Brincar com os filhos), balão de conversa (Conversa sem tela).
  - Sol (Seu dia), alvo (Top 3), bandeira (Projetos), lua (Fechamento).
  - **Marca do Cerne:** anéis de um tronco cortado (5 anéis irregulares, uma rachadura no topo e o miolo cheio), no degradê do tema. Também no título da Roda da vida.
  - Moeda dourada para o ouro, em todos os temas.
- **Aba Temporada:** araucária desenhada em contorno (tronco, galhos em candelabro e copa reta), no lugar do cume.
- Nada de ícone 3D ou ilustração de terceiros.

### Telas e organização

- **Hoje** (Etapa 8, decisão de 21/12). A ordem é fixa; os itens marcados com [jogo] só aparecem com o modo jogo ligado.
  1. Topo: marca, `+` (Anotar rápido), calendário (abre a Agenda) e engrenagem (Ajustes; antes era a paleta, decisão de 20/12).
  2. Saudação:
     - data e "Bom dia, Lucas" (o nome vem de Ajustes);
     - "3 de 7 feitos hoje";
     - 4 números: feitos hoje, dia do ano ([jogo]: rodada e dia da temporada) e os 2 números escolhidos em Ajustes;
     - a barra do ano.
  3. Áreas: um anel por área que tem metas do ano, com a % dela. Tocar abre Metas do ano.
  4. Top 3 de hoje: o item 1 com "Deslize para concluir a missão" e, embaixo, os horários do dia (missões com hora, blocos de foco e o fechamento, às 19:00).
  5. [jogo] Seu dia: medidor de XP e status do dia vencido.
  6. Cartões do seu dia.
  7. [jogo] Placar e grade dos dias vencidos.
  8. Projetos, cada um com a meta do ano a que está ligado.
  9. Ritual da vez: abertura, fechamento, fim de rodada (ou Revisão da semana, com o jogo desligado) ou Revisão do mês.

  No computador: menu lateral e grade. Em cima, a saudação e as áreas; no meio, o Top 3 e, com o jogo ligado, Seu dia e Placar; embaixo, os cartões em 3 colunas, os projetos e o ritual.
- **Saudação:** "Bom dia" (das 5h às 12h), "Boa tarde" (das 12h às 18h) ou "Boa noite", seguida de ", Lucas".
- **Navegação no celular** (decisão de 21/12):
  - barra flutuante de vidro com Hoje, Agenda, Metas, Escrever e Mais;
  - o item ativo ganha pílula clara e cor `--acc`;
  - "Mais" abre uma folha de vidro escuro com Missões, Foco, Dinheiro e Revisão do mês e, com o jogo ligado, Temporada e Loja;
  - a Caixa de entrada aparece no Hoje como linha ("3 para triar") quando tem itens.

  Com o jogo ligado: a Loja é uma aba de Temporada (seletor de vidro; a aba ativa em degradê) e também abre pelo ouro do Hoje. A Temporada abre com a Floresta no topo, e "Ver a floresta" leva à tela cheia.
- **Navegação no computador (1024 px ou mais):** menu lateral de vidro com:
  - a marca e o botão "Anotar rápido ⌘K";
  - Hoje, Agenda, Metas do ano, Dinheiro, Revisão do mês, Missões, Foco, Escrever e, com o jogo ligado, Temporada e Loja;
  - "Áreas da vida" com as 8 áreas e o nível de cada uma;
  - Aparência e Ajustes no rodapé.
- **Aparência** (primeiro item de Ajustes; abre também pelo sol da Floresta e pelo menu lateral):
  - "Luz da cena": 5 cartões com a miniatura do cenário, "Tema · luz" (por exemplo "Brasa · pôr do sol") e descrição; o escolhido tem borda `--acc` e check;
  - "Estação": Verão (rodadas 1–3), Outono (4–6), Inverno (7–9) e Primavera (10–12), com a atual marcada; só informa, porque muda sozinha;
  - interruptor "Reduzir animações".
- **Ajustes** (Etapa 7, detalhes em `docs/etapa7-ajustes.md`):
  - abre pela engrenagem do topo no celular e pelo menu lateral no computador;
  - no celular, é uma lista de grupos que abre subtelas; no computador, a lista fica à esquerda e a subtela à direita;
  - **Planner** (Etapa 8): Seu nome, Cartões do seu dia (inclui criar e editar rotinas), Números do Hoje, Metas do ano e Corrigir ontem;
  - **Jogo:** o interruptor **Modo jogo** no topo do grupo. Com ele ligado: Temporada e prêmios, Rotina mínima e combos, Coringas, Árvore da rodada, Loja e Como o jogo conta. Desligado, o grupo mostra só o interruptor e a linha "XP, ouro, rodadas e floresta ficam escondidos. A temporada continua contando.";
  - **Seu conteúdo:** Missões, Projetos e Páginas do diário;
  - **Aparelho:** Aparência, Foco e som, Escrever, Captura pelo Atalho, Dados, e Conta e sobre;
  - as regras de pontuação aparecem só para leitura em "Como o jogo conta", geradas das constantes de `src/jogo/`;
  - campo travado mostra o valor como texto, um cadeado e a frase do porquê, nunca um campo apagado sem explicação.

### Componentes

- **Grade de consistência:** uma coluna por semana da temporada (17 na T1) × 7 linhas (dias, de domingo a sábado), quadrados de raio 6.
  - Vencido: `--acc` cheio, com brilho.
  - Não vencido: rgba(255,255,255,.11).
  - Hoje: tracejado `--acc`.
  - Futuro: rgba(255,255,255,.045); semanas leves com borda tracejada fraca.
  - Legenda escrita embaixo.
- **Top 3 de hoje:**
  - o item 1 fica num cartão interno com borda `--acc`, número em círculo `--acc`, pílulas "Missão principal", área e "+5 XP", botão principal "Começar foco · 90 min" e secundário "45 min";
  - os itens 2 e 3 têm círculo de marcar (alvo de 44), título, área e "+3".
- **Medidor do dia (Seu dia):**
  - meia-lua de 41 tracinhos, um por XP, do 0 ao teto de 40, com tracinhos maiores a cada 10;
  - acesos em `--acc`, com brilho, até o XP do dia;
  - rótulos "ok", "bom" e "ótimo", e "0" e "teto 40" nas pontas;
  - no centro, o XP em Doto e "XP hoje".
- **Deslizar para concluir:**
  - trilho de 58 px de altura com puxador branco e seta;
  - ao concluir, o trilho se enche no degradê e o texto vira "Missão feita. Boa!";
  - funciona por arraste, toque e teclado: é um `button` com `aria-pressed`, e tocar de novo desfaz.
- **Status do dia:** 3 círculos que viram check e "N de 3 da sua lista"; abaixo, o que foi feito e o que ainda pode ser feito, por escrito. Ao vencer, aparece o aviso dourado "Dia vencido · +10 ouro", com a moeda.
- **Rotina com quantidade (Leitura):**
  - ícone, nome e pílula "4 de 7 na semana";
  - número em Doto `--acc2`, "de 20 páginas" e uma barra de 20 segmentos que acendem em `--acc2`;
  - a regra escrita ("Mínima: 2 páginas · completa: 20 páginas");
  - pílulas "+1 página", "+5 páginas" e "Desfazer".
- **Linha de rotina:** ícone com brilho, nome, "área · versão · N de 7" e, à direita, check `--acc` (feita), play com o tempo (rotina em minutos) ou círculo vazio.
- **Placar:**
  - nível em Doto `--dot`; ouro em Doto `--gold`, com a moeda;
  - barra de XP de 10 px em degradê, com brilho, e "Faltam 62 XP para o nível 5";
  - rodada em 7 círculos de 34 px (dom a sáb): vencido cheio `--acc` com check; não vencido rgba(255,255,255,.11); coringa com borda `--acc` e a letra C; hoje tracejado; futuro em vidro;
  - sempre com o texto "2 de 5 · faltam 3".
- **Anel de projeto:** 44 px, traço 5, `--acc` com brilho sobre rgba(255,255,255,.12), com "fase 2 de 4" ao lado.
- **Floresta no topo da Temporada:**
  - a cena ocupa os primeiros 600 px, atrás do título e das abas, e some em degradê embaixo;
  - por cima, o cartão de vidro "Esta rodada": espécie e fase ("Araucária · broto"), "2 de 5 dias vencidos · faltam 3 para virar árvore", 5 segmentos, "2 árvores adultas" e o link "Ver a floresta";
  - a árvore da rodada tem a etiqueta de vidro "Esta rodada".
- **Floresta em tela cheia:**
  - voltar para Temporada, título "Floresta" e "Temporada 1 · verão · pôr do sol";
  - botão de sol (abre Aparência) e uma fileira com as 5 luzes para trocar na hora; a escolhida tem borda `--acc`;
  - embaixo, o mesmo cartão "Esta rodada", com "N árvores adultas · N crescendo · N rodadas pela frente";
  - no fim da temporada (primavera), o cartão vira o resumo: "9 árvores e 3 mudas", o prêmio liberado e "a Temporada 2 recomeça no verão, com esta floresta ao fundo".
- **Árvore da rodada** (fim de rodada, passo 5):
  - prévia grande da espécie escolhida (imagem com canteiro), nome, nome científico, como ela fica na estação da rodada ("No outono: …") e o que muda no ano;
  - as 4 fases em miniatura, com a regra escrita (a da semana leve, quando for o caso);
  - grade 2 × 3 das espécies livres, com a escolhida em borda `--acc`;
  - linha bloqueada da loja de sementes;
  - botão principal "Plantar araucária no domingo" e, embaixo, a regra de quando não se escolhe;
  - sem a arte de uma espécie, mostra a silhueta tracejada da araucária e "arte em produção", sem poder ser escolhida (no lançamento, só a araucária tem arte).
- **Passe:** um bloco por rodada (vencidas `--acc`, atual tracejada, marcos e prêmio com borda dourada) e a lista dos marcos com a recompensa e o que falta.
- **Rodadas:** lista com o número em círculo, dias vencidos, resultado e ouro em `--gold`.
- **Roda da vida:**
  - aro de casca rgba(255,255,255,.20) com 5 px de traço;
  - fatias `--acc` a 38% com contorno `--acc`;
  - anéis tracejados a cada 40 XP, raios finos entre as áreas e o miolo em `--acc2`;
  - os nomes das áreas em volta, mais a tabela Área · XP · Nível.
- **Timer de cozinha (Foco):** escolha do Lucas em 18/12, no lugar do anel.
  - Mostrador de papel com escala de 0 a 90 minutos (números a cada 15, tracinhos a cada 5), aro claro e um setor em `--acc` que mostra o tempo restante.
  - No centro, o botão no degradê `--acc` → `--acc2`, com a alça branca. Girar o botão escolhe o tempo, mas ele **encaixa só em 45 ou 90**, porque a regra do bloco não muda; as pílulas "45 min" e "90 min" fazem o mesmo com 1 toque.
  - Enquanto corre, o botão volta girando até o zero. Embaixo: tempo em Doto 56, "termina às 10:25", cartões "Até agora" e "Ao concluir", "Pausar" (principal) e "Encerrar", e "Sessões da semana".
  - O mesmo mostrador aparece pequeno (84 px) na Agenda do computador enquanto um bloco corre.
  - Durante o foco, a navegação some.
- **Fechamento do dia:**
  - barra de 4 passos;
  - humor: 5 carinhas desenhadas em SVG, em círculos de vidro, com as palavras Difícil, Baixo, Ok, Bem e Ótimo; a escolhida ganha borda e brilho `--acc`;
  - energia: 5 segmentos de toque que acendem no degradê, com a palavra (Muito baixa, Baixa, Média, Boa, Alta);
  - três linhas na máquina de escrever;
  - resumo com o aviso de dia vencido ou o coringa.
- **Fim de rodada (de sexta, 12h, a sábado):**
  1. placar e ouro da semana;
  2. % de cada rotina na semana, em barras de degradê;
  3. "O que funcionou?" e "O que travou?";
  4. missão principal de domingo;
  5. árvore da próxima rodada (tela Árvore da rodada);
  6. com a rodada vencida, o baú: a tampa abre, o prêmio sobe e o confete cai. Se sair cupom, o app pergunta se quer guardar ou usar já.
- **Loja:** saldo em Doto dourado; prêmio da temporada num cartão de borda dourada com barra; recompensas com "Resgatar" ou "faltam N ouro"; cupons guardados no topo, com "Usar cupom" (o item mostra o preço cortado e a metade); confirmação em vidro escuro; histórico.
- **Interruptor:** 52 × 32; ligado em degradê, com puxador branco.
- **Aviso de conquista:** cartão de vidro escuro com borda `--acc` que desliza do topo em 400 ms e some em 3 s. Aparece nos mesmos 3 casos do confete.
- **Confete:** partículas `--acc`, `--acc2`, `--gold` e branco, por 1,2 s, sem som.

### Floresta (arte realista)

**Origem da arte.**
- O Lucas gera as imagens no Gemini grátis, com o kit de prompts do estúdio (`Cerne_Kit-prompts-arte_2026-12`); as imagens são dele.
- O estúdio recorta, limpa a borda, funde o canteiro ao chão e comprime.
- O Claude Code **só copia** os arquivos prontos para `public/floresta/`; não gera nem trata imagem.

**Arquivos** (WebP, qualidade 84, lado maior de 768 px; cenários em 756 × 1344):
- `public/floresta/<estacao>/cena-<luz>.webp`: 5 cenários por estação; luz = `por`, `amanhecer`, `noite`, `neblina` ou `chuva`.
- `public/floresta/<especie>/<fase>-cena.webp`: a planta só com a base escura, para a cena.
- `public/floresta/<especie>/<fase>-canteiro.webp`: com o canteiro inteiro, para cartões e a escolha da árvore.
- `public/floresta/<especie>/arvore-<variante>-cena.webp` e `-canteiro.webp`: variantes de estação da árvore adulta.
- Fases: `semente`, `broto`, `muda`, `arvore`.
- Prontos em 18/12, no arquivo `Cerne_Arte-floresta_2026-12.zip` entregue pelo estúdio: as 4 estações nas 5 luzes (20 cenários, todos com o mesmo enquadramento) e a araucária nas 4 fases, mais `arvore-pinhas` (outono e inverno).

**Árvore adulta em cada estação.** Muda, broto e semente não mudam com a estação.

| Espécie | Verão (rodadas 1–3) | Outono (4–6) | Inverno (7–9) | Primavera (10–12) |
|---|---|---|---|---|
| Araucária | base | com pinhas | com pinhas | base |
| Ipê-amarelo | base (verde) | base | florido, sem folhas | base |
| Jabuticabeira | com frutos (safra menor) | base | flores brancas no tronco | com frutos |
| Oliveira | com azeitonas | base | base | base |
| Jequitibá-rosa | base | base | base | base |
| Pau-brasil | base | base | base | florido |

Arte que ainda não existe aparece como silhueta tracejada com "arte em produção" na escolha. Na cena, usa a fase sem a variante. Se faltar o cenário de uma estação, a floresta continua na estação anterior. O app nunca quebra por falta de imagem.

**Montagem da cena** (componente `Floresta`; parâmetros iguais às telas do canvas):
- **Cenário:** cobre a área com `object-fit: cover`, alinhado ao topo. O horizonte fica a 33,5% da altura da imagem.
- **Posição e tamanho:** cada árvore fica num lugar fixo de uma grade de 12 posições por temporada, em 3 fileiras (fundo, meio, frente).
  - Altura = 1,15 × (base − horizonte) × fator da fase × escala da espécie.
  - Fator da fase: árvore 1, muda 0,45, broto 0,21, semente 0,12.
  - Escala da espécie: araucária 1, ipê 0,9, jabuticabeira 0,7, oliveira 0,75, jequitibá 1,3, pau-brasil 0,85.
  - As árvores são desenhadas de trás para a frente (pela base).
- **Variação:** a coluna `variacao` decide se a árvore é espelhada e um ajuste de tamanho de ±8%, para a mesma espécie não parecer cópia.
- **Luz sobre a árvore**, em quatro camadas com a máscara da própria imagem:
  - `filter` na imagem;
  - uma camada `soft-light` com a cor da luz;
  - uma camada `screen` com o brilho da borda do lado do sol;
  - uma camada de bruma com a cor do céu, que aumenta com a distância.
- **Sombras:** sombra de contato sempre; sombra comprida para o lado oposto ao sol (pôr do sol, amanhecer e noite). Neblina e chuva só têm a de contato.
- **Extras:** à noite, o chão escurece (camada `multiply`); na chuva, riscos finos de gotas por cima; no topo, uma sombra suave para o título ser lido.

| Luz (tema) | Filtro da árvore | Cor da luz (`soft-light`) | Bruma | Sombra comprida |
|---|---|---|---|---|
| Pôr do sol (Brasa) | brightness .86, saturate .84, sepia .2, contrast 1.05 | de rgba(25,8,20,.7) à esquerda a rgba(255,160,90,.75) à direita | rgb(214,160,112) | para a esquerda, forte |
| Amanhecer (Ametista) | brightness .92, saturate .78 | de rgba(255,180,205,.55) no alto a rgba(90,60,120,.55) embaixo | rgb(214,182,200) | curta e fraca |
| Noite (Meia-noite) | brightness .5, saturate .5, contrast 1.05 | de rgba(10,20,50,.85) a rgba(150,180,255,.55) à direita | rgb(60,78,112) | para a esquerda, fraca |
| Neblina (Petróleo) | brightness .98, saturate .62, contrast .84 | de rgba(220,225,230,.5) a rgba(150,155,160,.4) | rgb(212,215,219), forte | não |
| Chuva (Grafite) | brightness .74, saturate .56, contrast .95 | de rgba(150,160,175,.55) a rgba(60,65,75,.5) | rgb(150,156,165) | não |

Os valores exatos estão em `design/mvp/html/`: `07-floresta`, `08-floresta-fim-da-temporada` e `06-temporada`.

**Desempenho:**
- carrega só o cenário da luz em uso e as imagens das espécies plantadas; as outras luzes, só quando forem escolhidas;
- um cenário pesa cerca de 175 KB; uma árvore, de 90 a 250 KB;
- no máximo 12 árvores da temporada atual com luz completa; as de temporadas anteriores, sem a camada de brilho;
- `decoding="async"` e `loading="lazy"` fora da primeira tela.

### Agenda (Mês, Semana e Folha do dia na Etapa 8; Mural, bilhetes e lembretes na Janela 1)

A Agenda abre pela aba Agenda (celular), pelo calendário no topo do Hoje e pelo menu (computador). Tem as abas Mês, Semana e, a partir da Janela 1, Mural. O "+" cria uma missão com data e hora; a partir da Janela 1, também um bilhete. No Mês, abaixo do calendário, vem a **consistência do mês** (veja Planner e modo jogo). Mostra o que já existe no app (missões com data e hora, blocos de foco, rituais) e os bilhetes.

**Objetos de papel sobre o vidro.** Calendário, caderno e cortiça são objetos físicos, como a folha da máquina de escrever:
- papel `--papel`; no papel, as cores são de caneta e não mudam com o tema: preto `--tinta`, vermelho #A3452A e azul #2B4C7E;
- o tema aparece no céu ilustrado do calendário e nos alfinetes;
- o texto dos bilhetes e das linhas sai datilografado (Courier Prime); números e rótulos em Outfit;
- cores dos bilhetes, sóbrias e sem rosa: amarelo #F2D675, kraft #D9BD90, azul #BCCBDA e sálvia #C6D3B2.

**Mês: calendário de parede de destacar**
- Espiral no topo e ilustração própria: céu no degradê do tema, sol `--acc` e morros com araucárias em silhueta. Nada copiado do vídeo de referência.
- Grade de domingo a sábado. Dia vencido: visto em caneta vermelha ao lado do número. Hoje: círculo de caneta vermelha. Semana leve: faixa levemente avermelhada.
- Bilhetes nos dias. No celular, só a pontinha colorida (o texto aparece na folha do dia); no computador, o bilhete inteiro com o título.
- Canto da folha dobrado com "puxe para arrancar": arrancar leva ao mês seguinte.
- Abaixo, no celular, a folha do dia selecionado; no computador, uma coluna com a folha do dia, o timer de cozinha pequeno e os próximos lembretes.

**Folha do dia (bloco de destacar)**
- Número do dia grande (Outfit 600, 96 px), dia da semana, "rodada 3 · dia 18 de 84" e as folhas de baixo aparecendo.
- Linhas com caixa de marcar, hora, título datilografado e o que é (missão principal, lembrete às 13:50, área). Sino vermelho nos itens com lembrete.
- Bilhete fixado ao lado.

**Novo bilhete** (pelo `+`): prévia do bilhete, 4 cores, dia, hora e os interruptores "Avisar no celular" (10 minutos antes, ajustável), "Fixar no mural" e "É uma tarefa" (vira missão, com caixa de marcar e XP). Botão principal "Colar o bilhete".

**Semana: caderno de espiral**
- Espiral à esquerda; um bloco por dia com o nome, o número (hoje circulado) e "vencido" em vermelho nos dias vencidos.
- Linhas com caixa de marcar, hora e título; feitos ficam riscados em vermelho. O `+` abre uma linha nova no dia.
- No fim, o anel da rodada ("Rodada 3: 2 de 5 dias vencidos") e "4 de 13 compromissos feitos nesta semana".

**Mural: cortiça com bilhetes**
- Moldura de madeira e cortiça feitas em CSS, sem imagem. Bilhetes em 2 colunas no celular, levemente tortos, com alfinete.
- Filtros: Fixados, Todos, Concluídos, área e ordem ("Próximos").
- **Regra:** bilhete é o que você quer ver na parede; o que precisa ser feito vira missão ("Virar missão"). Bilhete com caixa de marcar já é missão e conta XP.

**Lembretes**
- Missões e bilhetes podem ter `lembrar_em`. O aviso chega como notificação do Cerne (Web Push), com o app instalado na Tela de Início (iOS 16.4 ou mais novo).
- Uma função agendada do Supabase roda a cada minuto, acha os lembretes vencidos e envia o aviso. Sem internet no aparelho, o aviso chega quando ele reconectar.
- Na primeira vez, o app explica em uma linha e só então pede a permissão de notificação.

### Efeitos e transições

| Efeito | Como | Duração |
|---|---|---|
| Segmentos que acendem | Leitura, meta de palavras e energia acendem um a um | 30 ms cada |
| Check ao concluir | círculo vira check (escala 0,3 → 1) | 300 ms |
| Medidor do dia | tracinhos acendem em sequência até o XP | 12 ms cada |
| Deslizar para concluir | o puxador corre e o trilho se enche | 500 ms, `cubic-bezier(.2,.8,.2,1)` |
| Aviso de conquista | desliza do topo e some | 400 ms / 3 s |
| Anéis de progresso | `stroke-dashoffset` animado ao abrir a tela | 900 ms |
| Cartão que reage ao toque | sobe 2 px e a borda clareia | 150 ms |
| Grade de consistência | quadrados vencidos acendem em sequência ao abrir | 40 ms cada |
| Árvore que cresce | no dia vencido, a árvore da rodada troca de fase com fade e escala de 0,96 a 1 | 600 ms |
| Troca de tema e luz | fundo, cores, cenário e luz das árvores passam suavemente | 700 ms |
| Chuva | as gotas descem devagar (só na luz de chuva) | contínuo |
| Transição entre telas | deslize horizontal de 24 px com fade (View Transitions onde houver; fade no resto) | 220 ms |
| Número que sobe | XP e ouro contam até o novo valor | 400 ms |
| Baú | a tampa abre, o prêmio sobe e o confete cai | 900 ms |
| Timer de cozinha | o botão volta girando até o zero; ao encaixar em 45 ou 90, um clique de som | contínuo / 150 ms |
| Arrancar a folha (Janela 1) | a folha do mês se solta pelo canto, gira e cai, mostrando o mês seguinte | 600 ms |
| Colar o bilhete (Janela 1) | o bilhete desce, gira 2° e o alfinete crava | 300 ms |

Na interface, o brilho é fixo: nada pisca nem pulsa sozinho. Na Floresta e nos momentos de prêmio há movimento lento (balanço das árvores, mudança de fase, chuva, neblina, vaga-lumes, poeira, baú e moedas), descrito em `docs/etapa6-cerne-vivo.md` (decisão de 20/12). Com `prefers-reduced-motion` ou "Reduzir animações" ligado, tudo aparece no estado final, sem animação e sem confete.

### Nome e ícone

- **"Cerne"** em Outfit 600, escolhido pelo Lucas em 18/12: o miolo do tronco e "o essencial", que liga a floresta à Roda da vida.
- **Ícone:** os anéis do tronco (a marca), no degradê do Brasa, sobre #120807. Título do app instalado: "Cerne".
- **`theme-color`:** o `--bg0` do tema em uso (#120807 no Brasa).

## Área segura do iPhone

- Use `viewport-fit=cover` e as variáveis `--safe-*`; nunca `env()` direto no componente.
- **Topo:** `padding-top: calc(var(--safe-top) + 12px)`.
- **Barra inferior flutuante:** 66 px de altura, a `calc(var(--safe-bottom) + 18px)` do fundo. O conteúdo termina 120 px acima do fundo, para não ficar sob a barra.

## Acessibilidade

- Contraste de 4,5:1 ou mais em todo texto, **nos 5 temas**. Teste `--tx2`, `--tx3` e `--acc` sobre o cartão no ponto mais forte do brilho. Na conta do estúdio (18/12), o pior caso ficou em 4,9:1 (legenda no Petróleo; `--acc` no Brasa e no Ametista). Bordas de controle com 3:1.
- Alvos de toque de 44 × 44 px. Botões e links de verdade, `<label>` em todo campo e `aria-label` em botão só de ícone.
- Nunca só a cor: placar, passe, consistência e status sempre com palavras.
- Anel de foco: 2 px `--acc`, afastado 2 px.
- O cronômetro anuncia o tempo a cada minuto (`aria-live="polite"`).
- O `textarea` da máquina de escrever tem `<label>` ("Escrever a página de hoje"), e o texto fica legível pelo leitor de tela.
- Números em Doto são texto de verdade; quando o contexto não disser o que são, levam `aria-label` ("18 XP hoje").
- `prefers-reduced-motion` e o interruptor "Reduzir animações": veja a tabela de efeitos.

## Voz e texto

- "Você", frases curtas, sem cobrança. A única exclamação permitida é a do deslizar ("Missão feita. Boa!").
- **Formatos:** "qua, 20 jan"; 09:00; 1.250; 62%.
- **Termos padronizados:** Missão, Missão principal, Top 3 de hoje, Caixa de entrada, Rotina, Rotina mínima, Versão completa, Versão mínima, Combo, Dia vencido, Seu dia, Rodada, Temporada, Pré-temporada, Semana leve, Passe, Marco, Prêmio da temporada, Coringa, Projeto, Fase, Ritual de largada, Fila de ideias, Bloco de foco, Escrever, Página, XP, Nível, Ouro, Loja, Roda da vida, Floresta, Árvore da rodada, Semente, Broto, Muda, Árvore, Espécie, Estação, Luz da cena, Aparência, Tema, Agenda, Folha do dia, Bilhete, Mural, Lembrete, Ajustes, Prazo de correção, Corrigir ontem, Planner, Modo jogo, Cartão do seu dia, Dias sem, Leitura dos seus dados, Levar ao Claude, Meta do ano, Foco da temporada, Consistência do mês, Dinheiro, Revisão do mês, Revisão da semana, Feitos hoje, Aparelhos, Conectar outro aparelho, Código do aparelho.
- Na primeira vez que um termo aparece, o app explica em uma linha. Exemplo: "Rodada: a semana. Você vence com 5 dias vencidos."

## Integrações das janelas (não implementar no MVP)

**Janela 1**
- **Mural, bilhetes e lembretes:** veja a seção Agenda.
- **Treinos do Apex:** saíram da Janela 1 por decisão do Lucas (24/12). O `apexrun` continua intocado.
- **Contas do mês:** a função `avisos` cria a missão "Pagar …" de cada conta no dia do aviso, na área Finanças, com aviso. O valor nunca aparece no aviso.
- **Avisos no celular:** Web Push, com o app instalado na Tela de Início (iOS 16.4 ou mais novo). A função `avisos` roda a cada minuto pelo `pg_cron` e não repete aviso. As chaves VAPID e o segredo do agendamento nascem no servidor e ficam no Vault do `cerne` (`docs/janela1-etapa0.md`, aprovado pelo Lucas em 24/12).
- **Agenda no iPhone:** a função `agenda` entrega um .ics por link com token (só o hash fica guardado), com blocos de foco e missões com hora.

**Janela 2**
- **PDF datilografado e "Levar ao mentor de escrita":** veja a máquina de escrever.
- Leitura pelo Duet: papel do Postgres somente leitura e uma visão `resumo_hoje`, sem escrita.
- Endpoint JSON do resumo do dia para os widgets do Claude (Hoje e bloco de foco).
- Álbum de conquistas (as conquistas já são registradas desde o MVP).

**Fim da T1:** balanceador (revisão dos pesos com os dados) e brasão.

## Novo Cerne (decisões de 28 e 29/12)

Prompt em `docs/novo-cerne.md`; telas e protótipo em `design/novo-cerne/`. **Tudo o que está nas outras seções continua valendo para o Antigo Cerne.** No Novo, valem as regras de jogo, dados, voz e acessibilidade deste arquivo, com as diferenças abaixo.

**Duas versões, os mesmos dados**
- `preferencias.versao_app` (`antigo` ou `novo`) e `preferencias.versao_agenda` (`antiga` ou `nova`). Trocar vale na hora e não apaga nada.
- Código novo só em `src/novo/`. Regras em `src/jogo/`, para as duas versões. O visual do Antigo não muda.

**Regras novas**
- **Anel do dia:** média simples dos cartões do Hoje e das missões do Top 3, todos com o mesmo peso. Água, sono e foco contam em parte. É informação: não muda dia vencido, XP nem ouro.
- **Compromisso** é missão com dia e hora, agora com `duracao_min`. O Lucas sempre escolhe a hora de começar e a de terminar.
- **Nota de vida:** nota de 1 a 10 por área, uma vez por mês (`avaliacoes_vida`), dada pelo Lucas. A roda de XP continua na Temporada.
- **Dia difícil:** mostra as versões mínimas só naquele dia. Não gasta coringa.
- **Sem calendário externo:** nada entra nem sai para iPhone, Google ou Outlook.

**Visual**
- **Nada se acessa deslizando para o lado no celular.** No computador, o Hoje cabe numa tela.
- **Fundo:** uma paisagem. São 10, e cada tema traz a sua: Brasa, campos de araucárias; Ametista, serra com bruma; Meia-noite, cidade; Grafite, janela com chuva; Petróleo, mata e cachoeira. Lago, mar, estrada, mesa e sala se escolhem em Aparência (`preferencias.fundo`). Só os campos mudam com a estação. Detalhes em `docs/novo-cerne-fundos.md`. A paisagem fica sem véu; as telas antigas dentro da casca nova ficam com a paisagem desfocada e mais escura.
- **Luz pelo relógio (decisão do Lucas, 30/12, que substitui a de 29/12):** a luz segue a hora de São Paulo, e não mais a % do anel. `luzDoRelogio(hora)` (`src/jogo/anel.ts`) liga em reta os pontos (hora: dia, noite, quente): 0h 0/.90/0; 5h 0/.62/0; 6h30 0/.20/.20; 8h .60/0/0; 10h 1/0/0; 15h 1/0/0; 17h30 .70/.06/.80; 18h45 .20/.30/1; 20h 0/.66/.30; 21h30 0/.86/0; 24h 0/.90/0. Camadas em `.n-ceu`, de baixo para cima: o amanhecer inteiro; a imagem do dia com opacidade `dia`; `soft-light` rgba(255,140,50, quente × .7); `multiply` com a cor que vai do branco a rgb(44,54,104) na proporção de `noite`. Atualiza a cada minuto e quando o app volta para a frente, com passagem de 1,6 s (com "Reduzir animações", troca direto). Nos campos, a imagem do dia é `floresta/<estacao>/cena-dia.webp` (e `cena-dia-larga.webp`), com a `cena-por` como plano B. **Só nos Campos, o fim de tarde usa a foto real do pôr do sol** (decisão do Lucas, 30/12): a `cena-por` (e a `cena-por-larga`) fica por cima da do dia, com opacidade de 0 às 16h a 1 às 17h30, em reta, e 1 dali em diante (`porDoSolDosCampos`); as duas ficam num mesmo grupo, e a opacidade `dia` da tabela vale para o grupo. O tom quente e a noite não mudam.
- **Cabeçalho:** sem sombra. No alto, só um degradê de rgba(14,8,18,.4) a transparente, com a altura da área segura + 24. A data é uma pílula de vidro escuro (rgba(18,12,26,.6), borda rgba(255,255,255,.22), texto 13, altura 48); o "…" usa o mesmo fundo. Texto solto na paisagem tem sombra suave só atrás dele, nunca na tela toda.
- **Vidro em 3 camadas (30/12):**
  - cartão `.n-v`: `linear-gradient(180deg, rgba(255,255,255,.14), rgba(255,255,255,.03) 56%)` sobre rgba(18,13,26,.5) (nas telas Vida e 2027, .62); borda rgba(255,255,255,.22); `blur(24px) saturate(170%) brightness(.52)`; sombra `inset 0 1px 0 rgba(255,255,255,.4), 0 24px 40px -24px rgba(0,0,0,.6)`;
  - botões e campos dentro do cartão, sem desfoque: `linear-gradient(180deg, rgba(255,255,255,.12), rgba(255,255,255,.04))` sobre rgba(18,13,26,.3); borda rgba(255,255,255,.16); sombra `inset 0 1px 0 rgba(255,255,255,.28), 0 8px 16px -8px rgba(0,0,0,.4)`;
  - barra flutuante: rgba(18,12,26,.82); `blur(32px) saturate(180%) brightness(.7)`; sombra `0 16px 40px -8px rgba(0,0,0,.7)`;
  - `-webkit-backdrop-filter` sempre antes de `backdrop-filter`; nunca desfoque dentro de desfoque.
- **Tipografia (30/12):** só Outfit, em 4 tamanhos, com variáveis em `.novo` (`--n-fs-*`), usadas em tudo de `src/novo/` (inclusive texto de SVG):
  - 72/72, 600, -.03em: um número por tela, o que mais importa;
  - 28/32, 600, -.01em: valor de cada cartão e título da tela;
  - 16/24, 500 (600 em título de cartão e botão principal): texto, itens, botões e campos;
  - 13/16, 400 (500 em pílula, barra e texto solto na paisagem): apoio.
  - 72 e 28 sem `tabular-nums`. A máquina de escrever e as telas antigas dentro da casca nova ficam de fora. `tests/novo/escala-css.test.ts` falha se aparecer outro tamanho ou um segundo 72 na mesma tela.
- **Grade de 8 (30/12):** todo margin, padding, gap e altura fixa em `src/novo/` é múltiplo de 8 (8, 16, 24, 32, 48). Entre cartões 16, dentro do cartão 16, entre linhas 8. Raios: cartão 24, bloco interno 16, botão 24, barra 40. Botões e linhas de lista com 48 de altura; item da barra do celular com 56. Exceções (na lista do teste): bordas, traços, ícones, área segura (`--safe-*`, somada por fora) e o vão de 2 px das barras do ano e da consistência. Botão principal: degradê `--acc` → `--acc2`, um por tela.
- **Topo do Hoje: o anel fica solto na paisagem (30/12),** centralizado, sem cartão: anel de 240 (224 no computador) com o número em 72, sem "%" (disco r80 em #1a1020 a 52%, trilho r90 traço 12 branco a 26%, arco no degradê do tema com ponta redonda); 16 abaixo, o h1 em 28 só com a frase; "Faltam 5 de 9 no seu dia" (ou "Tudo feito por hoje") em 13; a leitura dos dados em até 2 linhas, só quando houver dados; e as pílulas de 48 (ritual da vez, triagem, "Dia difícil?" e "Vida"), no máximo duas por linha. Sombra só atrás do texto, a partir de 200 px do topo do bloco (no computador, só na coluna do anel).
- **Cartões do Hoje: o número vem primeiro.** Título em 16; embaixo, o valor em 28 com o complemento em 13; depois o objeto; o botão no pé. A Agenda vira "A seguir", com a hora do próximo compromisso ainda não feito; o título fica a 16 do alto, como nos outros cartões.
  - Rodada no celular (30/12): a cena no alto, com 208 de altura (`object-fit: cover`, `object-position: 94% 50%`; Campos 50% 26%), terminando num degradê de transparente (78%) até #150c13; o texto começa 8 abaixo, sobre #150c13; "Rodada 3 · …" em 13; a árvore dos Campos apoia a 12% do pé da cena. No computador, a imagem ocupa o cartão, com o texto à esquerda, 8 entre as linhas.
  - Barra flutuante do celular: fundo rgba(18,12,26,.82). Barra do ano no celular: meses só com a inicial, com o nome inteiro para o leitor de tela.
  - Computador, tudo numa tela a partir de 1180 × 730: coluna do anel com 240, lista com 296, vão de 16, margem lateral de 32. A lista (Top 3, Hábitos e caixa de frase) desce até o pé da Agenda, sem rolar, com o título de cada item numa linha (reticências; o nome inteiro no `title` e para o leitor de tela). A Agenda ocupa as três colunas do meio: texto à esquerda (136), linha do tempo no meio (números de 3 em 3 horas abaixo de 400 de largura; a linha da hora começa abaixo dos números e passa por trás dos nomes) e dois botões redondos de 48 empilhados (novo compromisso e abrir a agenda). Com menos de 800 de altura, "Boa noite de sono." e o texto do treino ficam só para o leitor de tela, e copo, lua e tênis têm 72 no mínimo; o copo nunca some.
- **Vida, 2027 e Agenda (Etapa 2, 30/12):** o título da tela sai do cabeçalho (que fica só com a data, a barra e o "…") e vai para um bloco solto na paisagem, acima dos cartões: o número em 72, a legenda em 13 e o título em 28 (no computador, número e título lado a lado). Vida: a nota de vida, com "nota de vida · janeiro"; sem nota, "0/8" e "áreas avaliadas" (o centro da roda repete o número só na tela, escondido do leitor de tela). 2027: os dias que faltam no ano (sem contar hoje), com "dias em 2027". Agenda: o título do dia, da semana ou do mês em 28, sem 72. Editor, folha do "…" e avisos usam a mesma escala.
- **Contraste medido (30/12):** um script de prints, fora do repositório, fotografa cada tela sem o texto e compara a cor de cada texto com o pixel mais claro atrás dele (p95), sem contar a sombra: 4,5:1 nos textos de 16 e 13, 3:1 nos de 28 e 72. Para passar nos 10 fundos de dia, o vidro e as sombras atrás do texto solto ficaram mais escuros (valores acima e no `novo.css`).
- **Cor de cada área** (agenda, roda e metas), sempre com o nome escrito:

  | Área | Cor | Área | Cor |
  |---|---|---|---|
  | Trabalho | #3E86F5 | Marido | #E4466C |
  | Conhecimento | #8B6CF6 | Pai | #EFA62F |
  | Finanças | #2FB36B | Fé | #C458E0 |
  | Corpo | #F07A3C | Lazer | #25B8BE |

  Sem área: #9A93AB. No compromisso, o fundo é 40% da cor sobre rgba(20,14,28,.88), com texto branco.
- **Cartão grande:** a rodada em 5 passos, com uma cena própria por fundo (trilha, veleiro, torre, caderno…). É só a forma de mostrar: a árvore da rodada continua na Floresta.
- **Imagens:** no Novo Cerne, os fundos e as cenas também são realistas, gerados pelo Lucas e tratados pelo estúdio. O Code só copia os arquivos.
- **Objetos:** copo e lua desenhados por código; tênis em imagem (`public/objetos/tenis.webp`: gerada pelo Lucas, tratada pelo estúdio), com solado azul, detalhes laranja e malha branca, iguais em todos os temas.

**Máquina de escrever (decisão do Lucas, 30/12)**
- Tela Escrever própria, em `docs/novo-cerne-maquina.md`: máquina verde-oliva em imagem, 38 ganchos que saem do próprio lugar, carro que anda e som gravado de uma Hermes 3000. Modelo em `design/novo-cerne/maquina/`.
- Padrão: folha Creme lisa, Special Elite, tinta preta, sino claro e carro que volta em toda linha. As outras folhas, letras, tintas e sons ficam em "Opções", na própria tela.
- Entra por um cartão no Hoje, que é só atalho: não conta no anel. As opções ficam em `preferencias.escrever_efeitos.novo`.
- A máquina de escrever do Antigo não muda.

**Telas numa página só (31/12; detalhes em `docs/novo-cerne-telas.md`)**
- No computador, a partir de 1180 × 730, cabem na janela sem rolar: Agenda (Dia, Semana e Mês), Vida, 2027, Abertura, Fechamento, Fim de rodada, Missões, Foco, Dinheiro e Revisão do mês. Listas compridas rolam dentro do próprio cartão. Continuam compridas: Temporada, Metas do ano e Ajustes.
- No Hoje, Escrever e Biblioteca ficam lado a lado; os dois cartões são só atalho e não contam no anel.

**Menu "Mais" (o "…")**
- Folha com o título "Mais": primeiro a lista de telas (Aparelhos, Missões, Foco, Escrever, Biblioteca, Mural, Dinheiro e Revisão do mês); embaixo, a escolha de versões e a de aparência.

**Biblioteca (31/12 e 01/01; `docs/novo-cerne-biblioteca.md`)**
- Estante de nogueira com "Quero ler" e "Lidos", livros a mais em pilhas na mesa, "Lendo agora" com a página atual, meta de livros do ano e o campo "Pôr na estante" (busca na Open Library ou livro digitado à mão).
- O hábito Leitura (unidade `paginas`) avança o livro em leitura, por um lugar só (`marcarRotina` e `somarQuantidade`); o registro do dia guarda em `detalhe.livros` quanto cada livro andou, e desfazer devolve ao livro certo. No Hoje, a linha Leitura mostra o título do livro.
- Terminar um livro é sempre o Lucas quem decide ("Terminei"); vira conquista, sem XP e sem ouro.
- **Escritos por mim:** o livro que ele escreve (as páginas do diário marcadas com "Pôr no livro", por data, nome editável) e o volume da temporada, montado na hora, sem dado próprio (números, o que funcionou, o que travou e a primeira frase de cada página; cada rodada vencida conta uma árvore adulta). O livro abre com a capa girando; uma página no celular, duas no computador; o contador usa o número impresso na folha.
- No computador, a Biblioteca cabe numa tela enquanto não houver pilhas na mesa, com os dois livros de "Escritos por mim" no alto, à direita do título; no celular, num cartão abaixo da estante.
- O texto do diário nunca sai do app nem vai para log.
- **Open Library** (`openlibrary.org/search.json`) é a única consulta externa do app (fora o Supabase) e só recebe o texto digitado na busca.

**Diário (01/01/2027)**
- Rota `/diario`, no menu "Mais". As linhas do fechamento e o texto livre do dia ficam em `rituais.notas` do ritual `fechamento` (`funcionou`, `travou`, `amanha`, `livre`), sem tabela nova. Mostra também humor, energia, missões e hábitos feitos, por mês.
- Não pede área, não dá XP e não entra no livro. No Novo, o fechamento não escreve mais na página do Escrever (no Antigo, continua). Salva sozinho; só "Concluir fechamento" conclui o ritual.
- Escrever fica para a escrita literária: área, XP e "Pôr no livro".

**Botões de informação (01/01/2027)**
- Um "i" em cada cartão do Hoje e no alto das telas. Abre uma folha com o que é, quanto vale, se vence o dia e quanto falta para o próximo nível da área. Os textos saem de `src/jogo/explica.ts`, das constantes do motor, nunca escritos à mão na tela. Com o modo jogo desligado, não falam de XP, ouro, nível nem dia vencido.
- "N de 3 para vencer o dia", abaixo do anel, abre a lista de hoje.

**Anotações e links nos compromissos (02/01/2027)**
- O editor da agenda nova tem o campo "Anotações e links", logo abaixo de Começa e Termina, na mesma coluna `missoes.notas` da tela de Missões (até 2.000 caracteres; vazio grava nulo). Os links do texto (http://, https:// e www., que vira https) viram botões "Abrir site", que abrem fora do app com `rel="noopener noreferrer"`; nada se busca antes do toque (`src/jogo/links.ts`). Compromisso feito fora do prazo de correção: só as anotações mudam. Um ícone de anotação aparece no Dia, na Semana e em "A seguir" quando cabe sem cortar o nome (no Mês, não), e o leitor de tela ouve "com anotação". Na Semana do computador, o bloco baixo mostra só o nome. A barra do Salvar é opaca, de borda a borda, e o campo focado para acima dela. As anotações não vão para os avisos nem para log.

**Termos:** Novo Cerne, Antigo Cerne, Agenda nova, Agenda antiga, Compromisso, Definir horário, Sem horário, Nota de vida, Dia difícil, Dia completo, Biblioteca, Quero ler, Lendo agora, Lidos, Pôr na estante, Escritos por mim, Pôr no livro.

## O que não fazer

- Não usar emoji nem ícones ou imagens de terceiros, nem cor fora dos tokens do tema. Imagens realistas só na Floresta e nos objetos do jogo (baú, moedas e cupom), e no Novo Cerne também nos fundos, nas cenas, no tênis e na máquina de escrever, com a arte entregue pelo estúdio. Não pôr vidro com desfoque dentro de vidro com desfoque. Uma única ação em degradê por tela; dourado só no ouro.
- Não fazer árvore murchar, secar ou sumir. Rodada perdida vira muda e fica.
- Não contar dias seguidos (nem em "dias sem"), não tirar XP, ouro ou nível por falha e não mostrar mensagem de cobrança.
- Não mostrar nenhum número do jogo com o modo jogo desligado.
- Não mudar as regras do jogo sem o OK do Lucas.
- Não deixar um ajuste recalcular o passado: dia vencido, XP, ouro, rodada, passe e fase de árvore de dias anteriores ao prazo de correção não mudam.
- Não criar tabelas nem migrações sem o SQL aprovado pelo Lucas.
- Não implementar funções fora das janelas de obra. Ideias vão para `docs/proxima-temporada.md`.
- Não mexer no repositório `apexrun` nem no projeto Supabase `apexrun`. O acesso de leitura planejado para a Janela 1 foi cancelado pelo Lucas em 24/12.
- Não colocar chave secreta no front, no repositório ou no chat, e não guardar o token de captura em texto puro.
- Não usar serviço pago nem API de IA dentro do app. O "Levar ao mentor" é copiar e abrir um link.
- Não registrar em log o conteúdo do Lucas, principalmente as páginas escritas.
- Não fazer commit ou push sem o Lucas pedir. Trabalhe em branch.
- No Novo Cerne: não mudar o Antigo, não ligar com calendário externo e não esconder nada atrás de rolagem lateral.
- Não consultar serviço externo além do Supabase e da Open Library, e não mandar à Open Library nada além do texto digitado na busca.
