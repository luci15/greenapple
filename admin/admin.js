'use strict';
(() => {
  /* ---------------------------------------------------------- helpers */
  // DOM builder: text is always added as text nodes, never innerHTML, so content can't inject markup.
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'for') el.htmlFor = v;
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return el;
  };
  const $ = (s, r = document) => r.querySelector(s);
  const ICON = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10', file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', box: 'M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8',
    pin: 'M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z', quote: 'M5 17c0-4 1-7 4-9M13 17c0-4 1-7 4-9M4 17h5v-4H4zM12 17h5v-4h-5z',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M8.5 9.5h.01', cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 .8-1.5-1L15 4h-4l-.5 2.8-1.5 1L7 7 5 11l2 1v1l-2 1 2 4 2-.8 1.5 1L11 20h4l.5-2.8 1.5-1 2 .8 2-4-2-1z',
    up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', x: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', palette: 'M12 3a9 9 0 100 18c1.3 0 2-.8 2-1.7 0-1.4-1.2-1.6-1.2-2.8 0-.9.7-1.5 1.6-1.5H17a4 4 0 004-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
    users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-3.6 3.2-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.3a3.5 3.5 0 010 6.4M18 14.8c1.9.6 3.2 2.3 3.5 5.2', out: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', eyeoff: 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.5 7.6A16.6 16.6 0 002 12s3.6 6 10 6c1.5 0 2.8-.3 4-.8M9.9 9.9a3 3 0 004.2 4.2',
    search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', dl: 'M12 4v11M7 11l5 5 5-5M5 20h14', back: 'M15 6l-6 6 6 6'
  };
  const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICON[n]); s.append(p); return s; };
  const iconBtn = (n, label, onclick, cls = '', disabled = false) => h('button', { class: 'ic ' + cls, type: 'button', title: label, 'aria-label': label, onclick, disabled }, icon(n));
  const TZ = { timeZone: 'Asia/Kolkata' };
  const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { ...TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const fmtDay = (d) => new Date(d).toLocaleDateString('en-IN', { ...TZ, day: 'numeric', month: 'short', year: 'numeric' });
  const fmtTime = (d) => new Date(d).toLocaleTimeString('en-IN', { ...TZ, hour: 'numeric', minute: '2-digit' });
  const ago = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago'; return fmtDay(d);
  };
  const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const shortDay = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });

  function toast(msg, err) {
    const t = h('div', { class: 'toast' + (err ? ' err' : ''), role: err ? 'alert' : 'status' }, msg);
    $('#toasts').append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, err ? 4500 : 2600);
  }
  async function api(p, { method = 'GET', body, raw, headers = {} } = {}) {
    const o = { method, credentials: 'same-origin', headers: { 'x-ga': '1', ...headers } };
    if (body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(body); }
    if (raw !== undefined) o.body = raw;
    const r = await fetch('/api/admin' + p, o);
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && p !== '/login' && p !== '/me') { state.user = null; render(); throw new Error('Session expired — please sign in again'); }
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }
  const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); } };
  const bars = (rows, { val, label, small, showN = true, every = 1 }) => {
    const max = Math.max(1, ...rows.map(val));
    return h('div', { class: 'chart' + (small ? ' sm' : '') }, rows.map((r, i) => h('div', { class: i === rows.length - 1 ? 't' : '', title: `${label(r)} · ${val(r)}` },
      showN ? h('b', {}, val(r) || '') : null, h('i', { style: `height:${Math.max(2, (val(r) / max) * 100)}%` }), h('span', {}, i % every === 0 || i === rows.length - 1 ? label(r) : ''))));
  };

  /* ---------------------------------------------------- drawer / modal */
  const closers = [];
  function layer(kind, title, body, footer, cls) {
    if (kind === 'drawer') closeAll();
    const scrim = h('div', { class: 'scrim', onclick: () => close() });
    const head = h('header', {}, h('h2', {}, title), iconBtn('x', 'Close', () => close()));
    const box = kind === 'drawer'
      ? h('aside', { class: 'drawer' + (cls ? ' ' + cls : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, head, h('div', { class: 'body' }, body), footer && h('footer', {}, footer))
      : h('div', { class: 'modal' + (cls ? ' ' + cls : ''), onclick: (e) => { if (e.target.classList.contains('modal')) close(); } }, h('div', { role: 'dialog', 'aria-modal': 'true' }, head, h('div', { class: 'body' }, body)));
    if (kind === 'modal') scrim.style.zIndex = 95;
    document.body.append(scrim, box);
    const panel = kind === 'drawer' ? box : box.firstChild;
    requestAnimationFrame(() => { scrim.classList.add('in'); box.classList.add('in'); });
    const esc = (e) => { if (e.key === 'Escape' && closers[closers.length - 1] === close) close(); };
    document.addEventListener('keydown', esc);
    const prev = document.activeElement;
    function close() {
      const i = closers.indexOf(close); if (i < 0) return;
      closers.splice(i, 1); document.removeEventListener('keydown', esc); scrim.remove(); box.remove();
      prev && prev.isConnected && prev.focus && prev.focus();
    }
    closers.push(close);
    const first = panel.querySelector('input:not([type=hidden]):not([type=file]),textarea,button.btn');
    first && setTimeout(() => first.focus(), 60);
  }
  const closeLayer = () => { const c = closers[closers.length - 1]; c && c(); };
  const closeAll = () => { while (closers.length) closers[closers.length - 1](); };
  const drawer = (t, b, f, c) => layer('drawer', t, b, f, c);
  const modal = (t, b, c) => layer('modal', t, b, null, c);
  const confirmDel = (what) => confirm(`Delete ${what}? This can't be undone.`);

  /* ------------------------------------------------------ form pieces */
  const field = (label, input, hint) => h('div', { class: 'field' }, h('label', {}, label), input, hint && h('span', { class: 'hint' }, hint));
  const text = (v, o = {}) => h('input', { class: 'in', type: o.type || 'text', value: v ?? '', maxLength: o.max, required: o.req, placeholder: o.ph, autocomplete: o.ac || 'off' });
  // Password input with a show/hide eye button on the right.
  const pwBox = (input) => {
    const btn = h('button', { class: 'eye', type: 'button', 'aria-label': 'Show password', title: 'Show password', 'aria-pressed': 'false' }, icon('eye'));
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.replaceChildren(icon(show ? 'eyeoff' : 'eye'));
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); btn.title = btn.getAttribute('aria-label'); btn.setAttribute('aria-pressed', String(show));
      input.focus();
    });
    return h('div', { class: 'pw' }, input, btn);
  };
  const area = (v, o = {}) => h('textarea', { class: 'in', value: v ?? '', maxLength: o.max, rows: o.rows || 4, placeholder: o.ph });
  const sw = (label, checked) => { const i = h('input', { type: 'checkbox', checked: !!checked }); return Object.assign(h('label', { class: 'sw' }, i, h('i'), h('span', {}, label)), { input: i }); };
  const searchBox = (ph, onInput) => {
    const i = h('input', { class: 'in', type: 'search', placeholder: ph, 'aria-label': ph, oninput: (e) => onInput(e.target.value.toLowerCase()) });
    return h('div', { class: 'search' }, icon('search'), i);
  };
  function picker(value, onpick, round) {
    let cur = value || '';
    const img = h('img', { class: 'thumb' + (round ? ' round' : ''), alt: '', src: cur ? '/' + cur : '' });
    const label = h('small', {}, cur || 'No image selected');
    return h('div', { class: 'picker' }, img, h('div', { class: 'pk' },
      h('button', { class: 'btn sm', type: 'button', onclick: () => mediaModal((p) => { cur = p; img.src = '/' + p; label.textContent = p; onpick(p); }) }, 'Choose image'), label));
  }

  /* --------------------------------------------------------- media UI */
  function uploader(after) {
    const fileIn = h('input', { type: 'file', accept: 'image/webp,image/png,image/jpeg', multiple: true, style: 'display:none', onchange: guard(async () => {
      for (const f of fileIn.files) {
        if (f.size > 8 * 1024 * 1024) { toast(`${f.name} is over 8 MB`, true); continue; }
        await api('/media', { method: 'POST', raw: f, headers: { 'content-type': 'application/octet-stream', 'x-filename': encodeURIComponent(f.name) } });
      }
      toast('Uploaded'); fileIn.value = ''; after();
    }) });
    return { input: fileIn, open: () => fileIn.click() };
  }
  function mediaModal(onpick) {
    const gridEl = h('div', { class: 'media' });
    const up = uploader(() => load());
    async function load() {
      const items = await api('/media');
      gridEl.replaceChildren(...items.map((m) => h('div', { class: 'mi' },
        h('button', { type: 'button', style: 'display:block;width:100%;text-align:left', onclick: () => { onpick(m.path); closeLayer(); } },
          h('img', { src: '/' + m.path, alt: m.name, loading: 'lazy' }), h('div', { class: 'c' }, m.name + ' · ' + kb(m.size))),
        h('span', { class: 'tag ' + (m.source === 'upload' ? 'new' : '') }, m.source === 'upload' ? 'Uploaded' : 'Site'))));
    }
    layer('modal', 'Choose an image', h('div', {}, h('div', { class: 'toolbar' }, h('button', { class: 'btn lime sm', type: 'button', onclick: up.open }, icon('plus'), 'Upload'), up.input,
      h('span', { style: 'font-size:12.5px;color:var(--mute)' }, 'WEBP, PNG or JPG · up to 8 MB')), gridEl));
    guard(load)();
  }

  /* ------------------------------------------------------------ state */
  const state = { user: null, open: false, pwManaged: false, route: location.hash.slice(1) || '/', summary: null, menu: false };
  const NAV = [
    ['/', 'Dashboard', 'home'], ['/pages', 'Pages', 'file'], ['/products', 'Products', 'box'], ['/projects', 'Projects', 'pin'], ['/testimonials', 'Testimonials', 'quote'],
    ['/media', 'Media', 'image'], ['/enquiries', 'Enquiries', 'mail'], ['/visitors', 'Visitors', 'chart'], ['/theme', 'Theme & UI', 'palette'], ['/settings', 'Settings', 'cog']
  ];
  const navOn = (r) => (r === '/' ? state.route === '/' : state.route === r || state.route.startsWith(r + '/'));
  const pageHead = (kick, title, sub, acts, back) => h('div', { class: 'head' }, h('div', {}, back, h('div', { class: 'kick' }, kick), h('h1', {}, title), sub && h('p', {}, sub)), acts && h('div', { class: 'acts' }, acts));
  const statCard = (cls, label, n, sub, ic, href) => h(href ? 'a' : 'div', { class: 'stat ' + cls, href }, h('span', { class: 'l' }, label), h('span', { class: 'chip' }, icon(ic)), h('span', { class: 'n' }, n), h('span', { class: 's' }, sub));

  /* ------------------------------------------------------------ login */
  function loginView() {
    const err = h('div', { class: 'err', role: 'alert' });
    const u = text('', { ac: 'username', req: true, ph: 'Username' }); const p = text('', { type: 'password', ac: 'current-password', req: true });
    const trap = h('input', { class: 'in', name: 'website', tabIndex: -1, autocomplete: 'off', 'aria-hidden': 'true' });
    const btn = h('button', { class: 'btn pri', type: 'submit' }, 'Sign in');
    const form = h('form', { onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ''; btn.disabled = true;
      try { const r = await api('/login', { method: 'POST', body: { username: u.value, password: p.value, website: trap.value } }); state.user = r.user; render(); }
      catch (x) { err.textContent = x.message; btn.disabled = false; p.select(); }
    } }, h('div', { class: 'kick' }, 'Greenapple · Admin'), h('h1', {}, 'Welcome back.'),
      field('Username', u), field('Password', pwBox(p)), h('div', { class: 'hp' }, trap), err, btn);
    return h('div', { class: 'login' },
      h('div', { class: 'art' }, h('img', { class: 'bg', src: '/img/nexclad.webp', alt: '' }), h('div', { class: 'tint' }),
        h('img', { class: 'lg', src: '/img/logo-light.png', alt: 'Greenapple Limited' }),
        h('div', {}, h('h2', {}, 'Manage your ', h('span', {}, 'surfaces.')), h('p', {}, 'Pages, products, projects, client stories and enquiries — everything on the Greenapple website, in one place.'))),
      h('div', { class: 'formside' }, form));
  }

  /* ------------------------------------------------------------ shell */
  function shell(main) {
    const badge = state.summary && state.summary.enquiries.new;
    const side = h('aside', { class: 'side' + (state.menu ? ' open' : '') },
      h('div', { class: 'side__brand' }, h('img', { src: '/img/logo-light.png', alt: 'Greenapple Limited' }), h('span', { class: 'side__badge' }, 'ADMIN')),
      h('nav', { class: 'nav', 'aria-label': 'Admin' }, NAV.map(([r, l, i]) => h('a', { href: '#' + r, class: navOn(r) ? 'on' : '', onclick: () => { state.menu = false; side.classList.remove('open'); } },
        icon(i), l, r === '/enquiries' && badge ? h('span', { class: 'bd' }, badge) : null))),
      h('div', { class: 'side__foot' },
        h('a', { class: 'side__site', href: '/', target: '_blank', rel: 'noopener' }, icon('ext'), 'View website'),
        h('div', { class: 'side__user' }, h('span', { class: 'side__avatar' }, (state.user || 'a')[0].toUpperCase()), h('span', { class: 'side__who' }, h('b', {}, 'Greenapple Admin'), h('small', {}, state.open ? 'staging · no login' : 'Signed in as ' + (state.user || ''))),
          state.open ? null : h('button', { class: 'side__out', type: 'button', title: 'Sign out', 'aria-label': 'Sign out', onclick: guard(async () => { await api('/logout', { method: 'POST' }); state.user = null; render(); }) }, icon('out')))));
    const top = h('div', { class: 'topbar' }, h('img', { src: '/img/logo-light.png', alt: 'Greenapple' }), h('button', { type: 'button', 'aria-expanded': String(state.menu), onclick: () => { state.menu = !state.menu; side.classList.toggle('open', state.menu); } }, 'Menu'));
    return h('div', { class: 'app' }, top, side, h('main', { class: 'main', id: 'main' }, main));
  }

  /* -------------------------------------------------------- dashboard */
  const editTarget = (a) => (/product/i.test(a) ? '#/products' : /project/i.test(a) ? '#/projects' : /testimonial/i.test(a) ? '#/testimonials' : /statistic|contact/i.test(a) ? '#/settings' : /theme/i.test(a) ? '#/theme' : /Home page/i.test(a) ? '#/pages/home' : /About page/i.test(a) ? '#/pages/about' : /Undo/i.test(a) ? '#/' : '#/pages');
  async function dashboard() {
    const s = state.summary = await api('/summary');
    const hr = new Date().toLocaleString('en-IN', { ...TZ, hour: 'numeric', hour12: false }) * 1;
    const undo = (e) => guard(async () => { if (!confirm(`Restore the site to how it was before “${e.a}”? Later edits to the same content will be undone too.`)) return; await api('/restore/' + e.snap, { method: 'POST' }); toast('Restored'); render(true); });
    return h('div', {}, pageHead('Greenapple · Admin', [(hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + ', team.'],
      'Edit pages, products, projects and client stories. Changes go live on the website straight away and every save keeps a backup.',
      [h('a', { class: 'btn', href: '/', target: '_blank', rel: 'noopener' }, icon('ext'), 'Open site'), h('a', { class: 'btn pri', href: '#/pages/home' }, icon('edit'), 'Edit home page')]),
      h('div', { class: 'grid g3' },
        statCard('', 'Pages', s.pages, 'Home and About', 'file', '#/pages'),
        statCard('', 'Products', s.products.live, `${s.products.featured} featured on home · ${s.products.total} in total`, 'box', '#/products'),
        statCard('', 'Projects', s.projects.live, 'In the portfolio list', 'pin', '#/projects'),
        statCard('', 'Testimonials', s.testimonials.live, 'Client stories live', 'quote', '#/testimonials'),
        statCard('', 'Media', s.media, 'Images in the library', 'image', '#/media'),
        statCard('dark', 'Edits today', s.editsToday, 'Every save keeps a backup', 'clock')),
      h('div', { class: 'card mt' }, h('h2', {}, h('span', { class: 'chip' }, icon('clock')), 'Recent edits'),
        s.recentEdits.length ? h('div', {}, s.recentEdits.map((e) => h('div', { class: 'erow' }, h('div', { class: 't' }, h('b', {}, e.a), h('span', {}, `${fmtDay(e.t)} · ${fmtTime(e.t)} · ${e.u}`)),
          h('div', { class: 'acts' }, h('a', { class: 'btn sm', href: editTarget(e.a) }, 'Open'), h('button', { class: 'btn sm', type: 'button', onclick: undo(e) }, 'Undo to here'))))) :
          h('div', { class: 'empty' }, h('em', {}, 'No edits yet'), 'Changes you save will be listed here, each with an Undo.')),
      h('div', { class: 'grid g2e mt' },
        h('div', { class: 'card' }, h('h3', {}, 'Visitors · last 7 days', h('a', { class: 'btn sm', href: '#/visitors' }, 'Open tracker')),
          h('div', { style: 'display:flex;gap:28px;margin-bottom:6px;flex-wrap:wrap' }, h('div', {}, h('div', { class: 'serif', style: 'font-size:44px;line-height:1' }, s.visitors.week), h('small', { style: 'color:var(--mute)' }, 'visitors')),
            h('div', {}, h('div', { class: 'serif', style: 'font-size:44px;line-height:1' }, s.visitors.views), h('small', { style: 'color:var(--mute)' }, 'page views')),
            h('div', {}, h('div', { class: 'serif', style: 'font-size:44px;line-height:1' }, s.visitors.live), h('small', { style: 'color:var(--mute)' }, 'on the site now')))),
        h('div', { class: 'card' }, h('h3', {}, 'Latest enquiries', h('a', { class: 'btn sm', href: '#/enquiries' }, 'View all')),
          s.recent.length ? h('div', {}, s.recent.map((e) => h('a', { class: 'erow', href: '#/enquiries' }, h('div', { class: 't' }, h('b', {}, e.name + (e.company ? ' · ' + e.company : '')), h('span', {}, e.message.slice(0, 80))), h('span', { class: 'tag ' + (e.status === 'new' ? 'new' : '') }, ago(e.createdAt))))) :
            h('div', { class: 'empty' }, h('em', {}, 'Nothing yet'), 'Messages from the website contact form appear here.'))));
  }

  /* ------------------------------------------------------------ pages */
  async function pagesList() {
    const pages = await api('/pages');
    return h('div', {}, pageHead('Content', ['Pages'], 'Pick a page to edit its text and how it appears in search results.'),
      h('div', { class: 'tablewrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Page', 'URL', 'Editable text', 'Updated', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, pages.map((p) => h('tr', {}, h('td', {}, h('span', { class: 'nm' }, p.title)), h('td', { style: 'color:var(--forest)' }, p.url), h('td', {}, p.fields + ' blocks'),
          h('td', { style: 'color:var(--mute)' }, p.updated ? fmtDay(p.updated) + ', ' + fmtTime(p.updated) : 'Original'),
          h('td', { class: 'r' }, h('div', { style: 'display:inline-flex;gap:8px' }, h('a', { class: 'btn sm', href: p.url, target: '_blank', rel: 'noopener' }, 'View'), h('a', { class: 'btn sm pri', href: '#/pages/' + p.id }, 'Edit')))))))),
      h('p', { style: 'margin-top:16px;color:var(--mute)' }, 'Images, products, projects and client quotes have their own sections in the sidebar.'));
  }

  /* Full-page preview of the real website page with the unsaved text applied. Nothing is saved here. */
  function pagePreview(pg, inputs, savebtn) {
    let dev = 'desktop', first = true; const W = { desktop: 1280, tablet: 820, phone: 390 };
    const frame = h('iframe', { class: 'pvframe', title: pg.title + ' page preview', src: pg.url + (pg.url.includes('?') ? '&' : '?') + 'adminpreview=1' });
    const stage = h('div', { class: 'pvpage' }, frame), msg = h('span', { class: 'pvmsg' }, 'Loading the page…');
    const fit = () => { const w = W[dev], sc = Math.min(1, stage.clientWidth / w); frame.style.cssText = 'width:' + w + 'px;height:' + (stage.clientHeight / sc) + 'px;transform:scale(' + sc + ');transform-origin:0 0'; stage.classList.toggle('narrow', dev !== 'desktop'); };
    const apply = () => {
      const d = frame.contentDocument; if (!d || !d.body) return; let n = 0, firstEl = null;
      pg.fields.forEach((f) => { const v = inputs[f.key].value; d.querySelectorAll('[data-copy="' + f.key + '"]').forEach((el) => {
        if (v && el.textContent !== v) el.textContent = v;
        if (v !== f.value) { n++; el.style.outline = '2px dashed #A8CF45'; el.style.outlineOffset = '6px'; firstEl = firstEl || el; } }); });
      msg.textContent = n ? n + ' changed text block' + (n > 1 ? 's' : '') + ' outlined in green. Nothing is saved yet.' : 'No text changes yet. This is the page as it is live now.';
      if (first && firstEl) { first = false; firstEl.scrollIntoView({ block: 'center' }); }
    };
    frame.addEventListener('load', () => {
      const d = frame.contentDocument; if (!d) return;
      d.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a')) e.preventDefault(); }, true);
      fit(); apply(); setTimeout(apply, 1200); setTimeout(apply, 2800);
    });
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    const seg = h('div', { class: 'pvseg' }, [['desktop', 'Desktop'], ['tablet', 'Tablet'], ['phone', 'Phone']].map(([k, l]) => h('button', { type: 'button', class: k === dev ? 'on' : '', onclick: (e) => { dev = k; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget)); fit(); } }, l)));
    const save = h('button', { class: 'btn lime', type: 'button', disabled: savebtn.disabled, onclick: () => { closeLayer(); savebtn.click(); } }, 'Save & publish');
    modal('Preview — ' + pg.title + ' page', h('div', {}, h('div', { class: 'pvtool' }, seg, msg, h('button', { class: 'btn', type: 'button', onclick: closeLayer }, 'Keep editing'), save), stage), 'pvbig pvpagebig');
    requestAnimationFrame(fit);
  }
  async function pageEditor(id) {
    const pg = await api('/pages/' + id);
    const dirty = { v: false };
    const savebtn = h('button', { class: 'btn lime', type: 'button', disabled: true }, 'Save changes');
    const previewBtn = h('button', { class: 'btn', type: 'button', onclick: () => pagePreview(pg, inputs, savebtn) }, icon('eye'), 'Preview changes');
    const mark = () => { dirty.v = true; savebtn.disabled = false; };
    const inputs = {};
    const fieldsEls = pg.fields.map((f) => {
      const ta = h('textarea', { class: 'in', value: f.value, rows: Math.max(2, f.rows || 2), maxLength: f.max });
      const cnt = h('span', { class: 'cnt' }, `${f.value.length}/${f.max}`);
      const reset = h('button', { class: 'lnk', type: 'button', style: f.value === f.default ? 'display:none' : '', onclick: () => { ta.value = f.default; cnt.textContent = `${ta.value.length}/${f.max}`; reset.style.display = 'none'; mark(); } }, 'Reset to original');
      ta.addEventListener('input', () => { cnt.textContent = `${ta.value.length}/${f.max}`; cnt.classList.toggle('over', ta.value.length > f.max); reset.style.display = ta.value === f.default ? 'none' : ''; mark(); });
      inputs[f.key] = ta;
      return h('div', { class: 'field' }, h('label', {}, h('span', { class: 'fld-top' }, f.label, f.shared.length ? h('span', { class: 'shared' }, 'Also on ' + f.shared.join(', ')) : null, reset), cnt), ta);
    });
    const title = text(pg.seo.title, { max: 120 }), desc = area(pg.seo.description, { max: 300, rows: 3 });
    const sTitle = h('div', { class: 'tt' }), sDesc = h('div', { class: 'dd' });
    const paintSerp = () => { sTitle.textContent = title.value || '(no title)'; sDesc.textContent = desc.value; };
    paintSerp(); title.addEventListener('input', () => { paintSerp(); mark(); }); desc.addEventListener('input', () => { paintSerp(); mark(); });
    savebtn.onclick = guard(async () => {
      await api('/pages/' + id, { method: 'PUT', body: { copy: Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, el.value])), seo: { title: title.value, description: desc.value } } });
      toast('Saved — live on the site'); dirty.v = false; render(true);
    });
    addEventListener('beforeunload', (e) => { if (dirty.v) { e.preventDefault(); e.returnValue = ''; } }, { once: true });
    return h('div', {}, pageHead('Editing page', [pg.title + ' page'], 'Change the text shown on the page, then save. Use “Reset to original” to bring back the first version.',
      [h('button', { class: 'btn', type: 'button', onclick: () => pagePreview(pg, inputs, savebtn) }, icon('eye'), 'Preview changes'), h('a', { class: 'btn', href: pg.url, target: '_blank', rel: 'noopener' }, icon('ext'), 'View page')], h('a', { class: 'back', href: '#/pages' }, icon('back'), 'All pages')),
      h('div', { class: 'grid g2' },
        h('div', { class: 'card' }, h('h2', {}, 'Page text'), h('p', { class: 'sub' }, 'Headlines and images stay as designed; these are the text blocks you can change.'), fieldsEls),
        h('div', {}, h('div', { class: 'card' }, h('h2', {}, 'Search appearance'), h('p', { class: 'sub' }, 'How this page looks on Google.'),
          h('div', { class: 'serp' }, h('div', { class: 'u' }, 'greenapple.ltd › ' + (pg.url === '/' ? 'home' : pg.url.slice(1))), sTitle, sDesc),
          field('Page title', title), field('Description', desc, 'Around 150 characters works best.')))),
      h('div', { class: 'savebar' }, h('small', {}, 'Every save keeps a backup you can undo from the dashboard.'), h('div', { style: 'display:flex;gap:10px;align-items:center' }, previewBtn, savebtn)));
  }

  /* ------------------------------------------------------ collections */

  /* ------------------------------------------------------ live previews */
  const hx = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SLOT = { 't-jayendra': 1, 't-sunil': 2, 't-saurabh': 3, 't-vivek': 4 };
  const PV_HEAD = '<meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Jost:wght@200;300;400;500&display=swap" rel="stylesheet"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/about.css"><style>html,body{margin:0;overflow:hidden!important;background:#F3F1EA}body{padding:16px}.voices{margin:0!important}.who button{cursor:default}.ph0{opacity:.45}</style>';
  const ph = (v, d) => v ? hx(v) : '<span class="ph0">' + d + '</span>';
  const imgOf = (t) => t.photo ? '<img src="/' + hx(String(t.photo).replace(/^\//, '')) + '" alt="">' : '';
  /* the same markup the website uses, so the real stylesheets draw it */
  function homeVoices(t, others) {
    const all = others.slice(); all.splice(Math.min(t._at, all.length), 0, t);
    const tabs = all.slice(0, 4).map((x) => '<button type="button"' + (x === t ? ' class="on"' : '') + '><b>' + ph(x.name, 'Client name') + '</b><span>' + hx(x.firm) + '</span></button>').join('');
    return '<section class="voices on-dark"><div class="wrap"><span class="eyebrow">Client experiences</span><div class="q" style="min-height:0"><blockquote>“' + (t.quote ? hx(t.quote) : '<span class="ph0">Your quote appears here…</span>') + '”</blockquote></div><div class="who">' + tabs + '</div></div></section>';
  }
  function aboutCard(t) {
    const n = SLOT[t.id], f = '<footer><b>' + ph(t.name, 'Client name') + '</b><span>' + hx(t.role) + '</span><span>' + hx(t.firm) + '</span></footer>', q = '<q>' + ph(t.quote, 'Your quote appears here…') + '</q>', im = imgOf(t);
    const card = { 1: '<article class="vc vc1"><div class="av">' + im + '</div>' + q + f + '</article>',
      2: '<article class="vc vc2"><div class="tx"><i class="qm">&ldquo;</i>' + q + f + '</div><div class="ph">' + im + '</div></article>',
      3: '<article class="vc vc3"><div class="av">' + im + '</div><div class="tx">' + q + f + '</div><i class="qm big">&rdquo;</i></article>',
      4: '<article class="vc vc4"><div class="bub">' + q + '</div><div class="who2"><div class="av">' + im + '</div>' + f + '</div></article>' }[n];
    const cols = { 1: 'grid-template-columns:minmax(0,5fr) 7fr', 2: '', 3: '', 4: '' };
    return '<section class="vx"><div class="vx-panel" style="grid-template-columns:1fr;padding:clamp(16px,3vw,48px)"><div style="grid-column:1;max-width:' + (n === 3 || n === 1 ? '760px' : '620px') + ';width:100%;margin:' + (n === 1 ? '36px auto 0' : '0 auto') + '">' + card.replace(/class="vc (vc\d)"/, 'class="vc $1" style="grid-column:1;margin:0"') + '</div></div></section>';
  }
  /* A site preview inside an iframe. `views` = [{ key, label, html(state), note(state) }]. Updates as you type, never saves. */
  function sitePreview(state, views, o = {}) {
    let view = views[0].key, dev = innerWidth < 700 ? 'phone' : 'desktop';
    const W = { desktop: o.wide || 1200, phone: 390 };
    const frame = h('iframe', { class: 'pvframe', title: 'Preview', tabindex: '-1', srcdoc: '<!doctype html><html><head>' + PV_HEAD + '</head><body></body></html>' });
    const stage = h('div', { class: 'pvstage' }, frame), note = h('p', { class: 'pvnote' });
    const seg = (items, cur, set) => h('div', { class: 'pvseg' }, items.map(([k, l]) => h('button', { type: 'button', class: k === cur() ? 'on' : '', onclick: (e) => { set(k); [...e.currentTarget.parentNode.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget)); update(); } }, l)));
    const bar = h('div', { class: 'pvbar' }, views.length > 1 ? seg(views.map((v) => [v.key, v.label]), () => view, (k) => { view = k; }) : h('b', {}, views[0].label),
      seg([['desktop', 'Desktop'], ['phone', 'Phone']], () => dev, (k) => { dev = k; }), o.expand ? h('button', { type: 'button', class: 'btn sm', onclick: o.expand }, icon('ext'), 'Full size') : null);
    const fit = () => {
      const d = frame.contentDocument; if (!d || !d.body) return;
      const w = W[dev], avail = Math.max(240, stage.clientWidth), sc = Math.min(1, avail / w), hh = Math.max(60, d.body.scrollHeight);
      frame.style.cssText = 'width:' + w + 'px;height:' + hh + 'px;transform:scale(' + sc + ');transform-origin:0 0'; stage.style.height = Math.ceil(hh * sc) + 'px';
    };
    function update() {
      const d = frame.contentDocument; if (!d || !d.body) return;
      const st = state(), v = views.find((x) => x.key === view);
      d.body.innerHTML = v.html(st); const n = v.note && v.note(st); note.textContent = n || ''; note.style.display = n ? '' : 'none';
      fit(); setTimeout(fit, 120);
    }
    frame.addEventListener('load', update);
    if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(stage);
    return { el: h('div', { class: 'pv' }, bar, stage, note), update };
  }
  function testimonialPreview(state, ctx) {
    const items = (ctx && ctx.items) || [];
    const at = (id) => { const i = items.findIndex((x) => x.id === id); return i < 0 ? items.length : i; };
    const mk = (big) => sitePreview(() => state(), [
      { key: 'home', label: 'Home page', html: (t) => homeVoices({ ...t, _at: at(t.id) }, items.filter((x) => x.published && x.id !== t.id)),
        note: (t) => (t.published ? '' : 'Hidden: this quote will not appear until “Published on the website” is on.') },
      { key: 'about', label: 'About page', html: (t) => (SLOT[t.id] ? aboutCard(t) : '<p style="font:300 15px Jost,sans-serif;color:#46504A;padding:30px 10px;text-align:center">This client is not one of the four fixed cards on the About page, so it only appears in the Home page quote slider.</p>'),
        note: (t) => (SLOT[t.id] ? 'This is how the client’s own card on the About page will look.' : '') }
    ], { wide: big ? 1280 : 1100, expand: big ? null : () => modal('Preview — not saved yet', full.el, 'pvbig') });
    const small = mk(false), full = mk(true);
    return { el: h('div', { class: 'pvwrap' }, h('div', { class: 'pvhead' }, icon('eye'), h('span', {}, 'Live preview'), h('small', {}, 'Updates as you type · nothing is saved until you press Save')), small.el),
      update: () => { small.update(); full.update(); } };
  }

  async function collection(cfg) {
    let items = await api('/' + cfg.key), filter = 'all', q = '';
    const card = h('div', { class: 'card' }), bar = h('div', { class: 'toolbar' });
    const move = guard(async (i, d) => {
      const ids = items.map((x) => x.id); const j = i + d; [ids[i], ids[j]] = [ids[j], ids[i]];
      items = await api(`/${cfg.key}/reorder`, { method: 'POST', body: { ids } }); draw();
    });
    const toggle = (it, k) => guard(async () => { Object.assign(it, await api(`/${cfg.key}/${it.id}`, { method: 'PUT', body: { ...it, [k]: !it[k] } })); draw(); });
    const filters = cfg.filters;
    const draw = () => {
      const match = (it) => (filter === 'all' || filters.find((f) => f[0] === filter)[2](it)) && (!q || cfg.search(it).toLowerCase().includes(q));
      const shown = items.filter(match);
      bar.replaceChildren(h('div', { class: 'pills' }, filters.map(([k, l, fn]) => h('button', { class: 'pill-b' + (filter === k ? ' on' : ''), type: 'button', onclick: () => { filter = k; draw(); } }, l, h('b', {}, items.filter((x) => k === 'all' || fn(x)).length)))),
        searchBox('Search ' + cfg.key, (v) => { q = v; draw(); $('input[type=search]', bar).focus(); }));
      if (q) $('input[type=search]', bar).value = q;
      card.replaceChildren(shown.length ? h('div', { class: 'list' }, cfg.header, shown.map((it) => { const i = items.indexOf(it); const canMove = filter === 'all' && !q;
        return h('div', { class: 'li ' + cfg.cls }, cfg.row(it, toggle),
          h('div', { class: 'acts' }, canMove ? [iconBtn('up', 'Move up', () => move(i, -1), '', i === 0), iconBtn('down', 'Move down', () => move(i, 1), '', i === items.length - 1)] : null,
            h('button', { class: 'btn sm pri', type: 'button', onclick: () => edit(it) }, icon('edit'), 'Edit'),
            iconBtn('trash', 'Delete', guard(async () => { if (!confirmDel(`“${it.name}”`)) return; await api(`/${cfg.key}/${it.id}`, { method: 'DELETE' }); items = items.filter((x) => x !== it); toast('Deleted'); draw(); }), 'd')));
      })) : h('div', { class: 'empty' }, h('em', {}, items.length ? 'No matches' : cfg.emptyTitle), items.length ? 'Try a different filter.' : cfg.emptyText));
    };
    function edit(it) {
      const isNew = !it; const cur = { ...cfg.blank, ...(it || {}) };
      const { nodes, read, preview } = cfg.form(cur, { items, isNew });
      const save = h('button', { class: 'btn lime', type: 'button', onclick: guard(async () => {
        const body = read();
        if (isNew) items.push(await api('/' + cfg.key, { method: 'POST', body })); else Object.assign(it, await api(`/${cfg.key}/${it.id}`, { method: 'PUT', body }));
        toast(isNew ? 'Added' : 'Saved'); closeLayer(); draw();
      }) }, isNew ? 'Add' : 'Save changes');
      const formEl = h('form', { onsubmit: (e) => { e.preventDefault(); save.click(); } }, nodes);
      drawer(isNew ? 'Add ' + cfg.one : 'Edit ' + cfg.one, preview ? h('div', { class: 'split' }, formEl, h('div', { class: 'pvcol' }, preview)) : formEl, [h('button', { class: 'btn', type: 'button', onclick: closeLayer }, 'Cancel'), save], preview ? 'wide' : '');
    }
    draw();
    return h('div', {}, pageHead(cfg.kick, cfg.title, cfg.sub, h('button', { class: 'btn pri', type: 'button', onclick: () => edit() }, icon('plus'), 'Add ' + cfg.one)), bar, card);
  }
  const onoff = (it, k, toggle, yes = 'Live', no = 'Hidden') => h('button', { class: 'tag ' + (it[k] ? 'on' : ''), type: 'button', title: 'Click to toggle', onclick: toggle(it, k) }, it[k] ? yes : no);
  const F_LIVE = [['all', 'All', () => true], ['live', 'Live', (x) => x.published], ['hidden', 'Hidden', (x) => !x.published]];

  const productsCfg = {
    key: 'products', one: 'product', kick: 'Catalogue', title: ['Products'], sub: 'Products marked Featured appear in the interactive list on the home page. Use the arrows to change their order.', cls: 'pr',
    emptyTitle: 'No products', emptyText: 'Add your first product.', blank: { name: '', category: '', description: '', image: '', featured: false, published: true },
    filters: [['all', 'All', () => true], ['feat', 'Featured', (x) => x.featured && x.published], ['live', 'Live', (x) => x.published], ['hidden', 'Hidden', (x) => !x.published]],
    search: (x) => `${x.name} ${x.category} ${x.description}`,
    header: h('div', { class: 'li pr hd' }, h('span'), h('span', {}, 'Product'), h('span', { class: 'cat' }, 'Category'), h('span', { class: 'feat' }, 'Home'), h('span', { class: 'pub' }, 'Status'), h('span')),
    row: (it, toggle) => [h('img', { class: 'thumb', src: it.image ? '/' + it.image : '', alt: '', loading: 'lazy' }), h('div', { class: 't' }, h('b', {}, it.name), h('span', {}, it.description)),
      h('span', { class: 'm cat' }, it.category), h('span', { class: 'feat' }, onoff(it, 'featured', toggle, 'Featured', '—')), h('span', { class: 'pub' }, onoff(it, 'published', toggle))],
    form(c) {
      let image = c.image; const name = text(c.name, { max: 80, req: true }), cat = text(c.category, { max: 60, req: true }), desc = area(c.description, { max: 400, rows: 4 });
      const feat = sw('Show in the home page product list', c.featured), pub = sw('Published on the website', c.published);
      return { nodes: [field('Name', name), field('Category', cat, 'Short label, e.g. HPL, WPC, Adhesive'), field('Description', desc, 'One or two lines shown beside the product image.'),
        field('Image', picker(image, (p) => { image = p; })), feat, pub], read: () => ({ name: name.value, category: cat.value, description: desc.value, image, featured: feat.input.checked, published: pub.input.checked }) };
    }
  };
  const projectsCfg = {
    key: 'projects', one: 'project', kick: 'Portfolio', title: ['Projects'], sub: 'Shown as the “On skylines you know” list on the home page.', cls: 'pj',
    emptyTitle: 'No projects', emptyText: 'Add a project to show it in the portfolio list.', blank: { name: '', location: '', published: true }, filters: F_LIVE, search: (x) => `${x.name} ${x.location}`,
    header: h('div', { class: 'li pj hd' }, h('span', {}, 'Project'), h('span', { class: 'loc' }, 'Location'), h('span', {}, 'Status'), h('span')),
    row: (it, toggle) => [h('div', { class: 't' }, h('b', {}, it.name)), h('span', { class: 'm loc' }, it.location), onoff(it, 'published', toggle)],
    form(c) {
      const name = text(c.name, { max: 80, req: true }), loc = text(c.location, { max: 80 }), pub = sw('Published on the website', c.published);
      return { nodes: [field('Project name', name), field('Location', loc), pub], read: () => ({ name: name.value, location: loc.value, published: pub.input.checked }) };
    }
  };
  const testiCfg = {
    key: 'testimonials', one: 'testimonial', kick: 'Client voices', title: ['Testimonials'], sub: 'Quotes shown in the “Client experiences” section. The About page shows its four existing cards.', cls: 'ts',
    emptyTitle: 'No testimonials', emptyText: 'Add a client quote.', blank: { name: '', role: '', firm: '', quote: '', photo: '', published: true }, filters: F_LIVE, search: (x) => `${x.name} ${x.firm} ${x.quote}`,
    header: h('div', { class: 'li ts hd' }, h('span'), h('span', {}, 'Client'), h('span', { class: 'q' }, 'Quote'), h('span', {}, 'Status'), h('span')),
    row: (it, toggle) => [h('img', { class: 'thumb round', src: it.photo ? '/' + it.photo : '', alt: '', loading: 'lazy' }), h('div', { class: 't' }, h('b', {}, it.name), h('span', {}, [it.role, it.firm].filter(Boolean).join(' · '))),
      h('span', { class: 'm q' }, it.quote), onoff(it, 'published', toggle)],
    form(c, ctx) {
      let photo = c.photo; const name = text(c.name, { max: 80, req: true }), role = text(c.role, { max: 80 }), firm = text(c.firm, { max: 120 }), quote = area(c.quote, { max: 600, rows: 5 }), pub = sw('Published on the website', c.published);
      const picked = picker(photo, (p) => { photo = p; pv.update(); }, true);
      const state = () => ({ id: c.id, name: name.value, role: role.value, firm: firm.value, quote: quote.value, photo, published: pub.input.checked });
      const pv = testimonialPreview(state, ctx);
      [name, role, firm, quote].forEach((el) => el.addEventListener('input', pv.update)); pub.input.addEventListener('change', pv.update);
      return { nodes: [field('Name', name), h('div', { class: 'row2' }, field('Role', role), field('Firm', firm)), field('Quote', quote, 'Shown in quotation marks on the site.'), field('Photo', picked), pub],
        preview: pv.el, read: () => ({ name: name.value, role: role.value, firm: firm.value, quote: quote.value, photo, published: pub.input.checked }) };
    }
  };

  /* ------------------------------------------------------------ media */
  async function mediaView() {
    const box = h('div', { class: 'card' }); let items = [], q = '';
    const up = uploader(() => load());
    const count = h('span', { class: 'count' });
    const draw = () => { count.textContent = items.length + ' images'; box.replaceChildren(h('div', { class: 'media' }, items.filter((m) => !q || m.name.toLowerCase().includes(q)).map((m) => h('div', { class: 'mi' }, h('img', { src: '/' + m.path, alt: m.name, loading: 'lazy' }), h('div', { class: 'c', title: m.path }, m.path.replace(/^(img|uploads)\//, '') + ' · ' + kb(m.size)),
      h('span', { class: 'tag ' + (m.source === 'upload' ? 'new' : '') }, m.source === 'upload' ? 'Uploaded' : 'Site'),
      m.source === 'upload' ? h('span', { class: 'x' }, iconBtn('trash', 'Delete image', guard(async () => { if (!confirmDel(m.name)) return; await api('/media/' + m.name, { method: 'DELETE' }); toast('Deleted'); load(); }), 'd')) : null)))); };
    async function load() { items = await api('/media'); draw(); }
    await load();
    return h('div', {}, pageHead('Library', ['Media'], 'Pick these images when editing products and testimonials. Site images are part of the website and can’t be deleted here.',
      h('button', { class: 'btn pri', type: 'button', onclick: up.open }, icon('plus'), 'Upload images')), up.input,
      h('div', { class: 'toolbar' }, searchBox('Search images', (v) => { q = v; draw(); $('input[type=search]', box.parentNode).focus(); }), count), box);
  }

  /* -------------------------------------------------------- enquiries */
  const STATUS = { new: 'New', read: 'Read', replied: 'Replied', archived: 'Archived' };
  function openEnquiry(e, after) {
    const note = area(e.note, { max: 1000, rows: 3, ph: 'Internal note (only visible here)' });
    const mk = (st) => h('button', { class: 'pill-b' + (e.status === st ? ' on' : ''), type: 'button', onclick: guard(async () => {
      Object.assign(e, await api('/enquiries/' + e.id, { method: 'PUT', body: { status: st } })); toast('Marked ' + STATUS[st].toLowerCase()); closeLayer(); after();
    }) }, STATUS[st]);
    if (e.status === 'new') api('/enquiries/' + e.id, { method: 'PUT', body: { status: 'read' } }).then((r) => { Object.assign(e, r); after(true); }).catch(() => {});
    drawer('Enquiry', h('div', {},
      h('dl', { class: 'dl' }, h('dt', {}, 'From'), h('dd', {}, e.name), h('dt', {}, 'Email'), h('dd', {}, e.email ? h('a', { href: 'mailto:' + e.email, style: 'border-bottom:1px solid' }, e.email) : '—'),
        h('dt', {}, 'Phone'), h('dd', {}, e.phone ? h('a', { href: 'tel:' + e.phone.replace(/[^\d+]/g, ''), style: 'border-bottom:1px solid' }, e.phone) : '—'),
        h('dt', {}, 'Company'), h('dd', {}, e.company || '—'), h('dt', {}, 'Interested in'), h('dd', {}, e.product || '—'), h('dt', {}, 'Received'), h('dd', {}, fmtDate(e.createdAt))),
      h('div', { class: 'lab', style: 'margin-bottom:8px' }, 'Message'), h('div', { class: 'msg' }, e.message),
      h('div', { class: 'lab', style: 'margin-bottom:8px' }, 'Status'), h('div', { class: 'seg' }, Object.keys(STATUS).map((s) => mk(s))),
      field('Note', note)),
    [h('button', { class: 'btn danger sp', type: 'button', onclick: guard(async () => { if (!confirmDel('this enquiry')) return; await api('/enquiries/' + e.id, { method: 'DELETE' }); toast('Deleted'); closeLayer(); after(); }) }, 'Delete'),
      e.email && h('a', { class: 'btn', href: `mailto:${e.email}?subject=${encodeURIComponent('Your Greenapple enquiry')}` }, 'Reply by email'),
      h('button', { class: 'btn lime', type: 'button', onclick: guard(async () => { Object.assign(e, await api('/enquiries/' + e.id, { method: 'PUT', body: { note: note.value } })); toast('Note saved'); closeLayer(); }) }, 'Save note')]);
  }
  async function enquiries() {
    let all = await api('/enquiries'), filter = 'all', q = '';
    const sum = await api('/summary'); state.summary = sum;
    const tableBox = h('div'), bar = h('div', { class: 'toolbar' });
    const refresh = async () => { all = await api('/enquiries'); draw(); };
    const draw = () => {
      const rows = all.filter((e) => (filter === 'all' || e.status === filter) && (!q || [e.name, e.email, e.company, e.message, e.phone, e.product].join(' ').toLowerCase().includes(q)));
      bar.replaceChildren(h('div', { class: 'pills' }, ['all', ...Object.keys(STATUS)].map((s) => h('button', { class: 'pill-b' + (filter === s ? ' on' : ''), type: 'button', onclick: () => { filter = s; draw(); } },
        s === 'all' ? 'All' : STATUS[s], h('b', {}, s === 'all' ? all.length : all.filter((e) => e.status === s).length)))),
        searchBox('Search name, email, phone, company or message', (v) => { q = v; draw(); $('input[type=search]', bar).focus(); }), h('span', { class: 'count' }, rows.length + ' of ' + all.length));
      if (q) $('input[type=search]', bar).value = q;
      tableBox.replaceChildren(rows.length ? h('div', { class: 'tablewrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Date', 'Time', 'Name', 'Email', 'Phone', 'Company', 'Interested in', 'Message'].map((t) => h('th', {}, t)))),
        h('tbody', {}, rows.map((e) => h('tr', { class: 'click ' + e.status, tabIndex: 0, onclick: () => openEnquiry(e, refresh), onkeydown: (ev) => { if (ev.key === 'Enter') openEnquiry(e, refresh); } },
          h('td', {}, new Date(e.createdAt).toLocaleDateString('en-CA', TZ)), h('td', {}, fmtTime(e.createdAt)), h('td', {}, h('span', { class: 'nm' }, h('span', { class: 'dot' }), e.name)),
          h('td', {}, e.email || '—'), h('td', {}, e.phone || '—'), h('td', {}, e.company || '—'), h('td', {}, e.product || '—'), h('td', { class: 'w' }, e.message.length > 90 ? e.message.slice(0, 90) + '…' : e.message)))))) :
        h('div', { class: 'card empty' }, h('em', {}, all.length ? 'No matches' : 'No enquiries yet'), all.length ? 'Try a different filter.' : 'Messages sent from the website contact form will land here.'));
    };
    draw();
    return h('div', {}, pageHead('Inbox', ['Enquiries'], 'People who wrote to you through the website contact form. Newest first; times are India time.', h('a', { class: 'btn pri', href: '/api/admin/enquiries.csv' }, icon('dl'), 'Export CSV')),
      h('div', { class: 'grid g3', style: 'margin-bottom:22px' }, statCard('', 'Total enquiries', sum.enquiries.total, 'All time', 'mail'), statCard('', 'Today', sum.enquiries.today, fmtDay(Date.now()), 'clock'), statCard('dark', 'Waiting for you', sum.enquiries.new, 'Marked as new', 'users')),
      bar, tableBox);
  }

  /* --------------------------------------------------------- visitors */
  let visTimer = null;
  async function visitors() {
    let days = 30; const box = h('div');
    const draw = async () => {
      const v = await api('/visitors?days=' + days);
      const live = h('span', { class: 'live' }, h('i'), h('b', {}, `${v.live} on the site now`), h('small', {}, `updated ${fmtTime(Date.now())}${v.lastView ? ' · last page view ' + fmtTime(v.lastView) : ''}`));
      const rng = h('div', { class: 'pills' }, [7, 30, 90].map((d) => h('button', { class: 'pill-b' + (days === d ? ' on' : ''), type: 'button', onclick: () => { days = d; draw(); } }, d + ' days')));
      const maxP = Math.max(1, ...v.pages.map((x) => x.n)), maxS = Math.max(1, ...v.sources.map((x) => x.n));
      const list = (rows, max, empty) => (rows.length ? rows.map((r) => h('div', { class: 'bar' }, h('span', { title: r.name }, r.name), h('u', {}, h('s', { style: `width:${(r.n / max) * 100}%` })), h('b', {}, r.n))) : h('div', { class: 'empty' }, empty));
      box.replaceChildren(h('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:18px' }, live, rng),
        h('div', { class: 'grid g4' }, statCard('', 'Visitors', v.visitors, `Different people, last ${v.days} days`, 'users'), statCard('', 'Visits', v.visits, 'A visit ends after 30 minutes idle', 'clock'),
          statCard('', 'Page views', v.views, `${v.perVisit} pages per visit`, 'file'), statCard('dark', 'Today', v.todayViews, `${v.todayVisitors} visitors`, 'chart')),
        h('div', { class: 'card mt' }, h('h3', {}, 'Visitors per day', h('span', { class: 'rng' }, shortDay(v.perDay[0].date) + ' – ' + shortDay(v.perDay[v.perDay.length - 1].date))),
          bars(v.perDay, { val: (d) => d.visitors, label: (d) => shortDay(d.date), showN: v.days <= 30, every: v.days <= 7 ? 1 : v.days <= 30 ? 5 : 10 })),
        h('div', { class: 'grid g2e mt' }, h('div', { class: 'card' }, h('h3', {}, 'Most viewed pages'), list(v.pages, maxP, 'No page views yet.')), h('div', { class: 'card' }, h('h3', {}, 'Where visitors come from'), list(v.sources, maxS, 'No visits yet.'))));
    };
    await draw();
    clearInterval(visTimer);
    visTimer = setInterval(() => { if (state.route !== '/visitors') { clearInterval(visTimer); return; } draw().catch(() => {}); }, 30000);
    return h('div', {}, pageHead('Analytics', ['User tracker'], 'Visitors to the website and where they come from. Counted on the server when a page is opened; bots and the admin are left out. Dates in India time.'), box);
  }

  /* ------------------------------------------------------------ theme */
  const TOKENS = [['lime', 'Accent green', 'Buttons, highlights, counters'], ['forest', 'Forest green', 'Heading accents, dots, links'], ['deep', 'Deep green', 'Dark panels and footer areas'],
    ['paper', 'Page background', 'Main background'], ['panel', 'Card background', 'Cards and panels'], ['ink', 'Text', 'Headings and body text'], ['mute', 'Muted text', 'Captions and secondary text']];
  async function theme() {
    const t = await api('/theme'); const vars = { ...t.vars };
    const prev = h('div', { class: 'prev' }, h('div', { class: 'hero' }, h('em', {}, 'Engineering surfaces that shape skylines'), h('p', {}, 'Lightweight, durable architectural surfaces.'), h('span', { class: 'b1' }, 'View products')),
      h('div', { class: 'row' }, h('div', { class: 'c' }, h('b', {}, h('i'), 'Nex Clad'), h('span', {}, 'Facade system')), h('div', { class: 'c' }, h('b', {}, h('i'), 'Vero'), h('span', {}, 'WPC planks'))));
    const paint = () => { for (const [k] of TOKENS) prev.style.setProperty('--p-' + k, vars[k]); };
    paint();
    const rows = TOKENS.map(([k, name, hint]) => {
      const col = h('input', { class: 'sw-c', type: 'color', value: vars[k].toLowerCase(), 'aria-label': name + ' colour' });
      const hex = h('input', { class: 'in', value: vars[k], maxLength: 7, 'aria-label': name + ' hex value' });
      col.addEventListener('input', () => { vars[k] = col.value.toUpperCase(); hex.value = vars[k]; paint(); });
      hex.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) { vars[k] = hex.value.toUpperCase(); col.value = hex.value.toLowerCase(); paint(); } });
      return Object.assign(h('div', { class: 'tok' }, h('div', {}, h('b', {}, name), h('small', {}, '--' + k + ' · ' + hint)), col, hex), { k, col, hex });
    });
    const reset = () => rows.forEach((r) => { vars[r.k] = t.defaults[r.k]; r.col.value = vars[r.k].toLowerCase(); r.hex.value = vars[r.k]; paint(); });
    return h('div', {}, pageHead('Appearance', ['Theme & UI'], 'Colours for the whole website. The preview updates as you change them; Save makes them live.',
      [h('button', { class: 'btn', type: 'button', onclick: reset }, 'Reset'), h('button', { class: 'btn pri', type: 'button', onclick: guard(async () => { await api('/theme', { method: 'PUT', body: { vars } }); toast('Theme saved — live on the site'); }) }, 'Save theme')]),
      h('div', { class: 'grid g2' }, h('div', { class: 'card' }, h('h3', {}, 'Brand colours'), rows), h('div', {}, h('div', { class: 'card' }, h('h3', {}, 'Preview'), prev),
        h('p', { style: 'margin-top:14px;color:var(--mute);font-size:13px' }, 'Reset only fills the original colours; press Save theme to apply them.'))));
  }

  /* --------------------------------------------------------- settings */
  async function settings() {
    const s = await api('/settings'); const summary = await api('/summary'); const stats = await api('/stats'); const sec = await api('/security').catch(() => []); const diag = await api('/diagnostics').catch(() => null);
    const f = { email: text(s.email, { type: 'email', max: 120, req: true }), phone: text(s.phone, { max: 30 }), instagram: text(s.instagram, { max: 60 }), corporate: area(s.corporate, { max: 300, rows: 3 }), display: area(s.display, { max: 300, rows: 3 }) };
    const cur = text('', { type: 'password', ac: 'current-password' }), nxt = text('', { type: 'password', ac: 'new-password' });
    const rows = stats.map((x) => { const r = { s: x, label: text(x.label, { max: 40 }), value: text(x.value, { type: 'number' }), suffix: h('select', { class: 'in' }, h('option', { value: '', selected: !x.suffix }, 'None'), h('option', { value: '+', selected: x.suffix === '+' }, '+')) }; r.value.min = 0; r.value.step = 1; return r; });
    const SEC_LABEL = { login: 'Signed in', failed: 'Wrong password', blocked: 'Blocked (too many attempts)', locked: 'Account locked (too many attempts)', bot: 'Bot caught by trap field', 'pw-changed': 'Password changed', 'pw-failed': 'Wrong current password', 'logout-all': 'Signed out of all devices' };
    const outAll = h('button', { class: 'btn', type: 'button', onclick: guard(async () => { if (!confirm('Sign out of every device, including this one?')) return; await api('/logout-all', { method: 'POST' }); toast('Signed out everywhere else'); }) }, 'Sign out other devices');
    const loginCard = state.open
      ? h('div', { class: 'card' }, h('h2', {}, 'Login'), h('p', { class: 'sub' }, 'The admin is open: anyone who visits /admin can edit the site and read enquiries. In production the login is on by default (NODE_ENV=production).'))
      : state.pwManaged
        ? h('div', { class: 'card' }, h('h2', {}, 'Password'), h('p', { class: 'sub' }, 'The admin password is set in your hosting settings (ADMIN_PASSWORD). Change it there and restart the app; everyone is signed out when it changes.'), outAll)
        : h('div', { class: 'card' }, h('h2', {}, 'Change password'), field('Current password', pwBox(cur)), field('New password', pwBox(nxt), 'At least 12 characters. Changing it signs out other devices.'),
          h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, h('button', { class: 'btn pri', type: 'button', onclick: guard(async () => { await api('/password', { method: 'POST', body: { current: cur.value, next: nxt.value } }); cur.value = nxt.value = ''; toast('Password changed'); }) }, 'Update password'), outAll));
    return h('div', {}, pageHead('Configuration', ['Settings'], 'Contact details, headline numbers, your password and a log of recent changes.'),
      h('div', { class: 'grid g2', style: 'align-items:start' },
        h('div', {},
          h('div', { class: 'card' }, h('h2', {}, 'Contact details'), h('p', { class: 'sub' }, 'Shown in the Contact section of every page.'),
            field('Email', f.email), h('div', { class: 'row2' }, field('Phone', f.phone), field('Instagram', f.instagram)), field('Corporate office', f.corporate), field('Display centre', f.display),
            h('button', { class: 'btn pri', type: 'button', onclick: guard(async () => { await api('/settings', { method: 'PUT', body: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.value])) }); toast('Contact details saved'); }) }, 'Save details')),
          h('div', { class: 'card' }, h('h2', {}, 'Headline numbers'), h('p', { class: 'sub' }, 'The counters on the About page and the home page.'),
            h('div', { class: 'stats-row', style: 'margin-bottom:6px' }, h('span', { class: 'lab' }, 'Label'), h('span', { class: 'lab' }, 'Value'), h('span', { class: 'lab' }, 'Suffix')),
            rows.map((r) => h('div', { class: 'stats-row' }, r.label, r.value, r.suffix)),
            h('button', { class: 'btn pri', type: 'button', onclick: guard(async () => { await api('/stats', { method: 'PUT', body: { items: rows.map((r) => ({ key: r.s.key, label: r.label.value, value: r.value.value, suffix: r.suffix.value })) } }); toast('Numbers saved'); }) }, 'Save numbers'))),
        h('div', {},
          loginCard,
          diag && h('div', { class: 'card' }, h('h2', {}, 'Deployment check'), h('p', { class: 'sub' }, 'Live checks of how this server is set up. Fix anything marked red; amber is worth a look.'),
            h('div', { class: 'chks' }, diag.checks.map((c) => h('div', { class: 'chk ' + c.level }, h('i', { 'aria-hidden': 'true' }), h('div', {}, h('b', {}, c.title), h('span', {}, c.detail))))),
            h('div', { class: 'chk-meta' }, 'Your address as the app sees it: ', h('code', {}, diag.ip || '—'), diag.forwardedFor ? [' · X-Forwarded-For: ', h('code', {}, diag.forwardedFor)] : null, ' · TRUST_PROXY = ', h('code', {}, String(diag.trustProxy)))),
          h('div', { class: 'card' }, h('h2', {}, 'Sign-in security'), h('p', { class: 'sub' }, 'Recent sign-in activity. Too many wrong attempts block an address for 15 minutes or more.'),
            sec.length ? h('ul', { class: 'act' }, sec.map((e) => h('li', {}, h('span', {}, SEC_LABEL[e.ev] || e.ev, e.user ? ' · ' + e.user : '', ' · ', h('code', {}, e.ip || '—')), h('time', {}, ago(e.t))))) : h('div', { class: 'empty' }, 'No sign-in activity yet.')),
          h('div', { class: 'card' }, h('h2', {}, 'Activity log'), summary.activity.length ? h('ul', { class: 'act' }, summary.activity.map((a) => h('li', {}, h('span', {}, a.a), h('time', {}, ago(a.t))))) : h('div', { class: 'empty' }, 'No activity yet.')))));
  }

  /* ----------------------------------------------------------- router */
  const VIEWS = { '/': dashboard, '/pages': pagesList, '/products': () => collection(productsCfg), '/projects': () => collection(projectsCfg), '/testimonials': () => collection(testiCfg), '/media': mediaView, '/enquiries': enquiries, '/visitors': visitors, '/theme': theme, '/settings': settings };
  const viewFor = (r) => { const m = r.match(/^\/pages\/(\w+)$/); if (m) return () => pageEditor(m[1]); return VIEWS[r]; };
  let seq = 0;
  async function render(soft) {
    const app = $('#app'); const my = ++seq;
    if (!state.user) { app.replaceChildren(loginView()); return; }
    if (!viewFor(state.route)) state.route = '/';
    closeAll();
    const sy = soft ? scrollY : 0;
    if (!state.summary) state.summary = await api('/summary').catch(() => null);
    app.replaceChildren(shell(h('div', { class: 'empty' }, 'Loading…')));
    try {
      const view = await viewFor(state.route)();
      if (my !== seq) return;
      $('#main').replaceChildren(view);
      scrollTo(0, sy);
    } catch (e) { if (my === seq) $('#main').replaceChildren(h('div', { class: 'empty' }, h('em', {}, 'Something went wrong'), e.message)); }
    document.title = ((NAV.find((n) => navOn(n[0])) || NAV[0])[1]) + ' — Greenapple Admin';
  }
  addEventListener('hashchange', () => { state.route = location.hash.replace(/^#/, '') || '/'; state.summary = null; render(); });
  (async () => {
    try { const me = await api('/me'); state.user = me.user || null; state.open = !!me.open; state.pwManaged = !!me.pwManaged; } catch { state.user = null; }
    render();
  })();
})();
