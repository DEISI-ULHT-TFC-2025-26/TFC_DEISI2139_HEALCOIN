# HealCoin - Modelo Híbrido de Validação (Estado Implementado)

Data: 2026-03-28
Estado: Implementado (baseline atual do código)
Escopo: Backend (NestJS), Blockchain (Solidity), auditoria

Objetivo do documento: descrever o estado atualmente implementado e validado no código, não uma proposta futura.
Validação de referência: alinhado com `campaign-status.enum.ts`, `campaigns.controller.ts` e `campaigns.service.ts`.

## 1) Objetivo Implementado

O fluxo implementado garante:
- bloqueio operacional de release após elegibilidade de meta (via transição para fase documental/revisão);
- validação documental e decisão administrativa antes da libertação de fundos;
- trilho de auditoria no backend com hashes e metadados;
- cancelamento com janela de refund e claim por pull pattern no contrato.

## 2) Regras de Negócio Ativas

1. Atingir elegibilidade de liquidação não liberta fundos automaticamente.
2. A campanha pode ser movida para fase documental (`DOCS_PENDING`) por endpoint administrativo.
3. Submissão documental válida move para revisão clínica (`CLINICAL_REVIEW`).
4. Revisão com decisão `APPROVED` move para `APPROVED_FOR_RELEASE`.
5. Revisão com decisão `REJECTED` cancela campanha e abre janela de refund no backend.
6. Cancelamento manual também abre janela de refund no backend.
7. Reembolso ao doador é feito no contrato por pull pattern (`claimRefund()`).

## 3) Máquina de Estados Implementada

Estados atualmente suportados no backend:
- `ACTIVE`
- `GOAL_REACHED_ESCROW`
- `DOCS_PENDING`
- `CLINICAL_REVIEW`
- `APPROVED_FOR_RELEASE`
- `PENDING_VALIDATION`
- `PROCESSING_RELEASE`
- `COMPLETED`
- `CANCELLED`
- `REFUND_WINDOW_OPEN`
- `REFUND_WINDOW_CLOSED`

Transições implementadas no serviço:
1. `ACTIVE|PENDING_VALIDATION -> DOCS_PENDING`
   - Trigger: `POST /campaigns/:id/escrow` (com elegibilidade positiva)
   - Efeito: define `goalReachedAt` e `docsDeadlineAt` (+30 dias)

2. `GOAL_REACHED_ESCROW|DOCS_PENDING -> CLINICAL_REVIEW`
   - Trigger: `POST /campaigns/:id/docs`
   - Efeito: persiste documento e inicia `reviewStartedAt`

3. `CLINICAL_REVIEW -> APPROVED_FOR_RELEASE`
   - Trigger: `POST /campaigns/:id/review` com `APPROVED`
   - Efeito: define `reviewDecidedAt` e `approvedForReleaseAt`

4. `CLINICAL_REVIEW -> CANCELLED`
   - Trigger: `POST /campaigns/:id/review` com `REJECTED`
   - Efeito: define `cancellationReasonCode = CLINICAL_REJECTED`, abre janela de refund (+180 dias)

5. `APPROVED_FOR_RELEASE -> PROCESSING_RELEASE -> COMPLETED`
   - Trigger: `POST /campaigns/:id/release`
   - Efeito: executa release on-chain e persiste `releaseTxHash`

6. `ACTIVE|PENDING_VALIDATION|GOAL_REACHED_ESCROW|DOCS_PENDING|CLINICAL_REVIEW|APPROVED_FOR_RELEASE -> CANCELLED`
   - Trigger: `POST /campaigns/:id/cancel`
   - Efeito: cancela on-chain, persiste `refundTxHash`, abre janela de refund (+180 dias)

## 4) Política de Campanha Implementada

Modelos persistidos:
- `ALL_OR_NOTHING`
- `FLEX_MIN_CLINICAL`

Campos suportados:
- `model_type`
- `min_clinical_amount`

## 5) Parâmetros Temporais Implementados

Parâmetros atualmente aplicados no código:
- `docsDeadlineAt`: +30 dias após mover para fase documental
- `refundWindowClosesAt`: +180 dias após cancelamento/rejeição

## 6) Prova Documental e Auditoria

Dados off-chain referenciados no backend:
- `storageProvider`
- `storageRef`
- `bundleHash`

Trilho de auditoria persistido:
- tabela `campaign_onchain_audit`
- tipos de evento:
  - `DOCS_HASH_SUBMITTED`
  - `CLINICAL_DECISION_RECORDED`

