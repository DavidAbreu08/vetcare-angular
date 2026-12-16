---
titulo: UI e design system
descricao: Tokens do design system gerados para CSS e Tailwind 4, temas e densidades, componentes Spartan helm em src/app/ui.
cobre: [src/app/ui/**, src/app/shared/**, src/styles.css, src/styles/**, design/**, scripts/build-tokens.mjs, components.json, .postcssrc.json]
visibilidade: interna
estado: verificado
verificado_em: f076dda
---

<!-- project-docs:inicio -->
# UI e design system

## Tokens

- **Fonte.** `design/tokens.json` é uma cópia do `tokens.json` do artifact "Design system VetCare" (identidade "Petróleo e mel").
- **Geração.** `npm run tokens` (`scripts/build-tokens.mjs`) gera dois ficheiros, que não se editam à mão:
  - `src/styles/tokens.css`: variáveis CSS. A paleta e os tamanhos são globais; as cores semânticas e as sombras são por tema.
  - `src/styles/theme.css`: tema Tailwind 4. Os valores fixos (`--font-*`, `--text-*` do design system, `--radius-*`) vão em `@theme`. O que depende do tema (`--color-*`, `--shadow-1/2`, `--spacing-control-*`) vai em `@theme inline`.
- **Temas.** `light` é o tema por omissão. `dark`, `natureza` e `natureza-dark` são escolhidos com `data-theme` na raiz. Sem `data-theme`, aplica-se o tema escuro quando o sistema prefere escuro.
- **Paletas.** As do Tailwind são retiradas (`--color-*: initial`), por isso só existem as cores do design system, mais `white` e `black`. As escalas de texto, sombra e raio do Tailwind continuam disponíveis.
- **Fontes.** Nunito, Nunito Sans e JetBrains Mono (variáveis), alojadas na própria app com `@fontsource-variable`. Não há pedidos ao Google Fonts.
- **Densidades** (`src/styles.css`): por omissão `--control-h` é 40px. `data-density="compact"` passa a 32px e `data-density="touch"` a 48px.
- O anel de foco (`:focus-visible`, 2px `--focus`) nunca se remove. Com `prefers-reduced-motion`, as animações são cortadas.

## Componentes Spartan (helm)

- São gerados com `npx ng g @spartan-ng/cli:ui <nome>` (configuração em `components.json`: `componentsPath: src/app/ui`, `importAlias: @ui`). O CLI acrescenta os aliases `@ui/<nome>` ao `tsconfig.json`.
- Existentes: `alert`, `button`, `card`, `field`, `input`, `label`, `select`, `separator`, `spinner`, `utils`.
- `src/styles/spartan.css` liga os nomes semânticos do shadcn aos tokens VetCare:
  - `primary` → `brand`, `background` → `bg`, `card` → `surface`, `muted` → `surface-sunk`;
  - `destructive` → `danger`, `border` → `line`, `input` → `line-strong`, `ring` → `focus`.
  Também faz com que `dark:` siga o `data-theme`.
- Ajustes feitos à mão (o modelo do shadcn é copiar e adaptar):
  - `hlm-button`: tamanho `default` e o novo `block` usam `--control-h` e `--control-px`; texto a negrito com `--control-font`.
  - `hlm-input`: altura `--control-h`, fundo `card` e texto sempre a 16px (`text-base`), para o telemóvel não fazer zoom.
  - `hlm-select`: ver abaixo.
- Ícones: Lucide via `@ng-icons/lucide`.

### Select

`hlm-select` (`@ui/select`) substitui o `<select>` nativo, para a lista seguir o design system. Escolhe um valor, com `[(value)]` ou `formControlName`. Exemplos: `features/tutor/ui/animal-form.ts` e `features/manage/ui/request-item.ts`.

- Se o valor for um id, `itemToString` é obrigatório: dá o texto do botão e a pesquisa ao escrever.
- A opção vazia tem o valor `''`, nunca `null`. Para `''`, o botão mostra o `placeholder`, por isso os dois textos devem ser iguais.
- A lista abre num overlay, fora da página. Por isso lê a densidade e o nome do campo quando abre.
- O CSS do campo inválido vem do `hlmField`, como no `hlmInput`. `revealErrors` leva o foco ao botão.

## Componentes próprios partilhados

Em `src/app/shared/`, fora do Spartan:

| Componente | Para quê |
|---|---|
| `vc-brand-mark` | Símbolo da marca. É decorativo, por isso o nome vai sempre ao lado |
| `vc-status-pill` | Estado de uma marcação: cor, ponto e texto, sempre os três |
| `vc-load-state` | Carregamento, ou erro com "Tentar de novo" |
| `vc-back-link` | Voltar à página anterior na hierarquia, com `queryParams` opcionais |
| `vc-animal-avatar` | Inicial do animal. É decorativo |
| `vc-account-actions` | Conta e "Sair", nas molduras da Clínica e do Backoffice |
<!-- project-docs:fim -->
