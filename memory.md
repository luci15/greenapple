# Project memory — Greenapple landing page

## Knowledge base
- Client: Greenapple Limited, architectural surfaces manufacturer (est. 2010, Mumbai). Source: `Greenapple_LTD Company Profile.pdf`.
- Founders: Mr. Pranav Sanghvi (Founder & MD), Mrs. Jeenal Sanghvi (Co-Founder & Director).
- Contact: info@greenapple.ltd · +91 98200 80763 · @greenapple.ltd · Wadala, Mumbai 400037 (corporate A-164, display A-140/141).
- Stats: 2,000+ projects, 18 categories, 18+ patents, 500+ clients, 15+ countries, 650+ production team. Factories: Morbi, Jaipur, Gurgaon, Nashik, Ahmedabad.
- Brand colours (from logo): lime #A8CF45, forest #185743.

## Design decisions
- No gradients (user requirement). Flat tints only over photos.
- Fonts: Jost (UI, light) + Instrument Serif italic accents.
- Hero = Flowform-style photo hero + glass pill nav (v2). Video-style 4-panel section kept as "About" below products.
- User wants short page and small type: keep body 15px, headings ≤44px.
- Reference images given: RealestateRoyal, Flowform (rounded panels, list + sticky preview).

## Stack / run
- Static: `index.html`, `styles.css`, `main.js`; GSAP 3.12.5 + ScrollTrigger (cdnjs), Lenis 1.1.13 (jsdelivr).
- Serve: `python -m http.server 5173` (see `.claude/launch.json`).
- Images in `img/` (webp, extracted from PDF; low-res ~400–1000px). `assets/` = scratch extraction, safe to delete.

## Open items
- Replace PDF-extracted images with high-res originals.
- Project→location mapping from PDF layout is inferred; "Krishna Raj" omitted (unclear location).
- Mobile pass done 2026-12-07 (375px verified in emulation); real touch device, Safari/Firefox, 320px still untested.

## Mobile notes
- Touch/≤800px: About panels become a static 2×2 grid; heading is in flow (`.head{order:-1}`), overlay expand still works.
- ≤760px nav turns into frosted bar when `.solid`.

## Pages
- `about.html` (animated) + `about.css` + `about.js`; shares styles.css. User rejected static about page — wants premium, scroll-driven motion, elements moving. Story paragraph is my paraphrase; client to review. Factory state names (Gujarat etc.) added by me from city knowledge.
- Client portraits live in img/client-{jayendra,sunil,saurabh,vivek}.webp (cropped from PDF page 15). Company profile PDF sits in the parent greenapple folder, outside the repo.

- Local run: port 8080 may be taken on this machine; use 5173. On Windows clone with `-c core.longpaths=true` if path is long.

## Admin backend (added 2026-12-10)
- Run: `node server.js` -> site http://localhost:5173/ , admin http://localhost:5173/admin/ . Zero npm deps (Node 18+). Replaces `python -m http.server`.
- Login: `admin` + password auto-generated on first run in `data/admin-credentials.txt` (deleted when password changed in Admin > Settings). Or set `ADMIN_PASSWORD` env before first run.
- Files: `server.js` (API + static), `seed.js` (initial content), `admin/` (SPA: index.html, admin.css, admin.js), `enquiry.js/.css` (contact form), `data/db.json` (runtime DB, gitignored), `uploads/` (gitignored).
- Admin sections: Dashboard, Enquiries (status/notes/CSV), Products (featured = shown on home list), Projects, Testimonials, Statistics, Media, Settings (contact details, password, activity log).
- Public wiring: `/content.js` (dynamic) sets `window.GA_CONTENT` and binds `[data-stat]`, `[data-bind]`, `[data-tid]`. `main.js` reads it for products/projects/testimonials; falls back to hardcoded arrays on a plain static host.
- Admin theme = site theme: paper #F3F1EA, forest #185743 / deep #0F2A21 sidebar, lime #A8CF45 accents, Jost + Instrument Serif italic, no gradients.
- Security: scrypt passwords, signed HttpOnly SameSite=Strict cookie, `x-ga` header on writes, login + enquiry rate limits, magic-byte image validation (no SVG), static allowlist blocks server.js/data/dotfiles. Binds 127.0.0.1 only.
- Port 8080 is taken by another site on this machine; use 5173. Windows clone needs `-c core.longpaths=true` from deep paths.

