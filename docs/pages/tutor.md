---
titulo: Portal do Tutor
descricao: Área /tutor - início, animais, marcações e assistente de marcação; regras de horário, dados por ecrã e o que falta.
cobre: [src/app/features/tutor/**]
visibilidade: interna
estado: verificado
verificado_em: 3913460
---

<!-- project-docs:inicio -->
# Portal do Tutor

Área do papel `CLIENT`. As rotas estão em `features/tutor/tutor.routes.ts`, protegidas por `authGuard` e `roleGuard('CLIENT')` em `app.routes.ts`. As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

| Rota | Página (`features/tutor/pages/`) | Conteúdo |
|---|---|---|
| `/tutor` | `home.page.ts` | Próxima marcação, animais, até 3 marcações seguintes |
| `/tutor/animais` | `animals.page.ts` | Lista de animais |
| `/tutor/animais/novo` | `animal-new.page.ts` | Formulário de novo animal |
| `/tutor/animais/:id` | `animal.page.ts` | Ficha do animal (só o perfil) |
| `/tutor/marcacoes` | `reservations.page.ts` | Próximas e anteriores |
| `/tutor/marcacoes/:id` | `reservation.page.ts` | Detalhe, linha do tempo e cancelamento |
| `/tutor/marcar?animal=` | `booking.page.ts` | Assistente de marcação, fora da moldura com separadores |

`?novo=1` na ficha do animal e no detalhe da marcação mostra a confirmação a seguir à criação.

## Dados

- `data/tutor-api.ts` (`TutorApi`) tem um método por operação da API.
- `data/tutor-resources.ts`: cada ecrã carrega os seus dados com `rxResource` e `loaded` (`shared/loaded.ts`), com o id do utilizador como parâmetro. Não há cache partilhada, por isso nada sobrevive ao fim da sessão.
- As listas filtram por `ownerId` e `clientId` do próprio, para quem também é da equipa ver só o que é seu.
- As marcações são lidas em dois pedidos (a partir de agora e até agora), com 100 resultados no máximo em cada um. A ordem devolvida pela API é `[não verificado]`; a app ordena o que recebe.
- `data/tutor.models.ts`: os animais e os catálogos são lidos de forma defensiva, porque o contrato não publica o schema dessas respostas. A espécie e a raça são aceites como objeto com `name` ou como texto: `[não verificado]` com a API real.
- `shared/load-state.ts` mostra o carregamento ou o erro com "Tentar de novo". Num item, 400, 403 e 404 mostram "não encontrámos".

## Regras

- **Horas.** Todas as datas e horas são apresentadas em `Europe/Lisbon`, seja qual for o fuso do dispositivo (`shared/clinic-time.ts`, `shared/clinic-format.ts`).
- **Próximas.** Só marcações `PENDING` ou `CONFIRMED` no futuro. O resto fica em "Anteriores".
- **Assistente.**
  - Passos: animal → serviço → dia e hora → revisão. O passo do animal é saltado se só houver um, ou se o `?animal=` for válido.
  - Mostra 14 dias. Os dias encerrados vêm de `GET /clinic/hours` (1 = segunda; domingo aceite como 0 ou 7).
  - As vagas de todos os profissionais são juntas, sem repetir horas.
  - O tutor não escolhe o profissional: a API só aceita `employeeId` de administradores.
  - Um 409 ao enviar volta à escolha do horário, com as vagas atualizadas e o motivo preservado. O contrato não declara o 409 (nem 400 ou 404) nas operações de marcação: `[não verificado]`.
- **Cancelar.** Pede confirmação num `<dialog>`. Só aparece em marcações próximas. Depois do pedido, o estado é lido de novo.
- **Linha do tempo.** Usa `createdAt`, `confirmedAt` e `cancelledAt`.
- **Novo animal.** Nome, espécie, sexo e cor são obrigatórios. `sex` é enviado como `Macho` ou `Fêmea`.

## Por fazer

- Saúde (medições), consultas feitas, co-tutores, avisos, edição do animal e alteração de horário.
- Testar a criação de animais e de marcações com a API real: a BD local não tinha espécies nem serviços em 2026-12-15.
- TODO(multi-org): passo da unidade no assistente.
<!-- project-docs:fim -->
