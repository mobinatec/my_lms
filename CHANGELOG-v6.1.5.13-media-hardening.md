# Codesazan v6.1.5.13 — Media Hardening

This build hardens the existing local-storage + Redis queue + PostgreSQL media pipeline without replacing the architecture.

## Changes

- Atomic PostgreSQL job claim prevents duplicate Redis messages from running the same job concurrently.
- Stale `processing` jobs can be recovered after a configurable lease.
- Partial HLS output is removed before retry/recovery and on failure.
- Worker never recreates a job deleted by an administrator; delete/worker races are treated as cancellation.
- Media job update columns use an explicit allowlist.
- Failed-job retry resets stale HLS output and retry state.
- Media attach only allows `ready` jobs.
- Orphan HLS directories and UUID-named source files older than the grace period are cleaned automatically.
- FFmpeg preset, threads and timeout are configurable.
- Production media-worker receives CPU and memory limits.
- Existing PostgreSQL schema remains compatible; no destructive migration is required.

## Operational defaults

- Lease: 21600 seconds (6 hours)
- Orphan grace: 86400 seconds (24 hours)
- Cleanup interval: 3600000 ms (1 hour)
- FFmpeg preset: `veryfast`
- FFmpeg threads: 2
- FFmpeg timeout: 21600 seconds (6 hours)
- Production media-worker CPU: 2.0
- Production media-worker memory: 4g

All values can be overridden through `.env`.
