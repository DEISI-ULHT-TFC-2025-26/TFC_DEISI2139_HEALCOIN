# HealCoin Development Guide

> **Copilot Instructions** for the HealCoin TFC (Trabalho Final de Curso) platform—a hybrid Web2/Web3 fundraising platform for diabetic foot treatment.

---

## Project Overview

**HealCoin** combines centralized convenience (Web2) with decentralized transparency (Web3) to enable micro-donations with blockchain auditability.

- **Purpose**: Decentralized fundraising for Pé Diabético treatment
- **Architecture**: Monorepo with 3 independent services + PostgreSQL
- **Tech Stack**: NestJS (API) | Angular (Frontend) | Hardhat/Solidity (Smart Contracts)
- **Smart Features**: Role-based access, campaign validation strategies, wallet management, blockchain integration

See [README.md](../README.md) for the full project description.
Service-specific documentation is also available in [backend/README.md](../backend/README.md), [frontend/README.md](../frontend/README.md), and [blockchain/README.md](../blockchain/README.md).

---

## Directory Structure & Service Boundaries

```
/healcoin-tfc
├── /backend          → NestJS REST API (port 3000)
├── /frontend         → Angular SPA (port 4200 local dev / 8080 via Docker)
├── /blockchain       → Solidity contracts + Hardhat (Polygon L2)
├── docker-compose.yml → PostgreSQL + Docker networking
└── README.md
```

| Service | Role | Start Command | Tests |
|---------|------|---|---|
| **Backend** | REST API, Auth, Web3 wallet integration | `npm run start:dev` | `npm run test:e2e` |
| **Frontend** | Donor/Institution dashboards | `ng serve` | `ng test` |
| **Blockchain** | ERC-20 contracts, Factory pattern | (compile only) | `npx hardhat test` |
| **Database** | PostgreSQL via Docker Compose | `docker-compose up -d` | N/A |

---

## Common Tasks

### Full Stack Setup (First Time)
```bash
# 1. Start database
docker-compose up -d

# 2. Backend (new terminal)
cd backend
npm install
npm run start:dev

# 3. Frontend (another terminal)
cd frontend
npm install
ng serve

# 4. Open http://localhost:4200 (local dev) or http://localhost:8080 (Docker frontend)
```

### Backend Development
```bash
cd backend

# Development with auto-reload
npm run start:dev

# Run all tests (unit + service)
npm run test

# Run e2e tests (requires running database)
npm run test:e2e

# Code formatting & linting
npm run format
npm run lint

# Production build
npm run build
npm run start:prod
```

### Frontend Development
```bash
cd frontend

# Dev server (auto-reload)
ng serve

# Build for deployment
ng build

# Unit tests (Vitest)
ng test
```

### Blockchain Work
```bash
cd blockchain

# Install dependencies
npm install

# Compile smart contracts
npx hardhat compile

# View typechain-types (generated)
ls typechain-types/
```

---

## Architecture Patterns & Conventions

### Backend (NestJS)
- **Modules**: Clean separation by domain (`/auth`, `/campaigns`, `/donations`, etc.)
  - Each module has `.controller.ts`, `.service.ts`, `.module.ts`, and `/dto`, `/entities` folders
- **Validation Strategies**: Factory pattern for campaign validation (AutoGoal vs ManualAdmin)
- **Strategy Pattern**: Use `ValidationStrategyFactory` to dynamically evaluate if a campaign is eligible for settlement (e.g., `AUTO_GOAL` vs `MANUAL_ADMIN`)
- **Authentication**: JWT with role-based guards (`@Roles('DONOR')`)
  - See `/auth` for JWT strategy, roles decorator, and auth guard
- **Database**: TypeORM with PostgreSQL; migrations in standard location
- **Idempotency & Concurrency**: Use PostgreSQL Advisory Locks (`LockService`) via `tryAcquireLock` -> `try/finally` -> `releaseLock` for all financial state mutations (Donations, Minting, Settlement, Cancelation) to prevent double-spending
- **State Machine**: Campaigns strictly follow the status flow: `ACTIVE` -> `PENDING_VALIDATION` -> `PROCESSING_RELEASE` -> `COMPLETED` or `CANCELLED`
- **Web3 Integration**: `ethers.js` for wallet operations (in wallets & blockchain modules)

