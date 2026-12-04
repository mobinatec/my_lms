const fs = require('fs');
const path = require('path');
const { getPool } = require('../../infra/database');
const { connectCache } = require('../../infra/cache');
const jobs = require('./jobs');
const analytics = require('../analytics/analytics.service');
const QUEUE_KEY = 'codesazan:media:hls:queue';

// Repair legacy lesson IDs that were reused by more than one course.
// lessons.id is a global primary key, so a duplicate ID used to move the row
// to whichever course was saved last. Scope only the conflicting IDs and keep
// each course's introduction fields and unrelated lesson metadata untouched.
async function repairCourseLessonIds() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const coursesResult = await client.query(
      `SELECT id, payload FROM content_items WHERE content_type='courses' ORDER BY created_at ASC, id ASC FOR UPDATE`
    );
    for (const courseRow of coursesResult.rows) {
      const courseId = String(courseRow.id);
      const payload = courseRow.payload && typeof courseRow.payload === 'object' ? courseRow.payload : {};
      const originalLessons = Array.isArray(payload.lessons) ? payload.lessons : [];
      let changed = false;
      const normalizedLessons = [];
      for (let i = 0; i < originalLessons.length; i++) {
        const entry = originalLessons[i] && typeof originalLessons[i] === 'object' ? { ...originalLessons[i] } : {};
        const originalId = String(entry.id || `${courseId}_lesson_${i + 1}`);
        let lessonId = originalId;
        let owner = await client.query('SELECT course_id FROM lessons WHERE id=$1', [lessonId]);
        if (owner.rowCount && String(owner.rows[0].course_id) !== courseId) {
          lessonId = `${courseId}__${originalId}`;
          let suffix = 2;
          while (true) {
            const collision = await client.query('SELECT course_id FROM lessons WHERE id=$1', [lessonId]);
            if (!collision.rowCount || String(collision.rows[0].course_id) === courseId) break;
            lessonId = `${courseId}__${originalId}__${suffix++}`;
          }
        }
        if (String(entry.id || '') !== lessonId) { entry.id = lessonId; changed = true; }
        const videoMeta = entry.videoMeta || {};
        const mediaId = videoMeta.mediaId || videoMeta.id || entry.videoKey || null;
        await client.query(
          `INSERT INTO lessons(id,course_id,title,position,video_key,video_duration_seconds,metadata)
           VALUES($1,$2,$3,$4,$5,$6,$7::jsonb)
           ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,position=EXCLUDED.position,
             video_key=COALESCE(EXCLUDED.video_key,lessons.video_key),
             video_duration_seconds=COALESCE(EXCLUDED.video_duration_seconds,lessons.video_duration_seconds),
             metadata=EXCLUDED.metadata,updated_at=NOW()
           WHERE lessons.course_id=EXCLUDED.course_id`,
          [lessonId, courseId, String(entry.title || `جلسه ${i + 1}`), i + 1, mediaId,
           Number.isFinite(Number(entry.durationSeconds)) ? Math.round(Number(entry.durationSeconds)) : null,
           JSON.stringify({ ...entry, videoMeta, videoKey: mediaId })]
        );
        normalizedLessons.push(entry);
      }
      if (changed) {
        const nextPayload = { ...payload, id: courseId, lessons: normalizedLessons };
        await client.query(`UPDATE content_items SET payload=$2::jsonb,updated_at=NOW() WHERE content_type='courses' AND id=$1`, [courseId, JSON.stringify(nextPayload)]);
        await client.query('UPDATE courses SET metadata=$2::jsonb,updated_at=NOW() WHERE id=$1', [courseId, JSON.stringify(nextPayload)]);
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function list() {
  const pool = getPool();
  await repairCourseLessonIds();
  const [jobsResult, lessonsResult] = await Promise.all([
    pool.query(`SELECT mj.*, l.id AS lesson_id, l.title AS lesson_title, l.course_id AS lesson_course_id,
      c.title AS course_title
      FROM media_jobs mj
      LEFT JOIN lessons l ON l.video_key = mj.id
      LEFT JOIN courses c ON c.id = l.course_id
      ORDER BY mj.created_at DESC`),
    pool.query(`SELECT l.id, l.course_id AS "courseId", l.title, l.position, l.video_key AS "videoKey",
      l.video_duration_seconds AS "durationSeconds", l.metadata AS metadata, c.title AS "courseTitle"
      FROM lessons l JOIN courses c ON c.id=l.course_id ORDER BY c.title,l.position,l.id`)
  ]);
  // History is an enhancement; a stale deployment must not make the entire Media screen return 500.
  let historyRows = [];
  try {
    const historyResult = await pool.query(`SELECT h.id, h.media_id AS "mediaId", h.lesson_id AS "lessonId", h.course_id AS "courseId",
      h.media_filename AS "mediaFilename", h.lesson_title AS "lessonTitle", h.course_title AS "courseTitle",
      h.replaced_media_id AS "replacedMediaId", h.is_active AS "isActive", h.attached_at AS "attachedAt",
      mj.status AS "mediaStatus", mj.original_name AS "originalName", mj.filename
      FROM (
        SELECT history_source.*,
          ROW_NUMBER() OVER (PARTITION BY history_source.media_id, history_source.lesson_id
            ORDER BY history_source.is_active DESC, history_source.attached_at DESC, history_source.id DESC) AS duplicate_rank
        FROM media_attachment_history history_source
      ) h LEFT JOIN media_jobs mj ON mj.id=h.media_id
      WHERE h.duplicate_rank=1
      ORDER BY h.attached_at DESC, h.id DESC`);
    historyRows = historyResult.rows;
  } catch (error) {
    if (error.code !== '42P01' && error.code !== '42703') throw error;
    console.error('Media history table/columns are missing; showing Media without history until migrations run:', error.message);
  }
  return {
    jobs: jobsResult.rows.map(row => ({
      ...row,
      durationSeconds: row.duration_seconds,
      lesson: row.lesson_id ? { id: row.lesson_id, title: row.lesson_title, courseId: row.lesson_course_id, courseTitle: row.course_title } : null
    })),
    lessons: lessonsResult.rows,
    history: historyRows
  };
}

async function retry(id, user) {
  const job = await jobs.getJob(id);
  if (!job) return null;
  if (job.status !== 'failed') throw Error('فقط ویدئوی ناموفق قابل Retry است');

  const mediaRoot = path.resolve(process.env.MEDIA_DIR || '/app/media');
  const source = path.join(mediaRoot, path.basename(job.filename));
  if (!fs.existsSync(source)) throw Error('فایل اصلی ویدئو روی storage پیدا نشد');

  // Remove partial output before retry so an old playlist can never be served.
  await fs.promises.rm(path.join(mediaRoot, 'hls', id), { recursive: true, force: true }).catch(() => {});

  const updated = await jobs.updateJob(id, {
    status: 'queued',
    progress: 0,
    quality: null,
    error: null,
    attempts: 0,
    started_at: null,
    finished_at: null,
    hls_path: null
  });

  const redis = await connectCache();
  await redis.set(`codesazan:media:hls:status:${id}`, JSON.stringify({
    id, status: 'queued', progress: 0, error: null,
    updatedAt: new Date().toISOString()
  }), { EX: 604800 });
  await redis.rPush(QUEUE_KEY, JSON.stringify({
    id: job.id,
    filename: job.filename,
    originalName: job.original_name,
    mime: job.mime
  }));
  await analytics.log({
    userId: user?.id,
    role: user?.role,
    action: 'media_retry',
    entity: 'media_job',
    entityId: id,
    meta: { filename: job.filename }
  });
  return updated;
}

async function attach(id, lessonId, user) {
  const job = await jobs.getJob(id);
  if (!job) return null;
  if (job.status !== 'ready') throw Error('فقط ویدئوی آماده قابل اتصال به درس است');
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lessonResult = await client.query(
      'SELECT id,course_id,title,video_key,video_duration_seconds FROM lessons WHERE id=$1 FOR UPDATE', [lessonId]
    );
    if (!lessonResult.rowCount) throw Error('درس انتخاب‌شده پیدا نشد');
    const lesson = lessonResult.rows[0];
    const rawDuration = job.duration_seconds == null ? null : Number(job.duration_seconds);
    const duration = Number.isFinite(rawDuration) ? Math.round(rawDuration) : null;
    const mediaMeta = { mediaId: job.id, id: job.id, filename: job.filename, originalName: job.original_name,
      mime: job.mime, status: 'ready', hlsUrl: `/api/media/hls/${job.id}/master.m3u8` };
    const updatedLesson = await client.query(`UPDATE lessons SET video_key=$1,
      video_duration_seconds=COALESCE($2,video_duration_seconds),
      metadata=jsonb_set(COALESCE(metadata,'{}'::jsonb),'{videoMeta}',$3::jsonb,true),updated_at=NOW()
      WHERE id=$4 RETURNING id,course_id AS "courseId",title,video_key AS "videoKey",
      video_duration_seconds AS "durationSeconds",metadata`, [job.id, duration, JSON.stringify(mediaMeta), lessonId]);

    // Update the canonical course payload by lesson ID only. Never rebuild it from courses.metadata:
    // that copy can be stale and previously caused the intro video/other lessons to be overwritten.
    const content = await client.query(`SELECT payload FROM content_items WHERE content_type='courses' AND id=$1 FOR UPDATE`, [String(lesson.course_id)]);
    if (content.rowCount) {
      const payload = content.rows[0].payload && typeof content.rows[0].payload === 'object' ? content.rows[0].payload : {};
      const existingLessons = Array.isArray(payload.lessons) ? payload.lessons : [];
      let matched = false;
      const nextLessons = existingLessons.map((entry, index) => {
        const normalizedId = String(entry?.id || `${lesson.course_id}_lesson_${index + 1}`);
        if (normalizedId !== String(lessonId)) return entry;
        matched = true;
        return { ...entry, video: '', videoKey: job.id, durationSeconds: duration ?? entry.durationSeconds,
          videoMeta: { ...(entry.videoMeta || {}), ...mediaMeta } };
      });
      if (!matched) nextLessons.push({ id: String(lessonId), title: lesson.title, video: '', videoKey: job.id,
        durationSeconds: duration, free: false, videoMeta: mediaMeta });
      payload.lessons = nextLessons;
      // Keep course-level introduction fields untouched; the HLS lesson must not become introVideo.
      await client.query(`UPDATE content_items SET payload=$2::jsonb,updated_at=NOW()
        WHERE content_type='courses' AND id=$1`, [String(lesson.course_id), JSON.stringify(payload)]);
      await client.query(`UPDATE courses SET metadata=$2::jsonb,updated_at=NOW() WHERE id=$1`,
        [String(lesson.course_id), JSON.stringify(payload)]);
    }
    const courseTitleResult = await client.query('SELECT title FROM courses WHERE id=$1', [String(lesson.course_id)]);
    // Idempotency: polling/navigation can call attach more than once for the same target.
    // Do not create another history row if this exact media is already the active attachment.
    const existingActiveAttachment = await client.query(
      'SELECT id FROM media_attachment_history WHERE media_id=$1 AND lesson_id=$2 AND is_active=TRUE ORDER BY attached_at DESC, id DESC LIMIT 1',
      [String(id), String(lessonId)]
    );
    if (!existingActiveAttachment.rowCount) {
      await client.query('UPDATE media_attachment_history SET is_active=FALSE WHERE lesson_id=$1 AND is_active=TRUE', [String(lessonId)]);
      await client.query(`INSERT INTO media_attachment_history(media_id,lesson_id,course_id,media_filename,lesson_title,course_title,replaced_media_id,is_active)
        VALUES($1,$2,$3,$4,$5,$6,$7,TRUE)`, [String(id),String(lessonId),String(lesson.course_id),job.original_name||job.filename,
        String(lesson.title||''),String(courseTitleResult.rows[0]?.title||''),lesson.video_key||null]);
    }
    await analytics.log({ userId: user?.id, role: user?.role, action: 'media_attached_to_lesson',
      entity: 'media_job', entityId: id, meta: { lessonId: String(lessonId), courseId: String(lesson.course_id), replacedVideoKey: lesson.video_key || null } });
    await client.query('COMMIT');
    return updatedLesson.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

async function remove(id, user) {
  const job = await jobs.getJob(id);
  if (!job) return false;

  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Remove this media reference from normalized lessons and canonical course payloads.
    const linkedLessons = await client.query('SELECT id,course_id FROM lessons WHERE video_key=$1', [id]);
    for (const linked of linkedLessons.rows) {
      await client.query(`UPDATE lessons SET video_key=NULL,video_duration_seconds=NULL,metadata=jsonb_set(COALESCE(metadata,'{}'::jsonb),'{videoMeta,status}','"deleted"'::jsonb,true),updated_at=NOW() WHERE id=$1`, [linked.id]);
      const course = await client.query(`SELECT payload FROM content_items WHERE content_type='courses' AND id=$1 FOR UPDATE`, [String(linked.course_id)]);
      if (course.rowCount) {
        const payload = course.rows[0].payload && typeof course.rows[0].payload === 'object' ? course.rows[0].payload : {};
        payload.lessons = (Array.isArray(payload.lessons) ? payload.lessons : []).map((entry, index) => {
          const entryId = String(entry?.id || `${linked.course_id}_lesson_${index + 1}`);
          if (entryId !== String(linked.id)) return entry;
          const meta = {...(entry.videoMeta || {})}; delete meta.mediaId; delete meta.id; delete meta.filename; delete meta.originalName; delete meta.hlsUrl; meta.status='deleted';
          return {...entry,videoKey:'',videoMeta:meta};
        });
        await client.query(`UPDATE content_items SET payload=$2::jsonb,updated_at=NOW() WHERE content_type='courses' AND id=$1`, [String(linked.course_id), JSON.stringify(payload)]);
        await client.query('UPDATE courses SET metadata=$2::jsonb,updated_at=NOW() WHERE id=$1', [String(linked.course_id), JSON.stringify(payload)]);
      }
    }
    await client.query('DELETE FROM media_attachment_history WHERE media_id=$1', [id]);
    await client.query('DELETE FROM media_jobs WHERE id=$1', [id]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  const mediaRoot = path.resolve(process.env.MEDIA_DIR || '/app/media');
  const source = path.join(mediaRoot, path.basename(job.filename));
  const hls = path.join(mediaRoot, 'hls', id);
  // Deleting the source while FFmpeg is running may make that process fail; the
  // worker treats a missing DB row as cancellation and never requeues it.
  await fs.promises.rm(source, { force: true }).catch(() => {});
  await fs.promises.rm(hls, { recursive: true, force: true }).catch(() => {});

  await analytics.log({
    userId: user?.id,
    role: user?.role,
    action: 'media_deleted',
    entity: 'media_job',
    entityId: id,
    meta: { filename: job.filename }
  });
  return true;
}

module.exports = { list, retry, attach, remove };
