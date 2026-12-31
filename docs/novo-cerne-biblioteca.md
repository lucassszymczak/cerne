# Novo Cerne · Etapa 4: Biblioteca (30/12/2026)

Leia o `CLAUDE.md` antes. Fale com o Lucas em português, curto e sem jargão. Trabalhe na branch `novo-cerne`. Não publique na `mvp` sem o OK dele.

**O que é:** a tela Biblioteca do Novo Cerne. Mostra o livro em leitura, uma estante de nogueira com os livros dele, pilhas na mesa quando a estante enche e o que ele mesmo escreveu, para folhear.

**Não muda:** o Antigo Cerne, as regras do jogo, o XP e o ouro.

**Onde este arquivo e o `CLAUDE.md` divergirem sobre a Biblioteca, vale este** (decisões do Lucas de 30/12): ela sai da Janela 2, tem estante desenhada, imagens realistas e um campo para o número de páginas. O `CLAUDE.md` é atualizado no fim, com o OK dele.

**Comportamento de referência:** `design/novo-cerne/biblioteca/index.html` (modelo do estúdio, testado a 390, 1180 e 1440 px). Em dúvida, vale o que ele faz. Não copie "Simular mais 6 livros lidos", os livros de exemplo nem os sons provisórios.

## Arquivos prontos (não gere nem trate imagem)

Em `public/biblioteca/`:

- `fileira.webp`, `topo.webp`, `mesa.webp`: prateleira, tampo de cima e mesa.
- `lom-<modelo>.webp` e `capa-<modelo>.webp`: 12 modelos de livro (vinho, marinho, conhaque, musgo, areia, preto, terracota, petroleo, grafite, ocre, ameixa, marmore).
- `capa-meu`, `aberto-meu`, `capa-temporada`, `aberto-temporada`, `pag-e`, `pag-d`: o livro do Lucas, o volume da temporada e as folhas. `lom-meu` e `lom-temporada` ficam guardadas para depois.

São cerca de 730 KB. Ponha `biblioteca/**` no `globIgnores` e guarde ao usar (CacheFirst, cache próprio). Sem as imagens, o livro aparece na cor lisa do modelo, com o título.

---

# Parte 4a · Dados, inserir livro e estante

## 1. Migração

SQL testado pelo estúdio num banco local, por cima das migrações que já existem. **Ao colar o prompt desta etapa, o Lucas aprova este SQL.** Se precisar mudar algo, mostre antes.

```sql
-- Biblioteca: os livros do Lucas, a meta de leitura do ano e as páginas escritas que vão para o livro dele.
-- Tudo aditivo: nada que existe muda de significado, e as regras do jogo não mudam.
create table public.livros (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  autor text not null default '' check (char_length(autor) <= 200),
  paginas integer check (paginas between 1 and 20000), -- vazio: o Lucas ainda não informou
  pagina_atual integer not null default 0 check (pagina_atual between 0 and 20000),
  status text not null default 'quero' check (status in ('quero', 'lendo', 'lido')),
  modelo text not null check (modelo in ('vinho', 'marinho', 'conhaque', 'musgo', 'areia', 'preto',
    'terracota', 'petroleo', 'grafite', 'ocre', 'ameixa', 'marmore')), -- lombada e capa, escolhidas quando o livro entra
  comecado_em date,
  terminado_em date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((status = 'lido') = (terminado_em is not null))
);

create table public.metas_leitura (
  id uuid primary key, -- idDe(userId, "meta-leitura", ano)
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ano smallint not null check (ano between 2026 and 2100),
  livros smallint not null check (livros between 1 and 365),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, ano)
);

alter table public.paginas add column no_livro boolean not null default false;
alter table public.preferencias add column livro_titulo text check (char_length(livro_titulo) <= 80);

-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
do $$
declare t text;
begin
  foreach t in array array['livros', 'metas_leitura'] loop
    execute format('create trigger %I before update on public.%I
      for each row execute function public.vence_mais_recente()', t || '_lww', t);
    execute format('alter table public.%I add column sincronizado_em timestamptz not null default now()', t);
    execute format('create trigger %I before insert or update on public.%I
      for each row execute function public.marcar_recebido()', t || '_recebido', t);
    execute format('create index %I on public.%I (user_id, sincronizado_em)', t || '_sync', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy so_o_dono on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;
```

No app: `livros` e `metas_leitura` entram em `TABELAS`, na versão nova do banco do aparelho, no Realtime e no backup.

