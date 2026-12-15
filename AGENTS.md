<!-- project-docs:inicio -->
<!-- gerido por project-docs 0.2.0 · esquema 1 -->
# vetcare-angular

Frontend da aplicação VetCare: Angular 22 standalone e sem zone.js, com SSR, Tailwind 4, Spartan UI e i18n próprio (pt/en). Tem áreas por papel (`/tutor`, `/clinica`, `/gestao`) e consome a API NestJS de `../api-vetcare-angular`. Precisa de Node ^22.22.3 ou ^24.15.0.

## Comandos
- Arrancar (dev): `npm start` (`ng serve`, http://localhost:4200)
- Build: `npm run build`
- Testes: `npm test` (Vitest)
- Tokens do design system: `npm run tokens`

## Documentação
- Para saber onde investigar, usa primeiro `node docs/tools/docs-find.mjs`:
  `search <termos>` (tema), `files <caminho>` (que docs cobrem um ficheiro), `route <path> [método]` (contrato).
- Se precisares de navegar, começa por `docs/index.md` e abre apenas os documentos que a tarefa exige.
- Documenta só factos comprovados; marca o resto com `[não verificado]`.
- Não corrijas documentação em silêncio: propõe a alteração com evidência e pede aprovação.

## Tarefas
- O estado de cada tarefa está em `.agents/tasks/<branch>.md` (fora do Git).
- Não listes tarefas ao iniciar. Só abre o estado da tarefa indicada pelo utilizador.
- Ao retomar, confirma o estado real com `git status` e `git log` antes de confiar no resumo.
- No fim do trabalho, o utilizador corre `/finish` (Claude Code) ou `$finish` (Codex).

## Contratos consumidos
- Contrato do backend: `../api-vetcare-angular/docs/public/openapi.json` (regras gerais em `../api-vetcare-angular/docs/public/index.md`).
- Para saber de uma rota: `node docs/tools/docs-find.mjs route <path> [método] --repo ../api-vetcare-angular` (devolve só a operação e os schemas que usa). Lista: `routes <filtro> --repo ../api-vetcare-angular`.
- O contrato usa o prefixo `/api/vetcare`; o frontend usa o mesmo (`environment.apiBaseUrl`, com proxy de desenvolvimento). Vê `docs/integrations/vetcare-api.md` antes de mexer em chamadas HTTP.
- Nunca leias `src/`, `test/` nem documentação interna do backend (tudo fora de `docs/public/`). Nunca alteres ficheiros do backend.
- Se o contrato não existir no caminho local, avisa e não uses cópias antigas.
<!-- project-docs:fim -->
