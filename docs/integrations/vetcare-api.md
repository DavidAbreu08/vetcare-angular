---
titulo: Integração com a VetCare API
descricao: Chamadas HTTP do frontend, serviço de origem e correspondência com o contrato OpenAPI do backend.
cobre: [src/app/features/*/data-access/**, src/app/core/interceptors/**, src/environments/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

# Integração com a VetCare API

<!-- project-docs:inicio -->
Contrato consumido: `../api-vetcare-angular/docs/public/openapi.json` (ver `docs/component.yaml`). Comparado com o contrato local no commit `d6a7af6` do backend, versão `0.0.1`, em 2026-12-10. **Ainda não está validado** (`validado_contra` vazio).

Consulta de uma operação: `node docs/tools/docs-find.mjs route <path> [método] --repo ../api-vetcare-angular`.

## Base URL

- O frontend usa `environment.api.url = http://localhost:3000/api` (`src/environments/environment.ts`).
- O contrato publica todas as operações sob `/api/vetcare` e declara que **não há aliases** para `/api` (`docs/public/index.md` do backend).
- Consequência: com a configuração atual, nenhuma chamada coincide com o prefixo do contrato. Não foi encontrada nenhuma configuração de proxy neste repositório (`angular.json`). Se existir outro mecanismo que resolva isto: `[não verificado]`.

## Chamadas e correspondência

Paths relativos à base. ✓ = o método e o path existem no contrato (exceto o prefixo); ✗ = não existem no contrato.

### Utilizadores e autenticação

| Serviço · método | Pedido do frontend | Contrato | Estado |
|---|---|---|---|
| `AuthApiService.login` | `POST /auth/login` | `POST /auth/login` | ✓ |
| `AuthApiService.register` | `POST /users` | `POST /users` | ✓ |
| `AuthApiService.checkEmail` | `GET /users/check-email?email=` | — | ✗ |
| `AuthApiService.forgot` | `POST /auth/forgot-password` | `POST /auth/forgot-password` | ✓ |
| `AuthApiService.reset` | `PUT /auth/reset-password` (`resetToken`, `newPassword`, `confirmNewPassword`) | `PUT /auth/reset-password` | ✓ |
| `UsersApiService.profile` | `GET /auth/me` | `GET /auth/me` | ✓ |
| `UsersApiService.clients` | `GET /users/clients` | `GET /users/clients` | ✓ |
| `UsersApiService.employees` | `GET /auth/employees` | possível equivalente: `GET /employees` | ✗ |
| `UsersApiService.createEmployee` | `POST /users/employees` | possível equivalente: `POST /employees` | ✗ |
| `UsersApiService.createClient` | `POST /users/create-clients` | possível equivalente: `POST /users/clients` | ✗ |
| `UsersApiService.update` | `PATCH /users/{id}` | `PATCH /users/{id}` | ✓ |
| `UsersApiService.updateEmployee` | `PATCH /users/employee/{id}` | possível equivalente: `PATCH /employees/{id}` | ✗ |
| `UsersApiService.delete` | `DELETE /users/{id}` | `DELETE /users/{id}` | ✓ |

### Animais

| Serviço · método | Pedido do frontend | Contrato | Estado |
|---|---|---|---|
| `AnimalsApiService.all` | `GET /animal/all` | `GET /animal/all` | ✓ |
| `AnimalsApiService.byOwner` | `GET /animal/owner/{id}` | `GET /animal/owner/{ownerId}` | ✓ |
| `AnimalsApiService.create` | `POST /animal/create` | possível equivalente: `POST /animal` | ✗ |
| `AnimalsApiService.update` | `PATCH /animal/update/{id}` | possível equivalente: `PATCH /animal/{id}` | ✗ |

### Reservas e agenda

| Serviço · método | Pedido do frontend | Contrato | Estado |
|---|---|---|---|
| `ReservationsApiService.all` | `GET /reservation/all` | possível equivalente: `GET /reservations` | ✗ |
| `ReservationsApiService.client` | `GET /reservation/client` | — | ✗ |
| `ReservationsApiService.employee` | `GET /reservation/employee` | — | ✗ |
| `ReservationsApiService.byEmployeeAndDate` | `GET /reservation/{id}/{date}` | — | ✗ |
| `ReservationsApiService.create` | `POST /reservation/create` | possível equivalente: `POST /reservations` | ✗ |
| `ReservationsApiService.update` | `PATCH /reservation/update-status/{id}` | — | ✗ |
| `ReservationsApiService.confirmPending` | `PATCH /reservation/{id}/confirm-pending` | possível equivalente: `POST /reservations/{id}/confirm` `[não verificado]` | ✗ |
| `ReservationsApiService.confirmRescheduled` | `PATCH /reservation/{id}/confirm-rescheduled` | — | ✗ |
| `ReservationsApiService.rejectRescheduled` | `PATCH /reservation/{id}/reject-rescheduled` (`note`) | — | ✗ |
| `ReservationsApiService.clinicHours` | `GET /clinic/hours` | `GET /clinic/hours` | ✓ |
| `ReservationsApiService.availableEmployees` | `GET /users/available/{date}` | possível equivalente: `GET /employees/available/{date}` | ✗ |

Resumo: 27 chamadas, 12 ✓ e 15 ✗ (mais a diferença de prefixo em todas). Os «possíveis equivalentes» só foram comparados pelo método e pelo path. A compatibilidade de corpo e resposta é `[não verificado]`.

## Tratamento de erros

- 401 numa chamada à API com token: logout e redirecionamento para o login (`jwt.interceptor.ts`).
- `core/services/error.service.ts` (`handleError(HttpErrorResponse)`) e `NotificationService` mostram os erros aos utilizadores. O uso concreto varia por componente.
<!-- project-docs:fim -->
