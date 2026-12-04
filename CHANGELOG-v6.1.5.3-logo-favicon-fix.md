# v6.1.5.3

- Fixed edge Nginx routing for `/uploads/` so uploaded site logos and favicons stored by the backend are publicly reachable.
- Existing Site Settings, upload logic, Header and favicon logic are preserved.
- No database or Docker volumes are removed or reset.
