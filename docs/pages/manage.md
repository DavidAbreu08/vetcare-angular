---
titulo: Backoffice
descricao: Área /gestao - passos de configuração, pedidos, serviços, espécies e raças, equipa e habilitações; regras, dados e o que falta.
cobre: [src/app/features/manage/**]
visibilidade: interna
estado: rascunho
verificado_em: 09ca1a5
---

<!-- project-docs:inicio -->
# Backoffice

Área do papel `ADMIN`. As rotas estão em `features/manage/manage.routes.ts`, protegidas por `authGuard` e `roleGuard('ADMIN')` em `app.routes.ts`. As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

Estado `rascunho`: o código foi escrito por cima de `09ca1a5` e ainda não estava commitado nem revisto quando este documento foi escrito. Só foi testado com a API simulada.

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
- `data/manage.models.ts` lê serviços e equipa de forma defensiva, porque o contrato não publica o schema dessas respostas: `[não verificado]` com a API real.
- `data/action.ts` (`injectAction`) trata cada escrita: uma de cada vez, mensagem própria para o 409 e a mensagem da API (em inglês) no 400.

## Regras

- **Pedidos.** Só mostra quem tem uma vaga a começar exatamente à hora pedida, em `GET /availability`. "Atribuir e confirmar" são dois pedidos seguidos: se o segundo falhar, a marcação fica atribuída mas pendente. Marcações sem serviço não podem ser atribuídas aqui.
- **Serviços.** O código, imutável na API, é gerado a partir do nome (`serviceCode`) e não aparece. A duração é um múltiplo de 5, entre 5 e 1440 minutos. Não se apagam serviços, só se desativam.
- **Espécies e raças.** Apagar não pede confirmação. Conta-se com um 409 da API quando a entrada está a ser usada: `[não verificado]`.
- **Equipa.** Adicionar uma pessoa cria também a conta, e a API envia-lhe um email para definir a palavra-passe.
- **Habilitações.** Gravar substitui a lista toda. Se a resposta da API tiver um serviço que não se reconhece, o ecrã mostra um erro e não deixa gravar (`toQualifiedIds`). Só se oferecem serviços ativos, mais os inativos que a pessoa já tem.

## Por fazer

- Clientes, horários próprios, encerramentos, cargos e definições. Sem horário próprio, vale o da clínica.
- Recusar pedidos e mudar o nome de espécies e raças.
- TODO(multi-org): unidades, convites e onboarding guiado.
<!-- project-docs:fim -->