## Admin open items
- Enquiries are stored only; no email/SMTP notification yet.
- About-page testimonial cards are bound by `data-tid` (4 fixed ids); new testimonials appear on home only.
- Stats on the bento ("2,000+ projects" text) are static copy; only counters are bound.
- Before public hosting: HTTPS, reverse proxy, set `HOST`, back up `data/`.

## Admin redesign to match Pilot India admin (2026-12-10)
- Reference: `C:\Users\vedant\OneDrive\Desktop\pilot india\admin` (served by `serve.mjs` on :8080). Pilot IA: Dashboard, Pages, URLs, Products, Blog, Media, Leads, Visitors, Theme & UI; backups + "Undo to here"; per-device login bans.
- Greenapple admin now mirrors it in the Greenapple palette (flush deep-green sidebar, white active pill, serif-italic headings, icon-chip stat cards, dark "Edits today" card, black pill buttons). Nav: Dashboard, Pages, Products, Projects, Testimonials, Media, Enquiries, Visitors, Theme & UI, Settings.
- New backend: `commit()` snapshots content to `data/backups/*.json` before every content edit (150 kept); `POST /api/admin/restore/:id` = Undo (never touches enquiries/users). Pages editor (`data-copy` text blocks + per-page SEO title/description, injected at serve time by `servePage`). Theme editor (7 colour tokens, injected as `:root{}` into page HTML). Visitor tracker (`data/visits.jsonl`, cookie `ga_v`, bots + admin excluded, 30-min sessions, India-time days). Login honeypot field.
- Not copied from Pilot (no equivalent on a 2-page site): URLs/slug editor, Blog, visual click-to-edit page editor, Postgres production store, per-device ban list.

## Staging: admin open (2026-12-11)
- Login removed for staging: `/admin` opens straight to the dashboard (`OPEN_ADMIN` in server.js). `ADMIN_REQUIRE_LOGIN=1 node server.js` restores the login. Writes still need the `x-ga` header. Re-enable the login before any public launch (anyone can edit content and read enquiries while open).
- `data/` is fully git-ignored (db, backups, visits, secrets); `uploads/` too.

## Deployment readiness (2026-12-16)
- Target host: Hostinger Business (Node.js Apps) — chosen over Railway because already paid; Railway Hobby (~$5/mo, 5 GB volume) is the fallback. Storage on Hostinger is shared across all sites on the account (200 GB pool).
- Server env: `DATA_DIR` (db, backups, visits, uploads — keep outside app folder), `NODE_ENV=production` (login ON; local run stays open), `ADMIN_PASSWORD`, `COOKIE_SECURE=1`, `TRUST_PROXY=n`, `ADMIN_OPEN=1` (public staging override), `PORT`/`HOST` from host, optional `.env`. `/healthz` for health checks. See DEPLOY.md and .env.example.
- Moving host later = same repo + same env vars + copy `DATA_DIR`.
- Unverified: whether the user's hPanel has "Node.js Apps"; TRUST_PROXY hop count on Hostinger; host request-size limit vs 8 MB uploads.

