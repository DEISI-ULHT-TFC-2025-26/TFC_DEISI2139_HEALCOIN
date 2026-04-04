# HealCoin - Modelo de Dados (Estado Implementado)

Data: 2026-04-03
Estado: Implementado (baseline atual do código)
Escopo: Backend (NestJS), PostgreSQL, entidades TypeORM e documentação de schema

Objetivo do documento: centralizar o modelo de dados relacional (PostgreSQL), com tabelas, relacionamentos e regras de integridade.
Validação de referência: alinhado com as entidades em backend/src/**/entities e com os documentos em docs/auth-simplification-proposal.md e docs/hybrid-campaign-validation-spec.md.

## 1) Escopo e Fonte de Verdade

Este documento descreve o modelo de dados off-chain da plataforma HealCoin.

Fontes de verdade:
- Entidades TypeORM no backend.
- Migrações aplicadas no ambiente.
- Constraints e índices efetivamente existentes na base.

Ordem de confiança em caso de divergência:
1. Base de dados (schema real aplicado).
2. Migrações versionadas.
3. Entidades TypeORM.
4. Este documento.

## 2) Inventário Atual de Tabelas

Total atual no schema `public`: 13 tabelas.

Tabela | Módulo Backend | Entidade
--- | --- | ---
admins | admins | Admin
auth_accounts | auth-accounts | AuthAccount
campaigns | campaigns | Campaign
campaign_documents | campaigns | CampaignDocument
campaign_onchain_audit | campaigns | CampaignOnchainAudit
campaign_reviews | campaigns | CampaignReview
contacts | contacts | Contact
deposits | deposits | Deposit
donations | donations | Donation
donors | donors | Donor
fiscal_reports | fiscal | FiscalReport
institutions | institutions | Institution
wallets | wallets | Wallet

## 3) Relacionamentos Principais (ERD Inicial)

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

Notas:
- A tabela campaigns possui constraint única por instituição + título.
- campaign_documents, campaign_reviews e campaign_onchain_audit referenciam campaigns com cascade no delete.
- wallets foi modelada para associação 1:1 com donor ou institution.
- A role de autenticação/autorização é canónica em auth_accounts.role.
- As tabelas de perfil (admins, donors e institutions) não devem duplicar a role.
- auth_accounts.profile_id é uma referência lógica ao perfil (donor/admin/institution), sem FK física no schema atual.
- A coluna contacts.role representa cargo/função do contacto institucional (não é role de autenticação).

## 4) Regras de Integridade e Negócio

- O fluxo de status de campanhas deve respeitar a máquina de estados definida no backend.
- Mutações financeiras críticas devem usar lock transacional/advisory lock para evitar condições de corrida.
- Operações de settlement/refund devem manter consistência entre estado off-chain e eventos on-chain.
- A autorização por perfil deve consumir role a partir do JWT, derivado de auth_accounts.role.
- Evitar redundância de role nas tabelas de domínio para prevenir drift entre dados de perfil e dados de autenticação.

### 4.1) Diretriz de Fonte Única para Role

- Fonte única: auth_accounts.role.
- Tabelas de perfil (admins, donors, institutions): armazenam apenas dados de perfil (identidade e contacto), sem role.
- Guards e endpoints protegidos: validam role via payload JWT (role) e não por colunas de perfil.

### 4.2) Decisão Arquitetural (Resumo)

Decisão | Antes | Agora | Impacto
--- | --- | --- | ---
Fonte de role | role distribuída entre tabelas de perfil e autenticação | role centralizada em auth_accounts.role | Menor risco de inconsistência
Autorização | Possível ambiguidade de origem de role | JWT sempre derivado de auth_accounts | Regras de acesso mais previsíveis
Modelo de perfil | Perfil podia duplicar dado de autorização | Perfil guarda apenas dados de domínio | Menor acoplamento entre autenticação e domínio
Manutenção | Mudança de role exigia sincronização entre fontes | Mudança de role num ponto único | Evolução mais simples e segura

## 5) Dicionário de Dados (Estado Atual da DB)

### admins
- Descrição: perfis administrativos (dados de domínio).
- PK: `id`.
- FKs: nenhuma.
- Colunas: `id`, `email` (unique), `name`, `created_at`, `updated_at`.
- Observações: sem `password` e sem `role` no perfil.

### auth_accounts
- Descrição: fonte única de autenticação/autorização.
- PK: `id`.
- FKs: nenhuma FK física no schema atual.
- Colunas: `id`, `email` (unique), `password_hash`, `role`, `profile_id`, `is_active`, `created_at`, `updated_at`.
- Enum `role` (`auth_accounts_role_enum`): `donor`, `admin`, `institution`.

### campaigns
- Descrição: campanhas e estado operacional/financeiro.
- PK: `id`.
- FKs: `institution_id -> institutions.id`.
- Colunas principais: `title`, `description`, `photoUrl`, `contract_address` (unique), `target_amount`, `status`, `validation_type`, `validation_metadata`, `model_type`, `min_clinical_amount`, `goal_reached_at`, `docs_deadline_at`, `review_started_at`, `review_decided_at`, `approved_for_release_at`, `refund_window_opens_at`, `refund_window_closes_at`, `cancellation_reason_code`, `release_tx_hash`, `refund_tx_hash`, `created_at`, `institution_id`.
- Uniques relevantes: `contract_address`, `(institution_id, title)`.
- Enums:
    - `campaigns_status_enum`: `ACTIVE`, `GOAL_REACHED_ESCROW`, `DOCS_PENDING`, `CLINICAL_REVIEW`, `APPROVED_FOR_RELEASE`, `PENDING_VALIDATION`, `PROCESSING_RELEASE`, `COMPLETED`, `CANCELLED`, `REFUND_WINDOW_OPEN`, `REFUND_WINDOW_CLOSED`.
    - `campaigns_validation_type_enum`: `MANUAL_ADMIN`, `AUTO_GOAL`.
    - `campaigns_model_type_enum`: `ALL_OR_NOTHING`, `FLEX_MIN_CLINICAL`.

