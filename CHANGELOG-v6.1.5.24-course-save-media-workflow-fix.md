# Codesazan v6.1.5.24 — Course Save and Media Workflow Fix

- Stabilized the modal SaveButton registration. Previously, an inline `onClick` dependency could repeatedly re-register a new action and cause render churn in the sticky save bar.
- Added explicit success feedback for content saves and distinguished save success from a subsequent list-refresh failure.
- Course introduction video upload now goes through the Media upload/HLS pipeline and is represented as a course lesson instead of storing a large Base64 data URL in the course payload. The UI asks the administrator to save the course after upload.
- Course metadata saves no longer delete normalized lesson rows merely because the editor payload omits them.
- Lesson upserts preserve an existing video key and duration when the incoming course payload has no replacement media ID/duration.

Validation performed: Backend files pass `node --check`; `Admin.jsx` parses without JSX syntax diagnostics using the installed TypeScript parser; ZIP integrity verified with `unzip -t`. A full Vite production build was not run because frontend dependencies are not installed in this build environment.
