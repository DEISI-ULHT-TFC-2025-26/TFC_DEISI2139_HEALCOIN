# Login Signup Button Bugfix

Date: 2026-04-03
Status: Fixed
Scope: Frontend login page, donor signup visibility

## Goal

Show the signup button only on the donor login tab so the UI matches the role-based signup model.

## Context

The login page previously rendered the "Registar agora" link on both donor and institution tabs, which created a misleading registration path for institutions.

## Proposed Scope

- Hide the signup link on the institution tab.
- Keep the signup link visible on the donor tab.
- Add regression tests for tab-specific visibility.

## API / Data Model Impact

### UI change

- `frontend/src/app/pages/login/login.html`

### Test coverage

- `frontend/src/app/pages/login/login.spec.ts`

## Implementation Notes

### Root cause

- The signup section was rendered unconditionally.

### Fix

- Wrapped the signup section in `@if (activeTab() === 'donor')`.

### Behavior

- Donor tab: signup button visible.
- Institution tab: signup button hidden.

### Security context

- Donors self-register through the public donor endpoint.
- Institutions remain admin-created only.

## Risks

1. Future login tab changes could reintroduce visibility drift.
2. New signup paths could require updated guard and template logic.

## Acceptance Criteria

1. Signup link is visible on the donor tab.
2. Signup link is hidden on the institution tab.
3. The login spec covers the visibility behavior.
4. The UI matches the role-based signup model.

## Testing Notes

- Added 5 regression tests in `login.spec.ts`.
- Manual verification was done on the login page tab switch flow.

## Status

- Fixed.