## Admin login hardening (2026-12-16)
- Password/username come from env (`ADMIN_PASSWORD` >=12 chars or the app refuses to start in login mode; `ADMIN_USERNAME`), applied at every start (changing it signs everyone out). Settings page shows a note instead of the change-password form when env-managed.
- Throttle: per-IP 8/15min then block doubling to 24h; per-account 10/15min lock; counted at attempt start; success clears. Failed attempts delayed ~0.3-0.6s; async scrypt; dummy hash for unknown users; honeypot -> IP block.
- Sessions are server-side (in-memory; 8h max, 2h idle; restart = sign out all); logout-all bumps `pv`. Origin check on all non-GET admin calls (`PUBLIC_HOST` escape hatch). `data/security.log` + Settings > Sign-in security. noindex, HSTS (COOKIE_SECURE), Permissions-Policy.
- Known trade-off: account lock lets an attacker keep the owner out of sign-in in 15 min windows. Limits reset on restart; Cloudflare rate limiting suggested for more.

## Production hardening pass (2026-12-17)
- Found + fixed stored-XSS path: main.js inserted admin-written product/project/testimonial text via innerHTML. Now escaped client-side (`esc`) and server rejects `<`/`>` in those fields.
- Caps: contact form 5/h per IP + 60/h overall, inbox max 5000; page-view tracking 300/h per IP, 300k rows, 120 days; request timeouts; X-Frame-Options SAMEORIGIN on public pages.
- `db.json`: one copy/day in `DATA_DIR/db-copies` (14 kept); unreadable db restores newest copy, else refuses to start (never overwrites).
- Admin Settings > Deployment check (`GET /api/admin/diagnostics`): login mode, env password/username, data/uploads writable, https/COOKIE_SECURE, TRUST_PROXY vs X-Forwarded-For (red/amber/green). One `[setup]` log line on the first request if TRUST_PROXY looks wrong. DEPLOY.md has "TRUST_PROXY explained".
- Test gotcha: this machine can suspend mid-test (clock jumped a day), which expires rate-limit windows and fakes failures; rerun with a fast client.

- projects.html / contact.html added 2026-12-14 (shared inner.js). Contact form = mailto only; needs a backend/form service if real submissions are wanted. "Krishna Raj" (Ranbir Kapoor residence) is in the PDF; shown under All only, no city given. Filter groupings (Mumbai/Goa/Elsewhere) are my mapping of PDF locations.
- Next: Products page (user will send details).
- projects.html cards use illustrative product photos, not real project photos (mapping in projects.html). Replace when client supplies project photos.
- Contact page form posts to /api/enquiries (backend by other commits); falls back to mailto on static hosting. Local run for testing: node server.js (launch.json config "greenapple-node" in parent .claude/).

## Products page
- Data lives in `products-data.js` (window.GA_PRODUCTS: vita, vito, uv, clay); rendered by `products.js`. Source zips are not in repo; processed images are in `img/products/`.
- Ranges missing photos: see BUILD_LOG "Products page". Add new product → extend data + section in `products.html`.

## Products page gotchas
- Inner pages load styles.css + about.css: avoid generic class names (`.ov`, `.lead`, `.chip`) when adding page CSS; namespace with page prefix (`.pov`, `.ps-lead`).

## Merge with techinfinitydevelopers' pages (2026-12-17)
- Teammate pushed Products, Projects, Contact pages (`products.html`, `projects.html`, `contact.html`, `inner.js`, `motion.js`, `products-data.js`) on 2026-12-16; merged into main (conflicts were only in memory.md/BUILD_LOG.md, kept both).
- Their contact form already posts `{name,email,phone,company,product,message,website}` to `/api/enquiries` — matches the backend, so enquiries land in Admin > Enquiries.
- Server now serves every top-level `*.html` through `servePage` so the new pages get theme colours and visitor tracking.
- Gap: the new Products/Projects pages use static data (`products-data.js`, hard-coded list), so admin edits to products/projects only change the home page for now.
- Product pages: one HTML per category (slug = name lowercased, hyphenated). Only vita/vito/uv-boards/flexi-clay have galleries. products.html = hub. Avoid data-r on elements also animated in motion.js (opacity conflict).

