/* Shared script for Projects + Contact pages */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  gsap.registerPlugin(ScrollTrigger);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
    window.GA_LENIS = lenis; /* products.js pauses it while the viewer is open */
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const el = id === '#top' ? document.body : document.querySelector(id);
    if (!el) return; e.preventDefault();
    const y = id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - (document.getElementById('subnav') ? 120 : 10);
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));

  gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* ---------- count-ups ---------- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '', o = { v: 0 };
    const fmt = v => v.toLocaleString('en-IN') + suf;
    if (reduce) return;
    el.textContent = fmt(0);
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(Math.round(o.v)); } }) });
  });

  /* ---------- projects: filter ---------- */
  const list = document.getElementById('pjList');
  if (list) {
    const rows = [...list.children], chips = [...document.querySelectorAll('.chip')], cnt = document.getElementById('pjCount');
    chips.forEach(c => c.addEventListener('click', () => {
      chips.forEach(k => k.classList.toggle('on', k === c));
      const f = c.dataset.f; let n = 0;
      list.classList.toggle('flat', f !== 'all');
      rows.forEach(r => { const show = f === 'all' || r.dataset.loc === f; r.classList.toggle('off', !show); if (show) n++; });
      cnt.textContent = n + (n === 1 ? ' project' : ' projects');
      const vis = rows.filter(r => !r.classList.contains('off'));
      if (!reduce) { gsap.set(vis.map(r => r.querySelector('.im')), { clipPath: 'inset(0 0 0% 0)' }); gsap.fromTo(vis, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, stagger: .05, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' }); }
      ScrollTrigger.refresh();
    }));
  }

  /* ---------- floating catalogue menu ---------- */
  const fab = document.getElementById('fab'), fabMenu = document.getElementById('fabMenu');
  if (fab && fabMenu) {
    const setFab = o => { fabMenu.hidden = !o; fab.setAttribute('aria-expanded', o); fab.classList.toggle('open', o); };
    fab.addEventListener('click', e => { e.stopPropagation(); setFab(fabMenu.hidden); });
    document.addEventListener('click', e => { if (!fabMenu.hidden && !e.target.closest('#fabWrap')) setFab(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') setFab(false); });
  }

  /* ---------- contact: prefill from ?req= (physical catalogue / video) ---------- */
  (() => {
    const f = document.getElementById('enq'); if (!f) return;
    const req = new URLSearchParams(location.search).get('req');
    const T = { physical: ['Full product catalogue', 'I would like to receive a physical catalogue.\nDelivery address: '], video: ['Full product catalogue', 'I would like a product video / walkthrough of: '] };
    { const q = new URLSearchParams(location.search); T.sample = ['Full product catalogue', 'I would like a sample of: ' + (q.get('design') || '') + '\nDelivery address: ']; }
    if (!T[req]) return;
    const sel = f.elements.interest, msg = f.elements.message;
    if (sel) sel.value = T[req][0];
    if (msg && !msg.value) msg.value = T[req][1];
    const h = f.querySelector('.h2'); if (h) h.innerHTML = req === 'video' ? 'Get a <em>video.</em>' : req === 'sample' ? 'Request a <em>sample.</em>' : 'Physical <em>catalogue.</em>';
  })();

  /* ---------- contact: enquiry form → /api/enquiries (server.js); mailto fallback on static hosting ---------- */
  const form = document.getElementById('enq');
  if (form) {
    const note = document.getElementById('fNote'), btn = form.querySelector('button[type=submit]');
    const say = (t, c = '') => { note.className = 'f-note ' + c; note.textContent = t; };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      let ok = true;
      [['name', v => v.trim()], ['email', v => /^\S+@\S+\.\S+$/.test(v.trim())], ['message', v => v.trim()]].forEach(([k, test]) => {
        const f = form.elements[k].closest('.f'), good = !!test(d[k] || ''); f.classList.toggle('bad', !good); if (!good) ok = false;
      });
      if (!ok) return say('Please complete the highlighted fields.', 'bad');
      const label = btn.firstChild.textContent;
      btn.disabled = true; btn.firstChild.textContent = 'Sending… '; say('');
      const mailto = () => {
        const body = `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone || '-'}\nCompany / practice: ${d.company || '-'}\nInterested in: ${d.interest}\n\n${d.message}`;
        say('Opening your email app… if nothing opens, write to info@greenapple.ltd.');
        location.href = 'mailto:info@greenapple.ltd?subject=' + encodeURIComponent('Website enquiry — ' + d.interest) + '&body=' + encodeURIComponent(body);
      };
      try {
        const r = await fetch('/api/enquiries', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: d.name, email: d.email, phone: d.phone, company: d.company, product: d.interest, message: d.message, website: d.website })
        });
        if (r.status === 404 || r.status === 405) return mailto(); // no backend (static hosting)
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Could not send. Please email info@greenapple.ltd instead.');
        form.reset(); say('Thank you — we’ll get back to you shortly.', 'ok');
      } catch (err) {
        if (err.message === 'Failed to fetch') mailto(); else say(err.message, 'bad');
      } finally { btn.disabled = false; btn.firstChild.textContent = label; }
    });
    form.addEventListener('input', e => e.target.closest('.f')?.classList.remove('bad'));
  }

  if (reduce) return;

  if (document.querySelector('.ab-hero')) {
  /* ---------- hero ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from('.ab-hero .eyebrow', { opacity: 0, y: 14, duration: .8 }, .1)
    .from('.ab-h1 .ln > span', { yPercent: 115, duration: 1.4, stagger: .12 }, .15)
    .from('.ab-hero-foot > *', { opacity: 0, y: 24, duration: 1, stagger: .1 }, .7)
    .from('.deco .d', { scale: 0, opacity: 0, duration: 1.2, stagger: .1, ease: 'back.out(1.6)' }, .5);
  document.querySelectorAll('.deco .d').forEach((d, i) => {
    gsap.to(d, { y: i % 2 ? 18 : -18, x: i % 2 ? -10 : 10, rotation: i % 2 ? 6 : -6, duration: 3.2 + i * .7, ease: 'sine.inOut', repeat: -1, yoyo: true });
    gsap.to(d, { yPercent: (+d.dataset.depth || 30) * 2, ease: 'none', scrollTrigger: { trigger: '.ab-hero', start: 'top top', end: 'bottom top', scrub: true } });
  });
  if (fine) {
    const hero = document.querySelector('.ab-hero');
    const set = [...document.querySelectorAll('.deco .d')].map(d => ({ depth: +d.dataset.depth || 30, x: gsap.quickTo(d, 'xPercent', { duration: 1.2, ease: 'power3' }) }));
    hero.addEventListener('mousemove', e => { const nx = e.clientX / innerWidth - .5; set.forEach(s => s.x(nx * s.depth)); });
  }
  gsap.to('.ab-h1', { yPercent: -10, opacity: .25, ease: 'none', scrollTrigger: { trigger: '.ab-hero', start: 'top top', end: 'bottom 20%', scrub: true } });

  }

  /* ---------- stats ---------- */
  document.querySelectorAll('.ab-stats > div').forEach((d, i) => {
    gsap.fromTo(d, { '--l': 0 }, { '--l': 1, duration: 1.4, ease: 'expo.out', delay: i * .08, scrollTrigger: { trigger: d.parentNode, start: 'top 88%' } });
    gsap.from(d.children, { opacity: 0, y: 24, duration: 1, stagger: .08, delay: i * .08, ease: 'power3.out', scrollTrigger: { trigger: d.parentNode, start: 'top 88%' } });
  });

  /* ---------- generic reveals ---------- */
  document.querySelectorAll('[data-r]').forEach((el, i) => {
    gsap.from(el, { opacity: 0, y: 40, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  if (list) {
    gsap.set('.pj-card .im', { clipPath: 'inset(0 0 100% 0)' });
    ScrollTrigger.batch('.pj-card', { start: 'top 94%', once: true, onEnter: b => b.forEach((c, i) => gsap.to(c.querySelector('.im'), { clipPath: 'inset(0 0 0% 0)', duration: 1.3, delay: i * .08, ease: 'expo.out' })) });
    document.querySelectorAll('.pj-card').forEach(c => gsap.fromTo(c.querySelector('img'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } }));
  }
  const panel = document.querySelector('.pj-cta .panel');
  if (panel) gsap.from(panel, { clipPath: 'inset(6% 4% 6% 4% round 28px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: panel, start: 'top 90%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
