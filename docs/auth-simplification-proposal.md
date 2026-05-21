# Auth Simplification Proposal

Date: 2026-03-28
Status: Implemented
Scope: backend (auth)

## Goal

Centralize login and authorization around a single authentication source while preserving the `admin`, `donor`, and `institution` roles.

## Context

Previously, login routines searched across `donors`, `admins`, and `institutions`, duplicating credential ownership and increasing the risk of email collisions and auth drift.

## Proposed Scope

- Use `auth_accounts` as the single source of authentication truth.
- Keep `sub` compatible with existing endpoints that expect a profile id.
- Preserve role-based access through `JwtAuthGuard` and `RolesGuard`.
- Remove password and redundant role storage from profile tables.
- Avoid large legacy data migrations in this iteration.

## API / Data Model Impact

### Login flow

- Endpoint: `POST /auth/login`
- Password hash: `bcrypt`
- JWT payload: `sub`, `email`, `role`, `accountId`

### Authentication model (auth_accounts)

Fields:

1. `id` (uuid, PK)
2. `email` (unique, not null)
3. `password_hash` (not null)
4. `role` (`admin`, `donor`, `institution`)
5. `profile_id` (uuid, not null)
6. `is_active` (boolean, default true)
7. `created_at`
8. `updated_at`

### Affected tables

- `donors`
- `admins`
- `institutions`
- `auth_accounts`

## Implementation Notes

### Implemented flow

- `AuthService.validateUser` reads only from `auth_accounts`.
- User creation creates the profile and the matching auth account in one logical flow (atomic where possible).
- `role` is canonical in `auth_accounts` and removed from profile tables.

### Validation & Tests

- Unit tests for `AuthService` and auth utilities.
- E2E tests covering role-based access flows.
- Negative test cases: invalid login, inactive account, role mismatch.

## Risks

1. Profile and auth account creation may drift if not executed atomically.
2. Some endpoints may still expect `sub` to map directly to a profile id.
3. Legacy fixtures or seeds might assume passwords exist on profile tables.

## Acceptance Criteria

1. `POST /auth/login` only queries `auth_accounts` for authentication.
2. Email uniqueness enforced via `auth_accounts`.
3. Protected routes authorize correctly using role from JWT.
4. Unit and E2E auth tests pass.
5. Backend build remains green.

## Testing Notes

Validated references:

- `backend/src/auth/auth.service.ts`
- `backend/src/auth-accounts/entities/auth-account.entity.ts`

## Status

- Implemented and validated.
