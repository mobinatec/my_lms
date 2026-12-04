# v6.1.5.29 — Media attachment history and safe course-video updates

- Added a persistent `media_attachment_history` table through migration `010_media_attachment_history.sql`.
- The Media screen now shows attachment history in a table with the course, lesson, attachment time, active/previous status, edit-connection and delete-video actions.
- Added an in-panel yellow confirmation before replacing an existing lesson video, and an in-panel yellow confirmation before deleting a video. Success and failure are surfaced through green/red feedback.
- Reworked media attachment to update only the selected lesson in the canonical `content_items` course payload and preserve course-level `introVideo` fields.
- Kept course metadata and the normalized lesson record synchronized; deleting media now clears the associated HLS references from the lesson and course payload.
- Added a visible HLS attachment status inside the matching lesson editor and automatic attachment after the selected media job reaches `ready`, when the selected lesson already exists on the server.

## Validation

- `node --check` passed for the modified backend media service and content store.
- ZIP integrity will be checked after packaging.
- A full Vite build and live PostgreSQL/Redis/FFmpeg integration test could not be run here because frontend dependency installation timed out; those checks remain outstanding.