## Products hub: category chips + compact grid (2026-12-20)
- `products.html` #more: chips (All 18, Façade 6, Stone & clay 5, Tiles & floors 3, Ceilings 2, Bonding 2) filter the 18 tiles via `data-g` on each `<li>`; logic in `hub.js` (also honours `products.html#facade` etc.).
- Grid: 6 cols ≥1400px (3:2 tiles), 5 / 4 / 3 cols below, 3 cols on phones (chips scroll sideways). Name + range sit under each tile, so touch needs no hover.
- To add/move a product: edit its `data-g` (facade | stone | tiles | ceiling | bond) and the chip counts in the HTML.
- Pulled teammate commit c4ad7ed (hub + 18 category pages). Gap: `files/Greenapple-Catalogue.pdf` is missing from the repo (.gitignore has `*.pdf`; server doesn't serve .pdf) so "Download catalogue" 404s.

## Swatch viewer animation (2026-12-20)
- `products.js` `open()/close()` (shared by Vita, Vito, UV Boards, Flexi Clay): clicked tile squeezes in place into a 14px drop (`.drop`, GSAP), then a circular clip-path blooms from that same point over the page; close shrinks back to the tile. Plain open/close when `prefers-reduced-motion` or no GSAP.
- Checked: bloom origin equals the clicked card's centre for left and right cards.
- Fix (2026-12-20): the real tile's `.im` is hidden (visibility) the moment the copy takes over, so the clicked card itself appears to squeeze; it is shown again as the circle closes onto it. The copy takes the tile's own border-radius.
- Tested: Vita, Vito, UV Boards, Flexi Clay × desktop 1440 / tablet 768 / phone 375: drop seen, real tile hidden then restored, bloom origin = card centre, next arrow works, close unlocks scroll.
- Smoothness/CLS rework (2026-12-20): (1) big image is preloaded+decoded before the bloom; (2) viewer is built invisibly underneath, only a plain colour `.disc` is clipped (no image/layout work mid-animation); (3) page scroll is locked WITHOUT toggling `overflow` — Lenis paused via `window.GA_LENIS` (exposed in inner.js) + wheel/touch/keys blocked while locked. Toggling overflow caused a 15px scrollbar width change (body reflow, CLS 0.06) and an 88px scroll jump on close (Lenis kept its own scroll position).
- Measured before→after (1440px, Vita): CLS 0.098 → 0; worst frame 1016 ms → 17 ms; tiles no longer move. Repeat runs on all 4 galleries at 1280px: 341 frames, worst 17 ms, CLS 0 (Flexi Clay shows a 0.002 shift, untraced). Cold first open can hitch ~100 ms (image decode).

## Swatch viewer layout (2026-12-20)
- Viewer (`#lb`, same markup in vita/vito/uv-boards/flexi-clay.html): portrait frame `.lb-pic` (1:2) on the left, details `.lb-info` on the right (kicker, name, Size/Thickness list, "View spec card" button, "Request sample" link, n / total). Phones stack picture above details.
- Landscape source photos (58 of 121 Vita tiles are 2:1 landscape = the 600×1200 tile laid on its side) are rotated 90° in the frame (`.rot`), so every design reads portrait like the real product. Majority + real panel shape are portrait.
- Entrance: picture slides in from the left, then details fade/slide in left→right (stagger). Next/prev and spec-card toggle reuse the same transition (`swap()`/`enter()` in products.js).
- Spec card: button shown only when `card` exists (Vita); toggles the frame to a square showing the card, label becomes "Back to tile". Other ranges show "Request sample" only.
- Data: each item gets `kick` + `dims` in products.js (Vita 600×1200 mm, 3 & 5 mm; Vito 1220×2440 mm, 3–15 mm; UV 2400×1200 mm, 6 mm; Clay shows tone only — no size on file).
- "Request sample" → `contact.html?req=sample&design=…` (prefill handled in inner.js).

## Home navbar on phone (2026-12-20)
- Phone (≤760px), home hero: at the top the full menu (Home, Products, About, Projects, Contact) shows as a full-width pill on a second row under the logo. After scrolling past the hero (`.nav.solid`, toggled in main.js at `#bento`) it folds to logo + current page + Contact on one row; scrolling back up restores the full menu. A short `pillIn` fade/slide plays on each change.
- Hero headline moved to `top:128px` on phones so it clears the two-row nav. Fits down to 320px.
- Inner pages keep the compact nav (their nav is `.solid` from load); desktop nav unchanged.

## Navbar glass rework (2026-12-20)
- Nav state is a CSS variable `--p` (0 at top of hero → 1 solid). On the home page `main.js` drives it from scroll (ScrollTrigger on `#bento`, scroll 0 → bento top 8%, smoothstep) and sets class `solid` only at p=1. Inner pages have `.nav.solid` from load (`.nav.solid{--p:1}`), so they look as before.
- Glass pill: translucent white + blur(22px) saturate(1.7) + inner top highlight + soft shadow at top; settles to the opaque light pill with dark text as p→1. Text colour, border, shadow, nav top offset (16→10px) and phone strip background/blur all interpolate with `--p`. Logo swaps light→dark quickly around p≈.42–.58 (no ghosted overlap).
- Active page highlight is one gliding `.ind` element created by `navfx.js` (loaded on every page): positioned from the `.on` link, slides when `.on` changes, repositions without animation on resize/layout change.
- Pitfall fixed: the MutationObserver in navfx.js re-triggered itself (classList.add on an existing class still fires a mutation) and froze the page; it now ignores the indicator's own changes and only toggles `rdy` when needed.
- Phone (≤760px): full menu on a second row at the top; folds to current page + Contact at p=1.

## Home "View more" (2026-12-20)
- Under the home products list/preview (`#products`): a row with "N of 18 categories shown" (N = featured count, set in main.js from `P.length`) and a lime pill "View more" with an ink arrow chip → `products.html`. Hover/focus: pill turns ink, chip turns lime, arrow slides through. Stacks full-width on phones (≤560px). Styles: `.pmore/.pm-note/.pm-btn` at end of styles.css.
- Phone (≤560px): centred stack — note + thin progress bar (fill = featured/18, `--f` set in main.js), then a compact 250px-min pill; no extra divider. Desktop keeps note left, pill right.

## Phone nav morph (2026-12-20)
- Home, ≤760px: `<header class="nav morph">`. The pill's width, position, link sizes and colour are all functions of `--p` (scroll-driven in main.js), so it continuously compresses from the full-width second row (glass) into a small pill beside the logo (Home/current page + Contact) and ends as a static deep-green pill (`--deep`) with a lime marker; hidden links collapse via max-width/opacity (no display jump). Nav strip height/background fade with `--p` too.
- `--w1` (folded pill width) is measured in navfx.js from an offscreen copy in a `.nav.solid` header (re-measured when `.on` changes/resize/fonts), so the morph ends exactly on the real folded size. Default 176px in CSS.
- Same green pill colour applies to all phone pages (inner pages start folded at p=1); `.about-page header.nav.solid .pill` overrides about.css's transparent pill.
- ≤360px: logo 100×28, tighter link padding, so pill never touches the logo at 320px.
- Gotcha: when replacing a CSS block by index, `'}\n'` matched a rule's own brace and left a stray `}` that swallowed `.fhero` (height 0). Always check brace balance. Also: a hidden Browser pane pauses rAF, so ScrollTrigger/p values lag in tests — show the preview pane before measuring.

## Empty-space fixes, phones & tablets (2026-12-20)
- Hero (≤900px): height is computed from content, not 100svh: `--ov` (bento overlap) + `--ht` (headline top) + 3.35×`--fs` (3 headline lines) + 96px gap, min-height 0. The "Architectural surfaces · since 2010" tagline is centred in that 96px gap just above the About card. ≤480px sets `--ht:128px` (clears the two-row nav). Desktop (>900px) unchanged.
- Nav scroll range in main.js is now `start: 0` → bento top 8% (the old `top 60%` start went negative once the hero got shorter and left the nav half-solid at the top).
- ≤480px: `.sec` padding 36px top/bottom (was ~65px), so the gap between sections (e.g. View more → Our foundation) is ~76px instead of ~130px.

## Viewer focus ring + faster drop (2026-12-20)
- The blue outline on × / the tile was the browser's default focus ring: open focuses #lbClose and close returns focus to the opener. `focusEl()` in products.js tracks keyboard vs pointer (keydown/pointerdown); after a mouse/touch open/close it adds `.noring` (no outline). Keyboard users get a themed ring (lime inside `.lb`, forest elsewhere) from `:focus-visible` rules at the end of products.css.
- Do NOT name helper classes `.q`: `.q` already exists (quote style with min-height) and stretched the × into an oval.
- Timings (open): drop shrink .32s power2.inOut, pulse .07s, bloom .5s, content fade .28s, picture .55s / details .5s stagger .06 delay .16. (close): content fade .1s, disc shrink .38s, clone grow .34s. Measured click→done ≈1.17s open (incl. image decode), ≈0.83s close (was ≈1.6s / ≈1.3s).
- Phone nav (home, top): logo→menu row gap increased 10px→18px (pill top 66.5px at p=0, nav height 119.5px, headline top 136px); folded end state unchanged.

## Viewer open timing ≈1.1s (2026-12-20)
- Open timeline: shrink .32s → dot hold .08s → bloom .4s (power2.inOut) → content fade .18s; picture .38s / details .34s (stagger .04, delay .03). Measured: dot ≈0.25–0.39s, bloom 0.39–0.77s, animation end ≈0.98s, content settled ≈1.1s.
- The big image is preloaded/decoded on pointerenter/pointerdown/focus (`arm()` + `pcache` in products.js) so the click never waits on it. NB: the drop element is removed at the END of the timeline (not after the bloom) — measure that when timing.

## Admin previews: testimonials + pages (2026-12-20)
- Testimonials: the Add/Edit drawer is now wide with a **Live preview** column (admin.js `testimonialPreview` / `sitePreview`). It renders the site's real markup in an iframe (`srcdoc`, loads /styles.css + /about.css) for the **Home page** quote slider and the **About page** card, with Desktop/Phone switch and a Full size modal. Updates as you type; nothing is saved until Save. About cards exist only for the 4 fixed ids (t-jayendra/sunil/saurabh/vivek → vc1..vc4); other clients show a note that only the Home slider uses them.
- Pages: Page editor has **Preview changes** (header + save bar). `pagePreview` opens a modal with the REAL page (`<url>?adminpreview=1`) in an iframe, applies the unsaved `[data-copy]` text, outlines changed blocks, Desktop/Tablet/Phone switch, "Keep editing" / "Save & publish". Nothing is saved by previewing.
- `layer()` now takes an optional class (`wide` drawer, `pvbig` modal). Admin CSP (`default-src 'self'`) blocks inline scripts in the iframe, so previews are patched from the parent (same-origin) — don't add scripts to the srcdoc.
- server.js `trackVisit` ignores `?adminpreview=1` (takes effect after the next server restart).
- Pitfall: a 1200px iframe inside a grid/modal widens an `auto` track → use `minmax(0,1fr)` + `min-width:0`.

## Founder photo (2026-12-23)
- img/pranav.webp replaced: close-up crop (142,33,558,553 of the old 709x1062 original) → Canva AI 4x upscale → midtone brighten (gamma .78, slight warmth) → 1040x1300. Matches jeenal.webp framing/brightness. Old photo is in git history.
- Higgsfield credits were 0.28 on this date (an image edit needs 0.75).
- After a session restart the local server is stopped: `PORT=5173 node server.js` in the repo.
