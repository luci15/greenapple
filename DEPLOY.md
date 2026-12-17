# Deploying Greenapple (Hostinger Node.js app, or any Node host)

The site is one Node process (`node server.js`, no dependencies, Node 18+). Content, enquiries, backups and
uploaded images live in a **data folder** that must survive redeploys.

## Settings (environment variables)

| Variable | Value | Why |
|---|---|---|
| `NODE_ENV` | `production` | Turns the admin login **on** (it is open only when running locally). |
| `ADMIN_PASSWORD` | 12+ characters | **The admin password. Set it here only, never in the code.** Applied at every start; to change it, edit it here and restart (everyone is signed out). The app refuses to start with a shorter one. |
| `ADMIN_USERNAME` | e.g. `ga-owner` | Login name (default `admin`, which attackers try first). 3-40 characters: letters, digits, `. _ -`. |
| `DATA_DIR` | absolute path **outside** the app folder, e.g. `/home/USER/greenapple-data` | Database, backups, visitor log and `uploads/` all go here. |
| `COOKIE_SECURE` | `1` | Once https is on. |
| `TRUST_PROXY` | `1` | Number of proxies in front of the app (see "TRUST_PROXY explained"). Verify in Admin > Settings > Deployment check. |
| `ADMIN_OPEN` | `1` | Optional, staging only: public `/admin` with no login. Anyone can then edit the site and read enquiries. |

| `PUBLIC_HOST` | e.g. `www.example.com` | Only if sign-in says "wrong origin" because the host rewrites the Host header. |

`PORT` and `HOST` are set by the host. A `.env` file next to `server.js` also works (see `.env.example`).

## Admin login security (built in)

- **Password and username** come from the server settings above; nothing is stored in the repo.
- **Throttling:** 8 wrong attempts per address in 15 minutes blocks that address for 15 minutes, doubling on every repeat
  (up to 24 h). 10 wrong attempts against the account (from any addresses) locks sign-in for 15 minutes. The counters
  start before the password is checked, so parallel floods are caught too. A successful sign-in clears them.
  Trade-off: someone who keeps guessing can keep the real owner out of sign-in for 15 minutes at a time.
- Wrong attempts are slowed (about half a second), unknown usernames cost the same time as real ones, and the answer
  is always "Wrong username or password".
- **Sessions:** server-side, 8 hours at most and 2 hours idle. Sign out really ends the session; "Sign out other devices"
  (Settings) ends all of them; restarting the app signs everyone out. Cookie is HttpOnly, SameSite=Strict, and Secure
  once `COOKIE_SECURE=1`.
- **Cross-site protection:** every change needs a custom header and a matching `Origin`.
- **Hidden trap field** on the login form blocks bots that fill every field.
- **Security log:** `DATA_DIR/security.log`, also shown in Admin > Settings > Sign-in security.
- `/admin` is marked noindex, framed pages are blocked, HSTS is sent once `COOKIE_SECURE=1`.
- Limits are in memory per app process, so a restart resets them. For stronger protection put the site behind
  Cloudflare (free) and add its rate limiting rule for `/api/admin/login`.

## TRUST_PROXY explained

On a host like Hostinger, visitors do not connect to the app directly. A proxy (the host's web server) receives the
request and passes it on, adding the visitor's real address in an `X-Forwarded-For` header. To the app, every
connection then comes from the proxy. `TRUST_PROXY` is the number of proxies in front of the app, and tells it
which address in that header to believe (counted from the right, because each proxy adds its own entry at the end).

The app uses the visitor address for: sign-in throttling, the contact form limit (5 per hour per person), the
limit on counted page views, and the security log.

| Setting vs reality | What happens |
|---|---|
| Correct (usually `1` on a host) | Each visitor is counted separately. |
| `0`, but a proxy exists | Everyone looks like the proxy: 8 wrong passwords from anybody block sign-in for all, and 5 contact messages in an hour from anybody block the form for all. Visitor stats are also wrong. Admin > Settings > Deployment check shows this in red. |
| Too high (e.g. `2`, one proxy) | The app counts too far back and may pick the proxy's address, or falls back to the connecting address. Check shows an amber warning. |
| `1`, but the app is reachable directly with no proxy | A visitor could invent the header and dodge the per-address limits. The per-account lock (10 wrong tries per 15 min) still holds. Only set it when a proxy really is there. |
| Cloudflare in front of the host's proxy | Two proxies: use `2` (or `1` if the host sets the header from Cloudflare's own header). Use the Deployment check to confirm that "your address as the app sees it" matches your real public IP. |

**How to verify:** sign in, open Admin > Settings > Deployment check, and compare "Your address as the app sees it"
with your real public IP (search "what is my IP"). They must match. The app also logs one `[setup]` line on the
first request if the setting looks wrong.

## Other safeguards in the app

- Text saved from the admin (product, project and client names) cannot contain `<` or `>`, and the public site
  escapes it again before showing it, so nobody can inject scripts into the site through the admin.
- Contact form: 5 per hour per person and 60 per hour overall; the inbox is capped at 5000 (oldest archived goes first).
- Visitor tracking is capped (300 views per hour per address, 300,000 stored, 120 days kept).
- `db.json` gets one copy per day in `DATA_DIR/db-copies` (14 kept). If `db.json` is ever unreadable the app
  restores the newest copy; if there is none it refuses to start rather than overwrite it.
- Slow-connection attacks are cut off (20 s for headers, 2 min per request); public pages cannot be framed by other sites.
- CSV export neutralises spreadsheet formulas; uploads accept only real WEBP/PNG/JPG files, 8 MB at most.

## Hostinger (Business plan, Node.js Apps)

Menu names may differ slightly; the idea is the same.

1. **hPanel > Websites > Add website > Node.js Apps**, import the GitHub repo `millisheth1104/greenapple`, branch `main`.
2. Entry file: `server.js`. Node version: 20 or 22. Build command: none. Start command: `npm start` if asked.
3. Create the data folder in File Manager, outside `public_html` / the app folder (e.g. `/home/USER/greenapple-data`),
   and set `DATA_DIR` to its full path.
4. Add the environment variables above, then deploy / restart.
5. Connect the domain, turn on the free SSL, then set `COOKIE_SECURE=1` and restart. Do this before you sign in.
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
