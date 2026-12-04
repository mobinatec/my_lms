# v6.1.5.33 — Player source and media attachment UI fix

## Changes
- Course player no longer falls back to the default introduction video when a selected lesson has no source.
- Lesson HLS playback URL is derived from the attached media key when the API omits `videoMeta.hlsUrl`; the attached media key takes priority over a stale `lesson.video` field.
- Player source is associated with the selected lesson key, preventing an earlier lesson/introduction source from being reused while the new access URL is being resolved.
- On a successful media attachment, the connection form is collapsed and transient upload success UI is cleared.
- Attached/active media jobs are hidden from the default job list; the media history table and “Add video” button remain. Choosing “Edit connection” from history temporarily reveals only that job's connection controls. Unattached queued/processing/failed jobs remain visible for operational follow-up.

## Validation
- TypeScript transpile parser passed for `frontend/src/pages/Admin.jsx` and `frontend/src/pages/CourseDetail.jsx`.
- Full Vite production build and live browser/backend/FFmpeg integration were not run in this environment.
