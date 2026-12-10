---
titulo: Componentes partilhados
descricao: Componentes de layout e utilitários em src/app/shared.
cobre: [src/app/shared/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Componentes partilhados

| Componente | Pasta | Usa | Notas |
|---|---|---|---|
| `app-sidebar` | `shared/sidebar` | `AuthService`, `UserService` | Só no layout autenticado. Recebe `isSidebarCollapsed` e emite `sidebarToggle` (`app.component.html`) |
| `app-top-bar` | `shared/top-bar` | `AuthService`, `ReservationService` | Só no layout autenticado. Guarda os IDs das notificações descartadas no `localStorage`, na chave `clearedNotifications:<userId>` |
| `app-notification` | `shared/notification` | `NotificationService` | Sempre presente (`app.component.html`) |
| `TimePickerComponent` | `shared/time-picker` | `ReservationService` | Tem testes em `time-picker.component.spec.ts` |
| `FooterComponent` | `shared/footer` | — | Não é referenciado fora da sua pasta (aparentemente não é usado) |

<!-- project-docs:fim -->
