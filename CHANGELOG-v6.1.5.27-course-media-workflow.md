# Codesazan v6.1.5.27 — Course/Media workflow repair

- Course save now keeps the course editor open and displays inline success/error feedback; failed saves preserve the current form values.
- Media attachment now requires selecting a course, selecting one of that course's lessons, and pressing an explicit “اعمال اتصال به جلسه” button.
- Successful attachment displays the exact course/lesson confirmation and actions to open the course or remain in Media management.
- Added a separate admin raw-video upload endpoint (up to 500 MB) for direct video files without HLS conversion. Existing Media upload remains the HLS conversion workflow.
- Course editor labels now distinguish direct video upload from upload-and-convert in Media.

Validation: backend upload route and service pass Node syntax checks; ZIP archive integrity checked. Full Vite build was not run because the provided source archive has no frontend lockfile and dependency installation timed out in this environment.
