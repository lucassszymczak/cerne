# Novo Cerne · arte do lote 1 (29/12/2026)

> **29/12, 14h:** o campo `reforco` e a sombra atrás de `n-ins` e `n-nota` foram substituídos por `docs/novo-cerne-luz.md`. As versões largas chegaram.

Chegou a arte dos quatro fundos que faltavam para os temas: `bruma` (Ametista), `cidade` (Meia-noite), `janela` (Grafite) e `cachoeira` (Petróleo), em `public/fundos/<slug>/`. As imagens foram geradas pelo Lucas e tratadas pelo estúdio.

## O que fazer
1. Trazer a branch `estudio/novo-cerne` para a `novo-cerne`.
2. Aplicar `docs/novo-cerne-arte.patch` (`git apply docs/novo-cerne-arte.patch`), feito sobre o commit `cb04d52`. Se o código já mudou, reproduzir as mudanças à mão. São quatro:
   - **Modo `passos`** em `CenaDaRodada`: uma imagem por dia vencido, com passagem de 0,7 s. Sem ele, o cartão desses fundos procura um `cartao.webp` que não existe.
   - **`alturaDoFundo`** no `cena.json`: o valor vertical do `object-position` do fundo da tela (padrão 27%).
   - **`reforco`** no `cena.json`: opacidade fixa da camada `n-reforco`. A arte já vem tratada; com o reforço cheio, o dia completo fica tão escuro quanto a noite.
   - **Sombra local** atrás de `n-ins` e `n-nota`, sempre atrás do título, com `n-nota` em `--n-tx`.
3. Acrescentar testes do modo `passos` (0 a 5, semana leve em 2, 3 e 5) e apagar o `.patch` depois de aplicado.
4. Mostrar ao Lucas os prints dos cinco temas em 0%, meio do dia e 100%, no celular e no computador. Só depois do OK dele levar para a `mvp`.

Nada disso muda regra do jogo, banco ou o Antigo Cerne.

## Arquivos de cada fundo
- `noite.webp`, `amanhecer.webp`, `dia.webp`: 756 × 1344, mesmo enquadramento. As versões `-larga` ficaram para depois; até lá vale a vertical ampliada.
- `passo-0.webp` a `passo-5.webp`: 2184 × 560 (`proporcao` 3,9). O assunto fica à direita e o lado esquerdo é calmo, para o texto.
- `mini.webp` e `cena.json`.

## Já conferido pelo estúdio
Numa cópia da `novo-cerne` com o patch, dados inventados e sem login: quatro temas, 390 × 844 e 1440 × 866, em 0%, 33% e 100%. Contraste medido no amanhecer e no dia: tudo com 4,6:1 ou mais, menos o rótulo da hora atual na Agenda de hoje, cruzado pela linha do agora. Tipos sem erro e os 68 testes de `tests/novo` passando. **Falta:** iPhone de verdade e a suíte completa.
