# v6.1.5.41 — HLS course list fix

- Fixed MediaPanel fallback logic that discarded course-embedded lessons whenever the API returned any normalized database lessons.
- The HLS destination selector now merges lessons from all loaded courses with normalized database lessons, deduplicated by course ID + lesson ID.
- No backend, attachment, upload, course navigation, or introduction-video behavior was changed.
