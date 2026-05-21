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

### Feature Documentation First

Before implementing any new feature, the agent must first create a Markdown file in `docs/` for human review.

Rules:
- Use kebab-case names with a suffix that matches the work type: `-proposal.md`, `-spec.md`, `-implementation.md`, or `-bugfix.md`.
- The document must explain context, goal, scope, API/data-model impact, risks, and acceptance criteria.
- If a relevant document already exists, update that file instead of creating a new one.
- Only after the document has been reviewed and approved should the agent proceed with code implementation.

- Use the template file `docs/feature-documentation-template.md` as a starting point and follow its sections (context, goal, scope, API/data-model impact, risks, acceptance criteria).

This applies to new features, meaningful refactors, and changes with functional impact.

---

## Cross-Service Patterns & Standards

These patterns are **reusable across all services** and must be understood before implementation:

### Financial Mutation Pattern (Idempotency & Concurrency Safety)

**Applies to**: Donations, Settlements, Minting, Cancellations

**Mandatory structure**:
```typescript
const locked = await this.lockService.tryAcquireLock(lockKey);
try {
  // 1. Validate preconditions
  // 2. Update state atomically
  // 3. Emit events
} finally {
  await this.lockService.releaseLock(locked);
}
```

**Lock key strategy**:
- Single user mutations: `tx_user_${userId}`
- Campaign mutations: `campaign_${campaignId}`
- Cross-entity: `donation_${donationId}`

**Why**: Prevents double-spending, ensures idempotency, safe for concurrent requests.

---

### Strategy Pattern for Campaign Validation

**Current implementations**:
- `AutoGoalStrategy` — Auto-settle if goal reached
- `ManualAdminStrategy` — Admin manual approval required

**How to add new strategy**:
1. Implement `IValidationStrategy` interface
2. Register in `ValidationStrategyFactory`
3. No changes to existing strategies needed (OCP)

---

### Pull Pattern for Refunds

**Avoid**: Push-based refunds (contract sends funds)
**Use**: Pull-based refunds (donors claim)

**Flow**:
1. Backend sets `campaign.isCancelled = true`
2. Donor calls `claimRefund()` on contract
3. Funds pulled individually → safer, no reentrancy risk

---

### Checks-Effects-Interactions (CEI) Pattern (Solidity Only)

**Order matters for security**:
```solidity
// 1. Check (verify preconditions)
require(amount > 0, "Amount must be positive");

// 2. Effect (update state FIRST)
balance[msg.sender] -= amount;

// 3. Interaction (external call LAST)
token.transfer(recipient, amount);
```

---

### State Machine Pattern: Campaign Lifecycle

**Strict state transitions**:
```
ACTIVE
  ↓
PENDING_VALIDATION
  ↓
PROCESSING_RELEASE
  ↓
COMPLETED   OR   CANCELLED
```

**Validation at each transition**:
- ACTIVE → PENDING_VALIDATION: goal met? time limit reached?
- PENDING_VALIDATION → PROCESSING_RELEASE: admin approval?
- PROCESSING_RELEASE → COMPLETED: funds minted on-chain?

---

## SOLID Principles Checklist

Before submitting code, verify:

- ✅ **S (Single Responsibility)**: Does this class have exactly one reason to change?
- ✅ **O (Open/Closed)**: Can this be extended without modifying existing code? (Use polymorphism)
- ✅ **L (Liskov Substitution)**: Can I swap implementations without breaking contracts?
- ✅ **I (Interface Segregation)**: Are my interfaces small and focused? (Not fat interfaces)
- ✅ **D (Dependency Inversion)**: Do I depend on abstractions, not concrete classes?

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

## SOLID Principles & Architecture Guidelines

### Single Responsibility Principle (SRP)
- Each class has **one reason to change**
- **Controllers**: HTTP validation & request/response mapping only
- **Services**: Business logic only (no HTTP, no database queries directly)
- **Repositories**: Database access only
- **Modules**: Domain-focused (e.g., `AuthModule` ≠ `CampaignModule`)

