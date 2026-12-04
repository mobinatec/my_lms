const { getPool } = require('../../infra/database');

// Only these columns may be updated through this module. Values remain parameterized.
const PATCH_COLUMNS = new Set([
  'status', 'progress', 'quality', 'error', 'hls_path',
  'attempts', 'max_attempts', 'started_at', 'finished_at', 'duration_seconds'
]);

async function createJob(data) {
  const p = getPool();
  const r = await p.query(`INSERT INTO media_jobs(id,filename,original_name,mime,status,progress,max_attempts)
    VALUES($1,$2,$3,$4,'queued',0,$5)
    ON CONFLICT(id) DO UPDATE SET filename=EXCLUDED.filename,original_name=EXCLUDED.original_name,mime=EXCLUDED.mime,updated_at=NOW()
    RETURNING *`, [
      data.id,
      data.filename,
      data.originalName || null,
      data.mime || null,
      Number(data.maxAttempts || 3)
    ]);
  return r.rows[0];
}

async function getJob(id) {
  const r = await getPool().query('SELECT * FROM media_jobs WHERE id=$1', [id]);
  return r.rows[0] || null;
}

async function updateJob(id, patch = {}) {
  const entries = Object.entries(patch).filter(([key]) => PATCH_COLUMNS.has(key));
  if (!entries.length) return getJob(id);

  const values = [id];
  const sets = [];
  entries.forEach(([key, value], index) => {
    values.push(value);
    sets.push(`${key}=$${index + 2}`);
  });
  sets.push('updated_at=NOW()');

  const r = await getPool().query(
    `UPDATE media_jobs SET ${sets.join(',')} WHERE id=$1 RETURNING *`,
    values
  );
  return r.rows[0] || null;
}

/**
 * Atomically claims one queue item. Duplicate Redis messages are harmless:
 * only one worker can transition the row to processing.
 * A stale processing row can be reclaimed after leaseSeconds.
 */
async function claimJob(id, leaseSeconds = 21600) {
  const seconds = Math.max(60, Number(leaseSeconds) || 21600);
  const r = await getPool().query(`
    UPDATE media_jobs
       SET status='processing',
           attempts=attempts+1,
           started_at=NOW(),
           finished_at=NULL,
           progress=0,
           quality=NULL,
           error=NULL,
           updated_at=NOW()
     WHERE id=$1
       AND attempts < max_attempts
       AND (
         status='queued'
         OR (status='processing' AND started_at IS NOT NULL
             AND started_at < NOW() - ($2::text || ' seconds')::interval)
       )
    RETURNING *
  `, [id, String(seconds)]);
  return r.rows[0] || null;
}

async function markFailedIfExhausted(id, error) {
  const r = await getPool().query(`
    UPDATE media_jobs
       SET status='failed', progress=0, quality=NULL, error=$2,
           finished_at=NOW(), updated_at=NOW()
     WHERE id=$1 AND attempts >= max_attempts
    RETURNING *
  `, [id, String(error || 'Media processing failed')]);
  return r.rows[0] || null;
}

async function listRecoverable(leaseSeconds = 21600) {
  const seconds = Math.max(60, Number(leaseSeconds) || 21600);
  const r = await getPool().query(`
    SELECT * FROM media_jobs
     WHERE (
       status='queued'
       OR (status='processing' AND started_at IS NOT NULL
           AND started_at < NOW() - ($1::text || ' seconds')::interval)
     )
       AND attempts < max_attempts
     ORDER BY created_at ASC
  `, [String(seconds)]);
  return r.rows;
}

async function listMediaReferences() {
  const r = await getPool().query('SELECT id, filename FROM media_jobs');
  return r.rows;
}

module.exports = {
  createJob,
  getJob,
  updateJob,
  claimJob,
  markFailedIfExhausted,
  listRecoverable,
  listMediaReferences
};
