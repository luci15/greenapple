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
| `TRUST_PROXY` | `1` | One proxy in front. Check Admin > Visitors shows different IPs/counts sensibly. |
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
