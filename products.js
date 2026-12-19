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
  const open = (list, i, from) => { set = list; idx = i; view = 'tile'; opener = from; lb.hidden = false; document.documentElement.style.overflow = 'hidden'; show(); $('#lbClose').focus(); };
  const close = () => { lb.hidden = true; document.documentElement.style.overflow = ''; lbImg.removeAttribute('src'); if (opener) opener.focus(); };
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
