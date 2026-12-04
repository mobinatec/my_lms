CREATE TABLE IF NOT EXISTS media_attachment_history (
  id BIGSERIAL PRIMARY KEY,
  media_id VARCHAR(120) NOT NULL,
  lesson_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  media_filename TEXT,
  lesson_title TEXT NOT NULL,
  course_title TEXT NOT NULL,
  replaced_media_id VARCHAR(120),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  attached_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_media_attachment_history_attached_at ON media_attachment_history(attached_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_attachment_history_lesson ON media_attachment_history(lesson_id, is_active);

-- Backfill the current attachment state once so deployments already using Media
-- have a starting point in the history table.
INSERT INTO media_attachment_history(media_id,lesson_id,course_id,media_filename,lesson_title,course_title,is_active)
SELECT mj.id, l.id, l.course_id::text, COALESCE(mj.original_name,mj.filename), l.title, c.title, TRUE
FROM lessons l
JOIN media_jobs mj ON mj.id=l.video_key
JOIN courses c ON c.id=l.course_id
WHERE NOT EXISTS (
  SELECT 1 FROM media_attachment_history h WHERE h.media_id=mj.id AND h.lesson_id=l.id
);
