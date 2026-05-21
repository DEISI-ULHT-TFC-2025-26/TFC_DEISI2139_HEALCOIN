# Blockchain Service Refactor — Implementation

Date: 2026-05-15
Status: Implemented
Scope: Backend blockchain module, on-chain integration services

## Goal

Reduce coupling in the blockchain layer, remove duplicated contract setup, and keep compatibility for existing consumers.

## Context

The blockchain layer worked, but one service held multiple responsibilities and repeated provider, wallet, and contract setup across modules.

## Proposed Scope

- Split blockchain responsibilities by use case.
- Centralize contract creation and shared blockchain configuration.
- Preserve the public API consumed by campaigns, donations, deposits, and scanner/writer flows.
- Keep a facade layer to avoid breaking changes.

## API / Data Model Impact

### Public behavior

- No endpoint contract changes were introduced.
- Existing donation, campaign release, campaign cancelation, and mint/top-up flows keep the same outward behavior.

### Affected backend areas

- `backend/src/blockchain`
- `backend/src/blockchain-writer`
- `backend/src/blockchain-scanner`

## Implementation Notes

### Extracted services

- `CampaignLifecycleChainService`
- `DonationChainService`
- `GasSponsorshipService`

### Central factory

- `BlockchainContractFactory` now handles contract instantiation.
- Shared provider and wallet setup moved into one place.
- Basic address validation is centralized.

### Error handling

- `BlockchainErrorMapper` standardizes blockchain errors into HTTP exceptions.
- Existing mappings for insufficient funds, canceled campaigns, unsupported token, and invalid amount were preserved.

### Compatibility

- `BlockchainService` remains as a thin facade.
- Scanner and writer services reuse the central factory.

## Risks

1. Donation flows could regress if facade delegation changes.
2. Nest module dependencies could become harder to trace if boundaries drift.
3. Error message drift could affect tests or API expectations.

## Acceptance Criteria

1. No breaking change in the existing blockchain-facing API.
2. Campaign create, donate, release, cancel, and gas sponsorship still work.
3. Contract setup is centralized.
4. Blockchain responsibilities are split across focused services.
5. Targeted backend tests pass.

## Testing Notes

- `npm run build`
- `npm test -- blockchain.service.spec.ts gas-sponsorship.service.spec.ts`

Reported result:
- build passed
- 2 targeted suites passed
- 8 tests passed

## Status

- Implemented and validated.
