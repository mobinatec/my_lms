# v6.1.5.39 — Media workflow regression fix

- Restored the known working course-editor → Media navigation handler from v6.1.5.37.
- Removed the extra saveAdminResource call from the navigation handler. Navigating to Media no longer silently re-saves the entire course draft, which could overwrite unrelated course-intro fields.
- Preserved the v6.1.5.38 HLS add/upload form and the preview-before-attach workflow.
- No backend media attachment logic was changed in this hotfix.

Validation: ZIP integrity and JSX parser validation only. Full application/browser/database integration testing was not performed.
