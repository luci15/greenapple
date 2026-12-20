/* Products page: renders ranges from products-data.js, filters, lightbox, scroll-spy */
(() => {
  const D = window.GA_PRODUCTS; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  const reveal = n => io.observe(n);

  /* ---------- lightbox ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbName = $('#lbName'), lbMeta = $('#lbMeta'), lbTabs = $('#lbTabs');
  let set = [], idx = 0, view = 'tile', opener = null;
  const show = () => {
    const it = set[idx]; if (!it) return;
    const useCard = view === 'card' && it.card;
    lbImg.src = useCard ? it.card : it.img; lbImg.alt = it.name || it.code || '';
    lbName.textContent = it.name || it.code; lbMeta.textContent = it.meta || '';
    lbTabs.hidden = !it.card;
    $$('button', lbTabs).forEach(b => b.classList.toggle('on', b.dataset.v === (useCard ? 'card' : 'tile')));
  };
  /* tile -> tiny drop -> falls -> circle blooms into the viewer; close shrinks back to the tile */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false, hid = null;
  const unhide = () => { if (hid) { hid.style.visibility = ''; hid = null; } };
  const reach = (x, y) => Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 4;
  const open = (list, i, from) => {
    if (busy) return;
    set = list; idx = i; view = 'tile'; opener = from;
    const im = from && from.querySelector ? (from.querySelector('.im') || from) : null, r = im ? im.getBoundingClientRect() : null;
    const reveal = () => { lb.hidden = false; document.documentElement.style.overflow = 'hidden'; show(); $('#lbClose').focus({ preventScroll: true }); };
    if (!window.gsap || calm || !r || !r.width) { reveal(); return; }
    busy = true;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const d = el('div', 'drop'); d.setAttribute('aria-hidden', 'true');
    d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(im).borderRadius};background-image:url("${esc(list[i].img)}")`;
    document.body.append(d);
    unhide(); im.style.visibility = 'hidden'; hid = im; /* the real tile is what shrinks: hide it the moment the copy takes over */
    const fin = () => { d.remove(); gsap.set([lb, ...lb.children], { clearProps: 'clipPath,opacity' }); busy = false; };
    /* squeeze the tile into a tiny drop where it sits, then grow that drop over the whole page */
    gsap.timeline({ onComplete: fin })
      .to(d, { width: 14, height: 14, left: cx - 7, top: cy - 7, borderRadius: '50%', duration: .55, ease: 'power3.inOut' })
      .to(d, { scale: 1.35, duration: .12, ease: 'power1.out' })
      .add(() => { gsap.set(lb, { clipPath: `circle(8px at ${cx}px ${cy}px)` }); gsap.set(lb.children, { opacity: 0 }); reveal(); })
      .to(lb, { clipPath: `circle(${reach(cx, cy)}px at ${cx}px ${cy}px)`, duration: .9, ease: 'power3.inOut' })
      .to(d, { opacity: 0, duration: .15 }, '<.1')
      .to(lb.children, { opacity: 1, duration: .45, ease: 'power2.out' }, '-=.4');
  };
  const close = () => {
    if (busy) return;
    const done = () => { unhide(); lb.hidden = true; document.documentElement.style.overflow = ''; lbImg.removeAttribute('src'); window.gsap && gsap.set([lb, ...lb.children], { clearProps: 'clipPath,opacity' }); busy = false; if (opener) opener.focus({ preventScroll: true }); };
    const im = opener && opener.querySelector ? (opener.querySelector('.im') || opener) : null, r = im ? im.getBoundingClientRect() : null;
    if (!window.gsap || calm || !r) { done(); return; }
    busy = true;
    const cx = Math.max(0, Math.min(innerWidth, r.left + r.width / 2)), cy = Math.max(0, Math.min(innerHeight, r.top + r.height / 2));
    unhide();
    gsap.timeline({ onComplete: done })
      .to(lb.children, { opacity: 0, duration: .2 })
      .to(lb, { clipPath: `circle(0px at ${cx}px ${cy}px)`, duration: .6, ease: 'power3.inOut' }, '<.05');
  };
  const step = d => { idx = (idx + d + set.length) % set.length; view = 'tile'; show(); };
  lb.setAttribute('data-lenis-prevent', '');
  $('#lbClose').onclick = close; $('#lbPrev').onclick = () => step(-1); $('#lbNext').onclick = () => step(1);
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  lbTabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; show(); } });
  addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });

  /* ---------- Vita ---------- */
  const vGrid = $('#vitaGrid');
  if (vGrid) {
    const vMore = $('#vitaMore'), vCount = $('#vitaCount'), vQ = $('#vitaQ');
    const PAGE = 24; let ed = 'all', q = '', shown = PAGE, vList = [];
    const vMeta = v => `Vita · Edition ${v.ed}${v.series ? ' · ' + v.series : ''} · 600 × 1200 mm · 3 & 5 mm`;
    D.vita.forEach(v => { v.meta = vMeta(v); });
    const vRender = (reset) => {
      vList = D.vita.filter(v => (ed === 'all' || v.ed === ed) && (!q || (v.name + ' ' + (v.series || '')).toLowerCase().includes(q)));
      if (reset) shown = PAGE;
      vGrid.textContent = '';
      if (!vList.length) vGrid.append(el('li', 'empty', 'No designs match your search.'));
      vList.slice(0, shown).forEach((v, i) => {
        const li = el('li', 'sw', `<button type="button" aria-label="${esc(v.name)}"><span class="im"><img src="${esc(v.img)}" alt="" loading="lazy" width="${v.w}" height="${v.h}"><span class="ed">ED. ${v.ed}</span></span><b>${esc(v.name)}</b>${v.series ? `<span>${esc(v.series)}</span>` : ''}</button>`);
        li.firstChild.onclick = e => open(vList, i, e.currentTarget);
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
      if (key === 'vito') { v.name = v.code; v.meta = 'Vito HPL · 1220 × 2440 mm (8 × 4 ft) · 3–15 mm'; }
      else { v.meta = 'UV Boards · 2400 × 1200 mm · 6 mm'; }
    });
    L.forEach((v, i) => {
      const li = el('li', 'gi', `<button type="button" aria-label="${esc(v.name)}"><span class="im"><img src="${esc(v.img)}" alt="" loading="lazy" width="${v.w}" height="${v.h}"></span><b>${esc(v.name)}</b>${key === 'uv' ? `<small>${esc(v.code)}</small>` : ''}</button>`);
      li.firstChild.onclick = e => open(L, i, e.currentTarget);
      gal.append(li); reveal(li);
    });
  }

  /* ---------- Flexi Clay ---------- */
  const cg = $('#clayGrid'), cc = $('#clayCount');
  if (cg) {
  const clayRender = vol => {
    const list = D.clay.filter(c => c.vol === vol); cg.textContent = '';
    list.forEach((c, i) => {
      c.meta = `Flexi Clay · Texture Vol. ${c.vol}${c.tone ? ' · ' + c.tone : ''}`;
      const li = el('li', 'cl', `<button type="button" aria-label="${esc(c.name)}"><span class="im"><img src="${esc(c.img)}" alt="" loading="lazy" width="${c.w}" height="${c.h}"></span><b>${esc(c.name)}</b>${c.tone ? `<span>${esc(c.tone)}</span>` : ''}</button>`);
      li.firstChild.onclick = e => open(list, i, e.currentTarget); cg.append(li); reveal(li);
    });
    cc.textContent = `${list.length} designs`;
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  $$('[data-vol]').forEach(b => b.addEventListener('click', () => { $$('[data-vol]').forEach(k => k.classList.toggle('on', k === b)); clayRender(b.dataset.vol); }));
  clayRender('01');
  }

})();
