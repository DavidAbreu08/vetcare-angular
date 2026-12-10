---
titulo: Cliente
descricao: Marcações e histórico de marcações do cliente.
cobre: [src/app/modules/client/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Cliente

Rotas em `modules/client/client.routes.ts`, com `AuthGuard` e `RoleClientGuard` e layout autenticado. `/client` redireciona para `/client/appointments`.

| Rota | Componente | Usa | Diálogos |
|---|---|---|---|
| `/client/appointments` | `AppointmentsComponent` (`appointments/`) | `ClientAppointmentsFacade` | `ScheduleEventComponent` (`appointments/dialog/schedule-event`): usa `ReservationService` e `AnimalService` |
| `/client/history` | `HistoryAppointmentsComponent` (`history-appointments/`) | `ClientAppointmentsFacade`, `NotificationService` | `RescheduleConfirmComponent` (`history-appointments/dialog/reschedule-confirm`) |

## Camada application

- `application/client-appointments.facade.ts` (`ClientAppointmentsFacade`): usa `ReservationService` e `UserService`.
- `application/appointment-presenter.ts` (`AppointmentPresenter`): apresentação das marcações. Tem testes em `appointment-presenter.spec.ts`.
<!-- project-docs:fim -->
