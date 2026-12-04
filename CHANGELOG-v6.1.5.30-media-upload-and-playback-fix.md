# Codesazan v6.1.5.30 — Media upload, listing, and playback fixes

- Fixed the Media list query: it selected `courses.title` without joining `courses`, which caused `/api/admin/media` to return an internal server error. The course join is now explicit.
- Media history is loaded independently; an unapplied/mismatched history migration no longer breaks the entire Media list. Missing history schema is logged for operations.
- Direct video upload now uses the `lessons.manage` permission (instead of the unrelated `users.manage`) and returns a clear error when no file was received.
- Course persistence no longer writes a direct-upload filename or URL into normalized `lessons.video_key`; only the HLS media key is stored there.
- Direct-upload metadata is rebuilt instead of inheriting stale HLS `mediaId` / `hlsUrl` values from a previously attached video.
- Course detail playback now uses the course's own introduction fields (or explicitly marked intro lesson) for the introduction player; it no longer silently promotes an arbitrary first lesson's HLS video into the course introduction.
- The Media target banner has an explicit “ادامه و پیگیری تبدیل” action that refreshes the job list and focuses the target video. HLS conversion is enqueued by the upload API and runs through the worker.

## Validation
- `node --check` passed for changed backend JavaScript files.
- TypeScript JSX transpile/parser check passed for changed React files.
- Full Vite build and live PostgreSQL/Redis/FFmpeg integration test were not run in this environment.
