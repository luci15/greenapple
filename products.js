/* Products page: renders ranges from products-data.js, filters, lightbox, scroll-spy */
(() => {
  const D = window.GA_PRODUCTS; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  const reveal = n => io.observe(n);

  /* ---------- lightbox ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbName = $('#lbName'), lbPic = $('#lbPic'), lbKick = $('#lbKick'), lbDims = $('#lbDims'), lbSpec = $('#lbSpec'), lbReq = $('#lbReq'), lbCount = $('#lbCount'), lbStage = $('#lbStage');
  let set = [], idx = 0, view = 'tile', opener = null;
  /* every design is shown portrait (the products are 1:2 panels); landscape photos are the same panel laid on its side, so they are turned 90 degrees */
  const show = () => {
    const it = set[idx]; if (!it) return;
    const card = view === 'card' && !!it.card;
    lbImg.src = card ? it.card : it.img; lbImg.alt = it.name || it.code || '';
    lbPic.classList.toggle('card', card);
    lbImg.classList.toggle('rot', !card && it.w > it.h * 1.05);
    lbKick.textContent = it.kick || ''; lbName.textContent = it.name || it.code || '';
    lbDims.innerHTML = (it.dims || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    lbSpec.hidden = !it.card; lbSpec.innerHTML = card ? 'Back to tile <i>←</i>' : 'View spec card <i>↗</i>';
    lbReq.href = 'contact.html?req=sample&design=' + encodeURIComponent((it.name || it.code || '') + (it.kick ? ' (' + it.kick + ')' : ''));
    lbCount.textContent = `${idx + 1} / ${set.length}`;
    [-1, 1].forEach(j => { const n = set[(idx + j + set.length) % set.length]; if (n) { const m = new Image(); m.src = n.img; } });
  };
  /* picture slides in from the left, then the details follow left to right */
  const infoParts = () => $$('#lbInfo > *');
  const hideParts = () => { if (window.gsap) gsap.set([lbPic, ...infoParts()], { opacity: 0 }); };
  const enter = () => {
    if (!window.gsap || calm) { window.gsap && gsap.set([lbPic, ...infoParts()], { clearProps: 'opacity,transform' }); return; }
    gsap.fromTo(lbPic, { x: -80, opacity: 0 }, { x: 0, opacity: 1, duration: .38, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.fromTo(infoParts(), { x: -36, opacity: 0 }, { x: 0, opacity: 1, duration: .34, ease: 'power3.out', stagger: .04, delay: .03, clearProps: 'transform,opacity' });
  };
  let swapping = false;
  const swap = fn => {
    if (swapping) return;
    if (!window.gsap || calm) { fn(); return; }
    swapping = true;
    gsap.to([lbPic, ...infoParts()], { opacity: 0, x: 14, duration: .18, ease: 'power1.in', onComplete: () => { fn(); enter(); gsap.delayedCall(.8, () => { swapping = false; }); } });
  };
  /* tile -> tiny drop -> circle blooms over the page; close runs it backwards.
     Smoothness: the big image is decoded BEFORE the bloom, the viewer is built underneath a plain colour disc
     (so no image/layout work happens mid-animation), only a solid disc is clipped, and the scrollbar gutter is
     reserved so locking page scroll never shifts the layout. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* focus: keyboard users get a themed ring; after a mouse/touch open or close no ring is drawn (the browser's blue outline showed on the × and on the tile) */
  let kbd = false;
  addEventListener('keydown', e => { if (['Tab', 'Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) kbd = true; }, true);
  addEventListener('pointerdown', () => { kbd = false; }, true);
  const focusEl = el => {
    if (!el || !el.focus) return;
    if (!kbd) { el.classList.add('noring'); el.addEventListener('blur', () => el.classList.remove('noring'), { once: true }); }
    el.focus({ preventScroll: true });
  };
  let busy = false, hid = null, disc = null;
  /* page scroll lock without touching overflow (no scrollbar jump, no layout shift, Lenis stays in sync) */
  let locked = false;
  const lock = () => { locked = true; if (window.GA_LENIS) GA_LENIS.stop(); };
  const unlock = () => { locked = false; if (window.GA_LENIS) GA_LENIS.start(); };
  const stopScroll = e => { if (locked) e.preventDefault(); };
  addEventListener('wheel', stopScroll, { passive: false }); addEventListener('touchmove', stopScroll, { passive: false });
  addEventListener('keydown', e => { if (locked && [' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); });
  const unhide = () => { if (hid) { hid.style.visibility = ''; hid = null; } };
  const reach = (x, y) => Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 4;
  const tileOf = n => (n && n.querySelector ? (n.querySelector('.im') || n) : null);
  const getDisc = () => disc || (disc = document.body.appendChild(el('div', 'disc')));
  const pcache = new Map();
  const preload = src => pcache.get(src) || (p => (pcache.set(src, p), p))(new Promise(res => { const m = new Image(); m.src = src; const t = setTimeout(res, 1800); (m.decode ? m.decode() : Promise.reject()).then(() => { clearTimeout(t); res(); }, () => { clearTimeout(t); res(); }); }));
  /* start loading/decoding the big picture as soon as the pointer touches a tile, so the click never waits for it */
  const arm = (b, list, i) => { const w = () => { if (list[i]) preload(list[i].img); }; ['pointerenter', 'pointerdown', 'focus'].forEach(t => b.addEventListener(t, w, { once: true })); };
  const makeDrop = (r, img, radius) => { const d = el('div', 'drop'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = `width:${r.width}px;height:${r.height}px;border-radius:${radius};background-image:url("${esc(img)}")`; document.body.append(d); gsap.set(d, { x: r.left, y: r.top }); return d; };
  const open = (list, i, from) => {
    if (busy) return;
    set = list; idx = i; view = 'tile'; opener = from;
    const im = tileOf(from), r = im ? im.getBoundingClientRect() : null;
    const reveal = () => { lb.hidden = false; show(); };
    if (!window.gsap || calm || !r || !r.width) { reveal(); lock(); if (window.gsap) gsap.set([lbPic, ...infoParts()], { clearProps: 'opacity,transform' }); focusEl($('#lbClose')); return; }
    busy = true; lock();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, src = list[i].img, ready = preload(src);
    const d = makeDrop(r, src, getComputedStyle(im).borderRadius);
    unhide(); im.style.visibility = 'hidden'; hid = im;               /* the real tile is what shrinks */
    gsap.set(lb, { opacity: 0, pointerEvents: 'none' }); gsap.set(lb.children, { opacity: 0 }); hideParts();
    reveal();                                                          /* viewer is laid out underneath, invisible */
    const dsc = getDisc(); gsap.set(dsc, { display: 'none', clipPath: `circle(8px at ${cx}px ${cy}px)` });
    const fin = () => { d.remove(); gsap.set(dsc, { display: 'none' }); gsap.set([lb, ...lb.children], { clearProps: 'opacity,pointerEvents' }); busy = false; };
    const tl = gsap.timeline({ onComplete: fin });
    tl.to(d, { width: 14, height: 14, x: cx - 7, y: cy - 7, borderRadius: '50%', duration: .32, ease: 'power2.inOut' })
      .to(d, { scale: 1.3, duration: .08, ease: 'power1.out' })
      .add(() => { tl.pause(); ready.then(() => tl.resume()); })        /* wait for the decoded image, never mid-bloom */
      .set(dsc, { display: 'block' })
      .to(dsc, { clipPath: `circle(${reach(cx, cy)}px at ${cx}px ${cy}px)`, duration: .4, ease: 'power2.inOut' })
      .to(d, { opacity: 0, duration: .08 }, '<.03')
      .add(() => { gsap.set(lb, { opacity: 1, pointerEvents: 'auto' }); focusEl($('#lbClose')); })
      .set(dsc, { display: 'none' })                                    /* viewer has the same colour: seamless */
      .set(lbStage, { opacity: 1 }).add(enter)
      .to(lb.children, { opacity: 1, duration: .18, ease: 'power2.out' }, '<');
  };
  const close = () => {
    if (busy) return;
    const im = tileOf(opener), r = im ? im.getBoundingClientRect() : null;
    const clean = () => { lb.hidden = true; unlock(); lbImg.removeAttribute('src'); if (window.gsap) gsap.set([lb, ...lb.children], { clearProps: 'opacity,pointerEvents' }); };
    if (!window.gsap || calm || !r || !r.width) { clean(); unhide(); focusEl(opener); return; }
    busy = true;
    const cx = Math.max(0, Math.min(innerWidth, r.left + r.width / 2)), cy = Math.max(0, Math.min(innerHeight, r.top + r.height / 2));
    const pic = (opener.querySelector('img') || {}).currentSrc || (set[idx] && set[idx].img);
    const dsc = getDisc(), d = makeDrop(r, pic, '50%');
    gsap.set(d, { width: 14, height: 14, x: cx - 7, y: cy - 7, autoAlpha: 0 });
    const tl = gsap.timeline({ onComplete: () => { d.remove(); unhide(); gsap.set(dsc, { display: 'none' }); busy = false; focusEl(opener); } });
    tl.to(lb.children, { opacity: 0, duration: .1 })
      .add(() => { gsap.set(dsc, { display: 'block', clipPath: `circle(${reach(cx, cy)}px at ${cx}px ${cy}px)` }); clean(); })
      .to(dsc, { clipPath: `circle(7px at ${cx}px ${cy}px)`, duration: .38, ease: 'power2.inOut' })
      .set(d, { autoAlpha: 1 }).set(dsc, { display: 'none' })
      .to(d, { width: r.width, height: r.height, x: r.left, y: r.top, borderRadius: getComputedStyle(im).borderRadius, duration: .34, ease: 'power3.out' });
  };
  const step = d => swap(() => { idx = (idx + d + set.length) % set.length; view = 'tile'; show(); });
  lb.setAttribute('data-lenis-prevent', '');
  $('#lbClose').onclick = close; $('#lbPrev').onclick = () => step(-1); $('#lbNext').onclick = () => step(1);
  lb.addEventListener('click', e => { if (e.target === lb || e.target === lbStage) close(); });
  lbSpec.addEventListener('click', () => swap(() => { view = view === 'card' ? 'tile' : 'card'; show(); }));
  addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });

  /* ---------- Vita ---------- */
  const vGrid = $('#vitaGrid');
  if (vGrid) {
    const vMore = $('#vitaMore'), vCount = $('#vitaCount'), vQ = $('#vitaQ');
    const PAGE = 24; let ed = 'all', q = '', shown = PAGE, vList = [];
    D.vita.forEach(v => { v.kick = `Vita · Edition ${v.ed}${v.series ? ' · ' + v.series : ''}`; v.dims = [['Size', '600 × 1200 mm'], ['Thickness', '3 mm & 5 mm']]; });
    const vRender = (reset) => {
      vList = D.vita.filter(v => (ed === 'all' || v.ed === ed) && (!q || (v.name + ' ' + (v.series || '')).toLowerCase().includes(q)));
      if (reset) shown = PAGE;
      vGrid.textContent = '';
      if (!vList.length) vGrid.append(el('li', 'empty', 'No designs match your search.'));
      vList.slice(0, shown).forEach((v, i) => {
        const li = el('li', 'sw', `<button type="button" aria-label="${esc(v.name)}"><span class="im"><img src="${esc(v.img)}" alt="" loading="lazy" width="${v.w}" height="${v.h}"><span class="ed">ED. ${v.ed}</span></span><b>${esc(v.name)}</b>${v.series ? `<span>${esc(v.series)}</span>` : ''}</button>`);
        li.firstChild.onclick = e => open(vList, i, e.currentTarget); arm(li.firstChild, vList, i);
        vGrid.append(li); reveal(li);
      });
      vCount.textContent = `${vList.length} design${vList.length === 1 ? '' : 's'}`;
      vMore.parentNode.hidden = shown >= vList.length;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    $$('[data-ed]').forEach(b => b.addEventListener('click', () => { $$('[data-ed]').forEach(k => k.classList.toggle('on', k === b)); ed = b.dataset.ed; vRender(true); }));
    vQ.addEventListener('input', () => { q = vQ.value.trim().toLowerCase(); vRender(true); });
    vMore.addEventListener('click', () => { shown += PAGE; vRender(false); });
    vRender(true);
  }

  /* ---------- Vito / UV galleries (#gal) ---------- */
  const gal = $('#gal');
  if (gal) {
    const key = gal.dataset.set, L = D[key] || [];
    L.forEach(v => {
      if (key === 'vito') { v.name = v.code; v.kick = 'Vito · HPL exterior panel'; v.dims = [['Panel size', '1220 × 2440 mm'], ['Thickness', '3 – 15 mm']]; }
      else { v.kick = 'UV Boards · ' + v.code; v.dims = [['Size', '2400 × 1200 mm'], ['Thickness', '6 mm']]; }
    });
    L.forEach((v, i) => {
      const li = el('li', 'gi', `<button type="button" aria-label="${esc(v.name)}"><span class="im"><img src="${esc(v.img)}" alt="" loading="lazy" width="${v.w}" height="${v.h}"></span><b>${esc(v.name)}</b>${key === 'uv' ? `<small>${esc(v.code)}</small>` : ''}</button>`);
      li.firstChild.onclick = e => open(L, i, e.currentTarget); arm(li.firstChild, L, i);
      gal.append(li); reveal(li);
    });
  }

  /* ---------- Flexi Clay ---------- */
  const cg = $('#clayGrid'), cc = $('#clayCount');
  if (cg) {
  const clayRender = vol => {
    const list = D.clay.filter(c => c.vol === vol); cg.textContent = '';
    list.forEach((c, i) => {
      c.kick = `Flexi Clay · Texture Vol. ${c.vol}`; c.dims = c.tone ? [['Tone', c.tone]] : [];
      const li = el('li', 'cl', `<button type="button" aria-label="${esc(c.name)}"><span class="im"><img src="${esc(c.img)}" alt="" loading="lazy" width="${c.w}" height="${c.h}"></span><b>${esc(c.name)}</b>${c.tone ? `<span>${esc(c.tone)}</span>` : ''}</button>`);
      li.firstChild.onclick = e => open(list, i, e.currentTarget); arm(li.firstChild, list, i); cg.append(li); reveal(li);
    });
    cc.textContent = `${list.length} designs`;
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  $$('[data-vol]').forEach(b => b.addEventListener('click', () => { $$('[data-vol]').forEach(k => k.classList.toggle('on', k === b)); clayRender(b.dataset.vol); }));
  clayRender('01');
  }

})();
