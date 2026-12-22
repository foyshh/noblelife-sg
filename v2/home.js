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
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', $('h3', m).textContent);
    b.innerHTML = '<i></i>'; b.addEventListener('click', () => go(i));
    $('#bars').appendChild(b);
    const v = $('video', m);
    if (v) { v.src = v.dataset.src; v.addEventListener('ended', () => go(i + 1)); }
  });
  const bars = $$('#bars button');
  function go(i){
    i = (i + layers.length) % layers.length;
    clearTimeout(timer); elapsed = 0;
    layers.forEach((m, k) => {
      m.classList.toggle('on', k === i);
      const v = $('video', m); if (v && k !== i) v.pause();
    });
    bars.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.firstChild.style.setProperty('--p', k < i ? 1 : 0); });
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
  $('#pause').addEventListener('click', () => {
    paused = !paused; $('#pause').textContent = paused ? $('#pause').dataset.play : $('#pause').dataset.pause;
    paused ? hold() : play();
  });
  $('#pause').dataset.pause = $('#pause').textContent; $('#pause').dataset.play = ($('#playWord') || {}).textContent || 'Play';
  if (calm) $('#pause').textContent = $('#pause').dataset.play;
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
    $('#bar img').src = p.dataset.cut; $('#bar span').innerHTML = `<b>${p.dataset.name}</b>${p.dataset.price}`;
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
    const sl = $$('.sl', p), th = $$('.th button', p), count = $('.count', p);
    let at = 0;
    const to = (n) => {
      n = (n + sl.length) % sl.length; if (n === at) return;
      const d = n > at ? 1 : -1; p.style.setProperty('--d', d);
      sl[at].classList.remove('on'); sl[at].classList.add('was');
      const old = sl[at]; setTimeout(() => old.classList.remove('was'), 900);
      sl.forEach(s => { const v = $('video', s); if (v) v.pause(); });
      at = n; sl[at].classList.add('on');
      const v = $('video', sl[at]); if (v) { v.currentTime = 0; v.play().catch(() => {}); }
      th.forEach((b, k) => b.setAttribute('aria-pressed', k === at));
      count.textContent = `${at + 1} / ${sl.length}`;
    };
    // auto-play: photos hold 4 s, videos play to the end; any tap or hover pauses it for a while
    p._tick = () => { const v = $('video', sl[at]); if (!v || v.ended || v.paused) to(at + 1); };
    sl.forEach(s => { const v = $('video', s); if (v) v.addEventListener('ended', () => { if (autoOK()) to(at + 1); }); });
    $('.gal', p).addEventListener('pointerenter', () => hover = true);
    $('.gal', p).addEventListener('pointerleave', () => hover = false);
    ['.next', '.prev'].forEach(q => $(q, p).addEventListener('click', touched));
    th.forEach(b => b.addEventListener('click', touched));
    $('.gal', p).addEventListener('touchstart', touched, { passive: true });
    $('.next', p).addEventListener('click', () => to(at + 1));
    $('.prev', p).addEventListener('click', () => to(at - 1));
    th.forEach((b, k) => b.addEventListener('click', () => to(k)));
    let x0 = null;
    $('.gal', p).addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
    $('.gal', p).addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) to(at + (dx < 0 ? 1 : -1)); x0 = null; });
    $('.safe', p).addEventListener('click', () => {
      const d = $('#safety');
      $('h3', d).textContent = $('.safety-src h4', p).textContent;
      $('div', d).innerHTML = $('.safety-src div', p).innerHTML;
      d.showModal();
    });
  });

  // 3b. Chlorella background: soft round cells drifting at different depths (drawn, so it is light and always sharp)
  const chlEl = $('#chlorella'), steps = $$('#chlorella .step'), ct = $('#chlorella .ct');
  let lastCur = -1, cellsOn = false;
  if (chlEl) chlEl.style.setProperty('--n', steps.length);
  (function cells() {
    const c = $('#cells'); if (!c) return;
    const g = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, pts = [];
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = Array.from({length: Math.round(W * H / 16000)}, () => {
        const z = Math.random();
        return {x: Math.random() * W, y: Math.random() * H, z, r: 4 + z * z * 34, vx: (Math.random() - .5) * .12 * (.3 + z), vy: (-.05 - Math.random() * .12) * (.3 + z), ph: Math.random() * 6.3};
      }).sort((a, b) => a.z - b.z);
    };
    const paint = t => {
      g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'copy'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      for (const p of pts) {
        if (!still) { p.x += p.vx; p.y += p.vy + Math.sin(t / 2400 + p.ph) * .05; if (p.y < -60) p.y = H + 60; if (p.x < -60) p.x = W + 60; if (p.x > W + 60) p.x = -60; }
        const a = .18 + p.z * .55, gr = g.createRadialGradient(p.x - p.r * .3, p.y - p.r * .3, p.r * .1, p.x, p.y, p.r);
        gr.addColorStop(0, 'rgba(196,236,160,' + a + ')'); gr.addColorStop(.55, 'rgba(92,170,92,' + (a * .8) + ')'); gr.addColorStop(1, 'rgba(40,110,60,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
        if (p.z > .75) { g.strokeStyle = 'rgba(210,245,180,' + ((p.z - .75) * .9) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, p.r * .82, 0, 6.2832); g.stroke(); }
      }
    };
    size(); addEventListener('resize', size); paint(0);
    if (!still) (function loop(t) { if (cellsOn) paint(t); requestAnimationFrame(loop); })(0);
  })();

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
    cellsOn = chl.top < h && chl.bottom > 0;
    // sideways story: each slide holds, then glides to the next
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const n = steps.length, p = clamp(-chl.top / Math.max(1, chl.height - h)), seg = p * (n - 1), i = Math.min(n - 2, Math.floor(seg)), f = seg - i;
      const e = (t => t * t * (3 - 2 * t))(clamp((f - .3) / .4));
      const x = n > 1 ? i + e : 0, cur = Math.round(x);
      chlEl.style.setProperty('--x', x.toFixed(4)); chlEl.style.setProperty('--p', p.toFixed(3));
      if (cur !== lastCur) { lastCur = cur; ct.textContent = (cur + 1) + ' / ' + n; steps[cur].classList.add('in'); }
    }
    const r = $('#range').getBoundingClientRect();
    panels.forEach((p, i) => { const v = $('.sl.on video', p); if (v) playIf(v, i === prod && r.top < h && r.bottom > 0); });
    $('#bar').classList.toggle('on', scrollY > h * .9 && !(r.top < h * .5 && r.bottom > h * .5) && $('.site-foot').getBoundingClientRect().top > h);
  }
  showProduct(0);

  // 6. Twenty years: boxes come in one after another and the numbers count up
  const facts = $('#facts');
  [...facts.children].forEach((d, k) => d.style.setProperty('--i', k));
  const counts = [...facts.querySelectorAll('b')].map(b => ({ b, to: +b.textContent, from: +b.textContent === 2006 ? 1990 : 0 })).filter(c => !isNaN(c.to));
  counts.forEach(c => { if (!calm) c.b.textContent = c.from; });
  new IntersectionObserver((es, ob) => es.forEach(e => {
    if (!e.isIntersecting) return;
    ob.disconnect(); facts.classList.add('in');
    if (calm) { counts.forEach(c => c.b.textContent = c.to); return; }
    const t0 = performance.now(), D = 1800;
    (function step(now){
      counts.forEach((c, i) => { const f = 1 - Math.pow(1 - clamp((now - t0 - i * 130) / D), 4); c.b.textContent = Math.round(c.from + (c.to - c.from) * f); });
      if (now - t0 < D + counts.length * 130) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .35 }).observe(facts);

  addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
  addEventListener('resize', draw);
  draw();
})();
