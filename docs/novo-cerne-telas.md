# Novo Cerne: telas numa página só e atalho da Biblioteca (31/12/2026)

Pedido do Lucas (31/12): no computador, ver a Agenda e as telas do dia sem rolar; no Hoje, abrir a Biblioteca ao lado do Escrever. O estúdio fez e testou o código sobre a `mvp` (030ca79). **Onde este arquivo divergir do CLAUDE.md, vale este.**

## O que muda (só no Novo Cerne)

1. **Agenda no computador (1024 px ou mais):** Dia, Semana e Mês cabem na altura da janela. A frase e o "Sem horário" vão para uma coluna de 296 à direita. A altura de cada hora se ajusta (mínimo 24 px). O Mês mostra só as semanas dele.
2. **Agenda no celular:** título e botões em duas linhas; o mês inteiro aparece acima da barra.
3. **Vida e 2027** com a altura da janela. Listas compridas rolam dentro do próprio cartão.
4. **Abertura, Fechamento, Fim de rodada, Missões e Foco** com o visual do Novo (`src/novo/telas.css`), a paisagem à vista e tudo numa tela a partir de 1180 × 730. Dinheiro também cabe; a Revisão do mês também.
5. **Hoje:** Escrever e Biblioteca lado a lado (`.n-dupla`), no computador e no celular.
6. **Menu "…":** entram Dinheiro e Revisão do mês.

Continuam compridas, com o visual novo: Temporada, Metas do ano e Ajustes.

## Consertos que vieram junto

- A barra de passos dos rituais sumia: o nome `.passos` é usado por dois componentes em `src/ui/app.css`. Corrigido só dentro do Novo; no Antigo, fica como está.
- As linhas de hora da Agenda estavam invisíveis, e as bolinhas do mês, ovais.
- Textos com pouca leitura: título da Agenda, dias de fora do mês, busca e filtros de Missões.

## Cuidados

- **O Antigo não muda.** As classes novas em `src/telas/` (`t-cab`, `t-conteudo`, `t-pilha`, `t-aberta`…) são só ganchos; em `app.css` elas têm `display: contents`.
- **Cartão Biblioteca** (`src/novo/biblioteca/CartaoBiblioteca.tsx`): só aparece quando `jogo.tabelas.livros` existe, ou seja, quando a Etapa 4a entrar. Usa `titulo`, `autor`, `paginas`, `pagina_atual`, `status` (`lendo`, `quero`) e `modelo`, como em `docs/novo-cerne-biblioteca.md`. Se a Etapa 4a usar outros nomes, ajuste o cartão. Ele é só atalho: não conta no anel.
- Nenhuma tabela, regra de jogo ou dado muda.
- Medida de leitura (script do estúdio, 10 fundos): 4,5:1 nos textos de 13 e 16; 3:1 nos de 28 e 72.
- Testes: `tests/novo/telas.test.tsx` (novo) e `tests/novo/escala-css.test.ts` (passa a ler também `telas.css`).

## Falta conferir em aparelho de verdade

Safari no iPhone e no Mac: vidro, rolagem dentro dos cartões, teclado aberto no Fechamento e em Missões.
