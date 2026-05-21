# Navbar Registration Link Bugfix

Date: 2026-04-03
Status: Fixed
Scope: Frontend navbar navigation, donor signup routing

## Goal

Send the navbar registration action to the donor signup page instead of the login page.

## Context

The unauthenticated navbar exposed a "Registar" link that incorrectly pointed to `/login`, which broke the expected registration flow.

## Proposed Scope

- Fix the desktop navbar registration link.
- Fix the mobile navbar registration link.
- Add regression tests for both states.

## API / Data Model Impact

### UI files

- `frontend/src/app/shared/navbar/navbar.html`

### Tests

- `frontend/src/app/shared/navbar/navbar.spec.ts`

## Implementation Notes

### Root cause

- Both Login and Registar links reused `/login`.

### Fix

- Changed the Registar link to `/donor-signup` on desktop and mobile.

### Behavior

- Login still routes to `/login`.
- Registar now routes to `/donor-signup`.

### Coverage

- Added tests for auth link visibility, desktop/mobile layout, and authenticated state.

## Risks

1. Future navbar refactors could reintroduce the wrong route.
2. Mobile and desktop templates could drift if updated separately.

## Acceptance Criteria

1. The navbar registration link opens `/donor-signup`.
2. The login link continues to open `/login`.
3. Desktop and mobile versions behave the same.
4. Tests protect the route mapping.

## Testing Notes

- Reported test coverage: 28 tests in `navbar.spec.ts`.
- Manual verification was documented for desktop and mobile navigation.

## Status

- Fixed.
