# Codesazan v6.1.5.15 — Media Upload Fix

- Media upload now uses only the admin session token (`codesazan-admin-token`), never a public-user token.
- Removed manually forced multipart Content-Type so Axios/browser supplies the correct boundary.
- Reworked Media file picker to an explicit button + hidden input ref.
- Added visible inline upload feedback for start/success/error in addition to global notifications.
- Added client-side video type and 500 MB validation.
- Upload timeout increased to 30 minutes for large videos.
- Admin panel version label updated to 6.1.5.15.
