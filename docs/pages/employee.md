---
titulo: Funcionário
descricao: Painel do funcionário com a sua agenda.
cobre: [src/app/modules/employee/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Funcionário

- Rotas em `modules/employee/employee.routes.ts`, com `AuthGuard` e `RoleEmployeeGuard` e layout autenticado. `/employee` redireciona para `/employee/dashboard`.
- `/employee/dashboard`: `ControlPanelComponent` (`control-panel/control-panel.component.ts`), que usa `EmployeeAgendaFacade`.
- `EmployeeAgendaFacade` (`control-panel/employee-agenda.facade.ts`) usa `ReservationService`, cujas reservas do funcionário vêm de `GET /reservation/employee`, um caminho que não existe no contrato. Ver [../integrations/vetcare-api.md](../integrations/vetcare-api.md).
<!-- project-docs:fim -->
