# Codesazan Media Hardening — v6.1.5.13

## Scope

This release keeps the existing Codesazan architecture and hardens the media processing path only:

`upload -> PostgreSQL job -> Redis queue -> media-worker/FFmpeg -> HLS -> signed access`

## Important behavior

1. Redis is a transport/notification queue; PostgreSQL remains the source of truth.
2. A queue message is not a lock. The worker atomically claims the PostgreSQL row before transcoding.
3. Duplicate queue messages therefore do not start duplicate FFmpeg jobs.
4. A `processing` job older than `MEDIA_JOB_LEASE_SECONDS` can be recovered.
5. A failed/stale job starts from a clean HLS directory.
6. If an administrator deletes a job while FFmpeg is running, the worker observes that the DB row is gone and does not requeue or recreate it.
7. Orphan cleanup only considers the HLS tree and UUID-named source files; unrelated files in the media directory are left untouched.

## Validation

From the project root:

```powershell
docker compose -f docker-compose.yml -f docker-compose.production.yml config
node --check .\backend\src\modules\media\jobs.js
node --check .\backend\src\modules\media\queue.js
node --check .\backend\src\modules\media\admin.service.js
node --check .\worker\src\worker.js
```

Then build and start:

```powershell
docker compose -f docker-compose.yml -f docker-compose.production.yml build media-worker backend

docker compose -f docker-compose.yml -f docker-compose.production.yml up -d
```

Check:

```powershell
docker compose -f docker-compose.yml -f docker-compose.production.yml ps
docker compose -f docker-compose.yml -f docker-compose.production.yml logs --tail=200 media-worker
```

## Configuration

```dotenv
MEDIA_JOB_LEASE_SECONDS=21600
MEDIA_CLEANUP_GRACE_SECONDS=86400
MEDIA_CLEANUP_INTERVAL_MS=3600000
FFMPEG_PRESET=veryfast
FFMPEG_THREADS=2
FFMPEG_TIMEOUT_SECONDS=21600
MEDIA_WORKER_CPUS=2.0
MEDIA_WORKER_MEMORY=4g
```

Do not lower the cleanup grace period aggressively in production. The cleanup job is intentionally conservative.
