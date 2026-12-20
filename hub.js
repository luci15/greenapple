/* Products hub: category chips filter the 18-tile grid */
(() => {
  const grid = document.getElementById('catGrid'); if (!grid) return;
  const tiles = [...grid.children], chips = [...document.querySelectorAll('.cat-bar [data-f]')], out = document.getElementById('catN');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apply = f => {
    let n = 0;
    chips.forEach(c => { const on = c.dataset.f === f; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    const show = [];
    tiles.forEach(t => { const ok = f === 'all' || t.dataset.g === f; t.hidden = !ok; if (ok) { n++; show.push(t); } });
    out.textContent = `${n} of ${tiles.length}`;
    const ims = show.map(t => t.querySelector('.im'));
    if (window.gsap) {
      gsap.set(ims, { clearProps: 'clipPath' });
      if (!calm) gsap.fromTo(show, { opacity: 0, y: 16, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'power3.out', stagger: .025, overwrite: 'auto', clearProps: 'opacity,transform' });
    }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  chips.forEach(c => c.addEventListener('click', () => apply(c.dataset.f)));
  const h = location.hash.slice(1), want = chips.find(c => c.dataset.f === h);
  if (want && h !== 'all') apply(h);
})();
