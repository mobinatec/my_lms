# v6.1.5.36 — Course player source resolution

- Corrected lesson-source selection so the attached HLS media ID from `videoMeta`/`hlsUrl` takes precedence over a potentially stale `videoKey`.
- Preserved direct `/uploads/` video URLs when they are the lesson's active source rather than overriding them with an old HLS ID.
- Removed the React `key` from the video element so a single stable player is reused; source changes are handled by the player effect, which pauses and clears the previous source before loading the next one.
- Clears the poster when a lesson is selected so the course-intro poster cannot remain over a lesson player.

Validation: source syntax/JSX parsing and ZIP integrity checks only. A full Vite build and browser/media-server playback test were not run.
