---
titulo: Arquitetura
descricao: Stack, arranque e SSR por rota, routing e guards, sessão (access em memória, refresh em cookie), camadas core/features/ui, i18n, ambientes e testes.
cobre: [src/main.ts, src/main.server.ts, src/server.ts, src/index.html, src/app/app.ts, src/app/app.config.ts, src/app/app.config.server.ts, src/app/app.routes.ts, src/app/app.routes.server.ts, src/app/core/**, src/environments/**, angular.json, proxy.conf.json, tsconfig*.json, package.json]
visibilidade: interna
estado: verificado
verificado_em: 3913460
---

# Arquitetura

<!-- project-docs:inicio -->
## Stack e arranque

- Angular 22 com componentes standalone, sem zone.js, signals e SSR (`@angular/ssr`, servidor Express 5 em `src/server.ts`). Builder `@angular/build:application` (`angular.json`).
- Precisa de Node `^22.22.3` ou `^24.15.0` (requisito do Angular 22).
- `src/app/app.config.ts` regista: `provideRouter` (com `withComponentInputBinding` e reposição do scroll no topo), hidratação do cliente com event replay, `HttpClient` com `withFetch()` e o `authInterceptor`, `provideSpartanHlm()` e um `provideAppInitializer` que inicia a verificação da sessão sem bloquear a primeira pintura.
- UI: Tailwind 4, Spartan UI (helm em `src/app/ui`), Angular CDK e ícones Lucide (`@ng-icons/lucide`). Ver [components/ui.md](components/ui.md).

## SSR por rota

`src/app/app.routes.server.ts`:

| Rota | Modo | Porquê |
|---|---|---|
| `auth/login`, `auth/register`, `auth/forgot-password` | `Prerender` | Páginas públicas sem dados do utilizador |
| `auth/reset-password` | `Client` | Lê um token de uso único da URL |
| `**` | `Client` | O servidor nunca tem o access token, por isso não consegue renderizar páginas com dados do utilizador |

No servidor, `SessionStore.whenResolved()` resolve logo e o estado fica `unknown`. A política de password só é pedida no browser.

## Routing

Rotas em `src/app/app.routes.ts`, todas lazy. Os guards são `canMatch`: o código de uma área nem chega a ser carregado por quem não a pode usar.

| Rota | Guards | Destino |
|---|---|---|
| `/` | `landingGuard` | Página inicial do papel, ou `/auth/login` |
| `/auth/login`, `/auth/register` | `guestGuard` | Ver [pages/auth.md](pages/auth.md) |
| `/auth/forgot-password`, `/auth/reset-password` | — | Ver [pages/auth.md](pages/auth.md) |
| `/tutor` | `authGuard`, `roleGuard('CLIENT')` | Portal do Tutor. Ver [pages/tutor.md](pages/tutor.md) |
| `/clinica` | `authGuard`, `roleGuard('EMPLOYEE')` | Área da Clínica. Ver [pages/clinic.md](pages/clinic.md) |
| `/gestao` | `authGuard`, `roleGuard('ADMIN')` | Backoffice. Ver [pages/manage.md](pages/manage.md) |
| `/conta` | `authGuard` | Conta: alterar password, sair em todos os dispositivos |
| `/sem-acesso` | `noAccessGuard` | Conta autenticada sem papel |
| `/login`, `**` | — | Redireciona para `auth/login` e `''` |

Guards (`core/auth/auth.guards.ts`):
- Todos esperam por `SessionStore.whenResolved()`, por isso um reload numa página protegida não passa pelo login.
- `authGuard` manda quem não tem sessão para `/auth/login?returnUrl=<url tentada>`.
- `roleGuard(...roles)` deixa passar quem tem um dos papéis. Os outros vão para a sua página inicial.
- `guestGuard` manda quem tem sessão para o `returnUrl`, se for seguro, ou para a sua página inicial.

Regras de encaminhamento (`core/auth/auth-routing.ts`):
- `landingFor(user)` usa a prioridade ADMIN → `/gestao`, EMPLOYEE → `/clinica`, CLIENT → `/tutor`. Sem papéis vai para `/sem-acesso`.
- `safeReturnUrl()` só aceita caminhos internos. Rejeita URLs absolutas, `//`, `\`, caracteres de controlo (também depois de descodificar), valores com mais de 2048 caracteres e `/auth/*`.
- `isProtectedUrl()` diz se a página precisa de sessão.

## Sessão e autenticação

Contrato: secção "Authentication and sessions" de `../api-vetcare-angular/docs/public/index.md`. As chamadas estão em [integrations/vetcare-api.md](integrations/vetcare-api.md).

- **Tokens.**
  - O access token (JWT, 15 min) fica **só em memória**, em `SessionStore`. Nunca vai para `localStorage`, `sessionStorage` nem cookies.
  - O refresh token é o cookie httpOnly `vc_rt` (`Path=/api/vetcare/auth`, `SameSite=Strict`), que a app nunca lê.
- **Arranque.** No browser, `whenResolved()` chama `POST /auth/refresh` uma só vez, partilhada por todos os que esperam.
  - 200 → `authenticated`.
  - 401/403 → `anonymous`.
  - Rede em baixo ou 5xx → `anonymous` com `restoreFailed = true`. O cookie não é tocado. O login mostra "Tentar de novo" e o evento `online` volta a tentar.
- **Refresh** (`SessionStore.refresh`):
  - Um único pedido em curso por separador, e em série entre separadores com o Web Lock `vetcare-auth-refresh`, quando o browser o tem. O cookie rotativo nunca é usado duas vezes ao mesmo tempo.
  - Refresh proativo 60 s antes de expirar, ao voltar ao separador e ao voltar a ter rede. Sem rede, tenta de novo a cada 30 s.
  - Um token a menos de 15 s de expirar é renovado antes de ser enviado.
  - `expiresAt` é calculado com o relógio do browser a partir de `expiresIn`, por isso não depende do acerto do relógio.
  - Uma resposta com um formato inválido é rejeitada.
- **Interceptor** (`core/auth/auth.interceptor.ts`):
  - Só atua em pedidos à API. `isApiRequest` compara a origem e o prefixo do caminho, por isso URLs de terceiros nunca recebem credenciais.
  - Junta `withCredentials` e `X-Requested-With: XMLHttpRequest` (o cabeçalho CSRF que o backend exige em refresh e logout).
  - O tipo de pedido vem de `HttpContext` (`core/auth/auth-context.ts`): `bearer` (por omissão), `bearer-no-retry`, `public` (nunca leva token) e `cookie`.
  - Num 401 com token faz um refresh e uma única nova tentativa. Reutiliza um token que outro pedido já renovou.
  - Um segundo 401, ou um 401 num pedido `bearer-no-retry` (change-password, logout-all), termina a sessão.
- **Fim de sessão.**
  - O utilizador fica `anonymous` e o estado é anunciado aos outros separadores.
  - Só se sai da página quando ela precisa de sessão, ou num logout explícito. Vai-se para `/auth/login?reason=<motivo>&returnUrl=<url>`.
  - `events$` emite `started` e `ended` para as caches de dados se limparem.
- **Logout.** Espera por um refresh em curso, para a sessão não voltar a abrir. Depois chama `POST /auth/logout`, ou `/auth/logout-all` com `everywhere`. A chamada é feita "se possível": o estado local é sempre limpo.
- **Vários separadores** (`BroadcastChannel('vetcare-auth')`):
  - Um logout termina os outros separadores.
  - Um login de **outro** utilizador faz os outros separadores renovar a sessão e voltar a `/`.
  - Os tokens nunca são enviados pelo canal.
- **Password.** `core/auth/password-policy.ts`:
  - avalia as regras de `GET /auth/password-policy`, com letras Unicode e limite em bytes UTF-8;
  - se o pedido falhar, usa os valores publicados: 12 a 72 caracteres, no máximo 72 bytes, minúscula, maiúscula e algarismo.

TODO(multi-org): resolver a organização pelo endereço, pertenças no utilizador, organização ativa no token e troca de organização. Fora de âmbito enquanto o backend não o suportar (visão de produto v0.3, decisões 2 e 5).

## Camadas

| Pasta | Papel |
|---|---|
| `core/http` | `API_BASE_URL`, `isApiRequest`, envelope (`unwrapResult`, `expectNoContent`), `ApiError`/`toApiError` com `Retry-After`, mensagens de erro genéricas, `createCooldown`, `waitText` |
| `core/auth` | `AuthApi` (um método por operação), `SessionStore`, interceptor, guards, regras de encaminhamento, política de password |
| `core/i18n` | `I18n` e dicionários tipados (ver abaixo) |
| `features/<área>` | Páginas e peças de cada área: `auth`, `account`, `tutor`, `clinic`, `manage`, `areas` |
| `shared` | O que várias áreas usam: componentes próprios (ver [components/ui.md](components/ui.md)), horas da clínica (`clinic-time.ts`, `clinic-format.ts`), `loaded.ts`, tipos da marcação e da disponibilidade (`reservation.ts`) e leitura de respostas sem schema (`read.ts`) |
| `ui` | Componentes Spartan helm (`@ui/*`). Ver [components/ui.md](components/ui.md) |

## i18n

- Sem biblioteca externa. `core/i18n/messages.pt.ts` é a fonte das chaves e `messages.en.ts` tem o tipo `Messages`. Uma chave que falte ou esteja errada não compila.
- `I18n.t(key, params)` interpola `{nome}`. Os componentes usam `protected readonly t = injectT()`.
- Idioma inicial: o escolhido antes (`localStorage['vetcare.lang']`). Se não houver, o do browser (`pt*` → PT, senão EN). No servidor é sempre PT. Ao mudar, atualiza `<html lang>` (`pt-PT` ou `en-GB`).

## Ambientes e proxy

- `src/environments/environment.ts`: `apiBaseUrl: '/api/vetcare'`, relativo de propósito.
- Em desenvolvimento, `ng serve` usa `proxy.conf.json`, que envia `/api` para `http://localhost:3000` sem mudar o `Origin`. O backend tem de ter `http://localhost:4200` em `CORS_ORIGINS`, porque valida o `Origin` no refresh e no logout.
- Em produção, um reverse proxy serve a app e a API na mesma origem, para o cookie `SameSite=Strict` funcionar. A configuração de produção não existe ainda: `[não verificado]`.
- `src/index.html` define `<meta name="referrer" content="no-referrer">`, para nenhuma URL (com tokens de uso único) seguir no `Referer`.

## Testes

Vitest com jsdom (`npm test` → `ng test`, builder `@angular/build:unit-test`). Specs:
- `core/auth/auth-routing.spec.ts`
- `core/auth/password-policy.spec.ts`
- `core/http/api.spec.ts`
- `core/auth/session.spec.ts` (`SessionStore` e interceptor com `HttpTestingController`)
- `core/auth/session.cross-tab.spec.ts` (BroadcastChannel real)
- `core/auth/auth.guards.spec.ts`
- `features/tutor/data/tutor.spec.ts` (regras de horário e leitura das respostas)
- `features/clinic/data/day.spec.ts` (regras do dia do profissional)
- `features/manage/data/manage.spec.ts` (código do serviço e leitura das respostas)

Resultado em 2026-12-15, com a Área da Clínica e o Backoffice ainda por commitar: 82 testes passam.
<!-- project-docs:fim -->
