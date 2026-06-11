# Campaign Detail Page + Extra Details

Date: 2026-06-11
Status: Approved
Scope: cross-service (backend + frontend)

## Goal

Permitir que doadores acedam a uma página dedicada por campanha (`/campaigns/:id`) com informação clínica e financeira completa, e que possam fazer doações a partir dessa página. Permitir que instituições adicionem e editem "detalhes extra" (descrição longa, links, impacto esperado, prazo) ao criar ou após criar uma campanha.

## Context

Atualmente, as campanhas são apresentadas apenas em cartões na lista pública. Não existe uma página individual de campanha nem campos para informação clínica detalhada. As instituições só podem criar campanhas básicas, sem possibilidade de enriquecer o conteúdo posteriormente.

## Proposed Scope

- **Backend**: Adicionar campos `longDescription`, `externalLinks` (jsonb), `expectedImpact`, `deadline` à entidade `Campaign`. Novos endpoints: `GET /campaigns/:id` (público) e `PATCH /campaigns/:id/details` (apenas instituição dona).
- **Frontend — Doador**: Nova página `/campaigns/:id` com toda a informação. Botão "Ver Campanha" em cada cartão. Botão "Doar" proeminente na página de detalhe.
- **Frontend — Instituição**: Modal "Detalhes Extras" acessível ao criar (botão "Adicionar Detalhes" ao lado de "Criar Campanha") e a partir da lista (botão "Editar Detalhes" em cada card).

## API / Data Model Impact

### Entidade `Campaign` — novos campos
| Campo | Tipo | Nullable |
|---|---|---|
| `longDescription` | text | sim |
| `externalLinks` | jsonb | sim |
| `expectedImpact` | varchar | sim |
| `deadline` | timestamptz | sim |

### Endpoints novos
- `GET /api/v1/campaigns/:id` — público; retorna campanha + institution + fundraising metrics
- `PATCH /api/v1/campaigns/:id/details` — JWT INSTITUTION; só dona da campanha; atualiza campos de detalhes

### DTOs novos
- `UpdateCampaignDetailsDto`

### Frontend DTOs
- `CampaignDto` extendido com os novos campos

## Risks

1. Sincronização do schema via `synchronize: true` (TypeORM) pode alterar a tabela automaticamente em produção — deve ser controlado.
2. `externalLinks` como JSONB sem validação de schema pode receber dados malformados — validação no DTO com `IsArray`, `ValidateNested`.
3. A página de detalhe é pública, mas o botão Doar exige JWT — tratar o caso de utilizador não autenticado (redirecionar para login).

## Acceptance Criteria

1. `GET /api/v1/campaigns/:id` retorna campanha com campos de detalhe e métricas de fundraising.
2. `PATCH /api/v1/campaigns/:id/details` com JWT de outra instituição retorna 403.
3. Cartões de campanha têm botão "Ver Campanha" que navega para `/campaigns/:id`.
4. Página de detalhe exibe: título, instituição, descrição longa, impacto esperado, prazo, orçamento, barra de progresso, links externos.
5. Botão "Doar" na página de detalhe abre modal de doação.
6. Instituição consegue adicionar/editar detalhes extra via modal.

## Implementation Notes

- A rota `/campaigns/:id` é pública (sem guarda).
- Usar TypeORM `synchronize` em dev; em prod criar migração manual.
- O botão "Adicionar Detalhes" fica ao lado do botão "Criar Campanha" no header; após criação, o modal de detalhes pode ser aberto imediatamente via evento `(created)`.

## Status

- Approved
