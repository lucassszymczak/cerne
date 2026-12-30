# Novo Cerne · luz clara e fundos do computador (29/12/2026)

> Em 30/12 a luz passou a seguir o relógio (`luzDoRelogio`), e não mais a % do anel; o cabeçalho perdeu a sombra. Valem as regras do CLAUDE.md (seção Novo Cerne). O resto deste texto fica como registro.

O Lucas achou os fundos do computador aproximados demais e o conjunto sombrio. Este ajuste traz as imagens largas e tira o véu escuro. Referência: `design/novo-cerne/11-cinco-temas-claros.jpg`.

## O que fazer
1. Trazer a branch `estudio/novo-cerne` para a `novo-cerne`.
2. Aplicar `docs/novo-cerne-luz.patch`. Ele vale **depois** do `docs/novo-cerne-arte.patch`, sobre o commit `cb04d52`. Se o seu código já mudou, reproduza à mão, na ordem da lista abaixo.
3. Rodar a suíte completa e apagar os dois `.patch`.
4. Mostrar ao Lucas os prints dos cinco temas em 0%, meio do dia e 100%, no celular e no computador, mais a Agenda (semana e mês) e uma tela antiga (Missões). Levar para a `mvp` só depois do OK dele.

Não muda regra do jogo, banco nem o Antigo Cerne.

## As mudanças
**Imagens largas (1344 × 756)**
- `public/fundos/{bruma,cidade,janela,cachoeira}/<luz>-larga.webp` e `public/floresta/verao/cena-<luz>-larga.webp`.
- `Paisagem` passa a procurar a larga dos campos: da estação, depois do verão, depois a vertical.

**Luz**
- Saem o véu de `.n-ceu`, a camada `n-reforco`, a `n-novo-fundo` e o campo `reforco` do `cena.json`.
- `luzesDaPaisagem`: amanhecer `0,25 + (p / 35) × 0,75`; dia `(p − 45) / 50`.
- Vidro com `brightness(.57)`, textos de apoio mais claros e o anel dentro de um cartão (`n-v n-anelbox`).
- A sombra do cabeçalho é o `::before` do `.n-topo` e acompanha a altura dele. **O `.n-topo` não pode ter `z-index`:** a barra do celular mora dentro dele e iria para trás dos cartões.
- Agenda nova: sombra própria atrás do título e dos botões, e o dia de hoje em pílula.
- Telas antigas dentro da casca nova: a paisagem fica desfocada e mais escura, porque elas têm texto solto. **Na Etapa 3, as telas novas de Vida e 2027 levam a classe `n-clara`** para ficar com a paisagem aberta, e todo texto delas fica dentro de cartão de vidro.

**Defeitos corrigidos**
- Ao abrir, o app mostrava e baixava os campos antes do fundo do tema, e a troca podia piscar preto. Agora espera saber qual é o fundo, o primeiro entra direto e, na troca, o anterior só sai quando o novo carregou.
- Agenda de hoje: o compromisso curto cortava o nome. O bloco continua do tamanho da duração, e o nome sai ao lado, até o próximo compromisso.
- Foco aparecia com o visto em 0 de 90 minutos.
- A aba Agenda não ficava acesa dentro de Dia, Semana e Mês.

## Média de sono (OK do Lucas em 29/12; ainda sem código, é com você)
- Em `src/jogo/cartoes.ts`, `contraAMeta` e `tendencia` contam como zero as noites sem registro, e a frase vira "Média de 0 min por noite". Use só as noites registradas, como `resumoParaClaude` já faz.
- Com menos de 7 noites registradas no período, mostre `FRASE_POUCOS_DADOS`.
- Vale só para o Sono e só para a frase: não muda o anel, o XP nem o dia vencido. Acrescente os testes.

## Já conferido pelo estúdio
Numa cópia da `novo-cerne`, com dados inventados e sem login, em 390 × 844 e 1440 × 866:
- leitura do Hoje medida nos cinco temas e nas três luzes: 1.495 textos, todos com 4,5:1 ou mais (3:1 nos títulos grandes); agenda e telas antigas também medidas;
- 60 aberturas seguidas sem fundo preto (antes, 5 em 36);
- 554 testes passando, tipos sem erro e o app montando.

**Falta:** iPhone de verdade, principalmente a fluidez do desfoque ao rolar.
