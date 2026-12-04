# v6.1.5.42 — HLS course selector fix

- HLS course dropdown now sources options directly from the complete admin courses list, not from the derived lesson list.
- Lesson options remain filtered by the selected course ID.
- No backend, media upload, attach, or course-introduction logic changed.
- Validation: source-level target expression verified; full browser/database integration test not run.
