# Codesazan v6.1.5.17 — Media preview crash fix

## Root cause found
`frontend/src/pages/Admin.jsx` rendered `<MediaPreview mediaId={j.id}/>` when a media job reached `ready`, but this component was not defined anywhere in the project. The expression was only evaluated after HLS processing completed, which explains why the uploaded video could appear and then disappear when the worker changed the job to `ready`.

## Fix
- Added a real `MediaPreview` React component using the already-installed `hls.js` dependency.
- Added cleanup for HLS instances and video source.
- Added user-visible playback errors instead of an uncaught `ReferenceError`.
- Preview is shown only when a ready media item is attached to a lesson.
- A ready but unlinked media item now displays a clear instruction instead of attempting an invalid access request.
- `getMediaAccess()` now accepts the admin session token as a fallback, so an administrator can preview an attached media item from the admin panel.

## Validation
The exact uploaded v6.1.5.16 project was inspected. The backend/database evidence supplied during runtime testing showed:
- `POST /api/media/upload` -> HTTP 201
- media job -> `ready`, progress 100
- HLS `master.m3u8` path recorded
- no 4xx/5xx on the upload/admin-media requests

The frontend source inspection identified the undefined `MediaPreview` reference as the deterministic crash point when the job became `ready`.
