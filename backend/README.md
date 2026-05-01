# HealCoin Backend (NestJS)

API REST principal da plataforma HealCoin.

Estado do documento: implementado e alinhado com o backend atual (2026-03-28)
Objetivo do documento: referência operacional do serviço backend

## O que este serviço faz

- Autenticação e autorização com JWT e roles.
- Gestão de campanhas, doações, depósitos e fluxos financeiros.
- Integração com PostgreSQL (TypeORM).
- Integração Web3 (ethers.js) para operações de carteira e contratos.

## Autenticação e Login (atual)

- Endpoint de login: `POST /api/v1/auth/login`.
- Resposta de login: `{ access_token }`.
- Claims principais do JWT:
  - `sub`: id do perfil (`userId`) do donor/admin/institution
  - `role`: `donor` | `admin` | `institution`
  - `accountId`: id da conta em `auth_accounts` (credencial de autenticação)

Modelo de dados de autenticação:

- `auth_accounts` é a fonte única de credenciais (`email`, `password_hash`, `role`, `profile_id`).
- `donors`, `admins` e `institutions` guardam apenas dados de perfil/domínio.
- `password` e `role` não são persistidos nas tabelas de perfil.

Autorização:

- `JwtAuthGuard` valida token Bearer.
- `RolesGuard` aplica `@Roles(...)` com base no claim `role` do JWT.

### Identificadores no payload autenticado

- `userId` vem de `sub` e identifica o perfil de domínio do utilizador.
- `accountId` identifica a conta de autenticação em `auth_accounts`.
- Em endpoints de perfil, use `userId` para carregar dados do donor/admin/institution.

## Endpoints de Donor

- `POST /api/v1/donors` cria um donor público.
- `GET /api/v1/donors/profile` devolve apenas os dados do perfil autenticado.
- `GET /api/v1/donors/balance` devolve apenas o saldo e endereço da carteira do donor autenticado.
- `PATCH /api/v1/donors/me` atualiza parcialmente o perfil do donor autenticado.
- `DELETE /api/v1/donors/me` desativa a conta do donor autenticado.
- `GET /api/v1/donors` lista donors para admin, com paginação via `limit` e `offset`.
- `GET /api/v1/donors/:id` devolve um donor específico para admin.

Os endpoints `profile` e `balance` estão separados de propósito para manter payloads pequenos e permitir refresh independente no frontend.

## Requisitos

- Node.js 20+
- npm 10+
- PostgreSQL ativo (via Docker Compose na raiz)
- Arquivo `.env` configurado na raiz do projeto

## Execução recomendada (Docker)

Na raiz do monorepo:

```bash
docker compose up -d backend postgres
```

API base URL: `http://localhost:${PORT}/api/v1` (default `http://localhost:3000/api/v1`)

## Scripts

```bash
npm run start        # modo padrão
npm run start:dev    # modo desenvolvimento com watch
npm run start:debug  # debug com watch
npm run start:prod   # executa build de produção

npm run build        # build do projeto
npm run lint         # lint + correção automática
npm run format       # formata ficheiros TS

npm run test         # testes unitários (Jest)
npm run test:e2e     # testes E2E (Jest)
npm run test:cov     # cobertura
```

## Testes

- Antes de executar `npm run test:e2e`, confirme que o PostgreSQL está ativo.
- Em caso de estado inconsistente de banco para e2e, reinicie os containers:

```bash
docker compose down
docker compose up -d postgres
```

## Pontos de arquitetura

- Prefixo global da API: `/api/v1`.
- Estratégia de validação de campanhas baseada em Factory/Strategy.
- Mutações financeiras usam locks para evitar condições de corrida.

## Troubleshooting rápido

- API não arranca:
  - Verifique `.env` na raiz.
  - Verifique se a porta `${PORT}` (default `3000`) está livre.
  - Verifique status do DB com `docker compose ps`.

- Erros de ligação ao DB:
  - Confirme credenciais e host no `.env`.
  - Se estiver em Docker, o backend usa `DB_HOST=postgres`.
