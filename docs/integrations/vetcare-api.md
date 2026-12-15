---
titulo: Integração com a VetCare API
descricao: Base URL e proxy, operações consumidas e correspondência com o contrato OpenAPI, envelope e tratamento de erros.
cobre: [src/app/core/http/**, src/app/core/auth/auth-api.ts, src/app/core/auth/auth-context.ts, src/app/core/auth/auth.interceptor.ts, src/app/features/tutor/data/tutor-api.ts, src/app/features/clinic/data/clinic-api.ts, src/app/features/manage/data/manage-api.ts, src/environments/**, proxy.conf.json]
visibilidade: interna
estado: verificado
verificado_em: 2df3789
---

# Integração com a VetCare API

<!-- project-docs:inicio -->
Contrato consumido: `../api-vetcare-angular/docs/public/openapi.json` (ver `docs/component.yaml`). Foi validado contra o contrato local no commit `bc55374` do backend (branch `feat/auth-session-v2`, ainda não integrado), versão `0.0.1`, em 2026-12-15.

Para consultar uma operação: `node docs/tools/docs-find.mjs route <path> [método] --repo ../api-vetcare-angular`.

## Base URL

- `environment.apiBaseUrl = '/api/vetcare'` (`src/environments/environment.ts`). É o mesmo prefixo do contrato e é relativo à origem da página.
- Em desenvolvimento, o `proxy.conf.json` envia `/api` para `http://localhost:3000`. Ver [../architecture.md](../architecture.md#ambientes-e-proxy).

## Operações consumidas

### Autenticação

Todas existem no contrato com o método e o path indicados (✓). Paths relativos à base.

| `AuthApi` | Pedido | Tipo no interceptor | Contrato |
|---|---|---|---|
| `login` | `POST /auth/login` | `public` | ✓ 200 `AuthSessionDto`; 400, 401, 429 |
| `refresh` | `POST /auth/refresh` (cookie) | `cookie` | ✓ 200 `AuthSessionDto`; 401, 403, 429 |
| `logout` | `POST /auth/logout` (cookie) | `cookie` | ✓ 204; 403 |
| `logoutAll` | `POST /auth/logout-all` | `bearer-no-retry` | ✓ 204; 401, 403 |
| `me` | `GET /auth/me` | `bearer` | ✓ 200 `AuthUserDto`; 401, 403. Não é usado pelas páginas atuais |
| `passwordPolicy` | `GET /auth/password-policy` | `public` | ✓ 200 `PasswordPolicyDto` |
| `changePassword` | `POST /auth/change-password` | `bearer-no-retry` | ✓ 200 `AuthSessionDto`; 400, 401, 403, 429 |
| `forgotPassword` | `POST /auth/forgot-password` | `public` | ✓ 202; 400, 429 |
| `resetPassword` | `PUT /auth/reset-password` | `public` | ✓ 200; 400, 429 |
| `register` | `POST /users` | `public` | ✓ 201; 400, 409, 429 |

- Todas declaram também 415 `HTTP_ERROR` (corpo que não é `application/json`) e 500. A app não provoca o 415: envia JSON, ou nenhum corpo em `refresh`, `logout` e `logoutAll`.
- O 429 do login também aparece depois de demasiadas falhas no mesmo email, de qualquer IP e mesmo com a password certa (por omissão, 20 por hora). O `Retry-After` pode chegar a uma hora.
- Os modelos em `core/auth/auth.models.ts` (`AuthUser`, `AuthSession`, `PasswordPolicy`, `AuthRoleCode = 'ADMIN' | 'EMPLOYEE' | 'CLIENT'`) coincidem com os schemas `AuthUserDto`, `AuthSessionDto` e `PasswordPolicyDto` do contrato.

### Portal do Tutor

Todas com o tipo `bearer` no interceptor e existentes no contrato `bc55374` (✓). "Genérico" quer dizer que o contrato não publica o schema do `result`.

| `TutorApi` | Pedido | `result` no contrato |
|---|---|---|
| `animals` | `GET /animal?ownerId&take` | ✓ genérico `[não verificado]` |
| `animal` | `GET /animal/{id}` | ✓ genérico `[não verificado]` |
| `createAnimal` | `POST /animal` (`CreateAnimalDto`) | ✓ genérico `[não verificado]` |
| `species` | `GET /species?take` | ✓ genérico `[não verificado]` |
| `breeds` | `GET /breeds?speciesId&take` | ✓ genérico `[não verificado]` |
| `services` | `GET /services?take` | ✓ genérico `[não verificado]` |
| `clinicHours` | `GET /clinic/hours` | ✓ genérico. Observado na API local: `start`, `end`, `days`, `slotDurationMinutes`, `timeZone` |
| `availability` | `GET /availability?date&serviceId` | ✓ `AvailabilityResponseDto` |
| `reservations` | `GET /reservations?clientId&from\|to&take` | ✓ `ReservationResponseDto[]` |
| `reservation` | `GET /reservations/{id}` | ✓ `ReservationResponseDto` |
| `createReservation` | `POST /reservations` (`CreateReservationDto`) | ✓ `ReservationResponseDto` |
| `cancelReservation` | `POST /reservations/{id}/cancel` | ✓ `ReservationResponseDto` |

Ver as regras de utilização em [../pages/tutor.md](../pages/tutor.md).

### Área da Clínica

Tipo `bearer` e existentes no contrato `bc55374` (✓). Regras em [../pages/clinic.md](../pages/clinic.md).

| `ClinicApi` | Pedido | `result` no contrato |
|---|---|---|
| `myEmployeeId` | `GET /employees/me` | ✓ genérico. Só se lê `id` `[não verificado]` |
| `reservations` | `GET /reservations?employeeId&from&to&take` | ✓ `ReservationResponseDto[]` |
| `reservation` | `GET /reservations/{id}` | ✓ `ReservationResponseDto` |
| `confirm` | `POST /reservations/{id}/confirm` | ✓ `ReservationResponseDto` |
| `noShow` | `POST /reservations/{id}/no-show` | ✓ `ReservationResponseDto` |

### Backoffice

Tipo `bearer` e existentes no contrato `bc55374` (✓). As escritas ignoram o `result`. Regras em [../pages/manage.md](../pages/manage.md).

| `ManageApi` | Pedido | `result` no contrato |
|---|---|---|
| `services` | `GET /services?take` | ✓ genérico `[não verificado]` |
| `createService`, `updateService` | `POST /services`, `PATCH /services/{id}` | ✓ não usado |
| `serviceEmployees` | `GET /services/{id}/employees` | ✓ genérico `[não verificado]` |
| `species`, `breeds` | `GET /species?take`, `GET /breeds?speciesId&take` | ✓ genérico `[não verificado]` |
| `createSpecies`, `deleteSpecies` | `POST /species`, `DELETE /species/{id}` | ✓ não usado |
| `createBreed`, `deleteBreed` | `POST /breeds`, `DELETE /breeds/{id}` | ✓ não usado |
| `employees` | `GET /employees?take` | ✓ genérico `[não verificado]` |
| `createEmployee`, `setBookable` | `POST /employees`, `PATCH /employees/{id}` | ✓ não usado |
| `qualifiedIds` | `GET /employees/{id}/services` | ✓ genérico `[não verificado]` |
| `setQualifiedIds` | `PUT /employees/{id}/services` | ✓ não usado. Substitui a lista toda |
| `pendingReservations` | `GET /reservations?status=PENDING&from&take` | ✓ `ReservationResponseDto[]` |
| `availability` | `GET /availability?date&serviceId` | ✓ `AvailabilityResponseDto` |
| `assign`, `confirm` | `PATCH /reservations/{id}/employee`, `POST /reservations/{id}/confirm` | ✓ não usado |

## Envelope e erros

- `unwrapResult()` devolve `result`. Uma resposta sem `success: true` ou sem `result` é tratada como erro.
- `expectNoContent()` serve as operações 202/204, ou aquelas cujo resultado não é usado.
- Todas as falhas chegam às páginas como `ApiError`, com `status` (0 = sem ligação), `errorMetadata` (só as categorias globais do contrato), `friendlyMessage` e `retryAfterSeconds` (lido de `Retry-After`, em segundos ou como data HTTP).
- `InvalidResponseError` é um `ApiError` com `status` 0 para respostas com um formato que a app não reconhece. Mostra "resposta inesperada", e não falta de ligação.
- `genericErrorMessage` traduz os casos comuns (rede, resposta inesperada, 5xx, 403, 429). `waitText` escreve as esperas em segundos (até 90 s) ou minutos. Cada página trata os seus casos específicos antes. Ver [../pages/auth.md](../pages/auth.md).
- 401: ver o interceptor em [../architecture.md](../architecture.md#sessão-e-autenticação).
<!-- project-docs:fim -->
