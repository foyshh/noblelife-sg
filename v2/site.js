// Noble Life prototype: shared behaviour for every page
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Cart count, kept across pages (prototype only, nothing is ordered)
  const KEY = 'nl-proto-cart';
  const count = () => +(localStorage.getItem(KEY) || 0);
  const word = id => ($('#' + id) || {}).textContent;
  const show = () => { const c = $('#cart'); if (c) c.textContent = `${word('w-cart') || 'Cart'} (${count()})`; };
  window.addToCart = (n = 1, btn) => {
    localStorage.setItem(KEY, count() + n); show();
    if (btn) { const was = btn.textContent; btn.textContent = word('w-added') || 'Added'; setTimeout(() => btn.textContent = was, 1400); }
  };
  show();
  $$('[data-add]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); addToCart(1, b); }));

  // Header line once the page moves; phone menu
  const head = $('header');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = $('#menuBtn'), nav = $('header nav');
  if (menu) menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; });

  // Product page: gallery and quantity
  const main = $('.gallery .main');
  $$('.thumbs button').forEach(b => b.addEventListener('click', () => {
    $$('.thumbs button').forEach(x => x.setAttribute('aria-pressed', x === b));
    main.replaceChildren(b.dataset.video
      ? Object.assign(document.createElement('video'), { src: b.dataset.video, muted: true, loop: true, autoplay: true, playsInline: true })
      : Object.assign(document.createElement('img'), { src: b.dataset.src, alt: b.dataset.alt || '' }));
  }));
  const q = $('.qty');
  if (q) {
    let n = 1; const out = $('.step span', q);
    $('.minus', q).addEventListener('click', () => { n = Math.max(1, n - 1); out.textContent = n; });
    $('.plus', q).addEventListener('click', () => { n = Math.min(20, n + 1); out.textContent = n; });
    $('.btn', q).addEventListener('click', e => addToCart(n, e.currentTarget));
  }

  // Prototype form: never sends
  $$('form.ask-form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const b = $('button', f); b.textContent = 'Prototype: not sent'; setTimeout(() => b.textContent = 'Send', 1800);
  }));
})();

// About: the timeline moves sideways as you scroll down
(() => {
  const tl = document.querySelector('.tl'), track = tl && tl.querySelector('.tl-track');
  if (!tl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const draw = () => {
    const r = tl.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const max = Math.max(0, track.scrollWidth - track.parentElement.clientWidth + 40);
    track.style.setProperty('--tx', (p * max).toFixed(1));
  };
  addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true }); addEventListener('resize', draw); draw();
})();

// Country and language picker
(() => {
  const b = document.querySelector('.loc-btn'), p = document.querySelector('.loc-panel');
  if (!b) return;
  b.addEventListener('click', e => { e.stopPropagation(); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); });
  document.addEventListener('click', e => { if (!p.hidden && !p.contains(e.target)) { p.hidden = true; b.setAttribute('aria-expanded', false); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !p.hidden) { p.hidden = true; b.focus(); } });
})();
// Where we are: tap a pin to open its card (hover works on desktop)
document.querySelectorAll('.pin button').forEach(b => b.addEventListener('click', e => {
  const p = b.parentElement, was = p.classList.contains('open');
  document.querySelectorAll('.pin.open').forEach(x => { x.classList.remove('open'); x.querySelector('button').setAttribute('aria-expanded', 'false'); });
  if (!was) { p.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
  const m = document.querySelector('.mcard'); if (m && innerWidth < 700) { m.hidden = was; m.innerHTML = was ? '' : p.querySelector('.card').innerHTML; }
  e.stopPropagation();
}));
document.addEventListener('click', e => { if (!e.target.closest('.pin')) document.querySelectorAll('.pin.open').forEach(x => x.classList.remove('open')); });
