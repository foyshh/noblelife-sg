/* Where we are: a globe made only of dots. The dots fly in and form the world, routes run out from Singapore as light,
   a target closes on each office and the distance counts up. Drag it, or pick a region. The region names turn like an
   airport board. Adapted from Slate's Straits MedTech globe (Foyshal's own code), in Noble Life's colours on the plain page. */
(() => {
const world = document.getElementById('world'); if (!world) return;
const $ = s => world.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth <= 900;
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = v => v * v * (3 - 2 * v);
const D = JSON.parse(document.getElementById('globedata').textContent), c = document.getElementById('globe'), x = c.getContext('2d'); x.direction = 'ltr';
const R = Math.PI / 180, vec = (la, lo) => [Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R), Math.cos(la * R) * Math.cos(lo * R)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], SG = vec(1.3, 103.83), rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const FONT = getComputedStyle(document.body).fontFamily || 'system-ui,sans-serif';

/* each dot: place on the sphere, distance from Singapore, lit for the picked region, random numbers, land or sea */
const raw = atob(D.b), P = [];
for (let i = 0; i < D.n; i++) {
  const land = raw.charCodeAt(i >> 3) >> (i & 7) & 1; if (!land && i % 9) continue;
  const y = 1 - (2 * i + 1) / D.n, r = Math.sqrt(1 - y * y), t = i * Math.PI * (3 - Math.sqrt(5)), v = [r * Math.sin(t), y, r * Math.cos(t)];
  P.push({ x: v[0], y, z: v[2], d: Math.acos(lerp(dot(v, SG), -1, 1)), on: 0, a: rnd(i), b: rnd(i + .5), c: rnd(i + .25), land });
}
/* each region: its routes from Singapore (great circles, lifted off the ground in the middle) and where the camera looks */
const regs = D.r.map(([n, cs]) => {
  const to = cs.map(([t, la, lo]) => {
    const v = vec(la, lo), w = Math.acos(lerp(dot(SG, v), -1, 1)), l = [];
    if (w < .01) return { t, v, l: [], km: 0, home: true };
    for (let i = 0; i <= 72; i++) {
      const u = i / 72, a = Math.sin((1 - u) * w) / Math.sin(w), b = Math.sin(u * w) / Math.sin(w), h = 1 + (.05 + w * .075) * Math.sin(Math.PI * u);
      l.push([0, 1, 2].map(k => (SG[k] * a + v[k] * b) * h));
    }
    return { t, v, l, km: Math.round(w * 637.1) * 10 };
  });
  const far = { 'United States': [172, 26], 'New Zealand': [150, -18], 'Europe': [55, 30] }[n];
  if (far) return { n, to, lo: far[0], la: far[1] };
  const m = [0, 1, 2].map(k => SG[k] * 1.05 + to.reduce((s, q) => s + q.v[k], 0) / to.length), q = Math.hypot(...m);
  return { n, to, lo: Math.atan2(m[0], m[2]) / R, la: lerp(Math.asin(m[1] / q) / R, -26, 30) };
});
const bs = [...world.querySelectorAll('.regions button')], cards = [...world.querySelectorAll('.wcard-src')], card = $('#wcard');
let keep = 1, gap = 16, W = 0, lo = 104, la = 6, tl = 104, tla = 6, on = -1, t0 = 0, seen = false, auto = !calm, next = 0, drag = null, raf = 0, prev = 0, born = 0, Z = 1, mx = 0, my = 0;
const size = () => { const d = Math.min(devicePixelRatio || 1, phone() ? 1.6 : 2); W = c.clientWidth; c.width = c.height = W * d; x.setTransform(d, 0, 0, d, 0, 0); if (calm || !raf) draw(calm ? 9e9 : performance.now()); };
const pick = i => {
  on = i; t0 = performance.now(); const r = regs[i];
  tl = lo + ((r.lo - lo) % 360 + 540) % 360 - 180; tla = r.la;
  bs.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  P.forEach(p => { p.on = p.land && r.to.some(q => q.v[0] * p.x + q.v[1] * p.y + q.v[2] * p.z > .985) ? 1 : 0; });
  if (card && cards[i]) { card.innerHTML = cards[i].innerHTML; card.classList.remove('flip'); void card.offsetWidth; card.classList.add('flip'); }
  if (calm) { lo = tl; la = tla; draw(9e9); }
};
bs.forEach((b, i) => b.onclick = () => { auto = false; pick(i); });
/* coming in, the camera pulls back from Singapore */
const worldTo = () => { const r = world.getBoundingClientRect(), h = innerHeight; Z = calm ? 1 : 1 + 2.2 * (1 - smooth(cl((h * .95 - r.top) / (h * .95 - 70)))); };
addEventListener('scroll', worldTo, { passive: true }); worldTo();

/* Colours reversed (Foyshal): blue land, dark highlights. SHOW maps each ink to the colour drawn. Noble Life colours on dark: ink is cyan at full strength, softer cyan, and two greys for land and sea */
const INK = ['#02cff6', '#1e1e1e', '#6f7773', '#cfd2cb'], SHOW = { '#02cff6': '#1e1e1e', '#1e1e1e': '#0b8aa3', '#6f7773': '#02cff6', '#cfd2cb': '#bfe6ee' }, pile = Array.from({ length: 48 }, () => []);
const put = (X, Y, s, col, al) => { pile[INK.indexOf(col) * 12 + Math.min(11, al * 10 | 0)].push(X, Y, s); };
const flush = () => { for (let k = 0; k < 48; k++) { const l = pile[k]; if (!l.length) continue; x.fillStyle = SHOW[INK[k / 12 | 0]]; x.globalAlpha = Math.min(1, (k % 12 + .5) / 10); for (let i = 0; i < l.length; i += 3) { const s = l[i + 2]; x.fillRect(l[i] - s / 2, l[i + 1] - s / 2, s, s); } l.length = 0; } x.globalAlpha = 1; };
function draw(T) {
  const S = W / 2, r = W * .375 * Z, a = lo * R, b = la * R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), k = W / 760, sec = T / 1000, A = calm ? 99 : (T - born) / 1000;
  const f = v => { const X = v[0] * ca - v[2] * sa, Q = v[0] * sa + v[2] * ca; return [S + X * r, S - (v[1] * cb - Q * sb) * r, v[1] * sb + Q * cb]; };
  x.clearRect(0, 0, W, W); const edge = (X, Y) => Z < 1.02 ? 1 : cl((W * .5 - Math.hypot(X - S, Y - S)) / (W * .1)), zs = Math.sqrt(Z);
  const wave = calm ? 9 : (sec % 5.5) / 5.5 * 3.8, scan = calm ? 9 : 1.15 - ((T - t0) / 1500) * 2.3;
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (p.c > keep) continue; let e = A > 3 ? 1 : cl((A - p.a * .9) / 1.5); if (!e) continue; e = 1 - Math.pow(1 - e, 3);
    const X = p.x * ca - p.z * sa, Q = p.x * sa + p.z * ca, z = p.y * sb + Q * cb, y = p.y * cb - Q * sb;
    if (z < 0 && (p.b > .42 || !p.land)) continue;
    const g = wave - p.d, w = p.land && g > 0 && g < .42 ? (1 - g / .42) * (1 - wave / 3.8) : 0, sc = p.land && Math.abs(y - scan) < .05 ? 1 : 0;
    const m = (1 + (1 - e) * (.35 + p.b * 1.1) + w * .045) * r, px = S + X * m, py = S - y * m; if (px < 0 || py < 0 || px > W || py > W) continue;
    const v = edge(px, py) * e; if (v < .05) continue;
    if (z < 0) put(px, py, 1.3 * k * zs + .4, '#cfd2cb', .5 * v);
    else if (!p.land) put(px, py, 1.2 * k * zs + .4, '#cfd2cb', (.35 + (1 - z) * .5) * v);
    else put(px, py, Math.max(1.3, (1.5 + z * 1.1) * k) * zs + w * 2 * k + (p.on ? .8 * k : 0) + sc * 1.1, p.on || sc ? '#02cff6' : w > .1 ? '#1e1e1e' : '#6f7773', (p.on || w > .1 || sc ? .95 : .45 + z * .55) * v);
  }
  /* rings of dots around it, like an instrument */
  const born2 = smooth(cl((A - .9) / 1.4)), spin = calm ? .6 : sec;
  if (born2) {
    const rr = W * .375 * Z;
    for (const [n, q, tilt, roll, sp] of [[150, 1.13, .32, -.42, .16], [110, 1.2, .2, .5, -.11]]) {
      const cr = Math.cos(roll), sr = Math.sin(roll);
      for (let i = 0; i < n * born2; i++) {
        const g = i / n * 6.2832 + spin * sp, u = Math.cos(g) * q * rr, v = Math.sin(g) * q * tilt * rr, bk = Math.sin(g) < 0, X = S + u * cr - v * sr, Y = S + u * sr + v * cr;
        if (bk && Math.hypot(X - S, Y - S) < rr) continue;
        const hd = i % n < 9 ? 1 - (i % n) / 9 : 0;
        put(X, Y, (1.3 + hd * 2.6) * k + .4, hd > .3 ? '#02cff6' : '#6f7773', (bk ? .3 : .6 + hd * .4) * edge(X, Y));
      }
    }
    for (let i = 0; i < 180 * born2; i++) {
      const g = i / 180 * 6.2832 - 1.57, L = i % 15 ? 1 : 3, arc = ((g + 1.57 + spin * .22) % 2.0944 + 2.0944) % 2.0944 < .34;
      for (let j = 0; j < L; j++) { const q = (1.255 + j * .017) * rr, X = S + Math.cos(g) * q, Y = S + Math.sin(g) * q; put(X, Y, arc ? 2.3 * k + .4 : 1.2 * k + .3, arc ? '#02cff6' : '#6f7773', (arc ? .9 : .55) * edge(X, Y)); }
    }
  }
  const vis = p => p[2] > 0 || Math.hypot(p[0] - S, p[1] - S) > r;
  /* the other regions' routes, faint, with dots drifting along them */
  regs.forEach((g, i) => { if (i === on || A < 1.6) return; g.to.forEach((q, j) => { if (!q.l.length) return; for (let m = 2; m < 72; m += 4) { const p = f(q.l[(m + (calm ? 0 : sec * 5 + j)) % 72 | 0]); if (vis(p)) put(p[0], p[1], 1.3 * k + .4, '#6f7773', .6 * edge(p[0], p[1])); } }); });
  /* the picked region: routes run out as light, a bright head travelling along each */
  const g = regs[on], show = [];
  if (g && A > 1) {
    const e = calm ? 1 : cl((T - t0 - 450) / 1500), u = 1 - Math.pow(1 - e, 3);
    g.to.forEach((q, i) => {
      if (!q.l.length) return;
      const hd = calm ? -9 : ((T - t0) / 2100 + i * .31) % 1 * 90;
      for (let m = 0; m <= 72 * u; m++) { const p = f(q.l[m]); if (!vis(p)) continue; const near = hd - m, w = near >= 0 && near < 16 ? 1 - near / 16 : 0; put(p[0], p[1], (1.7 + w * 3.4) * k + .6, w > .2 ? '#1e1e1e' : '#02cff6', .6 + w * .4); }
      const p = f(q.v); if (u > .86 && p[2] > -.05) show.push([p, q, cl((u - .86) / .14)]);
    });
  }
  flush();
  const boxes = [], tag = (p, t, s, strong, left) => {
    x.font = `600 ${phone() ? 12 : 14}px ${FONT}`; const w1 = x.measureText(t).width; x.font = `500 ${phone() ? 12 : 14}px ${FONT}`;
    const w = w1 + (s ? x.measureText(s).width + 10 : 0) + 18, h = phone() ? 24 : 28, ed = Math.max(2, (W - innerWidth) / 2 + 10);
    let X = lerp(left ? p[0] - 16 - w : p[0] + 16, ed, W - w - ed), Y = p[1] - h - 10;
    while (boxes.some(o => X < o[0] + o[2] + 4 && X + w + 4 > o[0] && Y < o[1] + h + 4 && Y + h + 4 > o[1])) Y += 6;
    boxes.push([X, Y, w]);
    x.strokeStyle = '#1e1e1e'; x.lineWidth = 1; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(left ? X + w : X, Y + h / 2); x.stroke();
    x.fillStyle = strong ? '#02cff6' : 'rgba(255,255,255,.92)'; x.fillRect(X, Y, w, h);
    if (!strong) { const q = 6; x.beginPath(); [[X, Y, 1, 1], [X + w, Y, -1, 1], [X, Y + h, 1, -1], [X + w, Y + h, -1, -1]].forEach(([a, b, cc, d]) => { x.moveTo(a + cc * q, b); x.lineTo(a, b); x.lineTo(a, b + d * q); }); x.stroke(); }
    x.textBaseline = 'middle'; x.font = `600 ${phone() ? 12 : 14}px ${FONT}`; x.fillStyle = '#1e1e1e'; x.fillText(t, X + 9, Y + h / 2 + 1);
    if (s) { x.font = `500 ${phone() ? 12 : 14}px ${FONT}`; x.fillStyle = '#0b8aa3'; x.fillText(s, X + 19 + w1, Y + h / 2 + 1); }
  };
  /* Singapore breathes: two rings widen and fade */
  const sg = f(SG);
  if (sg[2] > 0) { x.strokeStyle = '#1e1e1e'; [0, .5].forEach(o => { const u = calm ? .3 : (T / 2600 + o) % 1; x.globalAlpha = (1 - u) * .8; x.lineWidth = 1; x.beginPath(); x.arc(sg[0], sg[1], 4 + u * 34 * k, 0, 7); x.stroke(); }); x.globalAlpha = 1; }
  /* a target closes in on each office, and the distance counts up */
  show.forEach(([p, q, u]) => { const s = 7 + (1 - u) * 22, t = calm ? 0 : sec * .7 + (1 - u) * 2; x.save(); x.translate(p[0], p[1]); x.rotate(t); x.globalAlpha = u; x.strokeStyle = '#1e1e1e'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(0, 0, s, i * 1.5708 + .3, i * 1.5708 + 1.2); x.stroke(); } x.fillStyle = '#1e1e1e'; x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.fill(); x.restore(); });
  x.globalAlpha = 1;
  if (sg[2] > -.05 && Z < 1.6) { x.fillStyle = '#1e1e1e'; x.beginPath(); x.arc(sg[0], sg[1], 5.5, 0, 7); x.fill(); tag(sg, 'Singapore', '', true); }
  show.forEach(([p, q, u]) => { if (u > .3) tag(p, q.t, (Math.round(q.km * u / 10) * 10).toLocaleString('en') + ' km', false, show.some(([o]) => o[0] > p[0] && o[0] - p[0] < 150 && Math.abs(o[1] - p[1]) < 60)); });
}
function loop(T) {
  raf = 0; if (!seen) return;
  const d = Math.min(50, T - prev); gap += ((T - prev < 200 ? T - prev : gap) - gap) * .12; prev = T;
  if (gap > 42 && keep > .72 && phone()) { keep -= .07; gap = 24; }   // a phone that cannot keep up gets fewer dots
  if (!drag) { const e = 1 - Math.exp(-d / 480); lo += (tl + mx * 7 - lo) * e; la += (tla + my * 5 - la) * e; }
  if (auto && T > next && T - born > 1700) { next = T + 5600; pick((on + 1) % regs.length); }
  draw(T); raf = requestAnimationFrame(loop);
}
c.onpointerdown = e => { if (calm) return; drag = [e.clientX, e.clientY, lo, la]; auto = false; c.setPointerCapture(e.pointerId); };
c.onpointermove = e => { if (drag) { lo = tl = drag[2] - (e.clientX - drag[0]) * .28; la = tla = lerp(drag[3] + (e.clientY - drag[1]) * .28, -60, 60); } };
c.onpointerup = c.onpointercancel = () => { drag = null; };
world.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
size(); addEventListener('resize', size); pick(0); if (document.fonts) document.fonts.ready.then(() => calm && draw(9e9));
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !raf && !calm) { prev = performance.now(); if (!born) born = prev; raf = requestAnimationFrame(loop); } }, { threshold: .02 }).observe(c);

