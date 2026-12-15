---
titulo: Autenticação e conta
descricao: Páginas públicas de entrar, criar conta, recuperar e definir password; conta (alterar password, sair em todos os dispositivos); sem acesso.
cobre: [src/app/features/auth/**, src/app/features/account/**]
visibilidade: interna
estado: verificado
verificado_em: 3913460
---

<!-- project-docs:inicio -->
# Autenticação e conta

A sessão, os guards e o interceptor estão em [../architecture.md](../architecture.md#sessão-e-autenticação). As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

| Rota | Página | Guard | Chama |
|---|---|---|---|
| `/auth/login` | `features/auth/pages/login.page.ts` | `guestGuard` | `SessionStore.login` |
| `/auth/register` | `register.page.ts` | `guestGuard` | `AuthApi.register` e depois `SessionStore.login` |
| `/auth/forgot-password` | `forgot-password.page.ts` | — | `AuthApi.forgotPassword` |
| `/auth/reset-password?token=` | `reset-password.page.ts` | — | `AuthApi.resetPassword` |
| `/conta` | `features/account/account.page.ts` (dentro de `AreaShell`) | `authGuard` | `AuthApi.changePassword`, `SessionStore.adoptSession`, `SessionStore.logout({ everywhere })` |
| `/sem-acesso` | `features/auth/pages/no-access.page.ts` | `noAccessGuard` | `SessionStore.logout` |

## Comportamento

- **Entrar**
  - Depois do login vai para `safeReturnUrl(returnUrl)` ou para `landingFor(user)`.
  - 401 e 400 mostram a mesma mensagem genérica ("Email ou palavra-passe errados"), limpam a password e põem lá o foco.
  - Num 429, sugere também definir uma nova password enquanto se espera.
  - `?reason=` (`expired`, `other-tab`, `password-changed`, `password-reset`, `registered`) mostra uma mensagem. Valores desconhecidos são ignorados.
  - Se a sessão não pôde ser verificada (`restoreFailed`), aparece "Tentar de novo".
- **Criar conta**
  - Valida o nome (máx. 150), o email, a política de password (com lista de regras ao vivo) e a confirmação.
  - Depois do 201 entra com as mesmas credenciais. Se falhar, vai para o login com `reason=registered`, e o email segue no `state` da navegação, nunca na URL.
  - 409 → "já existe conta", com link para recuperar a password.
- **Recuperar password**
  - Mostra a mesma confirmação, exista ou não a conta.
  - Depois de enviar, o botão fica bloqueado 60 s. Num 429 fica bloqueado o tempo do `Retry-After`.
- **Definir password** (destino dos emails de recuperação e de boas-vindas)
  - O `token` só é aceite com 64 caracteres hexadecimais. É lido uma vez, fica só em memória e sai logo da barra de endereço (`replaceUrl`).
  - Um token inválido, ou um 400 da API, mostra "link inválido ou expirado" com um botão para pedir outro.
  - Depois do sucesso, termina a sessão local (se houver) e vai para o login com `reason=password-reset`.
- **Alterar password**
  - A nova tem de ser diferente da atual e cumprir a política. A confirmação tem de coincidir.
  - 400 `INVALID_VALUE` → "password atual errada", no campo.
  - Em caso de sucesso, aplica a sessão nova devolvida, porque o backend termina todas as outras.
  - Inclui um campo `username` escondido para os gestores de passwords.

## Regras comuns a todos os formulários

- Os campos usam o `autocomplete` certo: `username`, `email`, `current-password`, `new-password`, `name`.
- O email não leva maiúscula automática nem correção ortográfica.
- Botão para mostrar e ocultar a password: `PasswordVisibility` e `PasswordToggle`, com `aria-pressed`.
- Não é possível submeter duas vezes. O botão fica desativado durante o pedido e durante a espera de um 429, que mostra a contagem: em segundos até 90 s e em minutos acima disso (`waitText`).
- Ao submeter um formulário inválido, todos os erros aparecem e o foco vai para o primeiro campo errado (`revealErrors`).
- Os erros do servidor aparecem num alerta `aria-live`. As mensagens de erro de rede, de 5xx e de 403 são comuns (`genericErrorMessage`).
- A moldura das páginas públicas é `features/auth/ui/auth-layout.ts`: marca, troca PT/EN e um cartão central.
<!-- project-docs:fim -->
