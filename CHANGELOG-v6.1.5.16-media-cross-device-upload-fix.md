# Codesazan v6.1.5.16 — Media Upload Cross-Device Fix

## Root cause fixed
In the production container, Multer writes the incoming upload under `/tmp`, which is a tmpfs, while `MEDIA_DIR=/app/media` is a persistent bind mount. The previous implementation used `fs.renameSync()` to move the file between those filesystems. Linux can reject that operation with `EXDEV` (cross-device link), producing HTTP 500 and preventing any `media_jobs` record from being created.

## Fix
The media service now:
1. Copies the uploaded temporary file into the persistent media directory.
2. Deletes the temporary file after a successful copy.
3. Cleans up both paths if the copy fails.
4. Returns the `/api/media/source/...` URL format.

## Test
Rebuild only the backend image after extracting this version; frontend does not need rebuilding for this root-cause fix.