## 2. Pôr um livro na estante

Um campo só, "Digite o título, o autor ou os dois", e depois um formulário curto.

1. A partir de 3 letras, com 600 ms de espera, busca na Open Library e mostra até 4 opções: título, autor e número de páginas, se houver.
2. A última linha é sempre **Pôr "o que ele digitou"**, com os próprios dados. O que vem depois da vírgula vira o autor.
3. Tocar numa opção abre o formulário já preenchido, com tudo editável:

| Campo | Regra |
|---|---|
| Título | obrigatório, até 200 letras |
| Autor | opcional |
| **Número de páginas** | só algarismos, de 1 a 20.000, teclado numérico. **Opcional** |

- O cursor já começa em "Número de páginas".
- Veio do catálogo, o texto de apoio é: "Confira no seu exemplar: muda de uma edição para outra."
- Sem número: "Está no fim do livro. Pode deixar em branco e pôr depois."
- Botões: "Voltar" e "Pôr na estante" (principal).
4. O livro cai em "Quero ler" (0,8 s), a tela rola até a estante e aparece o aviso `Moby Dick entrou em "Quero ler".`
5. Mesmo título e autor, sem contar acento e maiúscula: "Esse já está na sua biblioteca."

**Busca:** `https://openlibrary.org/search.json` com `q`, `lang=pt`, `limit=5` e `fields=key,title,author_name,number_of_pages_median`. É gratuita e sem chave.

- **Teste primeiro, do navegador:** se a chamada direta é aceita (CORS) e se o campo de páginas vem preenchido. A documentação não garante nenhum dos dois. Se a chamada for recusada, pare e mostre ao Lucas; não crie função no servidor por conta própria.
- No máximo 1 consulta por segundo. Cancele a anterior quando ele continuar digitando.
- Só o que ele digitou no campo sai do app. Nunca páginas do diário.
- Sem internet, sem resposta em 4 s ou com erro, fica só a linha "Pôr …". Nada de mensagem de erro.

## 3. O modelo de cada livro

Escolhido uma vez, quando o livro entra, e gravado em `livros.modelo`. Regra em função pura, com teste (`src/jogo/livros.ts`):

- entre os modelos em que o título cabe na lombada, o menos usado, evitando os 3 últimos; empate, pelo hash do título;
- título longo só vai para lombada lisa (marinho, musgo, areia, petroleo, grafite, ameixa) e quebra em duas linhas.

A **espessura** segue o número de páginas (`medida()` no modelo). Sem número, conta como 240; quando ele informar, o livro engrossa ou afina.

## 4. Estante e mesa

- "Quero ler": 1 prateleira. "Lidos": até 2, com os mais recentes primeiro. O nome e a contagem ficam na borda de madeira.
- O que passar vai para pilhas na mesa, em ângulo, com até 6 livros cada: 2 no celular, até 5 no computador. O resto vira "e mais N guardados". O giro sai do hash do título: a pilha não muda sozinha.
- Sem livros em excesso, a mesa não aparece. Estante vazia: "Sua estante está esperando o primeiro livro."
- **Tocar num livro** abre a ficha: capa grande, título, autor e páginas. Botões:
  - em "Quero ler": "Começar a ler" (principal), "Editar" e "Guardar";
  - em "Lidos": a data em que terminou, "Editar" e "Guardar".
- **"Editar"** traz título, autor, **número de páginas**, página atual e "Tirar da biblioteca", com confirmação.
- Cada livro é um botão com nome para o leitor de tela: "Dom Casmurro, Machado de Assis, 256 páginas".

## 5. Lendo agora e o alto da tela

- Alto: o número de livros lidos no ano em 72, "livros lidos em 2027" em 28 e "Meta do ano: 24. Faltam 17" em 13. Tocar na meta deixa mudar. Sem meta: "Definir uma meta".
- Cartão "Lendo agora": capa, página atual em 28, "de 592 páginas" em 13, barra e "Faltam 380."
- **Sem número de páginas:** mostra "212 páginas lidas", sem barra, e "Ponha o número de páginas para ver quanto falta.", que abre o Editar.
- Botões: "+5 páginas", "Estou na página…" e "Terminei" (principal). Na parte 4a eles mexem só no livro; a ligação com o hábito vem na 4b.
- Um livro em leitura por vez. Começar outro devolve o atual para "Quero ler" e guarda a página.
- "Terminei" grava a data de hoje e o livro vai para "Lidos". Com o modo jogo ligado, registra a conquista "Terminou <título>", com o aviso e sem confete. **Sem XP e sem ouro.**

