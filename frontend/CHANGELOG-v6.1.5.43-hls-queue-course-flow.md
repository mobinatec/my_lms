# v6.1.5.43 — HLS queue → ready → explicit course/lesson selection

- The upload flow now opens the newly queued job's destination panel after upload.
- Course selector normalizes array, `{data: [...]}`, and `{items: [...]}` response shapes and lists every course with an ID.
- Course selection is explicit; it no longer silently preselects the first/target/previously linked course.
- Lesson options are filtered strictly by the explicitly selected course.
- The upload queue, HLS worker, attach API, and course-editor navigation were not changed.
