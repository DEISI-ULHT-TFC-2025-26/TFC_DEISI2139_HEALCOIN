# Blockchain Deploy Refactor — Implementation

Date: 2026-04-11
Status: Implemented
Scope: Blockchain deploy scripts, local deployment state, idempotent execution

## Goal

Split the blockchain deploy flow into sequential scripts with persisted local state so deployments can resume safely after failure.

## Context

The original monolithic deploy flow was refactored to reduce the impact of network issues, gas failures, and interrupted execution.

## Proposed Scope

- Deploy each contract in a separate step.
- Persist deployed addresses per network.
- Skip redeploying contracts already recorded locally.
- Pass the `HealProject` address into the factory step from stored state.

## API / Data Model Impact

### Scripts

- `01_deploy_token.ts`
- `02_deploy_project.ts`
- `03_deploy_factory.ts`
- `04_show_deployments.ts`

### Local state

- `blockchain/deployments.json`
- `blockchain/scripts/deployment-state.ts`

### Package commands

- `npm run deploy:token:local`
- `npm run deploy:project:local`
- `npm run deploy:factory:local`
- `npm run deploy:all:local`
- `npm run deploy:token:amoy`
- `npm run deploy:project:amoy`
- `npm run deploy:factory:amoy`
- `npm run deploy:all:amoy`
- `npm run deploy:show`

## Implementation Notes

### Deploy flow

- `01_deploy_token.ts` deploys `HealToken`.
- `02_deploy_project.ts` deploys `HealProject`.
- `03_deploy_factory.ts` reads the `HealProject` address and deploys `HealFactory`.
- `04_show_deployments.ts` prints the current deployment state.

### Idempotency

- Each script checks `deployments.json` before deploying.
- Existing addresses are reused and the script exits cleanly.
- The factory step fails explicitly if the `HealProject` address is missing.

### Network rules

- Local deploy uses `hardhat`.
- Testnet deploy uses `amoy`.
- `deployments.json` is ignored in Git.

## Risks

1. Local state can drift if `deployments.json` is edited manually.
2. The factory step depends on project deployment order.
3. Network-specific addresses can be reused incorrectly if the wrong network is selected.

## Acceptance Criteria

1. Each contract deploys independently.
2. The deploy flow resumes after interruption.
3. Existing addresses are not redeployed.
4. The factory reads the stored `HealProject` address.
5. Compile validation succeeds.

## Testing Notes

- Validation reported: `npx hardhat compile` completed without errors.
- TypeScript scripts were reported as statically valid.

## Status

- Implemented.
