---
titulo: Áreas por papel
descricao: Áreas por papel, páginas de cada uma e moldura de /conta.
cobre: [src/app/features/areas/**]
visibilidade: interna
estado: verificado
verificado_em: f076dda
---

<!-- project-docs:inicio -->
# Áreas por papel

As áreas seguem a visão de produto v0.3: Portal do Tutor, Área da Clínica e Backoffice. Cada uma tem moldura e páginas próprias.

| Rota | Papel | Título | Documento |
|---|---|---|---|
| `/tutor` | `CLIENT` | Portal do Tutor | [tutor.md](tutor.md) |
| `/clinica` | `EMPLOYEE` | Área da Clínica | [clinic.md](clinic.md) |
| `/gestao` | `ADMIN` | Gestão | [manage.md](manage.md) |

- `AreaShell` (`area-shell.ts`) é a moldura autenticada mínima: título da área, nome do utilizador, link para `/conta` e "Sair". Só é usada por `/conta`.
- Quem tem vários papéis entra na área de maior prioridade (`landingFor`) e pode abrir as outras pelo URL. O seletor de área ainda não existe.

TODO(multi-org): as áreas passam a depender da organização e da unidade ativas.
<!-- project-docs:fim -->
