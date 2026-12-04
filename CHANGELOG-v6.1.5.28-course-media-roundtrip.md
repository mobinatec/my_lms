# v6.1.5.28 — Course editor to Media/HLS workflow

- Added a file picker in each lesson editor that uploads to the HLS media queue and then opens Media management with the course/lesson context and uploaded media ID.
- Kept the course editor draft, including the uploaded media ID and HLS metadata, so returning to the editor restores the video on the selected lesson.
- Kept a separate button to open Media management without uploading first.
- Refreshes the Media list before navigating so the newly uploaded job can appear in the management list.
- Updated the admin version label.

Validation: TypeScript transpilation syntax check passed for `frontend/src/pages/Admin.jsx`; ZIP integrity check performed after packaging. Full Vite build and live backend integration were not run in this environment.
