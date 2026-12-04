# v6.1.5.34 — Hide stale media target banner

- The Media target/status banner is now rendered only when the target media job exists and has not already been attached according to the current job list or active attachment history.
- Once an active attachment exists, the fixed target banner disappears; the attachment history and “+ Add video” control remain available.
- Updated the admin UI version label.

Validation: JSX parser and ZIP integrity checks performed. No live browser/API integration test performed.
