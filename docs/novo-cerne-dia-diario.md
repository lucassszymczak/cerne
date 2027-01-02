# Novo Cerne · Lista do dia, Diário e botões de informação (01/01/2027)

Aprovado pelo Lucas em 01/01/2027. Feito pelo estúdio, testado, pronto para entrar. Sem tabela, migração ou função nova.

## O que muda
1. **Dia vencido:** quaisquer 3 itens da lista do dia (missão principal + rotinas com `conta_para_o_dia`, sem limite de quantidade). Vale de 02/01/2027 em diante; antes, a regra antiga (`LISTA_DO_DIA_DESDE`, `src/jogo/dia.ts`). Vale nas duas versões do app, porque a regra mora no motor.
2. **Nível das áreas:** 10, 15, 20… XP (`NIVEL_DA_AREA`, `src/jogo/nivel.ts`). O nível geral não muda.
3. **Ajustes › O que vence o dia e combos:** um interruptor por rotina. Grava com `gravarRotina`, como antes (o passado fica protegido por `rotinas_versoes`).
4. **Diário** (`src/novo/diario/`, rota `/diario`, menu "Mais"): usa `rituais.notas` do fechamento. No Novo, o fechamento não escreve mais na página do Escrever. No Antigo, continua.
5. **Botões "i"** (`src/novo/info/`, textos em `src/jogo/explica.ts`).

## Conferir depois de juntar
- Hoje: "N de 3 para vencer o dia" muda ao marcar um item da lista; tocar abre a lista.
- Fechamento: escrever, concluir e achar o texto no Diário, sem nada novo na página do Escrever.
- Computador (1180 × 730): o Hoje continua sem rolagem.
- Modo jogo desligado: nenhuma folha fala de XP, ouro, nível ou dia vencido.

## Não fazer
- Não ligar nem desligar rotinas na conta do Lucas: ele mesmo escolhe a lista.
- Não copiar para o Diário as páginas antigas do Escrever.
