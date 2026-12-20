/* Nav: a single glass highlight that glides to the current page link (all pages) */
(() => {
  const pill = document.querySelector('nav.pill');
  if (!pill) return;
  const ind = document.createElement('span');
  ind.className = 'ind'; ind.setAttribute('aria-hidden', 'true');
  pill.prepend(ind);
  const place = animate => {
    const on = pill.querySelector('a.on');
    if (!on || !on.offsetWidth) { if (ind.classList.contains('rdy')) ind.classList.remove('rdy'); return; }
    if (!animate) ind.style.transition = 'none';
    ind.style.setProperty('--x', on.offsetLeft + 'px');
    ind.style.setProperty('--w', on.offsetWidth + 'px');
    ind.style.setProperty('--t', on.offsetTop + 'px');
    ind.style.setProperty('--h', on.offsetHeight + 'px');
    if (!ind.classList.contains('rdy')) ind.classList.add('rdy');
    if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
  };
  place(false);
  new MutationObserver(list => { if (list.some(m => m.target !== ind)) place(true); }).observe(pill, { attributes: true, attributeFilter: ['class'], subtree: true });
  if (window.ResizeObserver) new ResizeObserver(() => place(false)).observe(pill);
  addEventListener('resize', () => place(false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(false));
  addEventListener('load', () => place(false));
})();
