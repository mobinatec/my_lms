# Codesazan v6.1.5.6 — Logo/Favicon Regression Revert

- Restored the logo and favicon upload client path to the implementation used by v6.1.5.2.
- Restored the site-settings upload handlers to use the same response shape as v6.1.5.2.
- Restored the header favicon assignment to the v6.1.5.2 behavior.
- Kept the `/uploads/` Nginx route from v6.1.5.5 so persisted public media URLs can be served by the backend.
- No Docker volumes or application data are removed.
