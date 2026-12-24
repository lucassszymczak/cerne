# Janela 1 · Etapa 0 técnica

Conferido em 24/12/2026, antes de escrever o código. Cada item traz a fonte. Quando a página oficial não abriu nesta sessão (a rede do ambiente bloqueia o site), isso está escrito, junto com o que foi conferido no lugar.

## 0. Estado de partida

- **Acertos da Etapa 8:** os 4 já estão publicados (commit 2e75bc9): a Courier Prime 400 no app inteiro, o nome do Sono travado com cadeado e a frase, "Seu dia" sem quebrar linha e os itens 2 e 3 do Top 3 riscados quando concluídos.
- **Datas da T1, lidas no banco (`temporadas`, número 1):** início em 10/01/2027 (certo) e **fim em 01/05/2027**, com semanas leves 5 e 11. O fim deveria ser 03/04/2027. O Lucas foi avisado para mudar em Ajustes › Temporada e prêmios. O Code não mudou.
- **Extensões no projeto `cerne`:**
  - `supabase_vault` 0.3.2 já está instalado;
  - `pg_cron` 1.6.4 e `pg_net` 0.20.4 estão disponíveis, mas ainda não instalados. Entram na migração da J1a.

## 1. Web Push no iPhone

**Fontes:**
- WebKit, "Web Push for Web Apps on iOS and iPadOS" (https://webkit.org/blog/13878/). A página não abriu nesta sessão; usei a busca e textos que a citam.
- Apple Developer, "Sending web push notifications in web apps and browsers".

**O que vale:**
- Funciona a partir do iOS e iPadOS 16.4, **só com o app adicionado à Tela de Início**. No Safari comum, o site não pode pedir permissão.
- O pedido de permissão precisa vir de um toque do usuário (o WebKit diz "in response to direct user interaction"). Pedido ao abrir a página ou depois de um tempo não mostra a janela.
- Usa o padrão da web: Push API, Notifications API e service worker, com chaves VAPID. Não precisa de conta de desenvolvedor da Apple. Os envios vão para `*.push.apple.com`.
- Cada app instalado tem a própria permissão em Ajustes › Notificações.

**Como o Cerne segue isso:** o pedido só sai no toque em "Permitir avisos" ou no primeiro "Avisar no celular". Sem o app instalado, a tela mostra o passo do Safari. Para saber se está instalado, o app usa `display-mode: standalone` (e `navigator.standalone` no iPhone).

**Service worker:** o app já usa o `vite-plugin-pwa` no modo que gera o service worker sozinho. A opção `workbox.importScripts` junta um arquivo pequeno (`sw-avisos.js`) com os eventos `push` e `notificationclick`. O cache atual não muda. É o caminho mais simples: não precisa trocar para `injectManifest`.

## 2. Biblioteca de Web Push nas Edge Functions

**Fonte:** https://jsr.io/@negrel/webpush (versão 0.5.0, licença MIT, grátis).
- "Web Push library for Deno and other web compatible runtime". Segue a RFC 8291 (cifra do aviso) e a RFC 8292 (VAPID).
- Usa só a criptografia padrão da web (SubtleCrypto) e pacotes `@std/` do Deno. Nada de módulos do Node.
- As Edge Functions do Supabase importam pacotes do JSR (`jsr:`), conforme o guia "Managing dependencies" (https://supabase.com/docs/guides/functions/dependencies).
- O próprio autor avisa: "This library hasn't been reviewed by crypto experts". Por isso, conferi por fora.

**Prova feita aqui** (script no rascunho da sessão, fora do repositório):
1. a biblioteca cifrou um aviso para um "aparelho" de teste, com chaves P-256 e segredo de 16 bytes;
2. o pedido saiu com `Content-Encoding: aes128gcm`, `TTL` e `Authorization: vapid t=…`. O token é ES256, o `aud` é `https://web.push.apple.com` e o `sub` é `https://lucassszymczak.github.io/cerne/`;
3. o `http_ece`, implementação de referência usada pelo `web-push` do Node, **decifrou o aviso igual ao original**.

**Alternativa descartada:** o `web-push` do npm depende de módulos do Node, e não há garantia de que rode no Deno das funções.

## 3. `pg_cron`, `pg_net` e Vault

**Fontes:**
- "Scheduling Edge Functions" (https://supabase.com/docs/guides/functions/schedule-functions);
- "Cron quickstart" (https://supabase.com/docs/guides/cron/quickstart).

As duas foram lidas pela busca oficial de documentação do Supabase.

**O que vale:**
- O Supabase hospedado oferece `pg_cron` e, com o `pg_net`, a chamada de Edge Functions num horário fixo. O exemplo oficial chama a função **a cada minuto** (`'* * * * *'`).
- No projeto `cerne` (plano gratuito), as duas extensões estão disponíveis, como mostra a seção 0.
- O guia recomenda guardar no Vault o que o agendamento envia. O agendamento lê o valor na hora, com `select decrypted_secret from vault.decrypted_secrets where name = '…'`.
- **Cuidado do guia:** "Any role that can log in to your database can read the secret key while the request waits". O `pg_net` guarda o pedido numa fila até enviá-lo. No `cerne`, só os papéis do próprio Supabase entram no banco, e o segredo serve apenas para chamar a função `avisos`.

## 4. Papel próprio do Postgres pelo pooler (J1d)

**Fontes:**
- "Connect to your database" (https://supabase.com/docs/guides/database/connecting-to-postgres);
- "Postgres Roles" (https://supabase.com/docs/guides/database/postgres/roles).

**O que vale:**
- Para Edge Functions, o guia indica o **pooler compartilhado no modo transação**, na porta 6543. O endereço é `aws-[INDEX]-[REGION].pooler.supabase.com` e deve ser copiado do botão Connect, porque não dá para montar só pela região.
- "If you connect as a custom role through the shared pooler, the username is `[ROLE].[PROJECT-REF]`". Para o Apex, fica `cerne_leitor.cjoiupjujkamztmeiocn`.
- No plano gratuito, a conexão direta é só IPv6. O pooler é IPv4 e funciona em todos os planos.
- Na função: um cliente só, com 1 conexão, sem comandos preparados (`prepare: false`), com `ssl: 'require'`.
- O modo transação perde o `SET` entre transações. Por isso o `cerne.sync_id` fica gravado no próprio papel (`ALTER ROLE … SET`), como o `docs/janela1.md` já pede, e não numa sessão.

## 5. iCalendar e o Calendário do iPhone

**Formato (RFC 5545, https://www.rfc-editor.org/rfc/rfc5545):**
- linhas terminadas em CRLF;
- linhas com mais de 75 bytes são dobradas: CRLF seguido de um espaço, sem cortar um caractere acentuado no meio;
- no texto, `\` vira `\\`, `;` vira `\;`, `,` vira `\,` e a quebra de linha vira `\n`;
- `DTSTART` e `DTEND` em UTC, com `Z`; `DTSTAMP` e `UID` são obrigatórios em cada `VEVENT`.

**Atualização:**
- `REFRESH-INTERVAL;VALUE=DURATION:PT1H` é da RFC 7986;
- `X-PUBLISHED-TTL:PT1H` é a forma que o Calendário da Apple e o Outlook leem;
- vão os dois, como o documento pede. O iPhone também tem uma frequência própria de busca em Ajustes, e ela pode ser maior que 1 hora.

**Assinatura no iOS 26** ("Add calendar subscriptions in iCloud", https://support.apple.com/102301). A página não abriu nesta sessão; os passos vêm da busca:
- Calendário › **Calendários** › **Add Calendar** › **Add Subscription Calendar** › colar o endereço › **Find** (em algumas versões da página, **Subscribe**) › nome e cor;
- os nomes em português do iOS 26 ainda não foram conferidos. Vou pedir ao Lucas para ler no iPhone antes de escrever o passo a passo da J1e;
- a Apple avisa que uma assinatura feita no iPhone não vai para os outros aparelhos pelo iCloud.

**A conferir no iPhone (J1e):** se o link `webcal://` abre o Calendário a partir do app instalado. Se não abrir, ficam o "Copiar link" e o passo a passo, como a tela `06` já prevê.

## 6. O que não funciona como o `docs/janela1.md` supõe

**Os segredos não têm por onde entrar sem aparecer no texto.**

Este ambiente não tem a CLI do Supabase nem um token de acesso. A única forma de gravar segredo ou rodar SQL é pela ferramenta do Supabase, e ela mostra o texto enviado. Assim, `supabase secrets set` a partir de uma variável do terminal não existe aqui. Isso afeta `VAPID_PRIVATE`, `CRON_SECRET` e `APEX_DB_URL`.

**Alternativa proposta: os segredos nascem no próprio servidor e nunca passam por aqui.**
- `CRON_SECRET`: a migração cria o valor no próprio banco, direto no Vault, com `gen_random_bytes(32)`. A função `avisos` confere o cabeçalho por uma função do banco que só o servidor pode chamar. O valor não aparece em lugar nenhum.
- `VAPID_PRIVATE`: na primeira chamada, a função `avisos` gera o par de chaves e guarda a privada no Vault. A pública, que é pública por natureza, vai para o app.
- `APEX_DB_URL` (J1d): a função do Cerne gera a senha, guarda a URL no Vault e devolve só a "impressão" da senha (verificador SCRAM-SHA-256). Essa impressão entra no `CREATE ROLE` do `apexrun` no lugar da senha. Ela não é a senha e não serve para entrar.
- `APEX_CERNE_USER_ID` não é segredo de verdade, e pode ir pela ferramenta.

O resultado é o mesmo: nenhuma chave no repositório, no front, no chat ou em log. Muda só o lugar: os segredos ficam no Vault do `cerne`, e não nos segredos das funções. **Aprovado pelo Lucas em 24/12.**
