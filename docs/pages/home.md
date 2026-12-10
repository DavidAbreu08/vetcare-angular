---
titulo: Home
descricao: Página pública inicial.
cobre: [src/app/modules/home/**]
visibilidade: interna
estado: parcial
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Home

- Rota: `/home`. Também é o destino de `/` e de qualquer rota desconhecida (`**`), definidos em `app.routes.ts`.
- Componente: `HomeComponent` (`modules/home/home.component.ts`), com layout público e sem guards.
- Não injeta serviços de dados. O conteúdo é estático: `[não verificado]` para além do `.ts`.
<!-- project-docs:fim -->
