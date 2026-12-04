# v6.1.5.11 — User Profile Dashboard

- Reworked `/account` into a card-based user dashboard.
- Added a persistent right-side account menu on desktop.
- Added clickable cards for profile, courses, tickets, orders, notifications, referrals and membership.
- Ticket creation/details/reply workflow now appears inside the selected dashboard section instead of being permanently rendered below the profile.
- Added overview KPI cards and quick actions.
- Kept existing API calls, authentication and ticket workflows intact.
- Added responsive behavior: the sidebar becomes a stacked menu on smaller screens.
- No database schema or persistent Docker volume changes.
