// Home page: opening slideshow, montage, chlorella story, the range and the buy bar
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  // 1. Opening: one picture fades into the next every 5 seconds
  const slides = $$('.slides picture');
  let slide = 0;
  if (!calm) setInterval(() => {
    if (scrollY > innerHeight) return;
    slides[slide].classList.remove('on'); slide = (slide + 1) % slides.length; slides[slide].classList.add('on');
  }, 5000);

  // 2. Montage: each scene plays once, then the next comes on; stills hold for a few seconds
  const layers = $$('.m'), HOLD = 4500, words = $('#mwords');
  let cur = -1, paused = calm, running = false, timer = 0, started = 0, elapsed = 0;
  layers.forEach((m, i) => {
    const b = document.createElement('span');
    b.innerHTML = '<i></i>';
    $('#bars').appendChild(b);
    const v = $('video', m);
    if (v) { v.src = v.dataset.src; v.addEventListener('ended', () => go(i + 1)); }
  });
  const bars = $$('#bars span');
  function go(i){
    i = (i + layers.length) % layers.length;
    clearTimeout(timer); elapsed = 0;
    layers.forEach((m, k) => {
      m.classList.toggle('on', k === i);
      const v = $('video', m); if (v && k !== i) v.pause();
    });
    bars.forEach((b, k) => { b.classList.toggle('on', k === i); b.firstChild.style.setProperty('--p', k < i ? 1 : 0); });
    if (cur !== i) {
      words.classList.add('out');
      setTimeout(() => { $('h2', words).textContent = $('h3', layers[i]).textContent; $('p', words).textContent = $('.cap p', layers[i]).textContent; words.classList.remove('out'); }, cur < 0 ? 0 : 450);
    }
    cur = i;
    const v = $('video', layers[i]); if (v) v.currentTime = 0;
    play();
  }
  function play(){
    if (!running || paused) return;
    const v = $('video', layers[cur]);
    if (v) v.play().catch(() => {});
    else { started = performance.now(); timer = setTimeout(() => go(cur + 1), HOLD - elapsed); }
  }
  function hold(){
    clearTimeout(timer);
    const v = layers[cur] && $('video', layers[cur]);
    if (v) v.pause(); else if (started) elapsed += performance.now() - started;
    started = 0;
  }
  (function tick(){
    if (cur >= 0) {
      const v = $('video', layers[cur]);
      const p = v ? (v.duration ? v.currentTime / v.duration : 0) : (elapsed + (started ? performance.now() - started : 0)) / HOLD;
      bars[cur].firstChild.style.setProperty('--p', clamp(p).toFixed(3));
    }
    requestAnimationFrame(tick);
  })();
  go(0); hold();

  // 3. Chlorella: each step rises in as it reaches the middle of the screen; years count up
  const stepIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.classList.contains('in')) return;
    e.target.classList.add('in');
    const b = $('b[data-n]', e.target);
    if (b && !calm) {
      const to = +b.dataset.n, from = to - 60, t0 = performance.now();
      (function step(now){ const k = clamp((now - t0) / 1400), f = 1 - Math.pow(1 - k, 4); b.textContent = Math.round(from + (to - from) * f); if (k < 1) requestAnimationFrame(step); })(t0);
    }
  }), { rootMargin: '-30% 0px -30% 0px' });
  $$('#chlorella .step').forEach(s => stepIO.observe(s));

  // 4. The range: tabs switch products; each product has a slideshow with next and back
  const tabs = $$('.tabs button'), panels = $$('.panel');
  let prod = 0;
  function showProduct(i, focus){
    prod = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; p.classList.toggle('in', k === i); });
    if (focus) tabs[i].focus();
    const p = panels[i];
    barTo(i);
    draw();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showProduct(i));
    t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) showProduct((i + d + tabs.length) % tabs.length, true); });
  });
  let hover = false, lastTouch = 0;
  const touched = () => lastTouch = Date.now();
  const autoOK = () => { const r = $('#range').getBoundingClientRect(); return !hover && Date.now() - lastTouch > 8000 && r.top < innerHeight * .6 && r.bottom > innerHeight * .4 && !document.hidden; };
  setInterval(() => { if (autoOK() && panels[prod] && panels[prod]._tick) panels[prod]._tick(); }, 4000);
  panels.forEach(p => {
    const sl = $$('.sl', p), th = $$('.th i', p);
    let at = 0;
    const to = (n) => {
      n = (n + sl.length) % sl.length; if (n === at) return;
      const d = n > at ? 1 : -1; p.style.setProperty('--d', d);
      sl[at].classList.remove('on'); sl[at].classList.add('was');
      const old = sl[at]; setTimeout(() => old.classList.remove('was'), 900);
      sl.forEach(s => { const v = $('video', s); if (v) v.pause(); });
      at = n; sl[at].classList.add('on');
      const v = $('video', sl[at]); if (v) { v.currentTime = 0; v.play().catch(() => {}); }
      th.forEach((b, k) => b.classList.toggle('on', k === at));
    };
    // auto-play: photos hold 4 s, videos play to the end; any tap or hover pauses it for a while
    p._tick = () => { const v = $('video', sl[at]); if (!v || v.ended || v.paused) to(at + 1); };
    sl.forEach(s => { const v = $('video', s); if (v) v.addEventListener('ended', () => { if (autoOK()) to(at + 1); }); });
    $('.gal', p).addEventListener('pointerenter', () => hover = true);
    $('.gal', p).addEventListener('pointerleave', () => hover = false);
    $('.gal', p).addEventListener('touchstart', touched, { passive: true });
    $('.gal', p).addEventListener('click', () => { touched(); to(at + 1); });
    let x0 = null;
    $('.gal', p).addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
    $('.gal', p).addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) to(at + (dx < 0 ? 1 : -1)); x0 = null; });
    $('.pinfo', p).addEventListener('click', () => {
      const d = $('#safety');
      $('h3', d).textContent = $('.info-src h4', p).textContent;
      $('div', d).innerHTML = $('.info-src div', p).innerHTML;
      d.showModal();
    });
    $('.safe', p).addEventListener('click', () => {
      const d = $('#safety');
      $('h3', d).textContent = $('.safety-src h4', p).textContent;
      $('div', d).innerHTML = $('.safety-src div', p).innerHTML;
      d.showModal();
    });
  });

  // 3b. Chlorella film: the footage for the part of the story in view fades in; only that clip plays
  const chlEl = $('#chlorella'), steps = $$('#chlorella .step'), ct = $('#chlorella .ct'), films = $$('#chlorella .fv');
  let lastCur = -1, chlSeen = false;
  function film(i){
    films.forEach((v, k) => {
      const on = k === Math.min(i, films.length - 1);
      if (on && !v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.src; }
      if (k === i + 1 && !v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.src; }   // get the next one ready
      v.classList.toggle('on', on);
      if (on && chlSeen && !calm) v.play().catch(() => {}); else v.pause();
    });
  }

  // 5. On scroll: the montage steps back as the chlorella story covers it; videos play only when seen
  const playIf = (v, on) => { if (on && !paused) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };
  function draw(){
    const h = innerHeight;
    const chl = $('#chlorella').getBoundingClientRect();
    const k = clamp(1 - chl.top / h);
    $('#montage').style.setProperty('--k', calm ? 0 : k.toFixed(3));
    const mon = $('.stack').getBoundingClientRect();
    const montageSeen = mon.top < h * .5 && chl.top > h * .35;
    if (montageSeen && !running) { running = true; play(); }
    if (!montageSeen && running) { running = false; hold(); }
    const seen = chl.top < h * .9 && chl.bottom > 0;
    // the story step nearest the middle of the screen picks the footage
    let cur = 0;
    steps.forEach((s, k) => { if (s.getBoundingClientRect().top < h * .55) cur = k; });
    chlEl.style.setProperty('--p', clamp(-chl.top / Math.max(1, chl.height - h)).toFixed(3));
    if (cur !== lastCur || seen !== chlSeen) { chlSeen = seen; lastCur = cur; ct.textContent = (cur + 1) + ' / ' + steps.length; film(cur); }
    const yr = $('#years').getBoundingClientRect();
    if (!calm && yr.top < h && yr.bottom > 0) $('#years').style.setProperty('--y', ((h - yr.top) / (h + yr.height)).toFixed(3));
    const r = $('#range').getBoundingClientRect();
    panels.forEach((p, i) => { const v = $('.sl.on video', p); if (v) playIf(v, i === prod && r.top < h && r.bottom > 0); });
    const phoneStory = innerWidth <= 760 && $('.stack').getBoundingClientRect().bottom > h * .5;   // on phones the card would cover the story
    $('#bar').classList.toggle('on', !phoneStory && scrollY > h * .9 && !(r.top < h * .5 && r.bottom > h * .5) && $('.site-foot').getBoundingClientRect().top > h);
  }
  showProduct(0);
  // The little product card at the bottom right: cycles through the four, each one slides up and
  // tucks behind as the next rises into place. Pauses while the pointer is on it.
  function barTo(i){
    const bar = $('#bar'); if (!bar) return;
    if (!bar.dataset.built) {
      const tpl = $('.it', bar), its = panels.map(p => { const it = tpl.cloneNode(true);
        $('img', it).src = p.dataset.cut; $('button', it).dataset.add = p.dataset.slug;
        $('span', it).innerHTML = `<b>${p.dataset.name}</b>${p.dataset.price}`; return it; });
      tpl.remove(); its.forEach(it => bar.appendChild(it)); bar.dataset.built = 1;
      its.forEach(it => $('button', it).addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); addToCart(e.currentTarget.dataset.add, 1, e.currentTarget); }));
      bar.addEventListener('pointerenter', () => bar.dataset.hold = 1); bar.addEventListener('pointerleave', () => delete bar.dataset.hold);
      setInterval(() => { if (!bar.dataset.hold && bar.classList.contains('on') && !document.hidden) barTo((+bar.dataset.at + 1) % panels.length); }, 3800);
    }
    const its = $$('.it', bar), was = +(bar.dataset.at ?? -1);
    if (was === i) return;
    its.forEach((it, k) => { it.classList.toggle('on', k === i); it.classList.toggle('out', k === was); it.setAttribute('aria-hidden', k !== i); $('button', it).tabIndex = k === i ? 0 : -1; });
    bar.dataset.at = i;
  }

  // 6. Twenty years: boxes come in one after another and the numbers count up
  const facts = $('#facts');
  [...facts.children].forEach((d, k) => d.style.setProperty('--i', k));
  const counts = [...facts.querySelectorAll('b')].map(b => ({ b, to: +b.textContent, from: +b.textContent === 2006 ? 1990 : 0 })).filter(c => !isNaN(c.to));
  counts.forEach(c => { if (!calm) c.b.textContent = c.from; });
  new IntersectionObserver((es, ob) => es.forEach(e => {
    if (!e.isIntersecting) return;
    ob.disconnect(); facts.classList.add('in'); $('#years').classList.add('in20');
    if (calm) { counts.forEach(c => c.b.textContent = c.to); return; }
    const t0 = performance.now(), D = 1800;
    (function step(now){
      counts.forEach((c, i) => { const f = 1 - Math.pow(1 - clamp((now - t0 - i * 130) / D), 4); c.b.textContent = Math.round(c.from + (c.to - c.from) * f); });
      if (now - t0 < D + counts.length * 130) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .35 }).observe(facts);

  let drawQ = 0; addEventListener('scroll', () => { if (!drawQ) drawQ = requestAnimationFrame(() => { drawQ = 0; draw(); }); }, { passive: true });
  addEventListener('resize', draw);
  draw();
})();

// Music during the chlorella story only. Browsers only allow sound after the visitor has
// tapped or clicked something, so until then the small button pulses; one tap turns it on. Off stays off.
(() => {
  const a = document.getElementById('music'), b = document.getElementById('snd'), chl = document.getElementById('chlorella');
  if (!a || !b || !chl) return;
  const KEY = 'nl-music';
  let want = sessionStorage.getItem(KEY) !== 'off', zone = false, fadeT = 0;
  const fade = (to, then) => {
    clearInterval(fadeT); const step = (to - a.volume) / 20;
    fadeT = setInterval(() => { const v = a.volume + step; if ((step > 0 && v >= to) || (step <= 0 && v <= to)) { a.volume = Math.max(0, Math.min(1, to)); clearInterval(fadeT); then && then(); } else a.volume = Math.max(0, Math.min(1, v)); }, 40);
  };
  const play = () => {
    if (a.preload === 'none') { a.preload = 'auto'; }
    a.volume = a.paused ? 0 : a.volume;
    a.play().then(() => { b.setAttribute('aria-pressed', 'true'); b.classList.remove('hint'); fade(.25); })
      .catch(() => { b.setAttribute('aria-pressed', 'false'); b.classList.add('hint'); });
  };
  const stop = () => { b.setAttribute('aria-pressed', 'false'); fade(0, () => a.pause()); };
  const check = () => {
    // only while the chlorella story is on screen: stops as soon as Meet the four (the range) arrives
    const r = chl.getBoundingClientRect(), now = r.top < innerHeight * .5 && r.bottom > innerHeight * .5;
    if (now === zone) return; zone = now;
    b.classList.toggle('show', zone);
    if (zone && want) play(); else if (!zone && !a.paused) stop();
  };
  b.addEventListener('click', () => { want = a.paused; sessionStorage.setItem(KEY, want ? 'on' : 'off'); want ? play() : stop(); });
  // the first tap anywhere in the zone counts as permission
  addEventListener('pointerdown', e => { if (zone && want && a.paused && e.target !== b && !e.target.closest('#snd')) play(); }, { passive: true });
  let chkQ = 0; addEventListener('scroll', () => { if (!chkQ) chkQ = requestAnimationFrame(() => { chkQ = 0; check(); }); }, { passive: true });
  check();
})();
