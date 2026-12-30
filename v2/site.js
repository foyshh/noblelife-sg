// Smooth scrolling with Lenis (MIT, darkroom.engineering, vendor/). Off for people who ask for less motion;
// touch scrolling stays native. Pop-ups, map cards and the cart keep their own scrolling.
(() => {
  if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 860px), (pointer: coarse)').matches) return;   // phones: native scrolling with snap points
  const l = new Lenis({ autoRaf: true, lerp: 0.11, wheelMultiplier: 0.95, anchors: { offset: -70 },
    prevent: n => !!(n.closest && n.closest('dialog, .pin .card, .cart, [data-lenis-prevent]')) });
  window.lenis = l;
  // stop the page moving behind an open pop-up
  new MutationObserver(() => document.querySelector('dialog[open]') ? l.stop() : l.start())
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
})();
// Noble Life prototype: shared behaviour for every page
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Cart, kept in the browser across pages: { slug: quantity }
  const KEY = 'nl-cart';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = c => { localStorage.setItem(KEY, JSON.stringify(c)); show(); document.dispatchEvent(new Event('cart')); };
  const count = () => Object.values(read()).reduce((a, b) => a + b, 0);
  const word = id => ($('#' + id) || {}).textContent;
  const show = () => { const c = $('#cart'); if (!c) return; const n = count(); $('.n', c).textContent = n; c.classList.toggle('has', n > 0); c.setAttribute('aria-label', `${word('w-cart') || 'Cart'} (${n})`); };
  window.NLCart = { read, save, set(slug, n) { const c = read(); if (n > 0) c[slug] = n; else delete c[slug]; save(c); } };

  // The product picture flies up into the Cart button
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fly(img) {
    const cart = $('#cart'); if (!img || !cart || calm) return;
    const a = img.getBoundingClientRect(), b = cart.getBoundingClientRect();
    if (!a.width) return;
    const size = Math.min(140, Math.max(a.width, 60)), x0 = a.left + a.width / 2 - size / 2, y0 = a.top + a.height / 2 - size / 2;
    const ghost = Object.assign(document.createElement('img'), { src: img.currentSrc || img.src, alt: '' });
    ghost.className = 'fly';
    Object.assign(ghost.style, { left: x0 + 'px', top: y0 + 'px', width: size + 'px', height: size + 'px' });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (x0 + size / 2), dy = b.top + b.height / 2 - (y0 + size / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .45}px,${dy * .45 - 120}px) scale(.62)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) scale(.14)`, opacity: .2 }
    ], { duration: 900, easing: 'cubic-bezier(.45,.05,.3,1)' }).onfinish = () => {
      ghost.remove(); cart.classList.remove('bump'); void cart.offsetWidth; cart.classList.add('bump');
    };
  }
  const picFor = btn => {
    const box = btn.closest('.panel, .prod, .tile, .res, .pp, #bar, .all4');
    if (!box) return null;
    if (box.id === 'bar') return $('.it.on img', box) || $('img', box);
    return $('.sl.on img', box) || $('.sl:last-child img', box) || $('.main img', box) || $('img', box);
  };
  window.addToCart = (slugs, n = 1, btn) => {
    const c = read();
    (slugs || '').split(' ').filter(Boolean).forEach(s => c[s] = Math.min(20, (c[s] || 0) + n));
    save(c);
    if (btn) {
      fly(picFor(btn));
      const was = btn.textContent; btn.textContent = word('w-added') || 'Added'; setTimeout(() => btn.textContent = was, 1400);
    }
  };
  show();
  $$('[data-add]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); addToCart(b.dataset.add, 1, b); }));

  // Header line once the page moves; phone menu
  const head = $('header');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = $('#menuBtn'), nav = $('header nav');
  if (menu) {
    const setMenu = open => { nav.classList.toggle('open', open); head.classList.toggle('menu-open', open); menu.setAttribute('aria-expanded', open); document.documentElement.classList.toggle('no-scroll', open); if (window.lenis) open ? lenis.stop() : lenis.start(); };
    menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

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
    $('.btn', q).addEventListener('click', e => addToCart(e.currentTarget.dataset.qadd, n, e.currentTarget));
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
  let dq = 0; addEventListener('scroll', () => { if (!dq) dq = requestAnimationFrame(() => { dq = 0; draw(); }); }, { passive: true }); addEventListener('resize', draw); draw();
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

// Quiz pop-up: any [data-quiz] button or a link to #quiz opens it
(() => {
  const d = document.getElementById('quizDlg'); if (!d) return;
  const f = d.querySelector('#quiz'), steps = [...f.querySelectorAll('.qz')], back = d.querySelector('#qBack'), res = d.querySelector('#result');
  let at = 0;
  const show = n => { at = n; steps.forEach((s, k) => s.hidden = k !== n); back.hidden = n === 0; };
  const reset = () => { f.reset(); f.hidden = false; res.hidden = true; show(0); };
  const open = e => { if (e) e.preventDefault(); reset(); d.showModal(); };
  document.querySelectorAll('[data-quiz], a[href="#quiz"]').forEach(b => b.addEventListener('click', open));
  if (location.hash === '#quiz') open();
  d.querySelector('.x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  f.addEventListener('change', () => { if (at < steps.length - 1) setTimeout(() => show(at + 1), 250); else setTimeout(done, 250); });
  back.addEventListener('click', () => show(Math.max(0, at - 1)));
  function done() {
    const t = { "cryptomonadales": 0.3, "crypto-coffee": 0.2, "cleanse": 0.1, "ppars-plus": 0 };
    let care = false;
    f.querySelectorAll('input:checked').forEach(i => { const s = JSON.parse(i.dataset.s); for (const k in s) k === '_care' ? care = true : t[k] += s[k]; });
    const best = Object.keys(t).sort((a, b) => t[b] - t[a])[0];
    d.querySelectorAll('.res').forEach(r => r.hidden = r.dataset.p !== best);
    d.querySelector('.care-note').hidden = !care;
    f.hidden = true; res.hidden = false; res.classList.remove('in'); void res.offsetWidth; res.classList.add('in');
  }
  d.querySelector('#qAgain').addEventListener('click', reset);
})();

// Cart page
(() => {
  const root = document.querySelector('.cartp'); if (!root || !window.CATALOG) return;
  const $ = s => root.querySelector(s), lines = $('.lines'), C = window.CATALOG;
  // catalog paths are from the site root; country folders (/ae-en/ etc.) sit one level down
  const base = (document.querySelector('script[src*="site.js"]') || {}).src || location.href;
  const at = u => new URL(u, base).href;
  const lang = document.documentElement.lang || 'en';
  // write totals the way the page writes its prices (S$55, AED 120, 55 €)
  const tpl = (Object.values(C).map(p => p.price).find(t => /\d/.test(t)) || '');
  const money = n => { if (tpl) { const t = Number.isInteger(n) ? String(n) : n.toFixed(2); return tpl.replace(/\d[\d.,]*/, tpl.includes(',') && !tpl.includes('.') ? t.replace('.', ',') : t); } try { return new Intl.NumberFormat(lang, { style: 'currency', currency: window.CURRENCY }).format(n); } catch (e) { return window.CURRENCY + ' ' + n.toFixed(2); } };
  const w = id => (document.getElementById(id) || {}).textContent;
  function draw() {
    const cart = NLCart.read(), slugs = Object.keys(cart).filter(s => C[s]);
    root.querySelector('.cwrap').hidden = !slugs.length; $('.empty').hidden = !!slugs.length;
    let sum = 0, n = 0, unknown = false;
    lines.innerHTML = slugs.map(s => {
      const p = C[s], q = cart[s], a = parseFloat(p.amount);
      if (isNaN(a)) unknown = true; else sum += a * q; n += q;
      return `<div class="line" data-s="${s}"><a href="${p.url}"><img src="${at(p.img)}" alt=""></a>
        <div class="li"><small>${p.kind}</small><a href="${p.url}"><b>${p.name}</b></a><span>${p.price} ${w('w-each') || 'each'}</span></div>
        <div class="qty"><div class="step"><button class="minus" type="button" aria-label="One fewer">&minus;</button><span>${q}</span><button class="plus" type="button" aria-label="One more">+</button></div></div>
        <b class="lt">${isNaN(a) ? '' : money(a * q)}</b>
        <button class="link rm" type="button">${w('w-remove') || 'Remove'}</button></div>`;
    }).join('');
    root.querySelectorAll('.n').forEach(e => e.textContent = n);
    $('dd.sub').textContent = unknown ? '' : money(sum);
    // delivery: Singapore chooses home delivery or office collection; other countries arrange it with the local team
    const S = window.SHIP || {}, sg = (document.documentElement.dataset.region || 'sg') === 'sg';
    $('.ship').hidden = !sg; $('.ship-other').hidden = sg;
    const feeOf = k => { const o = S[k] || {}; if (o.fee == null) return null; return (o.free_over != null && sum >= o.free_over) ? 0 : o.fee; };
    const label = f => f == null ? w('w-calc') : f === 0 ? w('w-free') : money(f);
    root.querySelectorAll('[data-fee]').forEach(e => e.textContent = label(feeOf(e.dataset.fee)));
    const pick = sg ? ((root.querySelector('input[name=ship]:checked') || {}).value || 'deliver') : null;
    const fee = sg ? feeOf(pick) : null;
    $('.shipfee').textContent = sg ? label(fee) : w('w-calc');
    $('.tot b').textContent = unknown ? '' : money(sum + (fee || 0));
  }
  lines.addEventListener('click', e => {
    const l = e.target.closest('.line'); if (!l) return;
    const s = l.dataset.s, q = NLCart.read()[s] || 0;
    if (e.target.closest('.plus')) NLCart.set(s, Math.min(20, q + 1));
    else if (e.target.closest('.minus')) NLCart.set(s, q - 1);
    else if (e.target.closest('.rm')) NLCart.set(s, 0);
  });
  document.addEventListener('cart', draw);
  root.addEventListener('change', e => { if (e.target.name === 'ship') draw(); });
  // Checkout: HitPay hook. A small server at CHECKOUT_URL takes the cart, creates the HitPay payment
  // request with the secret key (kept on the server, never here) and returns { url } to send the shopper to.
  $('.go').addEventListener('click', async () => {
    const msg = $('.msg');
    if (!window.CHECKOUT_URL) { msg.textContent = w('w-soon'); msg.hidden = false; return; }
    try {
      const r = await fetch(window.CHECKOUT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: NLCart.read(), delivery: (root.querySelector('input[name=ship]:checked') || {}).value || 'arranged', currency: window.CURRENCY, region: document.documentElement.dataset.region || 'sg' }) });
      const j = await r.json(); if (j.url) location.href = j.url; else throw 0;
    } catch (e) { msg.textContent = w('w-soon'); msg.hidden = false; }
  });
  draw();
})();

// Header: hide while scrolling down, show again as soon as the reader scrolls up
(() => {
  let last = scrollY, ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, d = y - last;
      const menuOpen = document.querySelector('header nav.open, .loc-panel:not([hidden])');
      if (y < 80 || d < -4 || menuOpen) document.body.classList.remove('hide-head');
      else if (d > 6) document.body.classList.add('hide-head');
      if (Math.abs(d) > 4) last = y;
      ticking = false;
    });
  }, { passive: true });
})();

// Shop: each product rises in as it reaches the screen
(() => {
  const t = document.querySelectorAll('.tile'); if (!t.length) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  t.forEach(x => io.observe(x));
})();
