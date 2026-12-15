---
titulo: Áreas por papel
descricao: Áreas por papel e esqueletos de /clinica e /gestao até serem reconstruídas.
cobre: [src/app/features/areas/**]
visibilidade: interna
estado: verificado
verificado_em: 3913460
---

<!-- project-docs:inicio -->
# Áreas por papel

As áreas seguem a visão de produto v0.3: Portal do Tutor, Área da Clínica e Backoffice. O Portal do Tutor já tem páginas próprias (ver [tutor.md](tutor.md)). As outras duas são só um esqueleto.

| Rota | Papel | Título |
|---|---|---|
| `/tutor` | `CLIENT` | Portal do Tutor |
| `/clinica` | `EMPLOYEE` | Área da Clínica |
| `/gestao` | `ADMIN` | Gestão |

- `placeholderArea(titleKey, home)` (`features/areas/area.routes.ts`) monta `AreaShell` com `ComingSoonPage`. É usado por `/clinica` e `/gestao`.
- `AreaShell` (`area-shell.ts`) é a moldura autenticada mínima: título da área, nome do utilizador, link para `/conta` e "Sair". `/conta` usa a mesma moldura.
- Quem tem vários papéis entra na área de maior prioridade (`landingFor`) e pode abrir as outras pelo URL. O seletor de área ainda não existe.

TODO(multi-org): as áreas passam a depender da organização e da unidade ativas.
<!-- project-docs:fim -->