Endpoint de consulta:
- `GET /campaigns/:id/audit`
- response: estado atual, documentos, revisões e eventos de auditoria

## 7) API Backend Implementada

1. `POST /campaigns/:id/docs`
- Auth: `ADMIN` ou `INSTITUTION`
- body: `{ bundleHash, storageProvider, storageRef }`
- efeito: `GOAL_REACHED_ESCROW|DOCS_PENDING -> CLINICAL_REVIEW`

2. `POST /campaigns/:id/escrow`
- Auth: `ADMIN`
- efeito: `ACTIVE|PENDING_VALIDATION -> DOCS_PENDING`

3. `POST /campaigns/:id/review`
- Auth: `ADMIN`
- body: `{ decision: 'APPROVED'|'REJECTED', reason?, decisionHash? }`
- efeito:
   - aprovado: `CLINICAL_REVIEW -> APPROVED_FOR_RELEASE`
   - rejeitado: `CLINICAL_REVIEW -> CANCELLED`

4. `POST /campaigns/:id/release`
- Auth: `ADMIN`
- efeito: `APPROVED_FOR_RELEASE -> PROCESSING_RELEASE -> COMPLETED`

5. `POST /campaigns/:id/cancel`
- Auth: `ADMIN`
- efeito: `... -> CANCELLED` com abertura de janela de refund

6. `GET /campaigns/:id/audit`
- Auth: `ADMIN` ou `INSTITUTION`
- response: trilho de documentos, revisões e auditoria

## 8) Modelo de Dados Implementado

Tabela `campaigns` (campos relevantes):
- `model_type` enum(`ALL_OR_NOTHING`,`FLEX_MIN_CLINICAL`)
- `min_clinical_amount` decimal(12,2) null
- `goal_reached_at` timestamptz null
- `docs_deadline_at` timestamptz null
- `review_started_at` timestamptz null
- `review_decided_at` timestamptz null
- `approved_for_release_at` timestamptz null
- `refund_window_opens_at` timestamptz null
- `refund_window_closes_at` timestamptz null
- `cancellation_reason_code` varchar null
- `release_tx_hash` text null
- `refund_tx_hash` text null

Tabela `campaign_documents`:
- `id` uuid
- `campaign_id` fk
- `bundle_hash` text
- `storage_provider` varchar
- `storage_ref` text
- `submitted_by` varchar null
- `status` enum(`SUBMITTED`,`REJECTED`,`ACCEPTED`)
- `submitted_at` timestamptz

Tabela `campaign_reviews`:
- `id` uuid
- `campaign_id` fk
- `reviewer_admin_id` varchar
- `decision` enum(`APPROVED`,`REJECTED`)
- `reason` text null
- `decision_hash` text null
- `decided_at` timestamptz

Tabela `campaign_onchain_audit`:
- `id` uuid
- `campaign_id` fk
- `event_type` enum(`DOCS_HASH_SUBMITTED`,`CLINICAL_DECISION_RECORDED`)
- `tx_hash` text null
- `block_number` bigint null
- `payload_hash` text null
- `created_at` timestamptz

## 9) Blockchain Implementado

Contrato `HealProject.sol` com suporte a:
- `donate(address token, uint256 amount)`
- `withdrawToken(address token, uint256 amount)` (owner)
- `cancelCampaign()` (owner)
- `claimRefund()` (pull pattern)

Eventos disponíveis:
- `DonationReceived`
- `FundsWithdrawn`
- `CampaignCancelled`
- `RefundClaimed`

Integração backend:
- release financeiro via `withdrawToken()`
- cancelamento on-chain via `cancelCampaign()`
- persistência de hashes de transação (`releaseTxHash`, `refundTxHash`)

## 10) Concorrência e Segurança Operacional

Para mutações financeiras e de estado crítico:
- uso de advisory lock PostgreSQL por campanha
- aplicado em `executeSettlement()` e `cancelCampaign()`
- lock sempre libertado em `finally`

## 11) Critérios de Aceitação Cobertos no Estado Atual

1. Não há release automática ao atingir meta.
2. Release ocorre apenas após aprovação de revisão e execução explícita.
3. Cancelamento habilita fluxo de refund com claim por pull pattern no contrato.
4. Passos críticos deixam trilho auditável no backend (documentos, revisão e eventos de auditoria).
5. Estrutura implementada evita armazenamento de dados clínicos sensíveis na chain (uso de hashes e referências off-chain).

---

Este documento representa o estado implementado no código em 2026-03-28 e substitui a versão de proposta para efeitos de baseline técnica atual.