## 6. Onde fica

- Rota `/biblioteca`, carregada só quando abre, em `src/novo/biblioteca/`. Só no Novo Cerne.
- Na folha "…", logo depois de "Escrever": "Biblioteca", com o livro atual embaixo.
- Visual do Novo Cerne (vidro, Outfit, grade de 8). Os livros são objetos: títulos em EB Garamond 500 e 600 (`@fontsource/eb-garamond`), fora dos testes de escala e de grade.

**Pare aqui e mande os prints** (celular e computador, com 3, 12 e 40 livros), o formulário preenchido e vazio, e o resultado do teste da Open Library.

---

# Parte 4b · Leitura ligada ao livro e "Escritos por mim"

## 7. O hábito Leitura avança o livro

- Somar páginas em Hoje ou na Biblioteca é **a mesma ação**: soma na rotina de Leitura (unidade `paginas`) e na `pagina_atual` do livro em leitura. Nunca conte duas vezes.
- O livro anda pela diferença: marcar a versão completa (20) quando já havia 5 soma 15. Desfazer tira do livro o mesmo tanto.
- O livro para na última página. Chegou nela: "Última página. Terminou?", sem marcar sozinho.
- **"Estou na página…"** conta a diferença como leitura de hoje: estava na 120, digitou 150, entram 30 páginas no hábito, com o aviso "+30 páginas em Leitura". Se a página for menor que a atual, só corrige o livro.
- **"Editar"** só corrige o livro. Não mexe no hábito nem no XP.
- Sem livro em leitura, o hábito funciona como hoje. Sem rotina de Leitura ativa, só o livro anda.
- O cartão Leitura do Hoje mostra o título do livro em 13, em uma linha. O Hoje continua cabendo numa tela a partir de 1180 × 730.

## 8. Escritos por mim

Dois livros: **"O livro que estou escrevendo"** (verde) e **"Temporada 1"** (castanho).

- **Abrir:** a capa fechada aparece e gira em 1 s, mostrando a folha. Virar a página: 0,62 s. Celular, uma página; computador, duas. Passa por botão, toque, arraste e setas do teclado. "Fechar" e Esc saem. Com "Reduzir animações", troca direto.
- **O livro dele:** folhas com as páginas do diário, por data, em Special Elite. O botão "Pôr no livro" / "Vai para o livro ✓" grava `paginas.no_livro`. Página comprida continua na folha seguinte; nunca corte texto. O nome do livro se edita e fica em `preferencias.livro_titulo`.
- **Volume da temporada:** montado sozinho com o que já existe, sem IA e sem gravar nada: números da temporada (rodadas vencidas, páginas escritas, palavras, livros lidos, árvores adultas); "O que funcionou" e "O que travou", das respostas de fim de rodada e da Revisão do mês; e a primeira frase de cada página. Durante a temporada: "Em construção". Com o modo jogo desligado, saem rodadas e árvores.
- O texto do diário nunca sai do app nem vai para log.

**Pare e mande os prints:** o livro fechado, abrindo e aberto, no celular e no computador, e o Hoje com o cartão Leitura.

---

## Critérios de aceite

- Pôr um livro com número de páginas, sem número e com o número corrigido depois; a espessura acompanha.
- O livro aparece no outro aparelho em segundos e entra também sem internet.
- 20 páginas marcadas no Hoje aparecem no livro uma vez só; desfazer devolve.
- XP, ouro e dia vencido iguais antes e depois desta etapa, com os mesmos registros.
- Nenhum título cortado, com 1 a 100 livros. Sem rolagem para o lado.
- Contraste de 4,5:1 nos títulos das lombadas e das capas.
- Testes novos passando, e os que já existem também. O Antigo sem mudança.

Sem som nesta etapa: os sons vêm na Etapa 5. Deixe um lugar só para ligá-los (pôr, tirar, virar a página, fechar).

No fim, com o OK do Lucas, atualize o `CLAUDE.md`: a Biblioteca sai da Janela 2 e entra no Novo Cerne, com estante; as tabelas; a Open Library como única consulta externa; e os termos Biblioteca, Quero ler, Lendo agora, Lidos, Pôr na estante e Escritos por mim.
