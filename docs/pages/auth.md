---
titulo: Autenticação
descricao: Páginas públicas de login, registo, recuperação e reset de password e verificação de email.
cobre: [src/app/modules/auth/**]
visibilidade: interna
estado: verificado
verificado_em: e183174
---

<!-- project-docs:inicio -->
# Autenticação

Rotas em `modules/auth/auth.routes.ts`, com layout público e sem guards. `/auth` redireciona para `/auth/login` e `/login` redireciona para `/auth/login`.

| Rota | Componente | Usa |
|---|---|---|
| `/auth/login` | `LoginComponent` | `AuthService.login`, depois `landingPage(role)` |
| `/auth/register` | `RegisterComponent` | `AuthService.register`, `checkEmailExists` |
| `/auth/recover-pass` | `RecoverPassComponent` | `AuthService.forgotPassword` |
| `/auth/reset-password` | `ResetPasswordComponent` | `AuthService.resetPassword` |
| `/auth/verify-email` | `VerifyEmailComponent` | nenhum serviço injetado |

- `AuthService` (`modules/auth/auth.service.ts`) é o serviço de sessão da aplicação inteira. Ver [../architecture.md](../architecture.md#sessão-e-autenticação).
- As interfaces de pedido estão em `modules/auth/interfaces/` (login, register, forgot/reset password, response).
- `checkEmailExists` chama `GET /users/check-email`, que não existe no contrato do backend. Ver [../integrations/vetcare-api.md](../integrations/vetcare-api.md).
- O login lê o query param `returnUrl` (`login.component.ts`), que é preenchido pelo `AuthGuard` e pelo interceptor.
<!-- project-docs:fim -->
