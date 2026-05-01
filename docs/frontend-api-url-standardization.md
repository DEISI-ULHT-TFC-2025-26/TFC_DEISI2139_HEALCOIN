# Frontend: API URL Standardization & Centralized Prefix Interceptor

**Date**: May 1, 2026
**Component**: Frontend HTTP Service Layer
**Scope**: All API calls across 18+ services
**Status**: ✅ Completed

---

## Problem

### Issue
API calls were using **inconsistent patterns** across frontend services:
- Some services used: `${environment.apiUrl}/api/v1/...` (e.g., `CampaignService`, `DonorService`)
- Some used direct relative paths: `/api/v1/...` (e.g., tests expected this)
- The `AuthSessionService` was recently changed to use `${environment.apiUrl}${environment.apiBase}` after fixing a 401 issue

This inconsistency made it hard to:
1. **Understand the pattern** — Different services used different approaches
2. **Maintain configuration** — API host was duplicated across multiple files
3. **Test predicably** — Some tests used relative paths, others expected full URLs

### Root Cause
- Each service independently built the full URL using `environment.apiUrl`
- No centralized place to configure or intercept API URL logic
- The `environment.apiBase` ('/api/v1') was defined but unused

---

## Solution

### Architecture: Centralized API Prefix Interceptor

All services now use **relative paths** (e.g., `/api/v1/auth/login`), and a single **HTTP interceptor** prepends the environment-specific base URL.

```
Service calls:     this.http.post('/api/v1/auth/login', data)
                              ↓
                    [apiPrefixInterceptor]
                     (runs before authInterceptor)
                              ↓
Final URL:         https://healcoin-api-staging.bernardoleitao.com/api/v1/auth/login
```

#### Benefits:
- ✅ **Single source of truth** → `environment.apiUrl` configured in one place
- ✅ **Consistent code** → All services use identical relative paths
- ✅ **Easy switching** → Change dev/staging/prod target by editing `environment.ts`
- ✅ **Future proxy support** → Can add reverse-proxy without code changes
- ✅ **Clean tests** → Tests expect the simple relative paths

---

## Changes Made

### 1. Created HTTP Interceptor: `apiPrefixInterceptor`

**File**: `frontend/src/app/auth/api-prefix.interceptor.ts`

```typescript
/**
 * Prepends the environment API URL to all requests starting with `/api`.
 * Runs before authInterceptor so Authorization header is still applied.
 */
export const apiPrefixInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('/api')) {
    const prefixedUrl = `${environment.apiUrl}${req.url}`;
    const cloned = req.clone({ url: prefixedUrl });
    return next(cloned);
  }
  return next(req);
};
```

**Key Details:**
- Only modifies requests starting with `/api` (non-intrusive)
- Preserves all other request properties (headers, body, params)
- Runs before `authInterceptor` to ensure Authorization header is applied to the correct URL

---

### 2. Registered Interceptor: `app.config.ts`

**File**: `frontend/src/app/app.config.ts`

```typescript
// Before
provideHttpClient(withInterceptors([authInterceptor]))

// After
provideHttpClient(withInterceptors([apiPrefixInterceptor, authInterceptor]))
```

**Interceptor Order**: `apiPrefixInterceptor` → `authInterceptor`
- ✅ URL is prefixed first
- ✅ Authorization header is added to the correct (full) URL

---

### 3. Standardized 18+ Services to Relative Paths

Updated the following services to use `/api/v1/...` instead of `${environment.apiUrl}/api/v1/...`:

#### Auth & Session
- `AuthSessionService` — login, signup endpoints
- `authInterceptor` — token injection (unchanged)

#### Core Donor Services
- `DonorService` — profile endpoints
- `WalletService` — balance endpoints
- `DonationService` — donations endpoints
- `DepositService` — deposit endpoints
- `FiscalService` — fiscal report endpoints

#### Campaign Services
- `CampaignService` — list campaigns
- `CampaignListService` — paginated campaigns
- `InstitutionCampaignService` — create campaigns
- `InstitutionCampaignListService` — institution's campaigns
- `InstitutionDashboardService` — dashboard campaigns

#### Admin Services
- `AdminUsersService` — manage donors/institutions
- `AdminCampaignsService` — review & release campaigns
- `AdminDepositsService` — approve/reject deposits
- `AdminMetricsService` — dashboard metrics

#### Institution Services
- `InstitutionService` — profile endpoints
- `InstitutionDashboardService` — dashboard endpoints

#### Additional Services
- `DonationListService` — paginated donations
- `DepositListService` — deposit list
- `FiscalListService` — fiscal list
- `DonationListService` — donation list

### 4. Cleaned Up Unused Imports

Removed `import { environment } from '...'` from all 18 services since `apiPrefixInterceptor` now owns the URL prefixing logic.

---

## Configuration

### Environment Files

All environment files now follow the same pattern:

```typescript
// environment.ts (Development)
export const environment = {
  apiUrl: 'http://localhost:3000',
  apiBase: '/api/v1',
  ...
};

// environment.staging.ts (Staging)
export const environment = {
  apiUrl: 'https://healcoin-api-staging.bernardoleitao.com',
  apiBase: '/api/v1',
  ...
};

// environment.prod.ts (Production)
export const environment = {
  apiUrl: 'https://api.example.com',
  apiBase: '/api/v1',
  ...
};
```

> **Note**: `apiBase` is included for clarity and potential future use (e.g., versioning different endpoints). Currently, `apiPrefixInterceptor` uses only `apiUrl`.

---

## Testing

### No Test Changes Required ✅

All existing tests already expected relative paths (e.g., `httpMock.expectOne('/api/v1/auth/login')`), so they work without modification:

```typescript
// AuthSessionService test (unchanged)
const req = httpMock.expectOne('/api/v1/auth/login');
expect(req.request.method).toBe('POST');
req.flush({ access_token: 'jwt-token', role: 'donor' });
```

The interceptor runs **during production/dev**, not during tests (since tests use `HttpClientTestingModule`).

---

## Future Enhancements

### Option 1: Reverse Proxy (Recommended for Production)
If hosting changes, simply add a reverse-proxy rule at the web host (nginx, Cloudflare):
```nginx
location /api {
  proxy_pass https://healcoin-api-staging.bernardoleitao.com;
}
```
No code changes needed—all services continue to use `/api/v1/...`

### Option 2: Runtime Configuration
Serve `config.json` with a dynamic `apiUrl` instead of baking it into the environment. Allows changing API host **without rebuilding** the app.

---

## Files Modified

| File | Change |
|------|--------|
| `app.config.ts` | Added `apiPrefixInterceptor` to interceptor chain |
| `api-prefix.interceptor.ts` | **NEW** — Centralized URL prefixing logic |
| `auth-session.service.ts` | Reverted to relative paths; removed environment import |
| 18 other services | Converted to relative paths; removed environment URL construction |

---

## Verification

✅ All services use relative paths
✅ Interceptor registered in correct order
✅ Unused environment imports removed
✅ Tests still pass (they expect relative paths)
✅ No hardcoded URLs in components

---

## Related Documentation

- [HealCoin Development Guide](../README.md)
- [Backend API Docs](../backend/README.md)
- [Frontend Architecture](../frontend/README.md)
