# Donor Signup Implementation

Date: 2026-04-03
Status: Implemented
Scope: Frontend, backend integration, routing

## Goal

Provide a working donor self-registration flow through `/donor-signup`, replacing the broken `/register` path.

## Context

The platform needed a complete signup experience for new donors. The previous registration route was not usable, so the flow was moved to a dedicated page and tied into the existing auth and donor creation flow.

## Proposed Scope

- Create a standalone donor signup page.
- Validate all form fields on the frontend.
- Submit signup data to `POST /api/v1/donors`.
- Add a public route for unauthenticated users.
- Update the login page registration link to point to the new route.

## API / Data Model Impact

### Backend endpoint

- `POST /api/v1/donors`
- Authentication: public
- Success: `201 Created`
- Typical validation failures: `400 Bad Request`
- Duplicate email: `409 Conflict`

### Request body

```json
{
  "firstName": "João",
  "lastName": "Silva",
  "email": "joao.silva@example.com",
  "password": "securePassword123",
  "address": "Rua Principal, 123",
  "country": "Portugal",
  "fiscalId": "123456789"
}
```

## Implementation Notes

### Frontend page

- `frontend/src/app/pages/donor-signup/donor-signup.ts`
- `frontend/src/app/pages/donor-signup/donor-signup.html`
- `frontend/src/app/pages/donor-signup/donor-signup.css`

Key behavior:
- reactive form with validation
- password matching validation
- show/hide password toggles
- loading state during submit
- success and error messages

### Auth/session service

- `frontend/src/app/auth/auth-session.service.ts`
- Added `signup(donorData)` that posts to `/api/v1/donors`

### Routing

- `frontend/src/app/app.routes.ts`
- Added `/donor-signup` route guarded by `publicOnlyGuard`

### Navigation

- `frontend/src/app/pages/login/login.html`
- Updated the registration link to `/donor-signup`

## Risks

1. Signup validation could drift between frontend and backend.
2. Route access could fail if `publicOnlyGuard` changes.
3. UX regressions could appear on mobile or dark mode.

## Acceptance Criteria

1. Users can open `/donor-signup` and submit a valid donor registration.
2. The login page registration link points to `/donor-signup`.
3. Authenticated users are blocked from the signup page.
4. Invalid inputs are rejected with clear messages.
5. Successful signup returns the user to the login flow.

## Testing Notes

Manual checks used for validation:

- landing page to login navigation
- login page to signup navigation
- validation errors for empty and invalid fields
- successful signup flow
- duplicate email error handling

## Status

- Implemented and validated.
