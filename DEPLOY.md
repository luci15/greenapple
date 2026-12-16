# Deploying Greenapple (Hostinger Node.js app, or any Node host)

The site is one Node process (`node server.js`, no dependencies, Node 18+). Content, enquiries, backups and
uploaded images live in a **data folder** that must survive redeploys.

## Settings (environment variables)

| Variable | Value | Why |
|---|---|---|
| `NODE_ENV` | `production` | Turns the admin login **on** (it is open only when running locally). |
| `ADMIN_PASSWORD` | 10+ characters | Admin password, used on first start. Change later in Admin > Settings. |
| `DATA_DIR` | absolute path **outside** the app folder, e.g. `/home/USER/greenapple-data` | Database, backups, visitor log and `uploads/` all go here. |
| `COOKIE_SECURE` | `1` | Once https is on. |
| `TRUST_PROXY` | `1` | One proxy in front. Check Admin > Visitors shows different IPs/counts sensibly. |
| `ADMIN_OPEN` | `1` | Optional, staging only: public `/admin` with no login. Anyone can then edit the site and read enquiries. |

`PORT` and `HOST` are set by the host. A `.env` file next to `server.js` also works (see `.env.example`).

## Hostinger (Business plan, Node.js Apps)

Menu names may differ slightly; the idea is the same.

1. **hPanel > Websites > Add website > Node.js Apps**, import the GitHub repo `millisheth1104/greenapple`, branch `main`.
2. Entry file: `server.js`. Node version: 20 or 22. Build command: none. Start command: `npm start` if asked.
3. Create the data folder in File Manager, outside `public_html` / the app folder (e.g. `/home/USER/greenapple-data`),
   and set `DATA_DIR` to its full path.
4. Add the environment variables above, then deploy / restart.
5. Connect the domain, turn on the free SSL, then set `COOKIE_SECURE=1` and restart.
6. Open `https://YOUR-DOMAIN/admin/` and sign in as `admin`.
7. Check `https://YOUR-DOMAIN/healthz` returns `ok`.

Redeploy = push to GitHub, then Deploy in hPanel. The data folder is not touched.

## VPS / any Linux server

    git clone https://github.com/millisheth1104/greenapple.git && cd greenapple
    cp .env.example .env     # edit values
    node server.js           # keep it running with pm2 or systemd, and put nginx/Caddy (https) in front

## Move existing content from your computer

Stop the app, copy your local `data/` contents and `uploads/` folder into the server's `DATA_DIR`
(`uploads/` goes inside it as `DATA_DIR/uploads`), start the app.

## Backups

Everything worth keeping is in `DATA_DIR`. Download that folder regularly (File Manager > compress > download).
Admin edits also keep undo snapshots in `DATA_DIR/backups` (dashboard > Recent edits).

## Notes

- Uploads are limited to 8 MB per image in the app. If uploads fail on the host with an error before the app
  answers, the host's request-size limit is lower than that.
- Switching hosts later (for example to Railway) is the same steps: deploy the repo, set the same variables,
  copy `DATA_DIR` across.
