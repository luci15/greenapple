(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none), (max-width: 800px)').matches;
  gsap.registerPlugin(ScrollTrigger);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const el = id === '#top' ? document.body : document.querySelector(id);
    if (!el) return; e.preventDefault();
    const y = id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - 10;
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav'), links = [...document.querySelectorAll('#pill a')];
  /* glass settles continuously with scroll: --p 0 → 1 between the hero's lower half and the first section, 'solid' at the end */
  const setNav = q => { const p = q * q * (3 - 2 * q); nav.style.setProperty('--p', p.toFixed(3)); nav.classList.toggle('solid', q >= .999); };
  ScrollTrigger.create({ trigger: '#bento', start: 'top 60%', end: 'top 8%', onUpdate: s => setNav(s.progress), onRefresh: s => setNav(s.progress) });
  ['#top', '#products', '#about', '#projects', '#contact'].forEach((id, i) => ScrollTrigger.create({
    trigger: id, start: 'top 45%', end: 'bottom 45%', onToggle: s => { if (s.isActive) links.forEach((l, k) => l.classList.toggle('on', k === i)); }
  }));

  /* ---------- hero intro + parallax ---------- */
  const fh = document.querySelector('.fhero');
  if (!reduce) {
    gsap.from('.fhero .bg', { scale: 1.14, duration: 2.2, ease: 'expo.out' });
    gsap.from('.fhero h1 .ln > span > *', { yPercent: 115, duration: 1.3, ease: 'power4.out', stagger: .09, delay: .15 });
    gsap.from('.fhero svg.sh *', { opacity: 0, duration: 1.2, stagger: .06, delay: .7 });
    gsap.from('.pill, .logo, .scrollcue', { opacity: 0, y: -12, duration: 1, stagger: .08, delay: .5, ease: 'power3.out' });
    gsap.to('.fhero .bg', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: fh, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.fhero h1', { yPercent: -14, opacity: .2, ease: 'none', scrollTrigger: { trigger: fh, start: 'top top', end: 'bottom 30%', scrub: true } });
    gsap.from('.cell', { opacity: 0, y: 40, duration: 1.1, stagger: .09, ease: 'power3.out', scrollTrigger: { trigger: '#bento', start: 'top 85%' } });
  }

  /* ================= HERO ================= */
  const hero = document.querySelector('.hero');
  const cols = [...hero.querySelectorAll('.col')];
  const ov = hero.querySelector('.ov'), ia = ov.querySelector('.ia'), ib = ov.querySelector('.ib');
  const t1 = ov.querySelector('.t1'), t2 = ov.querySelector('.t2'), otext = ov.querySelector('.ov-text'), ohint = ov.querySelector('.ov-hint');
  const peek = hero.querySelector('.peek'), peekImg = peek.querySelector('img');
  const star = document.querySelector('.star');
  const panels = cols.map(c => ({ img: c.dataset.img, a: c.dataset.t1, b: c.dataset.t2, text: c.dataset.text }));
  let cur = -1, open = false, busy = false, mx = innerWidth / 2, my = innerHeight / 2;

  const rectInset = i => {
    const h = hero.getBoundingClientRect(), r = cols[i].getBoundingClientRect();
    return `inset(${r.top - h.top}px ${h.right - r.right}px ${h.bottom - r.bottom}px ${r.left - h.left}px)`;
  };
  const hoverSet = i => { cols.forEach((c, k) => c.classList.toggle('on', k === i)); hero.dataset.h = i + 1; };
  const hoverClear = () => { cols.forEach(c => c.classList.remove('on')); hero.dataset.h = 0; };

  if (!touch) {
    cols.forEach((c, i) => c.addEventListener('mouseenter', () => { if (!open) hoverSet(i); }));
    hero.querySelector('.cols').addEventListener('mouseleave', () => { if (!open) hoverClear(); });
  }

  // cursor star + peek follow
  const sx = gsap.quickTo(star, 'x', { duration: .35, ease: 'power3' }), sy = gsap.quickTo(star, 'y', { duration: .35, ease: 'power3' });
  const px = gsap.quickTo(peek, 'x', { duration: .7, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: .7, ease: 'power3' });
  const follow = e => {
    const h = hero.getBoundingClientRect();
    mx = e.clientX - h.left; my = e.clientY - h.top;
    sx(e.clientX); sy(e.clientY);
    const pk = peek.offsetWidth || 150;
    px(mx - 6); py(my - pk * .62);
  };
  if (!touch) {
    hero.addEventListener('mousemove', follow);
    hero.addEventListener('mouseenter', e => { follow(e); gsap.set(star, { x: e.clientX, y: e.clientY }); gsap.to(star, { opacity: 1, duration: .3 }); });
    hero.addEventListener('mouseleave', () => { gsap.to(star, { opacity: 0, duration: .3 }); if (!open) hoverClear(); });
    gsap.ticker.add(() => { star.firstElementChild.style.transform = `rotate(${(performance.now() / 40) % 360}deg)`; });
  }

  const setPanel = j => {
    cur = j;
    const p = panels[j], n = panels[(j + 1) % panels.length];
    t1.textContent = p.a; t2.textContent = p.b; otext.textContent = p.text;
    peekImg.src = n.img;
  };

  const expand = i => {
    if (busy || open) return; busy = open = true;
    setPanel(i); ia.src = panels[i].img; gsap.set(ib, { clipPath: 'circle(0px at 50% 50%)' });
    hero.classList.add('open'); hoverClear(); hero.dataset.h = 0; hero.classList.add('open');
    gsap.set(ov, { visibility: 'visible', clipPath: rectInset(i) });
    gsap.set(ia, { scale: 1.2 });
    gsap.set([t1, t2], { yPercent: 110 }); gsap.set([otext, ohint], { opacity: 0, y: 18 });
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    tl.to(ov, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1.1, ease: 'expo.inOut' }, 0)
      .to(ia, { scale: 1, duration: 1.6, ease: 'expo.out' }, 0.05)
      .to([t1, t2], { yPercent: 0, duration: .9, ease: 'power4.out', stagger: .08 }, .65)
      .to([otext, ohint], { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .1 }, .8);
    if (!touch) { peek.style.visibility = 'visible'; tl.fromTo(peek, { scale: 0 }, { scale: 1, duration: .7, ease: 'back.out(1.6)' }, .9); }
  };

  const collapse = () => {
    if (busy || !open) return; busy = true;
    const i = Math.max(0, cur);
    hero.classList.remove('open');
    const tl = gsap.timeline({ onComplete: () => { gsap.set(ov, { visibility: 'hidden' }); open = busy = false; if (!touch) { const k = cols.findIndex(c => c.matches(':hover')); if (k > -1) hoverSet(k); } } });
    tl.to(peek, { scale: 0, duration: .4, ease: 'power3.in', onComplete: () => { peek.style.visibility = 'hidden'; } }, 0)
      .to([otext, ohint, t1, t2], { opacity: 0, duration: .3 }, 0)
      .to(ov, { clipPath: rectInset(i), duration: 1, ease: 'expo.inOut' }, .1);
  };

  const next = () => {
    if (busy) return; busy = true;
    const j = (cur + 1) % panels.length, h = hero.getBoundingClientRect();
    const r = Math.hypot(h.width, h.height);
    ib.src = panels[j].img;
    gsap.set(ib, { clipPath: `circle(0px at ${mx}px ${my}px)`, scale: 1.12 });
    const tl = gsap.timeline({ onComplete: () => {
      ia.src = panels[j].img; gsap.set(ib, { clipPath: 'circle(0px at 50% 50%)' }); busy = false;
    } });
    tl.to([t1, t2], { yPercent: -110, duration: .45, ease: 'power3.in', stagger: .04 }, 0)
      .to(otext, { opacity: 0, y: -10, duration: .35 }, 0)
      .to(ib, { clipPath: `circle(${r}px at ${mx}px ${my}px)`, scale: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .add(() => { setPanel(j); gsap.set([t1, t2], { yPercent: 110 }); gsap.set(otext, { y: 18 }); }, .5)
      .to([t1, t2], { yPercent: 0, duration: .8, ease: 'power4.out', stagger: .07 }, .55)
      .to(otext, { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }, .7);
  };

  hero.addEventListener('click', e => {
    if (e.target.closest('.h-btn')) return;
    if (open) { e.target.closest('.peek') ? next() : collapse(); return; }
    const c = e.target.closest('.col'); if (c) expand(cols.indexOf(c));
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') collapse(); });
  // scrolling away from an opened panel quietly closes it
  ScrollTrigger.create({ trigger: hero, start: 'bottom 40%', onEnter: () => { if (open && !busy) collapse(); } });

  // panel intro
  if (!reduce) gsap.from('.hero .lab i, .h-main h2 i', { yPercent: 110, duration: 1.1, stagger: .05, ease: 'power4.out', scrollTrigger: { trigger: '.hero', start: 'top 80%' } });

  /* ---------- helpers ---------- */
  const splitWords = el => {
    const frag = document.createDocumentFragment();
    const wrap = (txt, into) => txt.split(/(\s+)/).forEach(w => {
      if (!w) return; if (/^\s+$/.test(w)) { into.appendChild(document.createTextNode(' ')); return; }
      const s = document.createElement('span'); s.className = 'w'; s.textContent = w; into.appendChild(s);
    });
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) wrap(n.textContent, frag);
      else { const c = n.cloneNode(false); wrap(n.textContent, c); frag.appendChild(c); }
    });
    el.textContent = ''; el.appendChild(frag);
  };

  const C = window.GA_CONTENT; // injected by /content.js when served by server.js; absent on a plain static host
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // admin-written text is escaped before it goes into HTML

  /* ---------- counters ---------- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '', plain = el.dataset.group === '0';
    const fmt = v => (plain ? String(v) : v.toLocaleString('en-IN')) + suf;
    if (reduce) return;
    const o = { v: 0 }; el.textContent = fmt(0);
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(Math.round(o.v)); } }) });
  });

  /* ---------- products ---------- */
  const P = [
    ['Vito', 'HPL', 'Durable 8×4 ft engineered HPL surfaces (3–15 mm).', 'vito'],
    ['Vita', 'Ultra-slim tiles', 'Lightweight 4×2 ft ultra-slim tiles (3–5 mm).', 'vita'],
    ['Vero', 'WPC', 'Durable, low-maintenance WPC planks built for outdoors.', 'vero'],
    ['UV Boards', 'Fibre cement', 'Realistic wood-finish 8×4 ft fibre cement ceilings (6 mm).', 'uv'],
    ['Stone Boards', 'Dry cladding', 'Featherlight 4 mm stone-resin dry cladding (4×2, 8×4 ft).', 'stone'],
    ['Colorant Boards', 'Exterior cladding', 'Through-coloured 9 mm exterior cladding panels (8×4 ft).', 'colorant'],
    ['Aero', 'Soffit', 'Lightweight PVC soffit panels built to last (10 ft).', 'aero'],
    ['Armor', 'Parking tiles', 'Impact-resistant parking tiles engineered at 9 and 15 mm.', 'armor'],
    ['Tessora', 'Pool tiles', 'Architectural swimming pool tiles.', 'tessora'],
    ['Nex Clad', 'Facade system', 'Engineered 12 mm and 15 mm facade system tiles (4×2 ft).', 'nexclad'],
    ['Thin Clad', 'Natural marble', 'Lightweight natural marble reinforced with honeycomb backing.', 'thinclad'],
    ['Nardo Quartz', 'FRP panels', 'Customisable perforated FRP panels for exterior facades.', 'nardo'],
    ['Eco Stone', 'Concrete stone', 'Precision-moulded concrete stone blocks curated for seamless wall cladding.', 'ecostone'],
    ['Flexi Clay', 'Clay panels', 'Bendable architectural clay panels (4×2 to 10×4 ft).', 'flexiclay'],
    ['Flexi Stone', 'Resin-backed stone', 'Ultra-thin 2.5 mm resin-backed natural stone (4×2, 8×4 ft).', 'flexistone'],
    ['Corton Steel', 'Facade panels', 'European-inspired weathered-rust 8×4 ft facade panels.', 'corton'],
    ['Clay Bond', 'Adhesive', 'Engineered powder and liquid adhesive system for tiles and Flexi Clay.', 'claybond'],
    ['Iron Bond', 'Adhesive', 'High-strength hybrid PU adhesive for universal surface bonding.', 'ironbond']
  ];
  const FEAT = ['Vito', 'Vero', 'Stone Boards', 'Nex Clad', 'Flexi Stone', 'Aero'];
  for (let k = P.length - 1; k >= 0; k--) if (!FEAT.includes(P[k][0])) P.splice(k, 1);
  if (C && C.products) { // admin-managed products: [name, category, description, '', image]
    const live = C.products.filter(p => p.featured);
    if (live.length) P.splice(0, P.length, ...live.map(p => [p.name, p.category, p.description, '', p.image]));
  }
  const plist = document.getElementById('plist'), pv = document.getElementById('pv');
  const pcat = document.getElementById('pk-cat'), pno = document.getElementById('pk-no'), pnm = document.getElementById('pk-nm'), pds = document.getElementById('pk-ds');
  const pad = n => String(n).padStart(2, '0');
  P.forEach((p, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><span class="no">${pad(i + 1)}</span><span class="nm">${esc(p[0])}</span><span class="cat">${esc(p[1])}</span></button>`;
    plist.appendChild(li);
    const im = new Image(); im.src = p[4] || `img/${p[3]}.webp`; im.alt = p[0]; im.loading = i < 2 ? 'eager' : 'lazy'; pv.appendChild(im);
  });
  const lis = [...plist.children], pimgs = [...pv.querySelectorAll('img')];
  let pcur = -1;
  const setProd = i => {
    if (i === pcur) return;
    pimgs.forEach(m => m.classList.remove('prev'));
    if (pcur > -1) { pimgs[pcur].classList.remove('on'); pimgs[pcur].classList.add('prev'); }
    pimgs[i].classList.add('on'); pcur = i;
    lis.forEach((l, k) => l.classList.toggle('on', k === i));
    gsap.fromTo('.pcard h3, .pcard p', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .6, stagger: .05, ease: 'power3.out', overwrite: true });
    pcat.textContent = P[i][1]; pno.textContent = `${pad(i + 1)} / ${pad(P.length)}`; pnm.textContent = P[i][0]; pds.textContent = P[i][2];
  };
  setProd(0);
  const shown = document.getElementById('pmShown'); if (shown) shown.textContent = P.length;
  const pbar = document.getElementById('pmBar'); if (pbar) pbar.style.setProperty('--f', Math.min(1, P.length / 18).toFixed(3));
  lis.forEach((l, i) => {
    if (!touch) l.addEventListener('mouseenter', () => setProd(i));
    l.addEventListener('click', () => setProd(i));
  });

  /* ---------- projects ---------- */
  let J = [['Deltin Casino', 'Goa'], ['Lodha NCP', 'Mumbai'], ['Palladium Mall', 'Lower Parel'], ['Runwal', 'Mumbai'], ['Piramal', 'Mahalaxmi'], ['Della Resorts', 'Lonavala'], ['Palais Royal', 'Worli'], ['CJ House', 'Worli'], ['Rustom Jee', 'Prabhadevi'], ['Waterfront Tower', 'Colaba'], ['Radisson', 'Goa'], ['Prime Focus', 'Goregaon'], ['Tamora Hotel', 'Coimbatore'], ['Marriott Resort', 'Mahabaleshwar']];
  if (C && C.projects && C.projects.length) J = C.projects.map(p => [p.name, p.location]);
  const prj = document.getElementById('prj');
  J.forEach(j => prj.insertAdjacentHTML('beforeend', `<div class="prow"><span class="a">${esc(j[0])}</span><span class="b">${esc(j[1])}</span></div>`));
  if (!reduce) gsap.from('.prow', { opacity: 0, yPercent: 40, duration: 1, stagger: .05, ease: 'power3.out', scrollTrigger: { trigger: prj, start: 'top 85%' } });

  /* ---------- voices ---------- */
  let V = [
    ['Ar. Jayendra Patel', 'Specious Designs Architects Pvt Ltd', 'Greenapple has been our trusted partner for innovative, affordable and eco-friendly solutions, consistently delivering quality products and exceptional service.'],
    ['Ar. Saurabh Chatterjee', 'Skyline Architects', 'Greenapple offers versatile cladding solutions, innovative design possibilities, and excellent value with easy maintenance.'],
    ['Ar. Sunil Gambhani', 'Drishti Architects and Interior Designers', 'Greenapple offers a versatile range of boards, backed by a capable team that ensures creative possibilities and efficient execution.'],
    ['Ar. Vivek Bhole', 'Neo Modern Architects', "Greenapple's extensive product range, material versatility, and expert guidance make it an ideal partner for innovative and sustainable architectural projects."]
  ];
  if (C && C.testimonials && C.testimonials.length) V = C.testimonials.map(t => [t.name, t.firm, t.quote]);
  const who = document.getElementById('who'), qt = document.getElementById('qt');
  V.forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${esc(v[0])}</b><span>${esc(v[1])}</span>`; b.onclick = () => showQ(i, true); who.appendChild(b); });
  let qi = -1, qtimer;
  const showQ = (i, manual) => {
    clearTimeout(qtimer); if (i === qi && !manual) return;
    const go = () => {
      qi = i; qt.textContent = '“' + V[i][2] + '”'; splitWords(qt);
      [...who.children].forEach((b, k) => { b.classList.remove('on'); if (k === i) { void b.offsetWidth; b.classList.add('on'); } });
      gsap.fromTo(qt.querySelectorAll('.w'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .8, stagger: .015, ease: 'power3.out' });
      qtimer = setTimeout(() => showQ((i + 1) % V.length), 7000);
    };
    if (qi > -1) gsap.to(qt, { opacity: 0, duration: .25, onComplete: () => { go(); gsap.set(qt, { opacity: 1 }); } }); else go();
  };
  ScrollTrigger.create({ trigger: '.voices', start: 'top 70%', once: true, onEnter: () => showQ(0) });
  qt.textContent = '“' + V[0][2] + '”';

  /* ---------- contact ---------- */
  if (!reduce) {
    gsap.from('.cta h2', { opacity: 0, y: 50, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: '.cta', start: 'top 75%' } });
    gsap.from('.cols3 > div', { opacity: 0, y: 24, duration: 1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.cols3', start: 'top 92%' } });
  }
  addEventListener('load', () => ScrollTrigger.refresh());
})();
