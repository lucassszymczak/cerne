# Novo Cerne: acabamento das telas secundárias (01/01/2027)

Feito e testado pelo estúdio sobre a `novo-cerne` (ff3c989); prévia aprovada pelo Lucas em 01/01. Só no Novo Cerne.

- **Mural:** tela própria do menu "Mais", com "Voltar" e "Novo bilhete", sem as abas Mês e Semana da agenda antiga. No computador, a cortiça ocupa a tela e os bilhetes rolam dentro dela. No Antigo, continua como aba da Agenda.
- **Metas do ano e Cartões do seu dia:** três colunas no computador.
- **Loja:** saldo e prêmio, recompensas e histórico lado a lado, sem rolar.
- **Ajustes:** sem moldura no título; no computador, a lista e o painel rolam cada um no seu lugar.
- **Um "Voltar" só:** o do alto. Os outros ficam escondidos por CSS em `.n-velha`.
- **Formulários e detalhes** (missão, projeto, meta, conta): uma coluna de 760 no computador.

Nenhuma regra, tabela ou dado muda. As classes novas em `src/telas/` (`t-metas`, `t-cartoes`, `t-loja`, `t-recomp`, `t-hist`) são só ganchos de CSS.

Falta conferir em aparelho de verdade: Safari no iPhone e no computador, principalmente a rolagem dentro dos cartões.
