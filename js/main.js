(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth <= 820;
  const DPR = () => Math.min(devicePixelRatio || 1, 2);
  const BRAND = ['#0d1321', '#3d8bff', '#1fc497', '#ff9f1c', '#8b6cff'];
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const REELS = [
    { k: 'a350', t: "Air India's first A350-1000 lands in Delhi", c: 'Aviation news', l: '0:43' },
    { k: 'bengal', t: 'Inside the Bengal mine blast', c: 'Current affairs', l: '0:45' },
    { k: 'indigo', t: 'The IndiGo outage, explained', c: 'Aviation news', l: '0:36' },
    { k: 'chandrayaan', t: "Chandrayaan and the moon's south pole", c: 'Space', l: '0:55' },
    { k: 'blackbox', t: 'Why the black box is orange', c: 'Aviation', l: '0:52' },
    { k: 'window', t: 'The tiny hole in a plane window', c: 'Aviation', l: '1:01' },
    { k: 'oxygen', t: 'How cabin oxygen masks work', c: 'Aviation', l: '0:37' },
    { k: 'contrails', t: 'What a contrail really is', c: 'Aviation', l: '1:01' },
    { k: 'tyres', t: 'Why aircraft tyres hold nitrogen', c: 'Aviation', l: '0:56' },
    { k: 'spaceplane', t: "A satellite looks inside China's space plane", c: 'Space news', l: '0:37' },
    { k: 'flight24', t: 'The plane that flew 24 hours non-stop', c: 'Aviation', l: '0:41' },
    { k: 'tunnel', t: "India's undersea bullet train tunnel", c: 'Infrastructure', l: '0:39' },
    { k: 'lightning', t: 'Why lightning does not bring planes down', c: 'Aviation', l: '0:39' },
    { k: 'cabinlights', t: 'Why cabin lights dim before take-off', c: 'Aviation', l: '0:48' },
    { k: 'pillar', t: "Delhi's iron pillar that never rusts", c: 'History and science', l: '0:52' },
    { k: 'rails', t: 'How train tracks lost their gaps', c: 'Explainer', l: '0:58' },
    { k: 'seedvault', t: "The Arctic vault that backs up the world's crops", c: 'Explainer', l: '1:01' },
    { k: 'seasalt', t: 'Why the sea is salty', c: 'Science', l: '0:56' },
    { k: 'roopkund', t: "Roopkund, the skeleton lake", c: 'Mystery', l: '0:39' }
  ];

  /* ---------- shared pointer + scroll speed ---------- */
  const pointer = { x: -9999, y: -9999, t: 0 };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); } }, { passive: true });
  document.addEventListener('mouseleave', () => { pointer.x = pointer.y = -9999; });
  const scroll = { v: 0, y: scrollY, last: performance.now() };
  if (!reduce) {
    const trackScroll = now => {
      const dt = Math.max(now - scroll.last, 1) / 1000;
      scroll.v = lerp(scroll.v, (scrollY - scroll.y) / dt, 0.2); scroll.y = scrollY; scroll.last = now;
      requestAnimationFrame(trackScroll);
    };
    requestAnimationFrame(trackScroll);
  }

  // Runs fn(dt, t) every frame while el is on screen. With reduced motion it draws one settled frame,
  // unless `always` is set (globe and showreel still need to show their picture).
  function visibleLoop(el, fn, always = false) {
    let on = false, raf = 0, last = performance.now();
    if (reduce && !always) {
      new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { for (let i = 0; i < 240; i++) fn(0.016, i * 0.016); ob.disconnect(); } }).observe(el);
      return;
    }
    const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now; fn(dt, now / 1000); };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }, { rootMargin: '60px' }).observe(el);
  }

  const sizeCanvas = (canvas, ctx) => {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * DPR())); canvas.height = Math.max(1, Math.round(r.height * DPR()));
    ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0);
    return [r.width, r.height];
  };

  /* ---------- clock ---------- */
  const tick = () => { const s = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()); $$('.clock').forEach(c => (c.textContent = s)); };
  tick(); setInterval(tick, 15000);

  /* ---------- icons ---------- */
  const I = {
    plane: '<path d="M2.5 14.5l7.5-2 4-8.5h2l-2 8.5 5.5-1.2 1.8-2.8h1.7l-.8 4.5.8 4.5H21l-1.8-2.8-5.5-1.2 2 8.5h-2l-4-8.5z"/>',
    rocket: '<path d="M12 2c3 2 5 6 5 10l-2 4H9l-2-4c0-4 2-8 5-10z"/><circle cx="12" cy="10" r="1.8"/><path d="M9 16l-2 4 3-1.5M15 16l2 4-3-1.5"/>',
    sat: '<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 12H3m18 0h-6M3 9v6m18-6v6M12 15v3m-2 3h4"/>',
    atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    news: '<rect x="3" y="5" width="15" height="14" rx="2"/><path d="M18 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    cc: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 10.5a2 2 0 1 0 0 3M16 10.5a2 2 0 1 0 0 3"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>'
  };
  const order = ['plane', 'cube', 'rocket', 'mic', 'globe', 'code', 'sat', 'cc', 'atom', 'play', 'news', 'chart', 'spark', 'phone'];
  const one = order.map(k => `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${I[k]}</svg></span>`).join('');
  $('#icons').innerHTML = one + one;

  // Icon chips ride a moving sine wave, swell like a dock under the cursor, and speed up when you scroll.
  (function iconWave() {
    const row = $('.icons'), chips = $$('.ic', row);
    let off = 0, born = -1;
    visibleLoop(row, (dt, t) => {
      if (born < 0) born = t;
      const W = row.clientWidth, gap = small() ? 70 : 88, total = chips.length * gap;
      const A = small() ? 16 : 28, k = (Math.PI * 2) / Math.max(W, 700) * 1.2;
      off += dt * (36 + Math.min(Math.abs(scroll.v) * 0.3, 700));
      const r = row.getBoundingClientRect();
      const over = fine && pointer.y > r.top - 30 && pointer.y < r.bottom + 30;
      const age = t - born;
      chips.forEach((c, i) => {
        const x = ((i * gap - off) % total + total) % total - gap;
        if (x > W + gap) { c.style.visibility = 'hidden'; return; }
        c.style.visibility = '';
        const ph = x * k + t * 0.55;
        const y = Math.sin(ph) * A;
        const tilt = Math.atan(Math.cos(ph) * A * k) * 57.3 * 0.6;
        let s = 1, near = false;
        if (over) { const dx = (r.left + x + 32) - pointer.x; const f = Math.exp(-(dx * dx) / (2 * 85 * 85)); s += f * 0.4; near = f > 0.55; }
        c.classList.toggle('near', near);
        const a = reduce ? 1 : clamp((age * 1.4 - (x / Math.max(W, 1)) * 0.8), 0, 1);
        const pop = a < 1 ? 0.5 + 0.5 * (1 - Math.pow(1 - a, 3)) : 1;
        c.style.opacity = a.toFixed(3);
        c.style.transform = `translate3d(${x.toFixed(1)}px,${(y - (s - 1) * 24).toFixed(1)}px,0) rotate(${tilt.toFixed(1)}deg) scale(${(s * pop).toFixed(3)})`;
      });
    });
  })();

  /* ---------- carousel ---------- */
  const car = $('#carousel');
  car.innerHTML = REELS.map(r => `
    <button class="rc" type="button" data-open="${r.k}" aria-label="Play: ${r.t}">
      <div class="rc-media"><img src="media/${r.k}.jpg" alt="" loading="lazy" decoding="async"><span class="rc-len">${r.l}</span><span class="rc-play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg></span></div>
      <h3>${r.t}</h3><p>${r.c}</p>
    </button>`).join('');
  const prev = $('.car-nav .prev'), next = $('.car-nav .next');
  const step = () => ($('.rc', car).offsetWidth + 18) * (small() ? 1 : 2);
  prev.onclick = () => car.scrollBy({ left: -step(), behavior: 'smooth' });
  next.onclick = () => car.scrollBy({ left: step(), behavior: 'smooth' });
  const navState = () => { prev.disabled = car.scrollLeft < 8; next.disabled = car.scrollLeft + car.clientWidth > car.scrollWidth - 8; };
  car.addEventListener('scroll', navState, { passive: true }); navState();
  if (fine) $$('.rc', car).forEach(card => {
    let v;
    card.addEventListener('mouseenter', () => {
      if (!v) { v = document.createElement('video'); Object.assign(v, { src: `media/${card.dataset.open}.mp4`, muted: true, loop: true, playsInline: true }); v.setAttribute('aria-hidden', 'true'); $('.rc-media', card).prepend(v); }
      v.currentTime = 0; v.play().then(() => card.classList.add('playing')).catch(() => {});
    });
    card.addEventListener('mouseleave', () => { card.classList.remove('playing'); v && v.pause(); });
  });

  /* ---------- modal ---------- */
  const modal = $('#modal'), mv = $('#modalVideo');
  let lenis = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    mv.src = `media/${b.dataset.open}.mp4`; mv.poster = `media/${b.dataset.open}.jpg`;
    modal.showModal(); lenis && lenis.stop(); mv.play().catch(() => {});
  }, true);
  $('.modal-close').onclick = () => modal.close();
  modal.addEventListener('click', e => { if (e.target === modal || e.target.classList.contains('modal-in')) modal.close(); });
  modal.addEventListener('close', () => { mv.pause(); mv.removeAttribute('src'); mv.load(); lenis && lenis.start(); });

  /* ---------- menu ---------- */
  const menuBtn = $('.menu-btn'), sheet = $('.sheet');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); menuBtn.setAttribute('aria-expanded', open); sheet.setAttribute('aria-hidden', !open); open ? lenis && lenis.stop() : lenis && lenis.start(); };
  menuBtn.onclick = () => setMenu(!document.body.classList.contains('menu-open'));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- FAQ ---------- */
  $$('.qa').forEach(qa => {
    const b = $('button', qa), a = $('.ans', qa);
    b.onclick = () => {
      const open = !qa.classList.contains('open');
      qa.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
      if (window.gsap && !reduce) gsap.to(a, { height: open ? 'auto' : 0, duration: 0.7, ease: 'expo.out' });
      else a.style.height = open ? 'auto' : '0';
    };
  });

  /* ---------- nav: a pill that slides to the hovered link ---------- */
  (function navPill() {
    const links = $('.nav-links'); if (!links || !fine) return;
    const hl = document.createElement('span'); hl.className = 'hl'; hl.setAttribute('aria-hidden', 'true');
    links.prepend(hl); links.classList.add('has-hl');
    $$('a:not(.btn)', links).forEach(a => a.addEventListener('mouseenter', () => {
      hl.style.width = a.offsetWidth + 'px'; hl.style.height = a.offsetHeight + 'px';
      hl.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`; hl.style.opacity = 1;
    }));
    links.addEventListener('mouseleave', () => (hl.style.opacity = 0));
  })();

  /* ======================================================================
     Hero field: a quiet grid of dashes. Around the cursor they wake up,
     swirl and lean away; a click sends out a ripple. With no mouse an
     invisible guide drifts across the hero instead.
     ====================================================================== */
  function heroField(canvas) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, D = [], intro = 0;
    const ripples = [];
    const make = () => {
      [W, H] = sizeCanvas(canvas, ctx);
      const s = small() ? 30 : 26; D = [];
      for (let y = s / 2; y < H; y += s) for (let x = s / 2; x < W; x += s) {
        const coloured = Math.random() < 0.34;
        D.push({ x: x + (Math.random() - 0.5) * s * 0.6, y: y + (Math.random() - 0.5) * s * 0.6, c: coloured ? 1 + Math.floor(Math.random() * 4) : 0, w: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.283 });
      }
    };
    make(); new ResizeObserver(make).observe(canvas);
    const sm = { x: -999, y: -999, e: 0 };
    canvas.parentElement.addEventListener('pointerdown', e => {
      if (e.target.closest('a,button')) return;
      const r = canvas.getBoundingClientRect(); ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 0, a: 1 });
    });
    canvas.ripple = (x, y) => ripples.push({ x, y, r: 0, a: 0.8 });
    const LV = 10; const buckets = Array.from({ length: BRAND.length * LV }, () => []);
    visibleLoop(canvas, (dt, t) => {
      intro = Math.min(1, intro + dt * 0.7);
      const r = canvas.getBoundingClientRect();
      const px = pointer.x - r.left, py = pointer.y - r.top;
      const live = fine && performance.now() - pointer.t < 6000 && px > -80 && px < W + 80 && py > -80 && py < H + 80;
      const gx = W * (0.5 + 0.34 * Math.sin(t * 0.21)), gy = H * (0.5 + 0.3 * Math.sin(t * 0.29 + 1.3));
      const tx = live ? px : gx, ty = live ? py : gy;
      if (sm.x < -500) { sm.x = tx; sm.y = ty; }
      sm.x += (tx - sm.x) * Math.min(1, dt * 7); sm.y += (ty - sm.y) * Math.min(1, dt * 7);
      sm.e = lerp(sm.e, live ? 1 : 0.7, Math.min(1, dt * 3));
      for (let i = ripples.length - 1; i >= 0; i--) { const q = ripples[i]; q.r += dt * 620; q.a -= dt * 0.75; if (q.a <= 0) ripples.splice(i, 1); }
      ctx.clearRect(0, 0, W, H);
      for (const b of buckets) b.length = 0;
      const R = small() ? 150 : 210, R2 = 2 * R * R;
      for (const d of D) {
        const dx = d.x - sm.x, dy = d.y - sm.y, d2 = dx * dx + dy * dy, dist = Math.sqrt(d2) || 1;
        const f = Math.exp(-d2 / R2) * sm.e;
        let rf = 0;
        for (const q of ripples) { const band = Math.abs(Math.hypot(d.x - q.x, d.y - q.y) - q.r); if (band < 70) rf += (1 - band / 70) * q.a; }
        // a calm flow field everywhere, a swirl around the cursor
        const amb = Math.sin(d.x * 0.0042 + t * 0.35) + Math.cos(d.y * 0.0051 - t * 0.27) + d.ph * 0.15;
        const sw = Math.atan2(dy, dx) + Math.PI / 2 + 0.35;
        const vx = Math.cos(amb) * (1 - f) + Math.cos(sw) * f, vy = Math.sin(amb) * (1 - f) + Math.sin(sw) * f;
        const vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl;
        const push = f * 18 + rf * 22;
        const cx = d.x + (dx / dist) * push, cy = d.y + (dy / dist) * push;
        const len = (2.4 + f * 7.5 + rf * 6) * d.w;
        const base = d.c ? 0.13 : 0.06;
        const tw = 0.75 + 0.25 * Math.sin(t * 1.4 + d.ph * 3);
        const a = Math.min(1, (base * tw + f * 0.9 + rf * 0.7) * intro);
        if (a < 0.025) continue;
        const lv = Math.min(LV - 1, Math.floor(a * LV));
        buckets[d.c * LV + lv].push(cx - ux * len * 0.5, cy - uy * len * 0.5, cx + ux * len * 0.5, cy + uy * len * 0.5);
      }
      ctx.lineCap = 'round'; ctx.lineWidth = small() ? 1.5 : 1.7;
      for (let c = 0; c < BRAND.length; c++) for (let lv = 0; lv < LV; lv++) {
        const b = buckets[c * LV + lv]; if (!b.length) continue;
        ctx.strokeStyle = BRAND[c]; ctx.globalAlpha = (lv + 0.5) / LV;
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 4) { ctx.moveTo(b[i], b[i + 1]); ctx.lineTo(b[i + 2], b[i + 3]); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  /* ======================================================================
     Showreel: dots that swirl from one shape into the next. The label,
     caption and play button always match the shape on screen.
     ====================================================================== */
  const SCENES = [
    { w: 'Aviation', k: 'a350', t: "Air India's first A350-1000, in 43 seconds", s: '41,938 accounts reached on Instagram' },
    { w: 'Space', k: 'chandrayaan', t: "Chandrayaan and the moon's south pole", s: 'Space explainer, 55 seconds' },
    { w: 'News reels', k: 'indigo', t: 'The IndiGo outage, explained', s: 'Aviation news, 36 seconds' },
    { w: 'Built in 3D', k: 'blackbox', t: 'Why the black box is orange', s: 'Aviation explainer, 52 seconds' }
  ];
  const swapText = (el, txt) => {
    if (!el || el.textContent === txt) return;
    if (reduce) { el.textContent = txt; return; }
    el.classList.add('out');
    setTimeout(() => { el.textContent = txt; el.classList.remove('out'); }, 300);
  };
  function morphField(stage) {
    const canvas = $('#morph', stage), ctx = canvas.getContext('2d');
    const label = $('.morph-word', stage), capT = $('.showreel-cap b', stage), capS = $('.showreel-cap span', stage), play = $('.play-btn', stage);
    const bars = $$('.scenes button', stage);
    let W = 0, H = 0, P = [], shapes = [], cur = 0, timer = 0, swirl = 0;
    const DUR = 4.4;
    const draws = [
      (g, w, h) => { // airliner, top view
        const s = Math.min(w, h) * 0.0044; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.2); g.scale(s, s);
        g.beginPath();
        g.moveTo(0, -95); g.bezierCurveTo(9, -90, 10, -70, 10, -50); g.lineTo(10, -14); g.lineTo(92, 22); g.lineTo(92, 34); g.lineTo(10, 16);
        g.lineTo(9, 62); g.lineTo(34, 80); g.lineTo(34, 89); g.lineTo(0, 80); g.lineTo(-34, 89); g.lineTo(-34, 80); g.lineTo(-9, 62);
        g.lineTo(-10, 16); g.lineTo(-92, 34); g.lineTo(-92, 22); g.lineTo(-10, -14); g.lineTo(-10, -50); g.bezierCurveTo(-10, -70, -9, -90, 0, -95);
        g.fill(); g.restore();
      },
      (g, w, h) => { // planet with ring
        const r = Math.min(w, h) * 0.19; g.save(); g.translate(w / 2, h / 2);
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
        g.rotate(-0.35); g.lineWidth = r * 0.12; g.beginPath(); g.ellipse(0, 0, r * 1.9, r * 0.5, 0, 0, Math.PI * 2); g.stroke(); g.restore();
      },
      (g, w, h) => { g.font = `600 ${Math.min(w * 0.3, h * 0.55)}px Figtree, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('24h', w / 2, h / 2); },
      (g, w, h) => { g.font = `600 ${Math.min(w * 0.36, h * 0.62)}px Figtree, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3D', w / 2, h / 2); }
    ];
    const sample = (draw, n) => {
      const c = document.createElement('canvas'); c.width = Math.round(W); c.height = Math.round(H);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g, W, H);
      const d = g.getImageData(0, 0, c.width, c.height).data, pts = [], st = Math.max(2, Math.round(Math.sqrt(W * H / (n * 3))));
      for (let y = 0; y < c.height; y += st) for (let x = 0; x < c.width; x += st) if (d[(y * c.width + x) * 4 + 3] > 128) pts.push([x, y]);
      for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
      return Array.from({ length: n }, (_, i) => pts.length ? pts[i % pts.length] : [W / 2, H / 2]);
    };
    const build = () => {
      [W, H] = sizeCanvas(canvas, ctx); if (W < 10) return;
      const n = small() ? 950 : 1800;
      shapes = draws.map(d => sample(d, n));
      if (P.length !== n) P = Array.from({ length: n }, () => {
        const a = Math.random() * 6.283, rr = Math.max(W, H) * (0.5 + Math.random() * 0.4);
        return { x: W / 2 + Math.cos(a) * rr, y: H / 2 + Math.sin(a) * rr, vx: 0, vy: 0, z: Math.random() * 2 - 1, r: 0.9 + Math.random() * 1.3, j: Math.random() * 6.28, hue: Math.random() };
      });
      swirl = 1;
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); new ResizeObserver(build).observe(canvas); });
    const setShape = i => {
      cur = (i + SCENES.length) % SCENES.length; timer = 0; swirl = 1;
      const s = SCENES[cur];
      swapText(label, s.w); swapText(capT, s.t); swapText(capS, s.s);
      play.dataset.open = s.k; play.setAttribute('aria-label', `Play the reel: ${s.t}`);
      bars.forEach((b, k) => { b.setAttribute('aria-current', k === cur ? 'true' : 'false'); $('i', b).style.setProperty('--p', k < cur ? 1 : 0); });
    };
    bars.forEach((b, k) => b.addEventListener('click', e => { e.stopPropagation(); setShape(k); }));
    setShape(0);
    stage.addEventListener('click', e => { if (!e.target.closest('button')) setShape(cur + 1); });
    const m = { x: 0, y: 0 };
    visibleLoop(canvas, (dt, t) => {
      if (!shapes.length) return;
      if (!reduce) { timer += dt; if (timer > DUR) setShape(cur + 1); }
      const bar = bars[cur] && $('i', bars[cur]); bar && bar.style.setProperty('--p', reduce ? 1 : Math.min(1, timer / DUR).toFixed(3));
      swirl = Math.max(0, swirl - dt * 0.9);
      const r = canvas.getBoundingClientRect();
      const px = pointer.x - r.left, py = pointer.y - r.top;
      const inside = fine && px > 0 && px < W && py > 0 && py < H;
      const mx = inside ? px / W - 0.5 : Math.sin(t * 0.4) * 0.15, my = inside ? py / H - 0.5 : Math.cos(t * 0.33) * 0.12;
      m.x = lerp(m.x, mx, Math.min(1, dt * 3)); m.y = lerp(m.y, my, Math.min(1, dt * 3));
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const T = shapes[cur], cx = W / 2, cy = H / 2;
      const rot = Math.sin(t * 0.25) * 0.05, cr = Math.cos(rot), sr = Math.sin(rot);
      const spring = swirl > 0.2 ? 3.5 : 7.5;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const bx = T[i][0] - cx, by = T[i][1] - cy;
        const tx = cx + bx * cr - by * sr + Math.sin(t * 1.3 + p.j) * 1.8 - m.x * p.z * 34;
        const ty = cy + bx * sr + by * cr + Math.cos(t * 1.1 + p.j) * 1.8 - m.y * p.z * 26;
        p.vx += (tx - p.x) * spring * dt; p.vy += (ty - p.y) * spring * dt;
        if (swirl > 0 && !reduce) { const ox = p.x - cx, oy = p.y - cy, od = Math.hypot(ox, oy) || 1, f = swirl * swirl * 1400 * (0.6 + p.z * 0.4); p.vx += (-oy / od) * f * dt; p.vy += (ox / od) * f * dt; }
        if (inside && !reduce) { const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy, R = 95; if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2600; p.vx += dx / d * f * dt; p.vy += dy / d * f * dt; } }
        p.vx *= 1 - 5 * dt; p.vy *= 1 - 5 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 300);
        const depth = (p.z + 1) / 2;
        ctx.globalAlpha = Math.min(1, 0.28 + depth * 0.55 + sp * 0.2);
        ctx.fillStyle = sp > 0.22 ? (p.hue < 0.33 ? '#ffb547' : p.hue < 0.66 ? '#6ab7ff' : '#b39cff') : (p.hue < 0.18 ? '#9cc8ff' : '#ffffff');
        const s = p.r * (0.75 + depth * 0.6);
        ctx.fillRect(p.x, p.y, s, s);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }, true);
  }

  /* ======================================================================
     CTA: a tilted torus of dots that follows the cursor
     ====================================================================== */
  function ringField(canvas) {
    const ctx = canvas.getContext('2d');
    let W, H; const N = small() ? 900 : 1600; const pts = [];
    for (let i = 0; i < N; i++) pts.push([Math.random() * 6.283, Math.random() * 6.283, Math.random()]);
    const size = () => { [W, H] = sizeCanvas(canvas, ctx); };
    size(); new ResizeObserver(size).observe(canvas);
    let mxs = 0, mys = 0;
    visibleLoop(canvas, (dt, t) => {
      ctx.clearRect(0, 0, W, H);
      const r = canvas.getBoundingClientRect();
      const tx = (pointer.x - r.left) / W - 0.5, ty = (pointer.y - r.top) / H - 0.5;
      if (Math.abs(tx) < 0.8 && Math.abs(ty) < 0.8) { mxs += (tx - mxs) * dt * 2; mys += (ty - mys) * dt * 2; }
      const cx = small() ? W * 0.5 : W * 0.7, cy = small() ? H * 0.8 : H * 0.5, R = Math.min(W, H) * (small() ? 0.36 : 0.34), rr = R * 0.32;
      const ay = Math.sin(t * 0.35) * 0.55 + mxs * 1.1, ax = 0.42 + Math.sin(t * 0.27) * 0.18 + mys * 0.7;
      const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
      ctx.globalCompositeOperation = 'lighter';
      for (const [u, v0, k] of pts) {
        const v = v0 + t * 0.4;
        const x = (R + rr * Math.cos(v)) * Math.cos(u), y = (R + rr * Math.cos(v)) * Math.sin(u), z = rr * Math.sin(v);
        const x2 = x * cY + z * sY, z2 = -x * sY + z * cY;
        const y2 = y * cX - z2 * sX, z3 = y * sX + z2 * cX;
        const f = 600 / (600 + z3), px = cx + x2 * f, py = cy + y2 * f;
        const depth = (z3 + R + rr) / (2 * (R + rr));
        ctx.globalAlpha = (0.16 + (1 - depth) * 0.8) * (small() ? 0.5 : 1);
        ctx.fillStyle = k < 0.07 ? '#ffb547' : k < 0.12 ? '#6ab7ff' : '#fff';
        const s = 0.8 + (1 - depth) * 1.6; ctx.fillRect(px, py, s, s);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    });
  }

  /* ======================================================================
     Globe: dotted Earth on a 2D canvas (no WebGL), with flight arcs
     leaving Indian cities. Drag to spin it.
     ====================================================================== */
  function globe(canvas) {
    const ctx = canvas.getContext('2d');
    const DEG = Math.PI / 180;
    const CITY = { del: [28.56, 77.1], bom: [19.09, 72.87], blr: [13.2, 77.7], hyd: [17.24, 78.43], lhr: [51.47, -0.45], dxb: [25.25, 55.36], sin: [1.36, 103.99], jfk: [40.64, -73.78], fra: [50.03, 8.57], hnd: [35.55, 139.78], syd: [-33.94, 151.18], cdg: [49, 2.55], jnb: [-26.14, 28.24], sfo: [37.62, -122.38], sea: [47.45, -122.3], tls: [43.63, 1.37] };
    const ROUTES = [['del', 'lhr'], ['bom', 'jfk'], ['blr', 'sin'], ['hyd', 'dxb'], ['del', 'hnd'], ['blr', 'fra'], ['bom', 'syd'], ['del', 'tls'], ['blr', 'sfo'], ['hyd', 'cdg'], ['bom', 'jnb'], ['del', 'sea']];
    const vec = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];
    let pts = null, flag = null, rnd = null, n = 0;
    const arcs = ROUTES.map(([a, b], i) => {
      const A = vec(...CITY[a]), B = vec(...CITY[b]);
      const om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), so = Math.sin(om) || 1, h = 0.06 + om * 0.13, S = 72;
      const line = [];
      for (let k = 0; k <= S; k++) {
        const t = k / S, wa = Math.sin((1 - t) * om) / so, wb = Math.sin(t * om) / so, lift = 1 + h * Math.sin(Math.PI * t);
        line.push([(A[0] * wa + B[0] * wb) * lift, (A[1] * wa + B[1] * wb) * lift, (A[2] * wa + B[2] * wb) * lift]);
      }
      return { line, delay: i * 0.37, speed: 0.2 + (i % 4) * 0.035 };
    });
    const cities = Object.values(CITY).map(c => ({ v: vec(...c), ph: Math.random() }));
    let loading = false;
    const load = () => {
      if (loading) return; loading = true;
      fetch('data/earth.bin').then(r => r.arrayBuffer()).then(buf => {
        const dv = new DataView(buf), N = Math.floor(buf.byteLength / 5);
        pts = new Float32Array(N * 3); flag = new Uint8Array(N); rnd = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const v = vec(dv.getInt16(i * 5, true) / 100, dv.getInt16(i * 5 + 2, true) / 100);
          pts[i * 3] = v[0]; pts[i * 3 + 1] = v[1]; pts[i * 3 + 2] = v[2]; flag[i] = dv.getUint8(i * 5 + 4); rnd[i] = Math.random();
        }
        n = N;
      }).catch(() => {});
    };
    new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { load(); ob.disconnect(); } }, { rootMargin: '600px' }).observe(canvas);

    let W = 0, H = 0;
    const size = () => { [W, H] = sizeCanvas(canvas, ctx); };
    size(); new ResizeObserver(size).observe(canvas);
    const st = { yaw: 78 * DEG, pitch: 20 * DEG, vy: 0, vp: 0, drag: null, reveal: 0, born: -1 };
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', e => { st.drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointermove', e => {
      if (!st.drag) return;
      const dx = e.clientX - st.drag[0], dy = e.clientY - st.drag[1];
      st.yaw -= dx * 0.007; st.pitch = clamp(st.pitch + dy * 0.004, -0.6, 1.0);
      st.vy = -dx * 0.42; st.vp = dy * 0.24; st.drag = [e.clientX, e.clientY];
    });
    const up = () => { st.drag = null; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

    const LV = 8, land = Array.from({ length: LV }, () => []), india = Array.from({ length: LV }, () => []);
    visibleLoop(canvas, (dt, t) => {
      if (W < 10) return;
      ctx.clearRect(0, 0, W, H);
      const R = Math.min(W * 0.42, H * 0.37), cx = W / 2, cy = H * 0.43;
      // atmosphere and ocean
      const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.32);
      halo.addColorStop(0, 'rgba(95,170,255,.28)'); halo.addColorStop(1, 'rgba(95,170,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.32, 0, 6.283); ctx.fill();
      const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      sea.addColorStop(0, '#16305a'); sea.addColorStop(1, '#060d1d');
      ctx.fillStyle = sea; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
      if (!n) return;
      if (st.born < 0) st.born = t;
      if (!st.drag) {
        st.yaw += (reduce ? 0 : 0.1) * dt + st.vy * dt; st.pitch = clamp(st.pitch + st.vp * dt, -0.6, 1.0);
        st.vy *= Math.pow(0.04, dt); st.vp *= Math.pow(0.04, dt);
        st.pitch = lerp(st.pitch, 20 * DEG, Math.min(1, dt * 0.4));
      }
      st.reveal = reduce ? 1 : Math.min(1, (t - st.born) * 0.6);
      const cY = Math.cos(st.yaw), sY = Math.sin(st.yaw), cP = Math.cos(st.pitch), sP = Math.sin(st.pitch);
      const proj = (x, y, z) => { const x1 = x * cY - z * sY, z1 = x * sY + z * cY; return [x1, y * cP - z1 * sP, y * sP + z1 * cP]; };
      for (let l = 0; l < LV; l++) { land[l].length = 0; india[l].length = 0; }
      const skip = small() ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const fl = flag[i];
        if (!fl && skip > 1 && i % skip) continue;
        const [x, y, z] = proj(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
        if (z < 0.02) continue;
        const rv = clamp((st.reveal - rnd[i] * 0.85) / 0.15, 0, 1);
        const a = Math.min(1, z * 1.6) * (0.35 + 0.65 * z) * rv; if (a < 0.04) continue;
        const lv = Math.min(LV - 1, Math.floor(a * LV));
        (fl ? india : land)[lv].push(cx + x * R, cy - y * R);
      }
      const ds = small() ? 1.6 : 1.7;
      for (let l = 0; l < LV; l++) {
        const al = (l + 0.5) / LV;
        if (land[l].length) { ctx.fillStyle = '#a9c8f5'; ctx.globalAlpha = al * 0.9; const b = land[l]; for (let k = 0; k < b.length; k += 2) ctx.fillRect(b[k] - ds / 2, b[k + 1] - ds / 2, ds, ds); }
        if (india[l].length) { ctx.fillStyle = '#ffb547'; ctx.globalAlpha = al; const b = india[l]; for (let k = 0; k < b.length; k += 2) ctx.fillRect(b[k] - ds * 0.6, b[k + 1] - ds * 0.6, ds * 1.2, ds * 1.2); }
      }
      // flight arcs: a bright head with a fading tail
      const on = clamp((st.reveal - 0.6) * 2.5, 0, 1);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineWidth = small() ? 1.4 : 1.7;
      for (const arc of arcs) {
        const head = reduce ? 1 : ((t * arc.speed + arc.delay) % 1.6), tail = head - 0.4;
        const L = arc.line, last = L.length - 1;
        let prevPt = null;
        for (let k = 0; k <= last; k++) {
          const u = k / last; if (u > head || u < tail) { prevPt = null; continue; }
          const [x, y, z] = proj(...L[k]);
          const hidden = z < 0 && x * x + y * y < 1;
          const sx = cx + x * R, sy = cy - y * R;
          if (prevPt && !hidden) {
            ctx.globalAlpha = clamp((u - tail) / 0.4, 0, 1) * on * clamp(z + 0.4, 0, 1);
            ctx.strokeStyle = u > head - 0.03 ? '#fff3dc' : '#ff9f3a';
            ctx.beginPath(); ctx.moveTo(prevPt[0], prevPt[1]); ctx.lineTo(sx, sy); ctx.stroke();
          }
          prevPt = hidden ? null : [sx, sy];
        }
      }
      // city lights
      for (const c of cities) {
        const [x, y, z] = proj(...c.v); if (z < 0.05) continue;
        const sx = cx + x * R, sy = cy - y * R, pulse = reduce ? 0.5 : (t * 0.8 + c.ph) % 1;
        ctx.globalAlpha = on * z * (1 - pulse) * 0.6; ctx.strokeStyle = '#ffcf87'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sx, sy, 3 + pulse * 10, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = on * z; ctx.fillStyle = '#ffe3b5'; ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }, true);
  }

  heroField($('#field'));
  morphField($('#showreel'));
  ringField($('#ring'));
  globe($('#globe'));


  /* ======================================================================
     Thread: a line with loops and a dot that rides it. Used by the
     process story and by the small dividers between sections.
     ====================================================================== */
  const NS = 'http://www.w3.org/2000/svg';
  const loopAt = (cx, y, r) => ` L ${cx - r} ${y} C ${cx + r * 1.25} ${y} ${cx + r * 1.35} ${y - 2.1 * r} ${cx} ${y - 2.1 * r} C ${cx - r * 1.35} ${y - 2.1 * r} ${cx - r * 1.25} ${y} ${cx + r} ${y}`;
  // parts: array of path fragments; returns d and the length at the end of each part
  function threadShape(svg, parts) {
    let probe = svg.querySelector('.t-probe');
    if (!probe) { probe = document.createElementNS(NS, 'path'); probe.setAttribute('class', 't-probe'); probe.style.visibility = 'hidden'; svg.appendChild(probe); }
    let d = '', stops = [];
    for (const part of parts) { d += part; probe.setAttribute('d', d); stops.push(probe.getTotalLength ? probe.getTotalLength() : 0); }
    return { d, stops, total: stops[stops.length - 1] };
  }
  function threadPaint(svg, shape, len) {
    const base = $('.t-base', svg), ink = $('.t-ink', svg), dot = $('.t-dot', svg);
    if (base.getAttribute('d') !== shape.d) { base.setAttribute('d', shape.d); ink.setAttribute('d', shape.d); ink.style.strokeDasharray = `${shape.total} ${shape.total + 10}`; }
    ink.style.strokeDashoffset = shape.total - len;
    if (ink.getPointAtLength) { const pt = ink.getPointAtLength(clamp(len, 0, shape.total)); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); }
  }
  const rules = $$('.thread-rule').map(el => {
    const svg = $('svg', el), o = { svg, shape: null, p: reduce ? 1 : 0 };
    o.build = () => {
      const w = svg.clientWidth || el.clientWidth, h = svg.clientHeight || 90, y = h * 0.78, r = small() ? 13 : 18;
      o.shape = threadShape(svg, [`M 0 ${y}`, loopAt(w * 0.42, y, r) + loopAt(w * 0.56, y, r), ` L ${w} ${y}`]);
      threadPaint(svg, o.shape, o.shape.total * (0.04 + 0.92 * o.p));
    };
    return o;
  });
  const buildRules = () => rules.forEach(o => o.build());
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(buildRules);
  addEventListener('resize', () => { clearTimeout(buildRules.t); buildRules.t = setTimeout(buildRules, 150); });

  // stats bars in the last scene of the story
  const barsBox = $('.p-bars');
  if (barsBox) barsBox.innerHTML = Array.from({ length: 18 }, (_, i) => `<i style="height:${(14 + 84 * Math.pow(i / 17, 1.7) + (i % 3) * 2).toFixed(1)}%"></i>`).join('');

  /* ---------- text helpers ---------- */
  const typeOnce = (el, speed = 16) => {
    const text = el.dataset.full; let i = 0;
    const typed = $('.typed', el) || el;
    const caret = $('.caret', el);
    caret && caret.classList.add('typing');
    const go = () => { i = Math.min(text.length, i + 1); typed.textContent = text.slice(0, i); if (i < text.length) setTimeout(go, speed + Math.random() * 22); else caret && caret.classList.remove('typing'); };
    go();
  };
  // wraps each word of a heading so it can slide up out of a mask
  const maskWords = el => {
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="rw" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  };
  // wraps every character so copy can fill from grey to ink as you scroll
  const splitChars = el => {
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.innerHTML = txt.split(/\s+/).map(w => `<span class="w" aria-hidden="true" style="white-space:nowrap">${[...w].map(c => `<span class="fc">${c}</span>`).join('')}</span>`).join(' ');
    return $$('.fc', el);
  };

  /* ======================================================================
     GSAP choreography
     ====================================================================== */
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const t = id.length > 1 && $(id); if (!t) return;
    e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: -70, duration: 1.4 }) : t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  const nav = $('.nav');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { nav.classList.toggle('solid', s.scroll() > 30); nav.classList.toggle('hide', s.direction === 1 && s.scroll() > 500 && !document.body.classList.contains('menu-open')); } });

  // counters
  $$('.count').forEach(c => {
    const to = +c.dataset.to;
    if (reduce) return;
    c.textContent = '0';
    ScrollTrigger.create({ trigger: c, start: 'top 92%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: to, duration: 2.2, ease: 'expo.out', onUpdate: () => (c.textContent = fmt(o.v)) }); } });
  });

  const cta = $('#cta-title'); cta.dataset.full = cta.dataset.text;
  const st = $('#typeLine'); const stText = st.dataset.text;

  if (reduce) { $$('.caret').forEach(c => (c.style.display = 'none')); return; }

  /* ---------- magnetic pills and spotlight cards (mouse only) ---------- */
  if (fine) {
    $$('.btn, .car-nav button').forEach(b => {
      const qx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' }), qy = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.32); });
      b.addEventListener('pointerleave', () => { qx(0); qy(0); });
    });
    const spot = (el, light, deg) => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        light.style.setProperty('--mx', `${x * 100}%`); light.style.setProperty('--my', `${y * 100}%`);
        if (deg) gsap.to(el, { rotateY: (x - 0.5) * deg, rotateX: -(y - 0.5) * deg, transformPerspective: 1000, duration: 0.6, ease: 'power3', overwrite: 'auto' });
      });
      if (deg) el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1,0.5)', overwrite: 'auto' }));
    };
    $$('.f-card').forEach(c => spot(c, $('.in', c) || c, c.classList.contains('is-globe') ? 0 : 5));
    $$('.plan').forEach(p => spot(p, p, 6));
  }


  /* ---------- thread dividers ink in as you pass them ---------- */
  rules.forEach(o => ScrollTrigger.create({ trigger: o.svg, start: 'top 92%', end: 'bottom 35%', scrub: 0.6, onUpdate: s => { o.p = s.progress; o.shape && threadPaint(o.svg, o.shape, o.shape.total * (0.04 + 0.92 * o.p)); } }));

  /* ---------- process story: pinned scenes tied together by the thread ---------- */
  (function storyScenes() {
    const sec = $('.story'); if (!sec) return;
    const stage = $('.story-stage', sec), scenes = $$('.scene', sec), svg = $('.thread', sec);
    const N = scenes.length;
    sec.classList.add('live');
    scenes.forEach(sc => {
      const h = $('.scene-title', sc);
      h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
      h.innerHTML = h.innerHTML.split(/(<br>)/).map(part => part === '<br>' ? part : part.trim().split(/\s+/).map(w => `<span class="sw" aria-hidden="true">${w}</span>`).join(' ')).join('');
    });
    let shape = null, len = 0;
    const layout = () => {
      const W = stage.clientWidth, H = stage.clientHeight, mob = W <= 820;
      let pw, ph, px, py;
      if (mob) { pw = Math.min(W * 0.72, 300); ph = H * 0.62; px = (W - pw) / 2; py = H * 0.42; }
      else { ph = H * 0.95; pw = Math.min(380, ph * 0.5); px = W * 0.66 - pw / 2; py = H * 0.13; }
      Object.entries({ '--pw': pw, '--ph': ph, '--px': px, '--py': py }).forEach(([k, v]) => stage.style.setProperty(k, v + 'px'));
      // the thread: start, three loops, then a rise that becomes the reach chart
      const y = mob ? H * 0.9 : H * 0.8, r = mob ? 17 : 26;
      const lx = mob ? [0.26, 0.48, 0.7] : [0.18, 0.31, 0.44];
      const ex = px + pw - (mob ? 30 : 40), ey = py + (mob ? 180 : 200);
      const rx = mob ? W * 0.8 : W * 0.53;
      shape = threadShape(svg, [
        `M -20 ${y} L ${W * (mob ? 0.08 : 0.06)} ${y}`,
        loopAt(W * lx[0], y, r) + ` L ${W * lx[0] + r * 2.2} ${y}`,
        loopAt(W * lx[1], y, r) + ` L ${W * lx[1] + r * 2.2} ${y}`,
        loopAt(W * lx[2], y, r) + ` L ${rx} ${y} C ${rx + (ex - rx) * 0.45} ${y} ${rx + (ex - rx) * 0.4} ${ey} ${ex} ${ey}`,
        ` C ${ex + 60} ${ey} ${W - 40} ${ey - 30} ${W + 40} ${ey - 40}`
      ]);
      threadPaint(svg, shape, len);
    };
    layout();
    const ro = new ResizeObserver(() => { layout(); });
    ro.observe(stage);

    // starting state: only the first scene shows
    const parts = scenes.map(sc => ({ words: $$('.sw', sc), pane: $('.pane', sc), float: $('.float', sc), bg: sc.dataset.bg }));
    stage.style.background = parts[0].bg;
    parts.forEach((p, i) => { if (i) { gsap.set(p.words, { autoAlpha: 0, y: 40 }); gsap.set(p.pane, { autoAlpha: 0, y: 50 }); gsap.set(p.float, { autoAlpha: 0, y: 30, scale: 0.92 }); } });
    const bars = $$('.p-bars i', sec), big = $('.p-big', sec), render = $('.float-render b i', sec);
    gsap.set(bars, { scaleY: 0 });

    const dot = { l: 1 };
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.addLabel('s0', 0);
    for (let i = 1; i < N; i++) {
      const a = parts[i - 1], b = parts[i];
      tl.fromTo(dot, { l: i }, { l: i + 1, duration: 1, ease: 'power1.inOut', immediateRender: false }, i - 1)
        .to(stage, { backgroundColor: b.bg, duration: 0.5, ease: 'none' }, i - 0.75)
        .to(a.words, { autoAlpha: 0, y: -28, filter: 'blur(6px)', stagger: 0.03, duration: 0.28, ease: 'power2.in' }, i - 0.9)
        .to(a.float, { autoAlpha: 0, y: -16, scale: 0.96, duration: 0.25, ease: 'power2.in' }, i - 0.9)
        .to(a.pane, { autoAlpha: 0, y: -30, duration: 0.28, ease: 'power2.in' }, i - 0.85)
        .fromTo(b.words, { autoAlpha: 0, y: 40, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', stagger: 0.05, duration: 0.42, immediateRender: false }, i - 0.58)
        .fromTo(b.pane, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.42, immediateRender: false }, i - 0.56)
        .fromTo(b.float, { autoAlpha: 0, y: 30, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)', immediateRender: false }, i - 0.42)
        .addLabel('s' + i, i);
    }
    if (render) tl.fromTo(render, { width: '18%' }, { width: '96%', duration: 0.5, ease: 'none', immediateRender: false }, 1.5);
    if (bars.length) tl.to(bars, { scaleY: 1, stagger: 0.01, duration: 0.3, ease: 'power2.out' }, 2.5);
    if (big) { const o = { v: 0 }; tl.to(o, { v: 41938, duration: 0.6, ease: 'power2.out', onUpdate: () => (big.textContent = fmt(o.v)) }, 2.4); }

    // the dot follows the timeline: stop k is the end of thread part k
    const placeDot = () => {
      if (!shape) return;
      const k = clamp(dot.l, 0, shape.stops.length - 1), i = Math.floor(k), f = k - i;
      const from = i === 0 ? 0 : shape.stops[i - 1], to = shape.stops[Math.min(i, shape.stops.length - 1)];
      len = i >= N ? shape.stops[N - 1] : lerp(from, to, f);
      threadPaint(svg, shape, len);
    };
    tl.eventCallback('onUpdate', placeDot);

    const vid = $('.pane-video video', sec);
    let active = 0;
    ScrollTrigger.create({
      trigger: stage, pin: true, start: 'top top', end: () => '+=' + Math.round(innerHeight * (N - 1) * 0.95),
      scrub: 0.7, animation: tl, anticipatePin: 1,
      snap: { snapTo: 'labelsDirectional', duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power2.inOut' },
      onUpdate: s => {
        const now = Math.min(N - 1, Math.round(tl.time()));
        if (now !== active) {
          active = now;
          if (vid) { if (active === 2) { if (!vid.src) vid.src = vid.dataset.lazy; vid.play().catch(() => {}); } else vid.pause(); }
        }
      }
    });
    placeDot();
  })();

  /* ---------- hero: the headline types itself in ---------- */
  const h1 = $('.hero h1');
  const hText = h1.textContent.trim();
  h1.innerHTML = hText.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  const chars = $$('.ch', h1);
  const hCaret = document.createElement('span'); hCaret.className = 'caret typing'; hCaret.setAttribute('aria-hidden', 'true');
  chars[0].before(hCaret);
  gsap.set(['.hero-logo', '.hero .lead', '.hero-cta .btn', '.hero-note'], { autoAlpha: 0, y: 16 });
  gsap.from('.nav-in > *', { y: -14, autoAlpha: 0, duration: 1, stagger: 0.06, ease: 'expo.out', delay: 0.1 });
  gsap.to('.hero-logo', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', delay: 0.15 });
  let ci = 0, restDone = false;
  const heroRest = () => {
    if (restDone) return; restDone = true;
    gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } })
      .to('.hero .lead', { autoAlpha: 1, y: 0 })
      .to('.hero-cta .btn', { autoAlpha: 1, y: 0, stagger: 0.08 }, 0.12)
      .to('.hero-note', { autoAlpha: 1, y: 0 }, 0.3);
  };
  const typeHero = () => {
    if (ci < chars.length) {
      chars[ci].classList.add('on'); chars[ci].after(hCaret);
      const c = hText.replace(/ /g, '')[ci]; ci++;
      if (ci >= Math.round(chars.length * 0.55)) heroRest();
      setTimeout(typeHero, (c === ',' || c === '.' ? 160 : 34) + Math.random() * 26);
    } else {
      hCaret.classList.remove('typing');
      setTimeout(() => gsap.to(hCaret, { autoAlpha: 0, duration: 0.6 }), 2600);
      const f = $('#field'), r = f.getBoundingClientRect(), hr = h1.getBoundingClientRect();
      f.ripple && f.ripple(hr.left - r.left + hr.width / 2, hr.top - r.top + hr.height / 2);
    }
  };
  setTimeout(typeHero, 450);
  gsap.to('.hero-in', { y: -70, scale: 0.97, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });

  // showreel grows from a framed card to nearly full width
  gsap.fromTo('#showreel', { scale: 0.84, borderRadius: 48, y: 30 }, { scale: 1, borderRadius: 24, y: 0, ease: 'none', scrollTrigger: { trigger: '#showreel', start: 'top bottom', end: 'top 14%', scrub: true } });
  gsap.from('.showreel .morph-label, .showreel .scenes, .showreel-cap, .play-btn', { y: 20, autoAlpha: 0, stagger: 0.08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '#showreel', start: 'top 60%', once: true } });

  // statement types as you scroll, the rest waits in grey
  const sTyped = $('.typed', st), sGhost = $('.ghost', st), sCaret = $('.caret', st);
  const paint = p => { const n = Math.round(stText.length * p); sTyped.textContent = stText.slice(0, n); sGhost.textContent = stText.slice(n); };
  paint(0);
  ScrollTrigger.create({ trigger: st, start: 'top 82%', end: 'bottom 42%', scrub: 0.6, onUpdate: s => { paint(s.progress); sCaret && sCaret.classList.toggle('typing', s.progress > 0 && s.progress < 1); } });

  // section headings slide up out of a mask, word by word
  $$('.sec-top h2, .proof-head h2, .pricing-head h2, .faq h2, .about h2').forEach(h => {
    maskWords(h);
    gsap.from($$('.rw > span', h), { yPercent: 115, rotate: 3, duration: 1.2, stagger: 0.05, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
  });
  $$('.sec-top p, .proof-head p, .pricing-head .eyebrow, .pricing-head p').forEach(p => gsap.from(p, { y: 24, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } }));

  // features: card floats up, copy fills from grey to ink while you read
  $$('.feature').forEach(f => {
    const card = $('.f-card', f), p = $('.fill-on', f);
    gsap.from(card, { y: 110, scale: 0.92, autoAlpha: 0, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 82%', once: true } });
    gsap.from($('h3', f), { y: 26, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 76%', once: true } });
    gsap.from($('.btn', f), { y: 16, autoAlpha: 0, duration: 1, delay: 0.3, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 76%', once: true } });
    if (p) {
      const cs = splitChars(p);
      let lit = 0;
      ScrollTrigger.create({ trigger: p, start: 'top 85%', end: small() ? 'bottom 55%' : 'bottom 60%', scrub: true, onUpdate: s => {
        const want = Math.round(s.progress * cs.length);
        if (want > lit) for (let i = lit; i < want; i++) cs[i].classList.add('on'); else for (let i = want; i < lit; i++) cs[i].classList.remove('on');
        lit = want;
      } });
    }
    const inner = $('.in', card);
    inner && gsap.to(inner, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // feature 1 pieces
  gsap.from('.c-stat', { y: 34, autoAlpha: 0, scale: 0.9, stagger: 0.15, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.c-phone', start: 'top 70%', once: true } });
  gsap.to('.c-stat.s1', { y: -46, ease: 'none', scrollTrigger: { trigger: '.c-phone', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to('.c-stat.s2', { y: 34, ease: 'none', scrollTrigger: { trigger: '.c-phone', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to('.c-stat.s3', { y: -22, ease: 'none', scrollTrigger: { trigger: '.c-phone', start: 'top bottom', end: 'bottom top', scrub: true } });
  const pv = $('.c-phone video');
  pv && new IntersectionObserver(([en]) => { if (en.isIntersecting) { if (!pv.src) pv.src = pv.dataset.lazy; pv.play().catch(() => {}); } else pv.pause(); }, { threshold: 0.3 }).observe(pv);
  // feature 2 rows tick in
  gsap.from('.c-news .row', { x: -30, autoAlpha: 0, stagger: 0.16, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.c-news', start: 'top 72%', once: true } });

  // work + proof
  gsap.from('.rc', { x: 140, autoAlpha: 0, stagger: 0.06, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#carousel', start: 'top 85%', once: true } });
  gsap.from('.proof-box', { y: 60, scale: 0.97, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.proof-box', start: 'top 85%', once: true } });
  gsap.from('.proof-grid > *', { y: 30, autoAlpha: 0, stagger: 0.07, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.proof-grid', start: 'top 88%', once: true } });

  // pricing
  gsap.from('.plan', { y: 80, autoAlpha: 0, stagger: 0.09, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.plans', start: 'top 85%', once: true } });
  gsap.from('.custom', { y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.custom', start: 'top 90%', once: true } });
  gsap.from('.custom .mix span', { scale: 0.6, autoAlpha: 0, stagger: 0.05, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: '.custom', start: 'top 85%', once: true } });

  // faq, about
  gsap.from('.qa', { y: 24, autoAlpha: 0, stagger: 0.07, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true } });
  gsap.from('.about-copy > p, .credit', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.about-copy', start: 'top 88%', once: true } });

  // CTA panel grows, heading types
  gsap.fromTo('.cta', { scale: 0.9, borderRadius: 48 }, { scale: 1, borderRadius: 28, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top 25%', scrub: true } });
  $('.typed', cta).textContent = '';
  ScrollTrigger.create({ trigger: '.cta', start: 'top 60%', once: true, onEnter: () => typeOnce(cta, 40) });
  gsap.from('.cta p, .cta-btns .btn', { y: 20, autoAlpha: 0, stagger: 0.08, duration: 1, delay: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 60%', once: true } });

  // footer wordmark rises, and its letters float up under the cursor
  const wm = $('.wordmark');
  gsap.fromTo(wm, { yPercent: 70 }, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  if (fine) {
    wm.innerHTML = [...wm.textContent].map(c => c === ' ' ? ' ' : `<span class="l">${c}</span>`).join('');
    wm.classList.add('split');
    const ls = $$('.l', wm).map(l => ({ el: l, q: gsap.quickTo(l, 'y', { duration: 0.7, ease: 'power3' }), r: gsap.quickTo(l, 'rotate', { duration: 0.7, ease: 'power3' }) }));
    const foot = $('.footer');
    foot.addEventListener('pointermove', e => ls.forEach(o => { const b = o.el.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), f = Math.exp(-(dx * dx) / (2 * 110 * 110)); o.q(-f * b.height * 0.14); o.r(f * (dx > 0 ? -4 : 4)); }));
    foot.addEventListener('pointerleave', () => ls.forEach(o => { o.q(0); o.r(0); }));
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
