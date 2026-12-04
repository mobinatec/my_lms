# v6.1.5.35 — Player source, attachment idempotency, and navigation

- Course lesson selection now clears the existing video element before changing selection and builds the HLS URL from the selected lesson's media key instead of preferring potentially stale `videoMeta.hlsUrl`.
- The player element key is stable for a selected lesson and no longer changes when the secure playback URL resolves, avoiding remounting the player during source authorization.
- Media attachment is idempotent for an already-active `(media_id, lesson_id)` pair; repeat polling/navigation does not insert another active history row.
- The history list displays only the newest row for each `(media_id, lesson_id)` pair to avoid exposing duplicate rows already created by earlier versions.
- Successfully attached media are removed from the operational job list even if their conversion status remains queued/processing/failed; the history table and “Add video” control remain. The attachment form appears only when the user explicitly opens edit/attach.
- Leaving the Media tab clears stale media target state; leaving for anything other than the course editor also clears the stale course draft so a previous target does not reopen Media unexpectedly.

## Validation

- `node --check backend/src/modules/media/admin.service.js`: passed.
- TypeScript JSX parsing for `frontend/src/pages/Admin.jsx` and `frontend/src/pages/CourseDetail.jsx`: passed.
- ZIP integrity check: performed after packaging.
- Full Vite build was attempted but could not run because frontend dependencies are not installed in this working environment (`vite: not found`). No live browser/database/worker integration test was performed.
