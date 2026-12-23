# Build log

## 2026-12-01 — Landing page v1
- Extracted text/images from company profile PDF; built transparent logo (dark + light).
- Built `index.html`, `styles.css`, `main.js`.
- Sections: hero (4-panel reveal per reference video) → statement + count-up stats → products (18, list + sticky preview) → installation → foundation/leadership → factories → projects → client voices → contact/footer.
- Verified in browser at 1440px: hover reveal, click expand, next-circle swap, collapse, no console errors.
- Fixed: scroll restoration jumping page on reload (`history.scrollRestoration='manual'`).
- Not verified: mobile layout, real touch, Safari/Firefox.

## 2026-12-01 — v2 (Flowform-style hero/nav, shorter page)
- New full-bleed photo hero with outlined pill/hatch shapes in headline; glass pill nav (turns solid after hero, active-section highlight).
- Added overlapping bento panel (about, durability, factories, installation, countries).
- Video-style 4-panel section kept, moved below products as "About" (78svh, rounded).
- Removed statement/stats, installation, foundation, factories sections; page height ~13 → 5.7 screens.
- Type scale reduced (body 15px, section heads ≤44px, hero ≤82px).
- Verified at 1440px: no console errors. Mobile untested.

## 2026-12-01 — v2.1
- Products trimmed to 6 featured (Vito, Vero, Stone Boards, Nex Clad, Flexi Stone, Aero) with "Request the full catalogue" link; list now hover/click only, preview no longer sticky.
- Added compact Foundation section: vision/mission/values + founder portraits.
- Verified at 1440px, no console errors.

## 2026-12-07 — Mobile responsive pass
- Nav (≤760px): full-width frosted bar once scrolled, so logo no longer collides with content; smaller logo.
- About panels (≤800px/touch): heading + button now in normal flow above the 2×2 grid (previously overlapped images); heading hidden while a panel is expanded.
- ≤480px: tighter bento cells, hero headline/scroll-cue positions, product preview height, smaller project/quote meta text.
- Verified at 375×812 in browser pane: no horizontal overflow, panel expand/collapse works. Not verified: real touch device, Safari/Firefox, 320px.

## 2026-12-07 — About Us page
- Added `about.html` (reuses `styles.css`; no JS): intro, team photo, 6 stats, story, vision/mission/values, founders, factory locations, contact/footer.
- Index nav "About" now links to `about.html`; About page nav links back to index sections.
- Copy uses only facts from memory.md / existing page (no new claims). Story paragraph is paraphrased — client should review.
- Verified at 375px (no overflow, top of page). Lower sections and desktop not visually checked.

## 2026-12-07 — About page v2 (animated, replaces static v1)
- New files: `about.css`, `about.js` (GSAP + ScrollTrigger + Lenis, same CDNs as index). `about.html` rewritten.
- Hero: line-mask headline reveal, floating outlined pill/hatch + lime/forest dots (idle float + scroll + mouse parallax), scroll cue.
- Scroll: framed team image with parallax + clip reveal, velocity-reactive two-row marquee, stat count-ups with drawing rules, word-by-word scrubbed story text, parallax image trio, stacking Vision/Mission/Values cards, clip-reveal founder portraits, factory rows, top progress bar.
- `prefers-reduced-motion` respected (JS animations skipped, content visible).
- Verified in pane (narrow ~390px): no console errors, no horizontal overflow, all sections animate. Not verified: wide desktop, real touch, Safari/Firefox.

## 2026-12-07 — About page: leadership layout, type sizes, client experiences
- Reduced marquee and factory-name font sizes; Leadership now 2-col (sticky heading + portraits) to remove empty right side.
- Added "Client experiences" section on about page (before contact): 4 varied testimonial cards on a grey panel (centred avatar, photo-side card, quote-mark card, speech-bubble card), staggered rise/pop/drift animation.
- Client portraits cropped from `Greenapple_LTD Company Profile.pdf` p.15 at 300dpi → `img/client-*.webp` (~335×375, low-res; fine for avatars).
- Testimonial text verbatim from the PDF; no star ratings (not in source).
- Verified at 392px and 1440px: no console errors.

