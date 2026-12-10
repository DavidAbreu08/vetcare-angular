---
titulo: Administração
descricao: Páginas do administrador - painel, agenda, horários, validação de reservas, clientes e funcionários.
cobre: [src/app/modules/admin/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Administração

Rotas em `modules/admin/admin.routes.ts`, com `AuthGuard` e `RoleAdminGuard` e layout autenticado. `/admin` e as rotas desconhecidas redirecionam para `/admin/dashboard`.

| Rota | Componente | Serviços / facade | Diálogos |
|---|---|---|---|
| `/admin/dashboard` | `ControlPanelComponent` (`control-panel/`) | `AdminReservationsFacade` | `EventListComponent` |
| `/admin/schedule` | `SchedulesComponent` (`schedules/`) | `AdminReservationsFacade` | `EventCreateByHoursComponent`, `EventListComponent` |
| `/admin/agenda` | `AgendaComponent` (`agenda/`) | `ReservationService`, `UserService` | `ScheduleEventComponent` (`agenda/dialog/schedule-event`): não é importado por nenhum outro ficheiro (aparentemente não é usado) |
| `/admin/validation` | `ValidationComponent` (`validation/`) | `AdminReservationsFacade` | `ReservationInfoComponent`, que abre `UpdateReservationComponent` |
| `/admin/clients-list` | `ClientsListComponent` (`clients-list/`) | `UserService`, `AnimalService`, `NotificationService` | `AddClientsComponent`, `EditClientComponent`, `AddAnimalComponent`, `AnimalDetailsComponent` (estes dois vêm de [user.md](user.md)) |
| `/admin/employees-list` | `EmployeesListComponent` (`employees-list/`) | `UserService`, `NotificationService` | `AddEmployeeComponent`, `EditEmployeeComponent` |

## Camada application

- `application/admin-reservations.facade.ts` (`AdminReservationsFacade`): agrega `ReservationService`, `UserService` e `AnimalService` para o painel, os horários e a validação. Tem testes em `admin-reservations.facade.spec.ts`.
- `application/calendar-presenter.ts` (`CalendarPresenter`): apresentação para o calendário, sem injeção de serviços.

## Diálogos com escrita

- `EventCreateByHoursComponent` e `agenda/ScheduleEventComponent` criam reservas (`ReservationService`) e usam `AnimalService` e `UserService` para escolher o animal e o funcionário.
- `ReservationInfoComponent` usa `ReservationService.updateReservationStatus` e `confirmPendingReservation`. Ver [../integrations/vetcare-api.md](../integrations/vetcare-api.md#reservas-e-agenda).
<!-- project-docs:fim -->
