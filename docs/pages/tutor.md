---
titulo: Portal do Tutor
descricao: Área /tutor - início, animais (perfil, saúde, consultas, tutores), marcações, assistente de marcação e alteração de horário; regras, dados por ecrã e o que falta.
cobre: [src/app/features/tutor/**]
visibilidade: interna
estado: verificado
verificado_em: f076dda
---

<!-- project-docs:inicio -->
# Portal do Tutor

Área do papel `CLIENT`. As rotas estão em `features/tutor/tutor.routes.ts`, protegidas por `authGuard` e `roleGuard('CLIENT')` em `app.routes.ts`. As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

| Rota | Página (`features/tutor/pages/`) | Conteúdo |
|---|---|---|
| `/tutor` | `home.page.ts` | Próxima marcação, animais, até 3 marcações seguintes |
| `/tutor/animais` | `animals.page.ts` | Lista de animais |
| `/tutor/animais/novo` | `animal-new.page.ts` | Formulário de novo animal |
| `/tutor/animais/:id?ver=` | `animal.page.ts` | Ficha do animal. `ver` escolhe a secção: `saude`, `consultas`, `tutores`; sem ele, o perfil |
| `/tutor/animais/:id/editar` | `animal-edit.page.ts` | Editar o animal |
| `/tutor/marcacoes` | `reservations.page.ts` | Próximas e anteriores |
| `/tutor/marcacoes/:id` | `reservation.page.ts` | Detalhe, linha do tempo, alterar horário e cancelar |
| `/tutor/marcar?animal=` | `booking.page.ts` | Assistente de marcação, fora da moldura com separadores |
| `/tutor/marcar?substitui=` | `booking.page.ts` | Alterar o horário de uma marcação |

`?novo=1` na ficha do animal e no detalhe da marcação mostra a confirmação a seguir à criação. `?anterior=<id>` no detalhe avisa que a marcação substituída não foi cancelada.

## Dados

- `data/tutor-api.ts` (`TutorApi`) tem um método por operação da API.
- `data/tutor-resources.ts`: cada ecrã carrega os seus dados com `rxResource` e `loaded` (`shared/loaded.ts`), com o id do utilizador como parâmetro. Não há cache partilhada, por isso nada sobrevive ao fim da sessão.
- As listas filtram por `ownerId` e `clientId` do próprio, para quem também é da equipa ver só o que é seu.
- As marcações são lidas em dois pedidos (a partir de agora e até agora), com 100 resultados no máximo em cada um. A app ordena o que recebe.
- `data/tutor.models.ts` tem os tipos do contrato 0.1.0, só com os campos usados. `species` é um objeto e `breed` é o nome da raça.
- `data/health.ts` agrupa as medições por tipo e ordena-as por `measuredAt`. A API ordena-as pela data de registo.
- `shared/load-state.ts` mostra o carregamento ou o erro com "Tentar de novo". Num item, 400, 403 e 404 mostram "não encontrámos".

## Regras

- **Horas.** Todas as datas e horas são apresentadas em `Europe/Lisbon`, seja qual for o fuso do dispositivo (`shared/clinic-time.ts`, `shared/clinic-format.ts`).
- **Próximas.** Só marcações `PENDING` ou `CONFIRMED` no futuro. O resto fica em "Anteriores".
- **Assistente.**
  - Passos: animal → serviço → dia e hora → revisão. O passo do animal é saltado se só houver um, ou se o `?animal=` for válido.
  - Mostra 14 dias. Os dias encerrados vêm de `GET /clinic/hours` (0 = domingo, 6 = sábado).
  - As vagas de todos os profissionais são juntas, sem repetir horas.
  - O tutor não escolhe o profissional: a API só aceita `employeeId` de administradores.
  - Um 409 ou um 400 `INVALID_VALUE` ao enviar (clínica encerrada, hora já passada) volta à escolha do horário, com as vagas atualizadas e o motivo preservado.
  - Uma hora ocupada por outra marcação não dá erro: a API cria o pedido como `PENDING`.
- **Alterar horário.** A API só deixa os administradores reagendar. O portal envia um pedido novo, com o mesmo animal, serviço e motivo, e depois cancela o antigo. O novo fica `PENDING`, mesmo que o antigo estivesse confirmado; o ecrã avisa antes de enviar. Se o cancelamento falhar, ficam as duas marcações e o detalhe da nova mostra o aviso com o link para a antiga.
- **Cancelar.** Pede confirmação num `<dialog>`. Só aparece em marcações próximas. Depois do pedido, o estado é lido de novo.
- **Linha do tempo.** Usa `createdAt`, `confirmedAt` e `cancelledAt`.
- **Formulário do animal** (`ui/animal-form.ts`, usado para criar e editar). Nome, espécie, sexo e cor são obrigatórios. `sex` é enviado como `Macho` ou `Fêmea`; ao editar, outro valor já guardado é mantido. Mudar a espécie limpa a raça. Esterilização e microchip só aparecem ao editar.
- **Editar.** Só são enviados os campos que mudaram (`changedFields`). Sem alterações, não há pedido.
- **Saúde.** Última medição de cada tipo, com a diferença para a anterior, e a lista completa. O gráfico do peso (`ui/measurement-chart.ts`) aparece a partir de duas medições com data. O eixo do tempo é à escala e o dos valores não começa em zero.
- **Consultas.** As anuladas (`VOIDED`) não aparecem. A API não envia as notas clínicas aos tutores.
- **Tutores.** O principal pode remover os outros, e cada co-tutor pode sair. Um 409 é tratado como "tem marcações em aberto": a app propõe repetir o pedido com `transferFutureReservations=true`, que as passa ao principal. O contrato fala desse 409 na descrição, mas não o declara nas respostas.

## Por fazer

- Convidar um co-tutor: a API pede o id da conta, que o tutor não tem como saber.
- Avisos e mensagens: a API não tem esses dados.
- Testar com a API real. Até agora, só com a API simulada.
- TODO(multi-org): passo da unidade no assistente.
<!-- project-docs:fim -->
