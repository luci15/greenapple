/* Shared motion layer for Products + Projects: tilt, magnetic buttons, parallax, title reveals, velocity marquee */
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---- 1. 3D hover tilt (event delegation: works for re-rendered grids) ---- */
  if (fine) {
    const SEL = '.sw .im, .cl .im, .cat .im, .gi .im, .fr-im, .mosaic span, .uv-grid .im, .rail .im, .pj-card';
    let cur = null;
    const reset = t => gsap.to(t, { rotationX: 0, rotationY: 0, duration: .8, ease: 'power3.out', overwrite: 'auto' });
    document.addEventListener('pointermove', e => {
      const t = e.target.closest && e.target.closest(SEL);
      if (cur && cur !== t) { reset(cur); cur = null; }
      if (!t) return;
      cur = t;
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      gsap.to(t, { rotationY: x * 9, rotationX: -y * 9, transformPerspective: 900, transformOrigin: 'center', duration: .5, ease: 'power3.out', overwrite: 'auto' });
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (cur) { reset(cur); cur = null; } });
  }

  /* ---- 2. magnetic buttons ---- */
  if (fine) $$('.fab, .btn, .pill a, .arr').forEach(b => {
    const k = b.classList.contains('fab') ? .35 : .22;
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * k, y: (e.clientY - r.top - r.height / 2) * k, duration: .4, ease: 'power3.out' }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.5)' }));
  });

  if (!window.ScrollTrigger) return;

  /* ---- 3. big titles: per-letter mask reveal ---- */
  $$('.rh-title, .pj-cta h2').forEach(h => {
    if (h.dataset.split) return; h.dataset.split = 1;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); [...c.textContent].forEach(ch => { const s = document.createElement('span'); s.className = 'lt'; s.innerHTML = ch === ' ' ? '&nbsp;' : ch; s.style.display = 'inline-block'; f.append(s); }); c.replaceWith(f); }
      else if (c.nodeType === 1) walk(c);
    });
    walk(h);
    h.style.overflow = 'hidden'; h.style.paddingBottom = '.12em'; h.style.marginBottom = '-.12em';
    gsap.from(h.querySelectorAll('.lt'), { yPercent: 110, rotate: 6, duration: 1.2, ease: 'expo.out', stagger: .045, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
  });

  /* ---- 4. parallax depth ---- */
  $$('.mosaic').forEach(m => {
    [-40, 36, -64].forEach((y, i) => { const s = m.children[i]; if (s) gsap.fromTo(s, { y: -y / 2 }, { y: y / 2, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: .6 } }); });
    $$('img', m).forEach(im => gsap.fromTo(im, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom 40%', scrub: true } }));
  });
  $$('.specs > div, .feats li, .marq').forEach(n => gsap.from(n, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 92%', once: true } }));
  $$('.ps.dark').forEach(s => gsap.fromTo(s, { scale: .96 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 35%', scrub: true } }));

  $$('.rh-img').forEach(i => gsap.to(i, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.rh', start: 'top top', end: 'bottom top', scrub: true } }));
  $$('.fr').forEach((f,k) => gsap.from(f, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', delay: (k%2)*.1, scrollTrigger: { trigger: f, start: 'top 92%', once: true } }));

  /* ---- 5. overview / gallery clip reveals ---- */
  ScrollTrigger.batch('.cat .im', { start: 'top 94%', once: true, onEnter: b => gsap.fromTo(b, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.out', stagger: .07 }) });

  /* ---- 6. velocity marquee band ---- */
  $$('.band').forEach(b => {
    const t = b.querySelector('.bt'); if (!t) return;
    let x = 0, last = scrollY, v = 0, dir = b.dataset.dir === 'r' ? 1 : -1;
    gsap.ticker.add(() => {
      v += ((scrollY - last) - v) * .1; last = scrollY;
      x += dir * (.7 + Math.min(Math.abs(v) * .35, 14)) * (v < 0 ? -1 : 1) * (v === 0 ? 1 : 1);
      const w = t.scrollWidth / 2; if (x <= -w) x += w; if (x > 0) x -= w;
      t.style.transform = `translate3d(${x}px,0,0) skewX(${Math.max(-8, Math.min(8, -v * .15))}deg)`;
    });
  });
})();
