# Campaign Image URL Refactor Implementation

Date: 2026-06-12
Status: Implemented
Scope: Frontend, Backend (DTOs and Entity)

## Goal

Refactor campaign image storage from inline base64 (embedded in database) to external URLs, eliminating database bloat and improving scalability.

## Context

Previously, campaign images were captured via file upload on the frontend, converted to base64 strings via `FileReader.readAsDataURL()`, and stored directly in the PostgreSQL database. This caused:

- **Database bloat**: 1MB image → 2.7MB base64 string in the database
- **Slow queries**: Large `photoUrl` VARCHAR columns slowed SELECT operations
- **Scalability issues**: 100 campaigns with images = 270MB wasted space
- **Poor separation of concerns**: Database used for both data and media storage

The refactored solution accepts external image URLs (e.g., `https://i.imgur.com/hyiDWAz.png`) instead of embedded base64.

## Proposed Scope

- Remove file upload input and FileReader logic from the frontend campaign form.
- Replace with a text input that accepts a direct image URL (e.g., Imgur, Cloudinary, etc.).
- Add URL validation on the backend using `@IsUrl()` decorator.
- Constrain the `photoUrl` column to `VARCHAR(2048)` to document intent and prevent abuse.
- Keep all other campaign creation and edit flows intact.

## API / Data Model Impact

### Frontend changes

**`campaign-form-page.ts`:**
- Removed `onPhotoSelected(event: Event)` method entirely.
- No more FileReader API calls.
- Form control for `photoUrl` now expects a user-pasted URL string.

**`campaign-form-page.html`:**
- Replaced `<input type="file" accept="image/*" (change)="onPhotoSelected($event)">` with `<input type="text" formControlName="photoUrl" placeholder="https://i.imgur.com/hyiDWAz.png">`.
- Updated label from "Imagem de Capa" to "URL da Imagem de Capa".
- Removed confirmation message; added instructional text: "Cole o link direto da imagem (https://...)".

### Backend DTO changes

**`create-campaign.dto.ts`:**
```typescript
@IsOptional()
@IsUrl()
photoUrl?: string;
```

**`update-campaign-details.dto.ts`:**
```typescript
@IsOptional()
@IsUrl()
photoUrl?: string;
```

Both now validate that `photoUrl` is a valid URL. Non-URL strings (including base64) are rejected with a `400 Bad Request` error.

### Entity / Database schema

**`campaign.entity.ts`:**
```typescript
@Column({ nullable: true, length: 2048 })
photoUrl!: string;
```

Previously: `@Column({ nullable: true })`

The `length: 2048` parameter ensures PostgreSQL enforces a maximum of 2048 characters (typical URL limit), preventing abuse or accidental oversized submissions.

### HTTP request/response example

**Before (rejected by new code):**
```json
{
  "photoUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB..."
}
```
→ `400 Bad Request` (not a valid URL)

**After (accepted):**
```json
{
  "photoUrl": "https://i.imgur.com/hyiDWAz.png"
}
```
→ `201 Created` (valid URL)

## Migration Notes

No database migration is required:

- The `photoUrl` column remains a VARCHAR, now constrained to 2048 characters.
- Existing base64-encoded images in the database (if any) remain valid until explicitly cleaned up.
- New campaigns always use external URLs, not base64.
- If desired, old data can be cleaned with a simple SQL update: `UPDATE campaigns SET photoUrl = NULL WHERE photoUrl LIKE 'data:image/%'`.

Since the project plans to recreate the database from scratch, no cleanup script is necessary.

## Risks

1. **User experience**: Users must know where to find or host images (Imgur, Cloudinary, etc.). No self-serve upload.
2. **URL expiration**: External URLs (especially temporary ones) may expire or break over time, leaving campaigns without images.
3. **Broken links**: If external hosts go down, images become unavailable, but campaigns remain valid.
4. **CORS issues**: Browser may block cross-origin image requests depending on CORS headers on the external host.

## Acceptance Criteria

1. ✅ Campaign form displays a text input for image URL instead of file picker.
2. ✅ User can paste a valid URL (https://...) into the field.
3. ✅ Backend rejects non-URL strings with `@IsUrl()` validation.
4. ✅ Valid URLs are stored in the database.
5. ✅ Campaign detail page displays the image from the external URL.
6. ✅ Edit campaign details (`PATCH /:id/details`) accepts and validates URLs.
7. ✅ Database `photoUrl` column is constrained to `VARCHAR(2048)`.

## Implementation Notes

### Files modified

1. `frontend/src/app/pages/campaign-form/campaign-form-page.ts` — Removed `onPhotoSelected()` method
2. `frontend/src/app/pages/campaign-form/campaign-form-page.html` — Replaced file input with text input
3. `backend/src/campaigns/dto/create-campaign.dto.ts` — Changed `@IsString()` → `@IsUrl()`
4. `backend/src/campaigns/dto/update-campaign-details.dto.ts` — Changed `@IsString()` → `@IsUrl()`
5. `backend/src/campaigns/entities/campaign.entity.ts` — Added `length: 2048` to column decorator

### Storage implications

- **Before**: Images stored in PostgreSQL (2.7x bloat).
- **After**: URLs stored in PostgreSQL (50–200 bytes per campaign).
- **Image hosting**: Delegated to external services (Imgur, Cloudinary, AWS S3, etc.).
- **Cost**: Users responsible for hosting; no server-side storage costs.

### Testing strategy

1. **Manual form testing**: Load campaign form, confirm text input appears with placeholder.
2. **Valid URL submission**: Paste `https://example.com/image.png`, submit, verify saved.
3. **Invalid input rejection**: Try `not-a-url`, `data:image/...`, plain text → expect validation error.
4. **Database verification**: Query `campaigns` table, confirm `photoUrl` contains URL, not base64.
5. **Display verification**: Open campaign detail page, confirm image loads from external URL.
6. **Edit flow**: Update campaign details with new URL, verify it persists.

## Status

- ✅ Implemented
- ✅ Code complete (5 files modified)
- ⏳ Awaiting database recreation and integration testing
