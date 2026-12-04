# v6.1.5.5 — Logo/Favicon Upload Flow Fix

- Fixed admin site-icon upload client to send multipart FormData directly and validate the returned upload URL.
- Fixed Settings logo/favicon handlers to use the actual upload response (`data.url`) instead of treating it as a nested API response.
- Preview state is updated immediately after a successful upload and persistence response.
- File input is cleared only after the upload/persistence attempt finishes.
- No database or Docker volumes are removed.
