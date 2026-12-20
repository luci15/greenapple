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
  /* phone: width of the folded pill (current page + Contact), measured on an offscreen copy, so the scroll morph ends exactly on it */
  const nav = pill.closest('.nav');
  const measure = () => {
    if (!nav || !nav.classList.contains('morph') || !matchMedia('(max-width:760px)').matches) return;
    const box = document.createElement('header');
    box.className = 'nav solid';
    box.style.cssText = 'position:fixed;left:-9999px;top:0;right:auto;width:max-content;padding:0;visibility:hidden;pointer-events:none';
    const copy = pill.cloneNode(true);
    box.appendChild(copy); document.body.appendChild(box);
    const w = Math.ceil(copy.getBoundingClientRect().width);
    box.remove();
    if (w) nav.style.setProperty('--w1', w + 'px');
  };
  measure();
  place(false);
  new MutationObserver(list => { if (list.some(m => m.target !== ind)) { measure(); place(true); } }).observe(pill, { attributes: true, attributeFilter: ['class'], subtree: true });
  if (window.ResizeObserver) new ResizeObserver(() => place(false)).observe(pill);
  addEventListener('resize', () => { measure(); place(false); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); place(false); });
  addEventListener('load', () => place(false));
})();
