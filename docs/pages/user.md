---
titulo: Perfil do utilizador
descricao: Perfil do utilizador autenticado e gestão dos seus animais.
cobre: [src/app/modules/user/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Perfil do utilizador

- Rota: `/user` (`modules/user/user.routes.ts`), com `AuthGuard` (qualquer papel) e layout autenticado.
- `ProfileComponent` (`profile/profile.component.ts`) usa `UserService`, `AnimalService`, `NotificationService` e `MatDialog`.

## Diálogos

| Diálogo | Aberto por | Usa |
|---|---|---|
| `AddAnimalComponent` (`profile/dialog/add-animal`) | `ProfileComponent`, `admin/ClientsListComponent` | `AnimalService.addAnimal` |
| `AnimalDetailsComponent` (`profile/dialog/animal-details`) | `ProfileComponent`, `admin/ClientsListComponent` | abre `EditAnimalComponent` |
| `EditAnimalComponent` (`profile/dialog/edit-animal`) | `AnimalDetailsComponent` | `AnimalService.update` |

Estes diálogos são reutilizados pela área de administração (`clients-list`).
<!-- project-docs:fim -->