## 2026-12-07 — About page phone optimisation
- ≤640px: compact hero (no 92svh gap, headline 44–64px, cue hidden), Vision/Mission/Values stack turned into normal flow cards (sticky overlap hid text), tighter section padding/story/stat sizes, shorter team photo, 10px pill tap padding, decor dot moved off headline.
- Verified at 375px: no horizontal overflow. Note: browser pane cached about.css — hard reload needed when testing.

## 2026-12-10 — Local run
- Cloned repo (Windows: needed `git -c core.longpaths=true` due to long path). Static site, no install.
- Port 8080 was occupied by another site; served via `python -m http.server 5173` -> http://localhost:5173. Page loads (200).

## 2026-12-10 — Admin backend + panel
- Added zero-dependency Node backend (`server.js`) with JSON-file storage (`data/db.json`, seeded from `seed.js` using the live page content).
- Admin panel at `/admin/` themed to the site: Dashboard (tiles, 14-day chart, latest enquiries, activity), Enquiries (filters, search, status, notes, reply, CSV export), Products / Projects / Testimonials (add, edit, delete, reorder, publish toggle, image picker), Statistics, Media library (upload/delete, 8 MB, WEBP/PNG/JPG), Settings (contact details, password).
- Public site now reads from the backend via `/content.js` (products, projects, testimonials, stats, contact details) and has an enquiry form (`enquiry.js`) posting to `/api/enquiries`. Falls back to built-in content on a static host.
- Verified: login/logout, CSRF header guard, validation, upload sniffing, rate-limited public enquiry, content propagation to home + about, desktop and 375px admin layouts. Test data removed afterwards.
- Fixes during build: stacked image-picker modal no longer closes the edit drawer; `/me` returns 200 when signed out; mobile row actions wrap correctly.

## 2026-12-10 — Admin redesigned after the Pilot India admin
- Studied Pilot admin (UI + `admin/README.md`); rebuilt `admin/admin.css` + `admin/admin.js` in the same structure with Greenapple theme.
- Added: dashboard with 6 stat cards, "Edits today" and Recent edits with Undo; Pages editor (text + SEO with Google-style preview); Visitors tracker (live count, 7/30/90 days, per-day chart, top pages, sources); Theme & UI (colour tokens, live preview, reset/save); Enquiries as a Leads-style table with stat cards + CSV; product/project/testimonial lists with filter pills + search; Settings now holds contact details, headline numbers, password, activity log.
- Server: backups + restore, pages/theme/visitors endpoints, SEO/theme injection in `servePage`, visit tracking, login honeypot.
- Verified in browser: page edit goes live, Undo restores, theme/SEO injection, visitor counting (bots excluded), desktop + 375px layouts. Test data reset afterwards.

## 2026-12-11 — Admin opened for staging + push
- Admin no longer asks for a login (`ADMIN_REQUIRE_LOGIN=1` brings it back); sidebar shows "staging · no login", sign-out hidden. Added README.md. `data/` fully git-ignored.

## 2026-12-16 — Hostinger deployment readiness
- server.js: `DATA_DIR`/`UPLOADS_DIR`, `.env` loader, PORT as number or socket, HOST defaults to all interfaces when host sets PORT, `TRUST_PROXY` (real client IP from X-Forwarded-For, counted from the right), `COOKIE_SECURE`, `/healthz`, production defaults to login ON (`ADMIN_OPEN=1` overrides), uploads served from their own folder, data folder blocked from static serving wherever it sits.
- Added DEPLOY.md, .env.example; README updated; `.env` git-ignored.
- Tested a production-style instance (NODE_ENV=production, DATA_DIR outside app, TRUST_PROXY=1, COOKIE_SECURE=1): admin locked without login, login ok with Secure cookie, upload landed in DATA_DIR/uploads and was served, db/server/.env paths 404, rate limit keyed on real IP (spoofed left XFF ignored), /healthz ok. Not tested on Hostinger itself.

