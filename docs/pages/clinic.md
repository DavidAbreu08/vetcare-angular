---
titulo: Área da Clínica
descricao: Área /clinica - o dia do profissional e o detalhe da marcação (confirmar, registar falta); regras, dados e o que falta.
cobre: [src/app/features/clinic/**]
visibilidade: interna
estado: verificado
verificado_em: 2df3789
---

<!-- project-docs:inicio -->
# Área da Clínica

Área do papel `EMPLOYEE`. As rotas estão em `features/clinic/clinic.routes.ts`, protegidas por `authGuard` e `roleGuard('EMPLOYEE')` em `app.routes.ts`. As chamadas estão em [../integrations/vetcare-api.md](../integrations/vetcare-api.md).

O código foi revisto e corrigido em `2df3789`. Só foi testado com a API simulada.

| Rota | Página (`features/clinic/pages/`) | Conteúdo |
|---|---|---|
| `/clinica?dia=AAAA-MM-DD` | `day.page.ts` | Marcações do profissional nesse dia. Sem `dia`, ou com uma data inválida, mostra hoje |
| `/clinica/marcacoes/:id` | `reservation.page.ts` | Motivo, notas, contactos do tutor, confirmar e registar falta |

A moldura (`ui/clinic-shell.ts`) mostra a hora da clínica, a conta e "Sair".

## Dados

- A API só deixa um funcionário ler as marcações que lhe estão atribuídas. Por isso não existe o ecrã "Centro" do protótipo, com todos os veterinários.
- `ClinicApi.myEmployeeId()` lê o `id` de `GET /employees/me` e usa-o como `employeeId` em `GET /reservations`, para deixar de fora as marcações que a pessoa fez como tutor. O contrato não publica o schema dessa resposta: `[não verificado]`.
- Com o separador visível, o dia é lido de novo a cada minuto. Também é lido quando o separador volta a ficar visível e no botão "Atualizar".
- Se essa leitura falhar, a agenda fica no ecrã com um aviso. Sem nada lido para esse dia, aparece o erro com "Tentar de novo".

## Regras (`data/day.ts`)

- O dia vai da meia-noite à meia-noite em `Europe/Lisbon`, também quando muda a hora.
- As canceladas e as faltas ficam numa lista à parte. Em destaque fica a marcação confirmada que está a decorrer ou a próxima.
- **Há quanto tempo começou.** A partir de 15 minutos depois da hora, uma marcação confirmada mostra "há N min". A API não regista chegadas, por isso o ecrã não diz que o tutor está atrasado.
- **Confirmar.** Só marcações `PENDING` no futuro. Que um funcionário o possa fazer é `[não verificado]`.
- **Registar falta.** Só marcações `CONFIRMED`, a partir dos mesmos 15 minutos, com confirmação num `<dialog>`. A regra da API é `[não verificado]`.
- Depois de cada ação a marcação é lida de novo. Um 409 ao registar falta mostra que o estado mudou. Ao confirmar, diz também que a hora pode já estar ocupada.

## Por fazer

- Modo consulta e medições: `clinical-visits` e `animal-measurements` não têm schema de resposta no contrato.
- Centro, sala de espera, salas, urgências e saída: a API não tem esses dados.
- TODO(multi-org): unidade ativa na moldura.
<!-- project-docs:fim -->
