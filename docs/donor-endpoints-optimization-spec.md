# Donor Endpoints Optimization — Spec

Date: 2026-04-11
Status: Implemented
Scope: Backend donor API, frontend donor dashboard

## Goal

Keep donor profile and balance reads separate while adding profile update, account deactivation, and paginated admin listing.

## Context

The donor API needed clearer route boundaries. Profile and balance were already split conceptually, but the route structure, update flow, and admin listing needed to be normalized.

## Proposed Scope

- Keep `GET /donors/profile` and `GET /donors/balance` separate.
- Add `PATCH /donors/me` for profile updates.
- Add `DELETE /donors/me` for account deactivation.
- Add pagination to the admin donor list.
- Reorder routes so specific routes are matched before generic `:id` routes.

## API / Data Model Impact

### Backend endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/donors` | Register new donor |
| `PATCH` | `/donors/me` | Update profile |
| `DELETE` | `/donors/me` | Deactivate account |
| `GET` | `/donors/profile` | Get profile only |
| `GET` | `/donors/balance` | Get balance only |
| `GET` | `/donors` | List donors with pagination |
| `GET` | `/donors/:id` | Get donor by id |

### DTOs and data flow

- `UpdateDonorDto` supports partial profile edits.
- `ProfileResponseDto` remains the profile-only contract.

## Implementation Notes

### Backend changes

- `donors.controller.ts` was reorganized to keep route precedence correct.
- `donors.service.ts` gained pagination, profile lookup, wallet lookup, profile update, and deactivation methods.

### Frontend changes

- Added a dedicated donor dashboard service for profile and balance calls.
- The UI continues to fetch profile and balance separately.

### Validation and tests

- Backend unit tests were updated and passed.

## Risks

1. Route ordering could break if new generic routes are added later.
2. Profile update and deactivation flows could drift from backend validation.
3. Dashboard usage could still bypass the new service if other components are not aligned.

## Acceptance Criteria

1. Profile and balance remain separate reads.
2. Donors can update their profile with `PATCH /donors/me`.
3. Donors can deactivate their account with `DELETE /donors/me`.
4. Admin donor listing supports pagination.
5. Backend donor tests pass.

## Testing Notes

- Backend unit test result reported: 112 tests passed.
- Tested flows included donor creation, pagination, profile update, deactivation, and role-based access.

## Status

- Implemented and tested.