## 2026-12-16 — Admin login security
- server.js: env-managed admin user/password, escalating per-IP throttle + per-account lock, failure delay, async scrypt, server-side sessions with idle timeout, logout/logout-all, Origin check, security log + `/security`, noindex/HSTS/Permissions-Policy headers.
- admin.js Settings: env-managed password note, "Sign out other devices", Sign-in security list. DEPLOY.md documents all of it.
- Tested on production-style instances: weak/invalid env values refused; per-IP block (8 then 429, other IP unaffected); account lock across 11 IPs; honeypot block; wrong Origin 403; logout and logout-all invalidate sessions; forged cookie 401; env password rotation invalidates old password and sessions; headers present; local mode unchanged. UI checked in browser.

## 2026-12-16 — Login UI polish
- Show/hide eye button on all password fields (login, change password). Sidebar now says "Signed in as <user>" instead of "local · this computer" (staging label kept for open mode). Login username box no longer pre-filled with "admin".

## 2026-12-17 — Production hardening
- Fixed stored-XSS path (innerHTML of admin content in main.js); `<`/`>` rejected server-side in product/project/testimonial text.
- Added enquiry global cap + inbox cap, visit-tracking caps/pruning, server timeouts, process error handlers, daily db copies + corruption recovery, Deployment check card + diagnostics endpoint, setup hint log, DEPLOY.md sections (TRUST_PROXY explained, other safeguards).
- Verified: hostile names render as plain text and run nothing (browser); API rejects `<`/`>`; enquiries 60 then 429 (clean run); 320-view flood counted 300; corrupt db restored from copy, and refuses to start with no copy leaving db.json untouched; diagnostics red/amber/green for TRUST_PROXY 0/1 cases; Settings card renders.

## 2026-12-14 — Projects + Contact pages
- New: `projects.html/.css`, `contact.html/.css`, shared `inner.js` (Lenis, progress bar, hero motion, count-ups, reveals, project filter, enquiry form). Both reuse `about.css` (hero/deco/stats/btn/frosted nav).
- Projects: 15 projects from PDF p.14 (no project photos in the PDF, so list is typographic), location filter chips (All / Mumbai / Goa / Elsewhere), hover dim + underline draw, CTA panel → contact.
- Contact: email/phone/Instagram/two addresses (Open in Maps links) + enquiry form. Form is static-site only: validates, then opens the user's email app via `mailto:info@greenapple.ltd` (no backend).
- Nav on index/about/projects/contact now links to `projects.html` and `contact.html`; Products still → `index.html#products` until the Products page exists.
- Inner-page nav is now a frosted bar at all widths (logo no longer collides with content).
- Verified 1440px + 375px: no console errors, no overflow, filter + form validation work.

## 2026-12-16 — Projects page redesign (photo-led)
- Replaced text list with an asymmetric 12-col photo-card grid (floating caption card, hover zoom + lime arrow, clip-wipe reveal + image parallax). Filter retained; filtered view flattens to 3 equal columns. Phone: 2-col grid with full-width every third card.
- Images are ILLUSTRATIVE existing product/site photos (not the actual projects — PDF has none). To swap, change `img/<name>.webp` in each `.pj-card` in projects.html.
- Verified 1440px + 375px: no console errors, no overflow.

## 2026-12-16 — Contact form → enquiry backend
- `contact.html` form now POSTs JSON to `/api/enquiries` (server.js): maps interest→`product`, adds honeypot `website`, validates name/email/message client-side; server errors (e.g. 429 rate limit) shown inline.
- On static hosting (404/405 or network failure) it falls back to opening the email app (`mailto:`).
- Tested against `node server.js`: invalid submit blocked, valid submit returned 201 and appeared in admin enquiries; test record deleted afterwards. Note: admin writes need header `x-ga: 1`.

