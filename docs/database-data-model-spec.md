# Database Data Model — Spec

Date: 2026-04-03
Status: Implemented
Scope: Backend, PostgreSQL, TypeORM entities, schema documentation

## Goal

Describe the current off-chain relational model for HealCoin, including tables, relationships, integrity rules, and migration guidance.

## Context

This document is the reference for the live PostgreSQL schema and the related TypeORM entities used by the backend.

## Current Schema

- Total tables in `public`: 13.
- Source of truth priority: database schema, versioned migrations, TypeORM entities, then this document.

### Table inventory

| Table | Backend module | Entity |
|---|---|---|
| admins | admins | Admin |
| auth_accounts | auth-accounts | AuthAccount |
| campaigns | campaigns | Campaign |
| campaign_documents | campaigns | CampaignDocument |
| campaign_onchain_audit | campaigns | CampaignOnchainAudit |
| campaign_reviews | campaigns | CampaignReview |
| contacts | contacts | Contact |
| deposits | deposits | Deposit |
| donations | donations | Donation |
| donors | donors | Donor |
| fiscal_reports | fiscal | FiscalReport |
| institutions | institutions | Institution |
| wallets | wallets | Wallet |

### Main relationships

```mermaid
erDiagram
    INSTITUTIONS ||--o{ CONTACTS : has
    INSTITUTIONS ||--o{ CAMPAIGNS : owns
    INSTITUTIONS ||--o| WALLETS : has

    DONORS ||--o{ DONATIONS : makes
    DONORS ||--o{ FISCAL_REPORTS : receives
    DONORS ||--o| WALLETS : has

    CAMPAIGNS ||--o{ DONATIONS : receives
    CAMPAIGNS ||--o{ CAMPAIGN_DOCUMENTS : contains
    CAMPAIGNS ||--o{ CAMPAIGN_REVIEWS : reviewed_by
    CAMPAIGNS ||--o{ CAMPAIGN_ONCHAIN_AUDIT : audited_in
```

## Integrity Rules

- Campaign status must follow the backend state machine.
- Critical financial mutations must use transaction or advisory locks.
- Settlement and refund flows must stay consistent across off-chain state and on-chain events.
- Authorization must use `auth_accounts.role` from the JWT payload.
- Profile tables should not duplicate authorization roles.

### Role source of truth

- Single source: `auth_accounts.role`.
- Profile tables store only domain data.
- Guards and protected endpoints validate role from JWT payload.

### Architectural decision summary

| Decision | Before | Now | Impact |
|---|---|---|---|
| Role source | Distributed across profile and auth tables | Centralized in `auth_accounts.role` | Lower inconsistency risk |
| Authorization | Ambiguous role origin | JWT derived from `auth_accounts` | Predictable access rules |
| Profile model | Could duplicate auth data | Stores only domain data | Less coupling |
| Maintenance | Sync across sources | Single update point | Safer evolution |

## Data Dictionary

### Key tables

- `admins`: admin profile data only.
- `auth_accounts`: authentication and authorization source of truth.
- `campaigns`: campaign state and finance data.
- `campaign_documents`: campaign document proofs.
- `campaign_reviews`: review decisions.
- `campaign_onchain_audit`: on-chain audit trail.
- `contacts`: institution contacts.
- `deposits`: top-up and mint requests.
- `donations`: campaign donations.
- `donors`: donor profile data only.
- `fiscal_reports`: yearly donor reports.
- `institutions`: institution profile data only.
- `wallets`: custodial wallets for donors and institutions.

## Schema Evolution Checklist

1. Create and version the migration.
2. Update TypeORM entities.
3. Update this document.
4. Validate impact on tests and critical flows.

## TypeORM Migration Convention

Standard generation command:

```bash
npx typeorm-ts-node-commonjs -d src/database/typeorm.datasource.ts migration:generate <path>
```

Notes:

- The current backend still uses `synchronize: true` in `src/database/database.module.ts`.
- A dedicated datasource is needed before adopting versioned migrations again.
- New non-null columns should include backfill planning.

## Recommended Next Steps

- Keep the dictionary synchronized with each schema change.
- Optionally add an exported ERD image for presentations.
- Review this document whenever migrations, constraints, or auth entities change.

## Status

- Implemented and kept as a reference document.
