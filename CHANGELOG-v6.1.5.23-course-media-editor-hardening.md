# Codesazan v6.1.5.23 — Course/Media relationship and Admin form hardening

## Fixed
- Course editor lesson video upload now uses the real Media/HLS upload pipeline instead of storing video as browser Base64 data.
- Course lesson `videoKey` is persisted as the Media Job UUID; media filename is kept only as metadata.
- Course save no longer converts an uploaded lesson video into a filename that breaks Media relationship resolution.
- Media attach synchronizes the normalized `lessons` row and the denormalized course/content payload, so later course edits cannot silently detach the media.
- Media attach creates the course lesson payload entry when the legacy/denormalized payload is missing it.
- Lesson duration values are normalized to integers before PostgreSQL `INTEGER` columns are written.
- Admin editor save action is centralized into a sticky top save bar for all editor modals.
- Admin editor save errors use a shared API error-message resolver instead of per-form response parsing.
- Media attach updates the in-memory course editor state as well as the media panel state.

## Validation
- `node --check backend/src/db/contentStore.js`
- `node --check backend/src/modules/media/admin.service.js`
- TypeScript parser/transpiler JSX syntax validation for `frontend/src/pages/Admin.jsx`
- TypeScript parser/transpiler validation for `frontend/src/api/errors.js`

## Note
The frontend dependency installation could not be completed in the isolated build environment because `npm install` exceeded the available execution timeout. The source-level JSX syntax was still validated with the installed TypeScript compiler.