## Products page (2026-12-16)
- Added `products.html`, `products.css`, `products.js`, `products-data.js` (generated data), `img/products/**` (webp, ~13MB, lazy-loaded).
- Sections: overview of all 18 categories; full ranges for Vita (121 designs, Edition 01/02 filter, search, spec-card lightbox), Vito (22 GAL designs, drag rail), UV Boards (4 + installation SOP), Flexi Clay (34 designs, Texture Vol. 01/02).
- Specs taken from supplied catalogue PDFs. Nav "Products" now links to `products.html` on all pages.
- Categories with no supplied photos (empty zip folders): Vero, Stone Boards, Colorant, Aero, Armor, Tessora, Nex Clad, Thin Clad, Nardo, Eco Stone; they use existing `img/*.webp` and link to Contact.
- Flexi Clay Bricks / Travertine / Slate & Granite collections not shown (PDFs only, no images extracted).
- Verified at 1440px and 375px; no console errors, no horizontal overflow.

## Products page rework (2026-12-16)
- User rejected first Products page. Root causes fixed: `.ov` class clashed with styles.css hero overlay (overview collapsed/hidden); `.lead` clashed with about.css grid (lead text squeezed). Renamed to `.pov` / `.ps-lead`.
- Vita/Clay grids: uniform square swatches (source tiles mix 2:1 landscape and 1:2 portrait; full tile still in lightbox).
- Tag walls replaced by `.facts` rows; sub-nav given solid blurred bar; overview cards image-first (4:5) with range badge.

- Products: added fixed floating "Request the catalogue" button (.fab, links to contact.html; hidden while lightbox is open; full-width on mobile).

- Products: range intros upgraded: 3-image mosaic beside title/lead, spec panel card, numbered feature cards (Vita), scrolling applications marquee (Vita/Vito).

## Projects masonry (2026-12-16)
- projects.css: grid replaced with CSS-columns masonry (3 cols, 2 on <=900px) with cycling aspect ratios; filter still works. Fixed Krishna Raj data-loc (other -> mumbai).

- Products overview compacted: 4 cols (3 tablet, 2 mobile), square cards; section height ~3900px -> ~2030px at 1440.

## Motion layer (2026-12-16)
- motion.js (Products + Projects): 3D hover tilt, magnetic buttons, per-letter title reveals, mosaic/panel parallax, clip reveals on overview cards, scroll-velocity outline marquee band (.band). Disabled under prefers-reduced-motion; tilt/magnetic only on fine pointers.

- Home/About contact section: two-column layout (details left, enquiry form right) via enquiry.css; removed empty right side. Mobile (<=900px) unchanged, stacked.

## 2026-12-17 — Merged teammate's pages, tracking for all pages
- Pulled 5 commits (Products/Projects/Contact pages + motion layer); resolved notes-file conflicts; verified every page, asset and the contact-form JSON against the backend.
- server.js: any top-level `*.html` page is served via `servePage` (theme + visitor tracking). Visitors tracker now lists the new pages.
## Products restructure: hub + 18 category pages (2026-12-19)
- products.html is now the hub: 4 signature-range panels + grid of all 18 categories, each linking to its own page.
- New pages: vita, vito, uv-boards, flexi-clay (full galleries/lightbox via products.js + products-data.js); 14 generic pages (vero, stone-boards, colorant-boards, aero, armor, tessora, nex-clad, thin-clad, nardo-quartz, eco-stone, flexi-stone, corton-steel, clay-bond, iron-bond) with hero, specs, about, next-category nav.
- Range-page hero (.rh): inset rounded photo, breadcrumb, huge title, parallax. Vito/UV use .gal tall grids; Vita/Clay keep square swatches.
- Generated from scratchpad scripts; pages are static HTML. inner.js hero block guarded for pages without .ab-hero.
- Generic pages specs come from catalogue one-liners; add real galleries when photos supplied.