### campaign_documents
- Descrição: prova documental submetida por campanha.
- PK: `id`.
- FKs: `campaign_id -> campaigns.id` (ON DELETE CASCADE).
- Colunas: `bundle_hash`, `storage_provider`, `storage_ref`, `submitted_by`, `status`, `submitted_at`, `campaign_id`.
- Enum `status` (`campaign_documents_status_enum`): `SUBMITTED`, `REJECTED`, `ACCEPTED`.

### campaign_reviews
- Descrição: decisões de revisão clínica/administrativa por campanha.
- PK: `id`.
- FKs: `campaign_id -> campaigns.id` (ON DELETE CASCADE).
- Colunas: `reviewer_admin_id`, `decision`, `reason`, `decision_hash`, `decided_at`, `campaign_id`.
- Enum `decision` (`campaign_reviews_decision_enum`): `APPROVED`, `REJECTED`.

### campaign_onchain_audit
- Descrição: trilho de auditoria de eventos on-chain por campanha.
- PK: `id`.
- FKs: `campaign_id -> campaigns.id` (ON DELETE CASCADE).
- Colunas: `event_type`, `tx_hash`, `block_number`, `payload_hash`, `created_at`, `campaign_id`.
- Enum `event_type` (`campaign_onchain_audit_event_type_enum`): `DOCS_HASH_SUBMITTED`, `CLINICAL_DECISION_RECORDED`.

### contacts
- Descrição: contactos associados às instituições.
- PK: `id`.
- FKs: `institution_id -> institutions.id`.
- Colunas principais: `first_name`, `last_name`, `email`, `phone`, `mobile`, `department`, `role`, `is_primary`, `contact_method`, `created_at`, `deactivation_date`, `version`, `institution_id`.
- Observações: `role` nesta tabela representa cargo/função do contacto.

### deposits
- Descrição: pedidos de top-up/mint de saldo.
- PK: `id`.
- FKs: nenhuma.
- Colunas: `donor_id` (varchar), `wallet_address`, `fiat_amount`, `token_amount`, `transaction_hash`, `status`, `created_at`.

### donations
- Descrição: donativos registados e associados a campanha.
- PK: `id`.
- FKs: `donor_id -> donors.id`, `campaign_id -> campaigns.id`.
- Colunas: `amount_fiat`, `amount_token`, `currency`, `donor_nif`, `tx_hash` (unique), `status`, `donation_date`, `donor_id`, `campaign_id`.

### donors
- Descrição: perfis de doador (domínio).
- PK: `id`.
- FKs: nenhuma direta nesta tabela.
- Colunas: `email` (unique), `first_name`, `last_name`, `fiscal_id`, `phone`, `mobile`, `country`, `address`, `district`, `county`, `zip_code`, `created_at`, `updated_at`, `deactivation_date`, `version`.
- Observações: sem `password` e sem `role` no perfil.

### fiscal_reports
- Descrição: relatórios fiscais por doador e ano.
- PK: `id`.
- FKs: `donor_id -> donors.id`.
- Colunas: `fiscal_year`, `donor_nif`, `total_donated`, `details` (jsonb), `status`, `generated_at`, `donor_id`.
- Enum `status` (`fiscal_reports_status_enum`): `CURRENT`, `OBSOLETE`.

### institutions
- Descrição: perfis de instituição beneficiária.
- PK: `id`.
- FKs: nenhuma direta nesta tabela.
- Colunas: `email` (unique), `name`, `description`, `wallet_address`, `fiscal_id` (unique), `phone`, `mobile`, `country`, `address`, `district`, `county`, `zip_code`, `created_at`, `deactivation_date`, `version`.
- Observações: sem `password` e sem `role` no perfil.

### wallets
- Descrição: carteiras custodiais de donor/institution.
- PK: `id`.
- FKs: `donor_id -> donors.id`, `institution_id -> institutions.id`.
- Colunas: `address` (unique), `encrypted_private_key`, `iv`, `owner_type`, `status`, `version`, `created_at`, `donor_id`, `institution_id`.
- Regras 1:1: unique em `donor_id` e unique em `institution_id`.

## 6) Checklist para Evolução de Schema

Ao alterar o modelo de dados:
1. Criar e versionar migração.
2. Atualizar entidades TypeORM.
3. Atualizar este documento (inventário, ERD e dicionário de dados).
4. Validar impacto em testes e2e de fluxos financeiros e campanhas.

## 7) Convenções de Migração (TypeORM)

Comando padrão no backend para gerar migração:

```bash
npx typeorm-ts-node-commonjs -d src/database/typeorm.datasource.ts migration:generate <path>
```

Atenção:
- No estado atual do projeto, o backend usa synchronize: true em src/database/database.module.ts e não possui src/database/typeorm.datasource.ts.
- Se optar por voltar a migrações versionadas, criar e manter um único DataSource dedicado para CLI antes de executar o comando acima.
- Em alterações com novas colunas NOT NULL, prever backfill para dados legados.

## 8) Próximos Passos Recomendados

1. Manter este dicionário sincronizado a cada alteração de schema.
2. Adicionar imagem exportada do ERD (opcional) para apresentações do TFC.
3. Revisar este documento em cada PR que contenha migração, alteração de constraints ou refatoração de entidades/autenticação.

---

Este documento representa o estado implementado no código em 2026-04-03 e deve ser atualizado junto com qualquer mudança de schema no backend.
