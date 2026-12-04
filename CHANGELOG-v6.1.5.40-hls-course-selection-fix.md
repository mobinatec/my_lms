# v6.1.5.40 — HLS course selection fix

- Fixes legacy lesson-ID collisions across courses. Since `lessons.id` is globally unique, duplicated IDs previously caused a lesson row to be reassigned to the last-saved course.
- Media listing now repairs collisions by assigning a deterministic course-scoped ID to the conflicting lesson and updating only that course's lesson entry in its canonical payload. Course introduction fields and unrelated lesson fields are preserved.
- The Media attachment selector uses the canonical database lesson list when available, avoiding stale duplicate lesson IDs from the course payload.
- Preserves the v6.1.5.39 course-editor-to-Media navigation handler and the HLS upload/preview workflow.

Validation: JavaScript syntax checks and archive integrity are checked; a live PostgreSQL/media-worker/browser integration test has not been run.
