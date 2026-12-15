---
titulo: Áreas por papel
descricao: Esqueletos das áreas /tutor, /clinica e /gestao até cada uma ser reconstruída.
cobre: [src/app/features/areas/**]
visibilidade: interna
estado: verificado
verificado_em: 4bb0ce2
---

<!-- project-docs:inicio -->
# Áreas por papel

As áreas seguem a visão de produto v0.3: Portal do Tutor, Área da Clínica e Backoffice. Por agora cada uma é só um esqueleto.

| Rota | Papel | Título |
|---|---|---|
| `/tutor` | `CLIENT` | Portal do Tutor |
| `/clinica` | `EMPLOYEE` | Área da Clínica |
| `/gestao` | `ADMIN` | Gestão |

- `placeholderArea(titleKey, home)` (`features/areas/area.routes.ts`) monta `AreaShell` com `ComingSoonPage`.
- `AreaShell` (`area-shell.ts`) é a moldura autenticada mínima: título da área, nome do utilizador, link para `/conta` e "Sair". `/conta` usa a mesma moldura.
- Quem tem vários papéis entra na área de maior prioridade (`landingFor`) e pode abrir as outras pelo URL. O seletor de área ainda não existe.

TODO(multi-org): as áreas passam a depender da organização e da unidade ativas.
<!-- project-docs:fim -->
