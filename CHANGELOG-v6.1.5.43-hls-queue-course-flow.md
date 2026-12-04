# v6.1.5.43 — HLS queue → conversion → course → lesson

- After a new HLS upload, the new job's destination panel is prepared automatically.
- Course selection is shown only after the HLS job reaches `ready`.
- Course list normalization accepts arrays and common wrapped response shapes (`data` / `items`). All identified courses are listed; the first course is not silently selected.
- Lesson selection starts empty and is filtered strictly to the explicitly selected course.
- The upload queue, worker conversion, attach API, and course-editor-to-media navigation were not modified.

Validation: ZIP integrity and source-level assertions checked. A full Vite build/browser/database integration test could not be run in this environment.
