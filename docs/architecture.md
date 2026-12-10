---
titulo: Arquitetura
descricao: Arranque e SSR, routing e guards, sessão JWT, camadas core/features/modules/shared, i18n e ambientes.
cobre: [src/main.ts, src/main.server.ts, src/server.ts, src/app/app.*.ts, src/app/app.component.html, src/app/core/**, src/app/features/**, src/environments/**, angular.json]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

# Arquitetura

<!-- project-docs:inicio -->
## Stack e arranque

- Angular 19 com componentes standalone e SSR (`@angular/ssr`; `angular.json` → `server: src/main.server.ts`, `ssr.entry: src/server.ts`, servidor Express).
- `src/app/app.config.ts` regista: router (`app.routes.ts`), hidratação do cliente com event replay, `HttpClient` com `withFetch()` e o interceptor `jwtInterceptor`, e `TranslateModule` (ngx-translate) a carregar `./assets/i18n/<lang>.json` (`pt.json`, `en.json`).
- UI: Angular Material/CDK, FullCalendar (`@fullcalendar/*`), Font Awesome, `date-fns`.

## Layout

`app.component.html` mostra `app-sidebar` e `app-top-bar` e embrulha o `<router-outlet>` quando a rota ativa (ou um antepassado) tem `data.layout === 'authenticated'` (`app.component.ts`); caso contrário é uma página pública. `app-notification` é sempre renderizado.

## Routing

Rotas de topo em `src/app/app.routes.ts`, todas lazy (`loadComponent`/`loadChildren`):

| Prefixo | Guards | Layout | Documento |
|---|---|---|---|
| `/home` (e `/`, `**`) | — | público | [pages/home.md](pages/home.md) |
| `/auth/*` (e `/login`) | — | público | [pages/auth.md](pages/auth.md) |
| `/user` | `AuthGuard` | autenticado | [pages/user.md](pages/user.md) |
| `/admin/*` | `AuthGuard`, `RoleAdminGuard` | autenticado | [pages/admin.md](pages/admin.md) |
| `/employee/*` | `AuthGuard`, `RoleEmployeeGuard` | autenticado | [pages/employee.md](pages/employee.md) |
| `/client/*` | `AuthGuard`, `RoleClientGuard` | autenticado | [pages/client.md](pages/client.md) |

- `AuthGuard` (`core/guards/auth.guard.ts`): exige token válido (`AuthService.isLoggedIn()`); senão redireciona para `/auth/login?returnUrl=<url>`.
- Guards de papel (`core/guards/role-*.guard.ts`): obtêm o perfil (`AuthService.getProfile()`); se o papel não corresponder, redirecionam para `AuthService.landingPage(role)`; em erro, para `/auth/login`.
- Papéis (`features/users/models/user.model.ts`, `UserRole`): `Admin = '97'`, `Employee = '98'`, `Client = '99'`. Página inicial por papel: admin → `/admin/dashboard`, employee → `/employee/dashboard`, outros → `/client/appointments`.

## Sessão e autenticação

- `modules/auth/auth.service.ts` (`AuthService`, singleton):
  - `login()` chama a API e guarda o JWT em `localStorage['token']` (só no browser; no servidor SSR não há token).
  - `isLoggedIn()` descodifica o token (`jwt-decode`) e valida `exp`.
  - `getProfile()` partilha um único pedido `GET /auth/me` entre guards e vistas (`shareReplay`); `profile$` expõe o perfil; `sessionChanges$` emite em login/logout.
- `core/interceptors/jwt.interceptor.ts`: só para pedidos cuja URL começa por `environment.api.url`, acrescenta `Authorization: Bearer <token>` se a sessão for válida; num 401 com esse token faz logout e redireciona para `/auth/login?returnUrl=...` (exceto se já estiver em `/auth/`).

## Camadas

| Pasta | Papel | Exemplos |
|---|---|---|
| `features/<domínio>/data-access` | Únicos serviços com `HttpClient`; um método por chamada à API | `animals-api`, `reservations-api`, `auth-api`, `users-api` |
| `features/<domínio>/models` | Tipos de pedido/resposta | `animal.model.ts`, `reservation.model.ts`, `user.model.ts`, `auth.model.ts` |
| `features/reservations/application` | Regras puras de agenda | `clinic-time.ts` |
| `core/services` | Serviços de estado/fachada sobre data-access, usados pelos componentes | `AnimalService`, `ReservationService` (cache de pedidos em curso, `changes$`, limpa em `sessionChanges$`), `UserService`, `NotificationService`, `ErrorService` |
| `core/guards`, `core/interceptors`, `core/validators` | Proteção de rotas, JWT, validadores de formulário (`nif-validator`, `password-match`) | — |
| `modules/<área>` | Páginas por papel, com diálogos em `dialog/` | ver [pages/index.md](pages/index.md) |
| `modules/<área>/application` | Facades e presenters da área | `AdminReservationsFacade`, `CalendarPresenter`, `ClientAppointmentsFacade`, `AppointmentPresenter` |
| `shared/` | Componentes de layout e utilitários | ver [components/shared.md](components/shared.md) |

As chamadas HTTP e a correspondência com o contrato do backend estão em [integrations/vetcare-api.md](integrations/vetcare-api.md).

## Ambientes

- `src/environments/environment.ts`: `api.url = 'http://localhost:3000/api'`, `api.local = '/assets/temp_data/'`, `domain = 'https://vetcare.pt'`, campos `auth` vazios.
- `src/environments/environment.prod.ts` está vazio e o `angular.json` não define `fileReplacements`: o build de produção usa `environment.ts`. A URL da API em produção é `[não verificado]`.

## Testes

Karma + Jasmine (`npm test`). Specs existentes: `modules/admin/application/admin-reservations.facade.spec.ts`, `modules/client/application/appointment-presenter.spec.ts`, `shared/time-picker/time-picker.component.spec.ts`.
<!-- project-docs:fim -->
