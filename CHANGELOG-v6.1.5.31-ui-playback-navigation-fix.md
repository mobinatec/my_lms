# v6.1.5.31 — Media history layout, conditional HLS controls, playback refresh, navigation

- Fixed media attachment-history table layout: long Persian titles, filenames, and IDs wrap inside cells; the table has a bounded horizontally scrollable wrapper on narrow screens.
- Media lesson/course attachment controls are collapsed by default and appear when the operator opens edit/attach mode or follows a newly targeted media operation.
- The course lesson player is keyed by selected lesson and effective source, and selecting a lesson clears stale access URLs before requesting the selected media access URL. This forces the player element/source to refresh instead of retaining the intro video.
- After a successful resource save, closing the main editor, switching admin tabs, and logging out, the viewport is returned to the top of the current page/section.

## Validation
- TypeScript transpile parser passed for `frontend/src/pages/Admin.jsx` and `frontend/src/pages/CourseDetail.jsx`.
- Full Vite build and browser playback testing were not run in this environment.
