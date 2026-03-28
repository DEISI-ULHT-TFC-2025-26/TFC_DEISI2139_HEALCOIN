# HealCoin - Modelo de Dados (Estado Implementado)

Data: 2026-03-28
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

## 4) Regras de Integridade e Negócio

- O fluxo de status de campanhas deve respeitar a máquina de estados definida no backend.
- Mutações financeiras críticas devem usar lock transacional/advisory lock para evitar condições de corrida.
- Operações de settlement/refund devem manter consistência entre estado off-chain e eventos on-chain.

## 5) Dicionário de Dados (Template por Tabela)

Use o template abaixo para detalhar cada tabela:

```md
### <nome_da_tabela>

Descrição:
- <papel da tabela no domínio>

Chave primária:
- <coluna(s) PK>

Chaves estrangeiras:
- <coluna_fk> -> <tabela_alvo.coluna>

Colunas:
| Coluna | Tipo | Null | Default | Regra |
| --- | --- | --- | --- | --- |
| id | uuid | não | gen_random_uuid() | PK |

Índices:
- <nome_indice> (<colunas>)

Constraints:
- <nome_constraint>: <definicao>

Auditoria:
- created_at: <sim/nao>
- updated_at: <sim/nao>
- deleted_at: <sim/nao>

Observações:
- <detalhes relevantes>
```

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
- Garantir exatamente um DataSource exportado em src/database/typeorm.datasource.ts.
- Em alterações com novas colunas NOT NULL, prever backfill para dados legados.

## 8) Próximos Passos Recomendados

1. Completar o dicionário de dados para campaigns, donations, donors e wallets (prioridade alta).
2. Adicionar imagem exportada do ERD (opcional) para apresentações do TFC.
3. Revisar este documento em cada PR que contenha migração.

---

Este documento representa o estado implementado no código em 2026-03-28 e deve ser atualizado junto com qualquer mudança de schema no backend.
