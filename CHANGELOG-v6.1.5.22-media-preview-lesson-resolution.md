# Codesazan v6.1.5.22 — Media Preview Lesson Resolution Fix

## Root cause
Media attach stores `lessons.video_key` as the media job UUID, while the preview access resolver was searching only by the uploaded source filename. Therefore attach returned HTTP 200 and the lesson was actually linked, but `/api/media/access/:mediaId` could not find the lesson and returned `این فایل به هیچ جلسه‌ای متصل نیست`.

## Fix
`backend/src/modules/media/access.js` now resolves the lesson by the media job UUID as well as the legacy filename forms. The access request passes `mediaId` into the lesson resolver.

This keeps the existing attachment contract and makes the HLS preview resolve the same UUID written by the admin attach endpoint.