### Dependency Inversion Principle (DIP)
- **Always inject dependencies**, never instantiate with `new`
- Use NestJS `@Injectable()` and module imports
- Depend on abstractions (interfaces), not concrete classes
- Example: `constructor(private lockService: LockService)` ✓

### Open/Closed Principle (OCP) — Extensibility
- Use **Strategy pattern** for varying behaviors (campaign validation, refund flows)
- Use **Factory pattern** for object creation
- Avoid hardcoded `if/else` chains; rely on polymorphism

### Liskov Substitution & Interface Segregation (LSP/ISP)
- Keep interfaces small and focused (e.g., `IValidationStrategy` has one method: `validate()`)
- Implementations must be substitutable (same contract)
- Don't force unrelated methods into shared interfaces

---

## 12-Factor App Methodology Compliance

HealCoin adheres to the **12-Factor App** methodology for deployment reliability:

| Factor | Implementation |
|--------|-----------------|
| **I. Codebase** | Single monorepo; each service has `package.json` |
| **II. Dependencies** | Explicit in `package.json`; `npm install` before run |
| **III. Config** | Externalized in `.env`; loaded via `ConfigModule` (never hardcoded) |
| **IV. Backing Services** | PostgreSQL treated as attached resource; connection via env variables |
| **V. Build/Run/Dev Separation** | `npm run build` (compile) ≠ `npm start` (run) ≠ `npm run start:dev` (watch) |
| **VI. Stateless Processes** | Services have no local state; distributed state via PostgreSQL + caching |
| **VII. Port Binding** | Each service self-contained (NestJS, Angular, Hardhat); no external server required |
| **VIII. Concurrency** | Lock-based concurrency (financial mutations); horizontally scalable |
| **IX. Disposability** | Services start quickly; stop gracefully (try/finally blocks ensure cleanup) |
| **X. Dev/Prod Parity** | Docker ensures same environment; same code runs everywhere |
| **XI. Logs** | Treat logs as event streams (structure logs; don't write to files) |
| **XII. Admin Processes** | Migrations run in separate process; seeders isolated from main app |

**Key Rule**: Environment-specific config is **external** (`.env`, environment variables)—never baked into code.

### Configuration Management (12-Factor Factor III)

**Strict rules for externalizing configuration**:
- ✅ **DO**: Load from environment variables via `ConfigModule`
- ✅ **DO**: Store sensitive values (DB_PASSWORD, JWT_SECRET) in `.env.local` or secrets manager
- ✅ **DO**: Treat `.env` as deployment config, not code
- ❌ **DON'T**: Hardcode URLs, API keys, or credentials in source code
- ❌ **DON'T**: Commit `.env.production` to version control

**Example (Backend)**:
```typescript
@Injectable()
export class ConfigService {
  getDatabaseUrl() {
    return process.env.DATABASE_URL; // ✅ External
  }

  getJwtSecret() {
    return process.env.JWT_SECRET; // ✅ External, never hardcoded
  }
}
```

### Logging (12-Factor Factor XI)

**Treat logs as event streams, not persistent files**:
- Write logs to `stdout` / `stderr`, not files
- Let deployment environment (Docker, systemd) capture/aggregate logs
- Structure logs for parsing (JSON, key-value pairs)
- **NestJS Logger**: Use `Logger` service; configure transport externally

### Admin Processes (12-Factor Factor XII)

**Database migrations and admin tasks run in separate processes**:
- Migrations are **not** part of the main application startup
- Create dedicated scripts for one-off tasks (seeders, data cleanup)
- **Pattern**:
  ```bash
  # Separate process, not in app runtime
  npm run migrate:latest   # Database migrations
  npm run seed             # Seeding data
  npm run admin:command    # Admin one-off tasks
  ```
- Admin processes use the same codebase and config as main app (same `ConfigModule`, same database connection string from `.env`)

---

## Mandatory Rules by Service

**These rules are non-negotiable. Always consult before implementing features in each service.**

### Backend Rules (NestJS API)

**Objective**: Ensure secure, auditable, and financially consistent API with proper architecture and concurrency handling.

**Architecture & Code Organization**
- Controllers validate input and delegate to Services
- Services contain all business logic
- DTOs must be in `/dto/` folders; entities in `/entities/`
- Follow the layer pattern: `Controller` → `Service` → `Repository/Provider` → `PostgreSQL`

**Security & Authorization**
- Use `JwtAuthGuard` on all protected routes
- Use `RolesGuard` + `@Roles('DONOR', 'ADMIN', etc.)` decorator for role-based access
- **Never** trust client-sent IDs to identify authenticated user; always extract from JWT payload
- All API routes start with `/api/v1`

**Financial Integrity & Concurrency** (CRITICAL)
- **All financial mutations** (Donations, Minting, Settlement, Cancellation) **MUST use locks**
- See **"Financial Mutation Pattern"** above for mandatory structure
- Lock key examples: `tx_user_${userId}`, `campaign_${campaignId}`, `donation_${donationId}`
- **Campaign State Machine** (strict flow): See **"State Machine Pattern"** in Cross-Service Patterns section for full documentation
  - Validate state transitions in service logic

**Database & Migrations**
- Use TypeORM with PostgreSQL
- All migrations must be idempotent and reversible
- Add new migrations before running them

**Web3 Integration**
- Use `ethers.js` for wallet operations (in `/wallets`, `/blockchain-writer` modules)
- Verify token balances before executing transfers
- Keep Web3 logic isolated in dedicated modules; don't mix with REST logic

**Testing**
- Write unit tests for all service business logic
- Write e2e tests for critical flows: auth, campaigns, financial mutations, concurrency scenarios
- Run locally: `npm run test && npm run test:e2e`

---

### Frontend Rules (Angular SPA)

**Objective**: Maintain clean UI architecture, consistent design system, and secure API integration.

**Architecture & Code Organization**
- Use **Standalone Components** (Angular 21+; no NgModules)
- All HTTP calls must go through **Services** (never direct HttpClient in components)
- Layer pattern: `Component` → `Service` → `HttpClient` → `API REST`
- Keep components small and focused; move complex logic to services

**Design System (Mandatory Tailwind Classes)**
- **Primary color**: `bg-blue-600` (`#1D4ED8`)
- **Main background**: `bg-slate-50`
- **Cards/Surfaces**: `bg-white` + `shadow-sm` or `shadow-md`
- **Border radius**: `rounded-xl`
- **Typography**: Modern sans-serif (Inter or equivalent)
- **Status colors**:
  - Success: `text-emerald-500`
  - Pending: `text-amber-500`
  - Error/Rejected: `text-rose-500`
- **UX Details**:
  - Progress bars: neutral background with blue fill
  - Dark mode must maintain contrast and readability

**Security & API Integration**
- Auth token obtained from `POST /auth/login`
- Send JWT in HTTP header: `Authorization: Bearer <token>`
- JWT interceptor configured globally in `app.config.ts`
- Admin routes require JWT + `ADMIN` role
- All authenticated routes must include valid token

**Code Quality**
- Small, focused components
- Encapsulate HTTP logic in services
- Reuse components and utilities before creating new ones
- Prefer **Observables** over Promises when there's no real need for conversion
- Match naming and structure conventions with the rest of the project
- Icons: Lucide Angular (tree-shakeable SVG)

**Testing**
- Run unit tests with `ng test`

---

### Blockchain Rules (Solidity/Hardhat)

**Objective**: Ensure secure, auditable smart contracts with proper access control, reentrancy protection, and correct on-chain accounting.

**Stack & Architecture**
- Framework: Hardhat
- Language: Solidity (latest compatible version)
- Libraries: OpenZeppelin Contracts v5 (import from `@openzeppelin/contracts`)
- Target network: **Polygon L2** (low-cost transactions)
- Auto-generated types: `/typechain-types/` (consumed by backend)

**Mandatory On-Chain Flows**

**Donation Flow**:
1. Frontend/Backend calls `approve(amount)` on **HealToken** (ERC-20)
2. Then calls `donate(amount)` on **HealProject** (campaign contract)
3. Contract updates: `donations[msg.sender] += amount`
- ❌ **Never** send ERC-20 tokens directly to a contract address without calling a state-updating function

**Refund Flow** (Pull Pattern):
- Backend cancels campaign: sets `isCancelled = true`
- Donors call `claimRefund()` individually to pull their funds
- ❌ **Avoid** push-pattern refund loops

**Smart Contracts**:
- `HealToken.sol` – ERC-20 token contract
- `HealProject.sol` – Campaign/donation logic
- `HealFactory.sol` – Factory pattern for deploying new campaigns

**Security Patterns** (CRITICAL)

**CEI Pattern** (Checks-Effects-Interactions):
- See **"Checks-Effects-Interactions (CEI) Pattern"** in Cross-Service Patterns section
- Always update internal state **before** external interactions to prevent reentrancy

**Access Control**:
- Define explicit role checks for privileged functions
- Use OpenZeppelin's `Ownable`, `AccessControl`, or custom guards
- Never assume implicit `msg.sender` behavior; validate explicitly

**Event Emission**:
- Emit clear, detailed events for all state changes relevant to business logic
- Events enable off-chain listeners and audit trails

**Quality & Testing**
- All contracts must compile without warnings: `npx hardhat compile`
- Run all tests: `npx hardhat test`
- Validate: successful compilation, test coverage, correct event emissions, proper reverts, edge cases
- Deploy scripts must be **sequential and idempotent**; store addresses in `deployments.json`

**Common Commands**
```bash
npx hardhat compile        # Compile contracts
npx hardhat test           # Run Solidity tests
npm run deploy:all:local   # Deploy to local Hardhat network
npm run deploy:all:amoy    # Deploy to Polygon Amoy testnet
```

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

## Design Patterns Reference

The following patterns are fundamental to HealCoin architecture:

| Pattern | Usage | Example |
|---------|-------|---------|
| **Factory** | Object creation without exposing logic | `ValidationStrategyFactory`, `HealFactory` |
| **Strategy** | Encapsulate varying behaviors | Campaign validation (AutoGoal vs ManualAdmin) |
| **Pull** | Safe resource reclamation | Donor refunds via `claimRefund()` |
| **Repository** | Abstract data access layer | Service → Repository → Database |
| **Guard/Decorator** | Enforce authorization | `@JwtAuthGuard`, `@Roles('ADMIN')` |
| **Interceptor** | Cross-cutting concerns | JWT token injection in HTTP |
| **Observer** | Reactive streams | RxJS Observables for state changes |
| **State Machine** | Enforce valid state transitions | Campaign lifecycle (ACTIVE → PENDING_VALIDATION → ...) |
| **Lock/Mutex** | Prevent race conditions | `LockService` for financial mutations |
| **Dependency Injection** | Invert control & decouple | NestJS `@Injectable()` and module imports |

**Anti-pattern** ❌ : **Service Locator** — Never use static service lookup; always inject dependencies.

---

## Common Pitfalls & Tips

### ❌ Don't
- Hard-code environment variables—use `.env` file and `ConfigModule`
- Mix Web2/Web3 logic—keep blockchain operations isolated in dedicated modules
- Forget to start PostgreSQL before running backend tests
- Forget to wrap database locks (`LockService`) and Web3 calls inside a `try/finally` block to guarantee lock release and prevent deadlocks
- Transfer ERC-20 tokens directly to a contract address without calling a state-updating function on that contract
- Use standard `if/else` chains for campaign validation; rely on `IValidationStrategy` implementations
- Use **Service Locator** pattern (static service lookups); always inject dependencies via constructor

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
