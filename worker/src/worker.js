const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { createClient } = require('redis');
const { Pool } = require('pg');

const execFileAsync = promisify(execFile);
const MEDIA_DIR = process.env.MEDIA_DIR || '/app/media';
const REDIS_URL = process.env.REDIS_URL || 'redis://redis:6379';
const DATABASE_URL = process.env.DATABASE_URL;
const QUEUE_KEY = 'codesazan:media:hls:queue';
const STATUS_PREFIX = 'codesazan:media:hls:status:';
const STATUS_TTL = 60 * 60 * 24 * 7;
const LEASE_SECONDS = Math.max(60, Number(process.env.MEDIA_JOB_LEASE_SECONDS || 21600));
const CLEANUP_GRACE_SECONDS = Math.max(3600, Number(process.env.MEDIA_CLEANUP_GRACE_SECONDS || 86400));
const CLEANUP_INTERVAL_MS = Math.max(60000, Number(process.env.MEDIA_CLEANUP_INTERVAL_MS || 3600000));
const FFMPEG_PRESET = process.env.FFMPEG_PRESET || 'veryfast';
const FFMPEG_THREADS = Math.max(1, Number(process.env.FFMPEG_THREADS || 2));
const FFMPEG_TIMEOUT_MS = Math.max(60000, Number(process.env.FFMPEG_TIMEOUT_SECONDS || 21600) * 1000);

const qualities = [
  { name: '360p', width: 640, height: 360, videoBitrate: '800k', maxrate: '900k', bufsize: '1200k', audioBitrate: '96k' },
  { name: '720p', width: 1280, height: 720, videoBitrate: '2500k', maxrate: '2800k', bufsize: '4000k', audioBitrate: '128k' },
  { name: '1080p', width: 1920, height: 1080, videoBitrate: '5000k', maxrate: '5500k', bufsize: '7500k', audioBitrate: '192k' }
];

const redis = createClient({ url: REDIS_URL });
const db = new Pool({ connectionString: DATABASE_URL, max: 5 });
redis.on('error', e => console.error('Redis error:', e.message));

const PATCH_COLUMNS = new Set([
  'status', 'progress', 'quality', 'error', 'hls_path',
  'attempts', 'started_at', 'finished_at', 'duration_seconds'
]);

async function update(id, patch) {
  const entries = Object.entries(patch).filter(([key]) => PATCH_COLUMNS.has(key));
  if (!entries.length) return;
  const vals = [id];
  const sets = [];
  entries.forEach(([key, value], index) => {
    vals.push(value);
    sets.push(`${key}=$${index + 2}`);
  });
  sets.push('updated_at=NOW()');

  await db.query(`UPDATE media_jobs SET ${sets.join(',')} WHERE id=$1`, vals);
  await redis.set(
    `${STATUS_PREFIX}${id}`,
    JSON.stringify({ id, ...patch, updatedAt: new Date().toISOString() }),
    { EX: STATUS_TTL }
  );
}

async function getJob(id) {
  const r = await db.query('SELECT * FROM media_jobs WHERE id=$1', [id]);
  return r.rows[0] || null;
}

async function claimJob(id) {
  const r = await db.query(`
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
  `, [id, String(LEASE_SECONDS)]);
  return r.rows[0] || null;
}

function inputPath(filename) {
  return path.join(MEDIA_DIR, path.basename(filename));
}

function hlsDir(id) {
  return path.join(MEDIA_DIR, 'hls', id);
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function probeDuration(input) {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      input
    ], { maxBuffer: 1024 * 1024, timeout: 120000 });
    const value = Number.parseFloat(String(stdout).trim());
    return Number.isFinite(value) && value > 0 ? Math.round(value * 1000) / 1000 : null;
  } catch {
    return null;
  }
}

async function ensureActive(id) {
  const row = await getJob(id);
  if (!row) throw Object.assign(new Error('Media job was deleted/cancelled'), { code: 'MEDIA_JOB_GONE' });
  if (row.status !== 'processing') throw Object.assign(new Error(`Media job is not active: ${row.status}`), { code: 'MEDIA_JOB_NOT_ACTIVE' });
  return row;
}

async function runFfmpeg(args) {
  try {
    return await execFileAsync('ffmpeg', args, {
      maxBuffer: 10 * 1024 * 1024,
      timeout: FFMPEG_TIMEOUT_MS,
      killSignal: 'SIGKILL'
    });
  } catch (error) {
    const suffix = error.killed ? ' (FFmpeg timeout/resource limit)' : '';
    throw new Error(`${(error.stderr || error.message || 'ffmpeg failed').slice(-3000)}${suffix}`);
  }
}