## Catalogue actions (2026-12-19)
- Removed "Signature ranges" panels from products.html.
- Three actions on all 19 product pages: Download catalogue (files/Greenapple-Catalogue.pdf = company profile PDF, 18MB, placeholder until real catalogue supplied), Request physical catalogue (contact.html?req=physical), Get a video (contact.html?req=video). Contact form prefills interest/message/heading from ?req=.
- Floating button is now a "Get the catalogue" popup menu with the 3 actions; CTA panel at page bottom shows the 3 buttons. .pj-cta styles copied into products.css.

## 2026-12-20 — Pull + products hub chips/grid
- Pulled c4ad7ed (Products hub + 18 category pages); all pages 200 locally.
- Built category chips + compact 6-column grid on products.html (`hub.js`, CSS appended to `products.css`). All 18 fit in 3 rows at 1855px wide (~650px tall).
- Verified in browser: filter counts 6/5/3/2/2/18, no console errors, mobile 3 columns with no horizontal overflow.
- Open: catalogue PDF missing; not pushed.
- 2026-12-20 chip counts vertically centred (inline-flex, no sup offset); local commit only.
- 2026-12-20 swatch viewer: tile squeezes into a tiny drop in place, bloom from that point; close reverses. Local commit only.
- 2026-12-20 swatch animation: real tile now hides and squeezes (no visible duplicate); tested 4 galleries x 3 widths. Local commit only.
- 2026-12-20 swatch viewer smoothness + CLS: preload/decode, solid disc bloom, Lenis-based scroll lock. CLS 0.098 -> 0, worst frame 1016ms -> 17ms. Local commit only.
- 2026-12-20 viewer redesign: portrait frame (landscape photos rotated), image left + details right, left-to-right entrance, spec-card button, request-sample link. Tested 4 galleries on desktop + phone. Local commit only.
- 2026-12-20 phone home navbar: full menu at top of hero, folds on scroll, restores at top. Checked 375 and 320px, scroll fold/restore, about/products pages unchanged. Local commit.
- 2026-12-20 navbar glass rework: scroll-driven --p transition, richer glass at top, gliding active indicator (navfx.js on all pages), phone two-row→fold. Verified desktop+phone scroll sequence and inner pages. Local commit.
- 2026-12-20 home products: added themed View more button (links to products.html) + shown-count note. Checked desktop, narrow width, click destination. Local commit.
- 2026-12-20 View more row: phone redesign (centred compact pill, progress bar, no double divider). Checked 375, 320, desktop. Local commit.
- 2026-12-20 phone nav morph: pill compresses with scroll from full-width glass row to small static deep-green pill (scroll-driven, no layout jump); 320px fit fix. Verified 375/320 sequences, About page. Local commit.
- 2026-12-20 phone/tablet empty space: content-sized hero (tagline fills gap above About card), nav range start:0, tighter section padding ≤480px. Checked 375/320/768 (hero gap 96px), products→foundation gap 130→76px. Local commit.
- 2026-12-20 viewer: removed blue default focus ring (pointer opens/closes), themed keyboard ring, faster/smoother drop open+close (~30-35% quicker). Verified with real clicks at 530px. Local commit.
- 2026-12-20 phone nav: more space between logo and menu row (10→18px). Verified 375px. Local commit.
- 2026-12-20 viewer: open animation tuned to ≈1.1s (visible dot then bloom), hover preload of big image. Local commit.
- 2026-12-20 admin: live preview in testimonial editor (home + about, desktop/phone, full size) and 'Preview changes' on the Pages editor (real page, unsaved text outlined). Tested 1280 + 375. Local commit.
- 2026-12-23 founder photo: closer crop, brighter, AI-upscaled to 1040x1300. Checked on About page. Local commit.
