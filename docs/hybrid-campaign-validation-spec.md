# Hybrid Campaign Validation Spec

Date: 2026-03-28
Status: Implemented
Scope: Backend, blockchain, audit trail

## Goal

Describe the implemented hybrid campaign validation flow, including document review, release approval, audit trail, and refund handling.

## Context

The current codebase uses a hybrid validation model so a campaign does not release funds immediately after reaching a threshold. It requires document submission and administrative review before release.

## Proposed Scope

- Block automatic release after goal eligibility.
- Move campaigns into a document and review phase first.
- Persist audit data for documents and review decisions.
- Use pull-pattern refunds on-chain after cancelation or rejection.

## API / Data Model Impact

### Backend endpoints

- `POST /campaigns/:id/escrow`
- `POST /campaigns/:id/docs`
- `POST /campaigns/:id/review`
- `POST /campaigns/:id/release`
- `POST /campaigns/:id/cancel`
- `GET /campaigns/:id/audit`

### State machine

Supported states:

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

### Data tables

- `campaigns`
- `campaign_documents`
- `campaign_reviews`
- `campaign_onchain_audit`

### Blockchain contract

- `HealProject.sol` supports `donate`, `withdrawToken`, `cancelCampaign`, and `claimRefund`.

## Implementation Notes

### Implemented transitions

- `ACTIVE|PENDING_VALIDATION -> DOCS_PENDING`
- `GOAL_REACHED_ESCROW|DOCS_PENDING -> CLINICAL_REVIEW`
- `CLINICAL_REVIEW -> APPROVED_FOR_RELEASE`
- `CLINICAL_REVIEW -> CANCELLED`
- `APPROVED_FOR_RELEASE -> PROCESSING_RELEASE -> COMPLETED`
- `ACTIVE|PENDING_VALIDATION|GOAL_REACHED_ESCROW|DOCS_PENDING|CLINICAL_REVIEW|APPROVED_FOR_RELEASE -> CANCELLED`

### Audit and timing

- Document submissions store `storageProvider`, `storageRef`, and `bundleHash`.
- Audit events record document hashes and clinical decisions.
- Refund windows open for 180 days after cancelation or rejection.
- Document phase deadlines are set for 30 days.

### Concurrency

- Campaign state mutations use PostgreSQL advisory locks.
- Locks are released in `finally` blocks.

## Risks

1. State transitions could regress if a service bypasses the intended flow.
2. Audit data could drift if backend persistence and chain events diverge.
3. Refund behavior could break if pull-pattern assumptions change.

## Acceptance Criteria

1. Funds are not released automatically when eligibility is reached.
2. Document review is required before release.
3. Cancelation opens the refund flow.
4. Audit trail entries exist for document and review events.
5. Sensitive data is kept off-chain and represented by hashes and references.

## Testing Notes

- Verified against `campaign-status.enum.ts`, `campaigns.controller.ts`, and `campaigns.service.ts`.

## Status

- Implemented and validated.