async function transcode(job) {
  const claimed = await claimJob(job.id);
  if (!claimed) {
    const current = await getJob(job.id);
    if (!current) return { skipped: true, reason: 'deleted' };
    if (current.status === 'ready') return { skipped: true, reason: 'already-ready' };
    if (current.status === 'processing') return { skipped: true, reason: 'claimed-by-another-worker' };
    if (current.attempts >= current.max_attempts) return { skipped: true, reason: 'attempt-limit' };
    return { skipped: true, reason: `not-claimable:${current.status}` };
  }

  const input = inputPath(claimed.filename);
  const outDir = hlsDir(claimed.id);
  if (!fs.existsSync(input)) throw new Error(`Source file not found: ${input}`);

  // Always start from a clean HLS directory. This prevents a stale/partial
  // playlist from being mistaken for a valid result after crash/recovery.
  await fs.promises.rm(outDir, { recursive: true, force: true });
  const durationSeconds = await probeDuration(input);
  await update(claimed.id, { status: 'processing', progress: 0, quality: null, error: null, duration_seconds: durationSeconds });
  fs.mkdirSync(outDir, { recursive: true });

  for (let i = 0; i < qualities.length; i += 1) {
    await ensureActive(claimed.id);
    const q = qualities[i];
    const variantDir = path.join(outDir, q.name);
    fs.mkdirSync(variantDir, { recursive: true });
    const args = [
      '-y', '-i', input,
      '-map', '0:v:0', '-map', '0:a:0?',
      '-vf', `scale=w=${q.width}:h=${q.height}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
      '-c:v', 'libx264', '-preset', FFMPEG_PRESET, '-threads', String(FFMPEG_THREADS),
      '-profile:v', 'main', '-crf', '23',
      '-b:v', q.videoBitrate, '-maxrate', q.maxrate, '-bufsize', q.bufsize,
      '-g', '120', '-keyint_min', '120', '-sc_threshold', '0',
      '-c:a', 'aac', '-b:a', q.audioBitrate, '-ac', '2', '-ar', '48000',
      '-f', 'hls', '-hls_time', '6', '-hls_playlist_type', 'vod',
      '-hls_flags', 'independent_segments',
      '-hls_segment_filename', path.join(variantDir, 'segment_%05d.ts'),
      path.join(variantDir, 'index.m3u8')
    ];
    await runFfmpeg(args);
    await ensureActive(claimed.id);
    await update(claimed.id, {
      status: 'processing',
      progress: Math.round(((i + 1) / qualities.length) * 90),
      quality: q.name
    });
  }

  await ensureActive(claimed.id);
  const master = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-STREAM-INF:BANDWIDTH=996000,AVERAGE-BANDWIDTH=896000,RESOLUTION=640x360,CODECS="avc1.4d401e,mp4a.40.2"
360p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=3128000,AVERAGE-BANDWIDTH=2628000,RESOLUTION=1280x720,CODECS="avc1.4d401f,mp4a.40.2"
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5692000,AVERAGE-BANDWIDTH=5192000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2"
1080p/index.m3u8
`;
  const masterPath = path.join(outDir, 'master.m3u8');
  fs.writeFileSync(masterPath, master, 'utf8');

  await ensureActive(claimed.id);
  await update(claimed.id, {
    status: 'ready',
    progress: 100,
    quality: null,
    error: null,
    hls_path: `/media/hls/${claimed.id}/master.m3u8`,
    finished_at: new Date()
  });
  return { ready: true };
}

async function handleFailure(id, error) {
  const row = await getJob(id);
  if (!row) {
    // Delete won the race. Never recreate or requeue a deleted job.
    await fs.promises.rm(hlsDir(id), { recursive: true, force: true }).catch(() => {});
    return;
  }

  const message = String(error?.message || error || 'Media processing failed');
  const failed = Number(row.attempts || 0) >= Number(row.max_attempts || 3);
  await fs.promises.rm(hlsDir(id), { recursive: true, force: true }).catch(() => {});
  await update(id, {
    status: failed ? 'failed' : 'queued',
    error: message,
    progress: 0,
    quality: null,
    finished_at: failed ? new Date() : null,
    hls_path: null
  });

  if (!failed) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    const latest = await getJob(id);
    if (latest && latest.status === 'queued') {
      await redis.rPush(QUEUE_KEY, JSON.stringify({
        id: latest.id,
        filename: latest.filename,
        originalName: latest.original_name,
        mime: latest.mime
      }));
    }
  }
}

async function ensureDbSchema() {
  for (let attempt = 1; attempt <= 60; attempt += 1) {
    try {
      await db.query('SELECT 1');
      await db.query('SELECT 1 FROM media_jobs LIMIT 1');
      await db.query('ALTER TABLE media_jobs ADD COLUMN IF NOT EXISTS duration_seconds NUMERIC(12,3)');
      return;
    } catch (e) {
      console.log(`Waiting for Codesazan media schema (${attempt}/60): ${e.message}`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  throw new Error('Media database schema was not ready after 120 seconds');
}

async function recover() {
  const rows = await db.query(`
    SELECT id, filename, original_name AS "originalName", mime
      FROM media_jobs
     WHERE (
       status='queued'
       OR (status='processing' AND started_at IS NOT NULL
           AND started_at < NOW() - ($1::text || ' seconds')::interval)
     )
       AND attempts < max_attempts
     ORDER BY created_at ASC
  `, [String(LEASE_SECONDS)]);
  for (const row of rows.rows) await redis.rPush(QUEUE_KEY, JSON.stringify({
    id: row.id, filename: row.filename, originalName: row.originalName, mime: row.mime
  }));
  return rows.rowCount;
}

async function cleanupOrphans() {
  const references = await db.query('SELECT id, filename FROM media_jobs');
  const jobIds = new Set(references.rows.map(row => String(row.id)));
  const sourceNames = new Set(references.rows.map(row => path.basename(String(row.filename))));
  const cutoff = Date.now() - CLEANUP_GRACE_SECONDS * 1000;
  let removed = 0;

  const hlsRoot = path.join(MEDIA_DIR, 'hls');
  if (fs.existsSync(hlsRoot)) {
    for (const entry of await fs.promises.readdir(hlsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || jobIds.has(entry.name)) continue;
      const full = path.join(hlsRoot, entry.name);
      const stat = await fs.promises.stat(full).catch(() => null);
      if (stat && stat.mtimeMs < cutoff) {
        await fs.promises.rm(full, { recursive: true, force: true }).catch(() => {});
        removed += 1;
      }
    }
  }

  // Only remove UUID-prefixed source files; other files in MEDIA_DIR are left alone.
  if (fs.existsSync(MEDIA_DIR)) {
    for (const entry of await fs.promises.readdir(MEDIA_DIR, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const base = path.basename(entry.name);
      const stem = base.includes('.') ? base.slice(0, base.lastIndexOf('.')) : base;
      if (!isUuid(stem) || sourceNames.has(base)) continue;
      const full = path.join(MEDIA_DIR, base);
      const stat = await fs.promises.stat(full).catch(() => null);
      if (stat && stat.mtimeMs < cutoff) {
        await fs.promises.rm(full, { force: true }).catch(() => {});
        removed += 1;
      }
    }
  }

  if (removed) console.log(`Media orphan cleanup removed ${removed} item(s)`);
}

async function main() {
  await ensureDbSchema();
  await redis.connect();
  await fs.promises.mkdir(MEDIA_DIR, { recursive: true });
  const recovered = await recover();
  await cleanupOrphans();
  console.log(`Codesazan media worker ready; recovered ${recovered} job(s); lease=${LEASE_SECONDS}s; ffmpegThreads=${FFMPEG_THREADS}; preset=${FFMPEG_PRESET}`);

  let cleanupRunning = false;
  setInterval(async () => {
    if (cleanupRunning) return;
    cleanupRunning = true;
    try { await cleanupOrphans(); } catch (e) { console.error('Media orphan cleanup error:', e.message); }
    finally { cleanupRunning = false; }
  }, CLEANUP_INTERVAL_MS).unref();

  while (true) {
    const result = await redis.brPop(QUEUE_KEY, 0);
    if (!result?.element) continue;
    let job;
    try { job = JSON.parse(result.element); }
    catch { console.error('Ignoring invalid media queue message'); continue; }
    if (!job?.id) continue;

    try {
      const resultState = await transcode(job);
      if (resultState?.ready) console.log(`HLS ready: ${job.id}`);
      else if (resultState?.skipped) console.log(`HLS skipped: ${job.id} (${resultState.reason})`);
    } catch (error) {
      if (error?.code === 'MEDIA_JOB_GONE') {
        await fs.promises.rm(hlsDir(job.id), { recursive: true, force: true }).catch(() => {});
        console.log(`HLS cancelled because job was deleted: ${job.id}`);
        continue;
      }
      await handleFailure(job.id, error);
      console.error(`HLS processing error: ${job.id}`, error.message);
    }
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
