<!-- project-docs:inicio -->
# Índice — vetcare-angular

Lê este índice primeiro e abre apenas o que a tarefa exige.

| Documento | Descrição (1 linha) | Cobre |
|---|---|---|
| [component.yaml](component.yaml) | Identidade, comandos e contrato consumido | — |
| [architecture.md](architecture.md) | Stack, SSR por rota, routing/guards, sessão (memória + cookie), camadas, i18n, ambientes, testes | `src/app/app.*`, `src/app/core/**`, `src/environments/**`, `angular.json`, `proxy.conf.json` |
| [pages/index.md](pages/index.md) | Páginas: autenticação e conta, Portal do Tutor, Área da Clínica, Backoffice, áreas por papel | `src/app/features/**` |
| [components/ui.md](components/ui.md) | Tokens do design system, Tailwind 4, temas e densidades, componentes Spartan | `src/app/ui/**`, `src/app/shared/**`, `src/styles/**`, `design/**` |
| [integrations/vetcare-api.md](integrations/vetcare-api.md) | Base URL e proxy, operações consumidas vs contrato, envelope e erros | `src/app/core/http/**`, `src/app/core/auth/auth-api.ts`, `src/app/features/{tutor,clinic,manage}/data/*-api.ts` |
<!-- project-docs:fim -->