### Frontend (Angular)
- **Standalone Components**: Modern Angular 21+ approach (no NgModules)
- **Auth Interceptor**: Attached globally in `app.config.ts`
- **HTTP Interceptors**: Used for JWT token injection
- **Icons**: Lucide Angular (tree-shakeable SVG icons)
- **Styling**: Tailwind CSS (check `tailwind.config.js`)

### Blockchain (Solidity/Hardhat)
- **Polygon L2** deployment target (low-cost transactions)
- **OpenZeppelin Contracts v5**: Import from `@openzeppelin/contracts`
- **Pull Pattern**: For refunds, strictly use the Pull Pattern (`claimRefund()`). Backend cancels the campaign (`isCancelled = true`), and donors claim funds individually
- **CEI Pattern**: Always apply Checks-Effects-Interactions in Solidity to prevent reentrancy (e.g., zeroing balances before transferring tokens)
- **Donation Flow**: Do not use direct ERC-20 transfers to the project contract. Always use `approve` on the token followed by `donate()` on the project contract to ensure on-chain accounting (`donations[msg.sender] += amount`)
- **Smart Contracts**:
  - `HealToken.sol` – ERC-20 token
  - `HealProject.sol` – Campaign/donation logic
  - `HealFactory.sol` – Factory for creating campaigns
- **Compiled Output**: Auto-generated types in `/typechain-types` (used by backend)

---

## Key Files & Examples

| File | Purpose |
|------|---------|
| [backend/src/app.module.ts](backend/src/app.module.ts#L1) | Module registration, feature imports |
| [backend/src/auth](backend/src/auth) | JWT strategy, roles guard, payload structure |
| [backend/src/campaigns](backend/src/campaigns) | Campaign validation factory, DTOs, entities |
| [frontend/src/app/app.config.ts](frontend/src/app/app.config.ts#L1) | Global providers (router, HTTP, auth interceptor) |
| [frontend/src/auth](frontend/src/auth) | Auth interceptor with token injection |
| [blockchain/contracts](blockchain/contracts) | ERC-20, Factory, Project contracts |
| [docker-compose.yml](docker-compose.yml) | PostgreSQL service + Docker networking |

---

## Common Pitfalls & Tips

### ❌ Don't
- Hard-code environment variables—use `.env` file and `ConfigModule`
- Mix Web2/Web3 logic—keep blockchain operations isolated in dedicated modules
- Forget to start PostgreSQL before running backend tests
- Forget to wrap database locks (`LockService`) and Web3 calls inside a `try/finally` block to guarantee lock release and prevent deadlocks
- Transfer ERC-20 tokens directly to a contract address without calling a state-updating function on that contract
- Use standard `if/else` chains for campaign validation; rely on `IValidationStrategy` implementations

### ✅ Do
- Use the **Factory pattern** for campaign validation strategies
- Place **DTOs** explicitly in `/dto` folders for API validation
- Check `.env` file for required variables before starting services
- Use **role-based guards** with `@Roles()` decorator for protected endpoints
- Use granular lock keys based on the entity mutating state (e.g., `tx_user_${userId}` for donations, `campaign_${campaignId}` for settlements)
- Verify token balances on-chain before executing transfers via `ethers.js`

---

## Debugging & Troubleshooting

### Backend won't start
- Check PostgreSQL is running: `docker-compose ps`
- Verify `.env` variables are set (check docker-compose override)
- There is no dedicated migration script in `backend/package.json`; if needed, add one before running migrations.

### Frontend build fails
- Clear Angular cache: `rm -rf .angular/cache`
- Reinstall node_modules: `rm -rf node_modules && npm install`

### Tests fail
- Backend: Ensure PostgreSQL is fresh (`docker-compose down && docker-compose up -d`)
- Frontend: Clear browser cache or use incognito mode

---

## Copilot Tips

💡 **When working on:**
- **Auth changes** → Check `/backend/src/auth` for guards, strategy, and decorator patterns
- **New API endpoint** → Use ValidationStrategyFactory as reference for dependency injection
- **Angular forms** → Import and configure in application config
- **Smart contracts** → Reference `/typechain-types` for generated ABI types

---

## Related Documentation

- [NestJS Docs](https://docs.nestjs.com) – Backend framework
- [Angular Docs](https://angular.dev) – Frontend framework
- [Hardhat Docs](https://hardhat.org) – Blockchain development
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts) – Smart contract libraries
- [Polygon L2 Docs](https://polygon.technology) – Deployment target
