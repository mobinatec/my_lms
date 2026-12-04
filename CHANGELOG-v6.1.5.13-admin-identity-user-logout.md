# Codesazan v6.1.5.13 — Admin identity + user logout

- Admin panel header now shows the authenticated administrator display name.
- Admin display name can be configured with `ADMIN_NAME`; username with `ADMIN_USERNAME`.
- Admin login resolves the authoritative `/admin/auth/me` session instead of trusting a hard-coded frontend identity.
- Public header prefers the active admin session while an admin is logged in, avoiding stale public-user names.
- Admin and public-user logout sessions remain independent.
- User account dashboard now has an explicit `خروج از حساب` button in its sidebar.
- User logout clears only the public-user session.
