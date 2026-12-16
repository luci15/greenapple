# Greenapple

Landing + About pages with an admin panel. No dependencies, Node 18+.

    node server.js          # http://localhost:5173  (site)   /admin  (panel)

- **Admin is open (no login) when run locally.** With `NODE_ENV=production` (or `ADMIN_REQUIRE_LOGIN=1`) the
  login is on; set `ADMIN_PASSWORD`, or the first run writes a generated one to `data/admin-credentials.txt`.
  `ADMIN_OPEN=1` keeps it open in production (public staging only).
- **Deploying:** see [DEPLOY.md](DEPLOY.md) (Hostinger Node.js app / VPS). `DATA_DIR` moves content + uploads
  outside the app folder.
- Content lives in `data/db.json` (created from `seed.js` on first run, git-ignored); uploads go to `uploads/`.
- Every admin edit keeps a backup in `data/backups/`; Undo is on the dashboard.
- `PORT` and `HOST` env vars change the listen address (default `127.0.0.1:5173`; all interfaces when the host sets `PORT`).
- `GET /healthz` returns `ok` for host health checks.
- Pages work without the server too (plain static hosting) and fall back to the built-in content.
