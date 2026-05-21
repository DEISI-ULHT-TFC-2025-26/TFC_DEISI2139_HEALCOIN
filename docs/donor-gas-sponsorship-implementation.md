# Donor Gas Sponsorship Implementation

Date: 2026-04-11
Status: Implemented
Scope: Backend donation flow, blockchain integration, PostgreSQL persistence

## Goal

Sponsor native gas for donors during on-chain donations when their wallet balance is too low, while enforcing cooldown and daily limits.

## Context

The donation flow needed a fallback path for wallets without enough native token to pay gas. The implementation adds a controlled top-up step before the normal approve and donate sequence.

## Proposed Scope

- Detect low native balance before donation.
- Attempt a gas top-up from the admin wallet.
- Enforce per-wallet cooldown and daily limit rules.
- Persist sponsorship state in PostgreSQL.

## API / Data Model Impact

### Backend flow

- Integrated into `donateHealCoins` in `BlockchainService`.
- Top-ups are sent with the admin wallet configured through `ADMIN_PRIVATE_KEY`.

### Database entity

- `gas_sponsorship_limits`

### Environment variables

- `ENABLE_GAS_SPONSORSHIP`
- `GAS_TOPUP_AMOUNT_POL`
- `GAS_MIN_REQUIRED_POL`
- `GAS_TOPUP_COOLDOWN_SECONDS`
- `GAS_TOPUP_MAX_PER_DAY`
- `NATIVE_TOKEN_SYMBOL`

## Implementation Notes

### Runtime behavior

- If sponsorship is disabled, the flow returns a manual top-up error.
- If balance is already sufficient, no top-up occurs.
- If balance is low and sponsorship is enabled, cooldown and daily limits are checked first.
- After a successful top-up, native balance is checked again before donation continues.

### Persistence

- Cooldown and daily limit tracking moved from memory to PostgreSQL via TypeORM.
- The state is stored per wallet address.

### Validation

- Backend unit tests were added for active sponsorship, disabled sponsorship, and cooldown behavior.

## Risks

1. Misconfigured env values can block donation flows.
2. Manual database edits can corrupt sponsorship counters.
3. A fixed top-up amount may not match real network gas needs.

## Acceptance Criteria

1. Low-balance donors can receive sponsored gas when allowed.
2. Cooldown and daily limits are enforced per wallet.
3. Sponsorship state persists across backend restarts.
4. Donations continue only after a successful recheck.
5. The donation flow fails clearly when sponsorship is unavailable.

## Testing Notes

- Validation run reported: `cd backend && npm test -- blockchain.service.spec.ts`.
- Reported scenarios: active sponsorship with low balance, disabled sponsorship, cooldown between top-ups.

## Status

- Implemented.
