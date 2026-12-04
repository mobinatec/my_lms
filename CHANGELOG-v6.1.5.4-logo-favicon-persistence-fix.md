# v6.1.5.4 — Logo & Favicon Persistence Fix

- Selecting a site logo or favicon now uploads the image and immediately persists its URL through the site-settings API.
- The normal Save Settings button remains available for all other site settings.
- Header reads the persisted logo from the public site-settings API.
- Favicon is refreshed from persisted settings and gets a cache-busting query value.
- Existing media/database bind mounts are unchanged.
