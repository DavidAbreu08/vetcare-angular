---
titulo: Backoffice
descricao: Área /gestao - passos de configuração, pedidos, serviços, espécies e raças, equipa e habilitações; regras, dados e o que falta.
cobre: [src/app/features/manage/**]
visibilidade: interna
estado: verificado
verificado_em: f076dda
---

<!-- project-docs:inicio -->
# Backoffice

Área do papel `ADMIN`. As rotas estão em `features/manage/manage.routes.ts`, protegidas por `authGuard` e `roleGuard('ADMIN')` em `app.routes.ts`. As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

Só foi testado com a API simulada.

| Rota | Página (`features/manage/pages/`) | Conteúdo |
|---|---|---|
| `/gestao` | `home.page.ts` | O que falta para os tutores poderem marcar e quantos pedidos há por confirmar |
| `/gestao/pedidos` | `requests.page.ts` | Marcações `PENDING` futuras: atribuir e confirmar |
| `/gestao/servicos` | `services.page.ts` | Criar, editar, ativar e desativar serviços |
| `/gestao/especies` | `species.page.ts` | Adicionar e apagar espécies e raças |
| `/gestao/equipa` | `team.page.ts` | Adicionar pessoas, escolher os serviços que fazem, aceitar ou não marcações |

Os pedidos estão aqui porque hoje só um administrador pode atribuir um profissional. A visão v0.3 passa-os para a receção, na Área da Clínica.

## Dados

- `data/manage-api.ts` (`ManageApi`) tem um método por operação. As escritas não devolvem dados: o ecrã volta a ler a lista.
- As listas pedem 100 resultados, o máximo da API. Não há paginação.
- Serviços, espécies e raças usam os tipos do contrato. `data/manage.models.ts` lê a equipa e as habilitações de forma defensiva, porque o contrato não publica o schema dessas respostas: `[não verificado]` com a API real.
- `data/candidates.ts` junta `GET /availability` e `GET /services/{id}/employees` para saber quem pode atender um pedido. A segunda resposta também não tem schema: `[não verificado]`.
- `data/action.ts` (`injectAction`) trata cada escrita: uma de cada vez, mensagem própria para o 409 e a mensagem da API (em inglês) no 400.

## Regras

- **Início.** O passo "Equipa" só conta como feito quando alguém que aceita marcações faz pelo menos um serviço ativo.
- **Pedidos.**
  - O profissional escolhe-se num `hlm-select`, com dois grupos: livres a essa hora e outros que fazem o serviço.
  - Primeiro aparece quem tem uma vaga a começar exatamente à hora pedida, depois as outras pessoas que fazem o serviço. Estas podem não estar livres: a API decide ao confirmar.
  - Se o serviço foi desativado, `GET /availability` responde 409 a administradores. Nesse caso só aparece o segundo grupo. Que a API aceite a atribuição é `[não verificado]`.
  - "Atribuir e confirmar" são dois pedidos seguidos. Se o segundo falhar, a marcação fica atribuída mas pendente, e a lista mostra a quem. Repetir com a mesma pessoa só confirma.
  - Marcações sem serviço não podem ser atribuídas aqui.
- **Serviços.** O código, imutável na API, é gerado a partir do nome e não aparece. Se esse código já estiver em uso, por exemplo depois de mudar o nome de um serviço, leva um número no fim (`freeServiceCode`). Nomes repetidos são recusados antes de chamar a API. A duração é um múltiplo de 5, entre 5 e 1440 minutos. Não se apagam serviços, só se desativam.
- **Espécies e raças.** Apagar pede confirmação (`ui/confirm-delete.ts`). Conta-se com um 409 da API quando a entrada está a ser usada: `[não verificado]`.
- **Equipa.** Adicionar uma pessoa cria também a conta, e a API envia-lhe um email para definir a palavra-passe.
- **Habilitações.** Gravar substitui a lista toda. Se a resposta da API tiver um serviço que não se reconhece, o ecrã mostra um erro e não deixa gravar (`toQualifiedIds`). Só se oferecem serviços ativos, mais os inativos que a pessoa já tem. Fechar o painel ou ler a equipa de novo não apaga uma escolha por gravar. Depois de um 409, a lista é lida de novo e a escolha recomeça.

## Por fazer

- Clientes, horários próprios, encerramentos, cargos e definições. Sem horário próprio, vale o da clínica.
- Juntar à equipa alguém que já tem conta: a API aceita `userId`, mas o formulário só cria contas novas.
- Pedidos pendentes cuja hora já passou não aparecem em nenhum ecrã.
- Registar faltas: a API só o permite a administradores, mas a gestão não tem esse ecrã.
- Recusar pedidos e mudar o nome de espécies e raças.
- TODO(multi-org): unidades, convites e onboarding guiado.
<!-- project-docs:fim -->