/* the region names turn like an airport board when they come into view, and again when picked */
if (!calm && !/^ar/.test(document.documentElement.lang)) {   // Arabic letters must stay joined, so no flaps there
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', cells = []; let timer = 0, flapSeen = false;
  const turn = (e, ch) => { e.textContent = ch; e.animate([{ transform: 'perspective(120px) rotateX(-84deg)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 86, easing: 'ease-out' }); };
  const spinq = (q, wait, n) => { q.wait = wait; q.left = n; if (!timer) timer = setInterval(tick, 68); };
  const tick = () => { let busy = false; cells.forEach(q => { if (q.left === undefined || q.left < 0) return; busy = true; if (q.wait-- > 0) return; turn(q.e, q.left-- ? AB[Math.random() * 26 | 0] : q.c); }); if (!busy) { clearInterval(timer); timer = 0; } };
  bs.forEach(b => {
    const t = b.querySelector('b'), name = t.textContent; t.textContent = ''; b.cs = [];
    [...name].forEach((ch, i) => { const s = document.createElement('i'), e = document.createElement('em'); s.append(e); t.append(s); if (ch === ' ') { s.className = 'gap'; return; } e.textContent = ch; const q = { e, c: ch }; cells.push(q); b.cs.push([q, i]); });
    new MutationObserver(() => { if (flapSeen && b.getAttribute('aria-pressed') === 'true') b.cs.forEach(([q, i]) => spinq(q, i >> 1, 3)); }).observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  });
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !flapSeen) bs.forEach((b, r) => b.cs.forEach(([q, i]) => spinq(q, r * 2 + (i >> 1), 5 + (i * 7 + r * 3) % 5))); flapSeen = v; }, { threshold: .35 }).observe($('.regions'));
}
})();
