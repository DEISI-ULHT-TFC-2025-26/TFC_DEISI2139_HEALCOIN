# Frontend API URL Standardization — Spec

Date: 2026-05-01
Status: Completed
Scope: Frontend HTTP service layer

## Goal

Standardize frontend API calls to use relative `/api/v1/...` paths and centralize URL prefixing in one interceptor.

## Context

Frontend services were building API URLs in inconsistent ways. Some used full environment-based URLs, others already used relative paths, and tests expected the relative form.

## Proposed Scope

- Use relative API paths across all frontend services.
- Add a single interceptor to prepend the environment-specific base URL.
- Keep `authInterceptor` behavior unchanged.
- Remove duplicated environment URL construction from services.

## API / Data Model Impact

### Frontend request flow

- Services call `/api/v1/...` directly.
- `apiPrefixInterceptor` prepends `environment.apiUrl`.
- `authInterceptor` still adds the authorization header after URL prefixing.

### Environment settings

- `apiUrl` remains the source of truth for host selection.
- `apiBase` stays defined for clarity and future versioning use.

## Implementation Notes

### New interceptor

- File: `frontend/src/app/auth/api-prefix.interceptor.ts`
- Responsibility: prefix only requests that start with `/api`.

### Registration

- File: `frontend/src/app/app.config.ts`
- Interceptor order: `apiPrefixInterceptor` then `authInterceptor`.

### Service updates

- All frontend services were converted to relative paths.
- Unused `environment` imports were removed from service files.

## Risks

1. A service could still hardcode a full URL and bypass the interceptor.
2. Interceptor ordering could break auth header application if changed.
3. Test fixtures could drift if they stop expecting relative paths.

## Acceptance Criteria

1. Frontend services use relative `/api/v1/...` paths.
2. API URL prefixing is handled in one place.
3. Auth headers still reach the final request.
4. Existing tests continue to pass with relative paths.
5. No hardcoded backend URLs remain in service code.

## Testing Notes

- Existing tests already expected relative URLs such as `/api/v1/auth/login`.
- The interceptor runs in app execution, not in `HttpClientTestingModule` tests.

## Status

- Completed and verified.
