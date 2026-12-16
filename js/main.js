(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth <= 820;
  const DPR = () => Math.min(devicePixelRatio || 1, 2);
  const PAL = ['#ffb547', '#6ab7ff', '#b39cff', '#7fe0c4', '#0d1321'];
  const fmt = n => Math.round(n).toLocaleString('en-US');

  const REELS = [
    { k: 'a350', t: "Air India's first A350-1000 lands in Delhi", c: 'Aviation news', l: '0:43' },
    { k: 'bengal', t: 'Inside the Bengal mine blast', c: 'Current affairs', l: '0:45' },
    { k: 'indigo', t: 'The IndiGo outage, explained', c: 'Aviation news', l: '0:36' },
    { k: 'chandrayaan', t: "Chandrayaan and the moon's south pole", c: 'Space', l: '0:55' },
    { k: 'blackbox', t: 'Why the black box is orange', c: 'Aviation', l: '0:52' },
    { k: 'window', t: 'The tiny hole in a plane window', c: 'Aviation', l: '1:01' },
    { k: 'oxygen', t: 'How cabin oxygen masks work', c: 'Aviation', l: '0:37' },
    { k: 'contrails', t: 'What a contrail really is', c: 'Aviation', l: '1:01' },
    { k: 'tyres', t: 'Why aircraft tyres hold nitrogen', c: 'Aviation', l: '0:56' }
  ];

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
  $('#icons').innerHTML = one + one + one;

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
    e.preventDefault();
    mv.src = `media/${b.dataset.open}.mp4`; mv.poster = `media/${b.dataset.open}.jpg`;
    modal.showModal(); lenis && lenis.stop(); mv.play().catch(() => {});
  });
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
      if (window.gsap && !reduce) gsap.to(a, { height: open ? 'auto' : 0, duration: 0.6, ease: 'expo.out' });
      else a.style.height = open ? 'auto' : '0';
    };
  });

  /* ======================================================================
     Particle systems (2D canvas)
     ====================================================================== */
  const pointer = { x: -9999, y: -9999 };
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

  function visibleLoop(el, fn) {
    let on = false, raf = 0, last = performance.now();
    if (reduce) { new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { for (let i = 0; i < 200; i++) fn(0.016, i * 0.016); ob.disconnect(); } }).observe(el); return; }
    const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now; fn(dt, now / 1000); };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }, { rootMargin: '80px' }).observe(el);
  }

  // Hero: floating "antigravity" dashes that drift up and dodge the cursor
  function heroField(canvas) {
    const ctx = canvas.getContext('2d');
    let W, H, P = [], alpha = 0;
    const make = () => {
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = W * DPR(); canvas.height = H * DPR(); ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0);
      const n = Math.min(420, Math.round(W * H / (small() ? 5200 : 6200)));
      P = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0,
        s: 0.35 + Math.random() * 0.9, len: 2 + Math.random() * 5, a: Math.random() * Math.PI * 2,
        c: PAL[Math.random() < 0.55 ? 4 : Math.floor(Math.random() * 4)], o: 0.25 + Math.random() * 0.6, ph: Math.random() * 10
      }));
    };
    make(); new ResizeObserver(make).observe(canvas);
    visibleLoop(canvas, (dt, t) => {
      alpha = Math.min(1, alpha + dt * 0.8);
      ctx.clearRect(0, 0, W, H);
      const r = canvas.getBoundingClientRect(); const mx = pointer.x - r.left, my = pointer.y - r.top;
      for (const p of P) {
        p.vy += (-p.s * 14 - p.vy) * dt * 1.5;
        p.vx += (Math.sin(t * 0.6 + p.ph) * 8 - p.vx) * dt * 1.2;
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 140;
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 900; p.vx += dx / d * f * dt; p.vy += dy / d * f * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        const ang = Math.atan2(p.vy, p.vx);
        // fade near the headline so text stays crisp
        const cx = Math.abs(p.x - W / 2) / (W * 0.34), cy = Math.abs(p.y - H * 0.5) / (H * 0.3);
        const calm = Math.min(1, Math.max(0.12, Math.hypot(cx, cy) - 0.25));
        ctx.globalAlpha = p.o * alpha * calm;
        ctx.strokeStyle = p.c; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - Math.cos(ang) * p.len, p.y - Math.sin(ang) * p.len); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  // Showreel: particles that morph between shapes
  function morphField(canvas, labelEl) {
    const ctx = canvas.getContext('2d');
    let W, H, P = [], shapes = [], cur = 0, timer = 0;
    const words = ['Aviation', 'Space', 'News in 24 hours', '3D, built from nothing'];
    const draws = [
      (g, w, h) => { // airliner, top view
        const s = Math.min(w, h) * 0.0042; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.18); g.scale(s, s);
        g.beginPath();
        g.moveTo(0, -95); g.bezierCurveTo(9, -90, 10, -70, 10, -50); g.lineTo(10, -14); g.lineTo(92, 22); g.lineTo(92, 34); g.lineTo(10, 16);
        g.lineTo(9, 62); g.lineTo(34, 80); g.lineTo(34, 89); g.lineTo(0, 80); g.lineTo(-34, 89); g.lineTo(-34, 80); g.lineTo(-9, 62);
        g.lineTo(-10, 16); g.lineTo(-92, 34); g.lineTo(-92, 22); g.lineTo(-10, -14); g.lineTo(-10, -50); g.bezierCurveTo(-10, -70, -9, -90, 0, -95);
        g.fill(); g.restore();
      },
      (g, w, h) => { // planet with ring
        const r = Math.min(w, h) * 0.2; g.save(); g.translate(w / 2, h / 2);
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
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
      canvas.width = W * DPR(); canvas.height = H * DPR(); ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0);
      const n = small() ? 900 : 1700;
      shapes = draws.map(d => sample(d, n));
      if (P.length !== n) P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: 1 + Math.random() * 1.4, o: 0.35 + Math.random() * 0.65, j: Math.random() * 6.28, hue: Math.random() }));
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); new ResizeObserver(build).observe(canvas); });
    const setShape = i => { cur = i; timer = 0; if (labelEl) { labelEl.style.opacity = 0; setTimeout(() => { labelEl.textContent = words[i]; labelEl.style.opacity = 1; }, 250); } };
    if (labelEl) labelEl.style.transition = 'opacity .25s';
    visibleLoop(canvas, (dt, t) => {
      if (!shapes.length) return;
      timer += dt; if (!reduce && timer > 3.4) setShape((cur + 1) % shapes.length);
      ctx.clearRect(0, 0, W, H);
      const r = canvas.getBoundingClientRect(); const mx = pointer.x - r.left, my = pointer.y - r.top;
      const T = shapes[cur];
      for (let i = 0; i < P.length; i++) {
        const p = P[i], tx = T[i][0] + Math.sin(t * 1.3 + p.j) * 1.6, ty = T[i][1] + Math.cos(t * 1.1 + p.j) * 1.6;
        p.vx += (tx - p.x) * 7 * dt; p.vy += (ty - p.y) * 7 * dt;
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 90;
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2600; p.vx += dx / d * f * dt; p.vy += dy / d * f * dt; }
        p.vx *= 1 - 5.5 * dt; p.vy *= 1 - 5.5 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 260);
        ctx.globalAlpha = p.o;
        ctx.fillStyle = sp > 0.25 ? (p.hue < .33 ? '#ffb547' : p.hue < .66 ? '#6ab7ff' : '#b39cff') : '#fff';
        ctx.fillRect(p.x, p.y, p.r, p.r);
      }
      ctx.globalAlpha = 1;
    });
    if (fine) canvas.parentElement.addEventListener('click', e => { if (!e.target.closest('button')) setShape((cur + 1) % shapes.length); });
  }

  // CTA: a rotating ring of particles
  function ringField(canvas) {
    const ctx = canvas.getContext('2d');
    let W, H; const N = small() ? 900 : 1600; const pts = [];
    for (let i = 0; i < N; i++) { const u = Math.random() * 6.283, v = Math.random() * 6.283; pts.push([u, v, Math.random()]); }
    const size = () => { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; canvas.width = W * DPR(); canvas.height = H * DPR(); ctx.setTransform(DPR(), 0, 0, DPR(), 0, 0); };
    size(); new ResizeObserver(size).observe(canvas);
    let mxs = 0, mys = 0;
    visibleLoop(canvas, (dt, t) => {
      ctx.clearRect(0, 0, W, H);
      const r = canvas.getBoundingClientRect();
      const tx = (pointer.x - r.left) / W - 0.5, ty = (pointer.y - r.top) / H - 0.5;
      if (Math.abs(tx) < 0.8 && Math.abs(ty) < 0.8) { mxs += (tx - mxs) * dt * 2; mys += (ty - mys) * dt * 2; }
      const cx = small() ? W * 0.5 : W * 0.7, cy = small() ? H * 0.78 : H * 0.5, R = Math.min(W, H) * (small() ? 0.36 : 0.34), rr = R * 0.32;
      const ay = Math.sin(t * 0.35) * 0.55 + mxs * 1.1, ax = 0.42 + Math.sin(t * 0.27) * 0.18 + mys * 0.7;
      const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
      for (const [u, v0, k] of pts) {
        const v = v0 + t * 0.4;
        let x = (R + rr * Math.cos(v)) * Math.cos(u), y = (R + rr * Math.cos(v)) * Math.sin(u), z = rr * Math.sin(v);
        let x2 = x * cY + z * sY, z2 = -x * sY + z * cY;
        let y2 = y * cX - z2 * sX, z3 = y * sX + z2 * cX;
        const f = 600 / (600 + z3), px = cx + x2 * f, py = cy + y2 * f;
        const depth = (z3 + R + rr) / (2 * (R + rr));
        ctx.globalAlpha = (0.18 + (1 - depth) * 0.82) * (small() ? 0.55 : 1);
        ctx.fillStyle = k < 0.07 ? '#ffb547' : k < 0.12 ? '#6ab7ff' : '#fff';
        const s = 0.8 + (1 - depth) * 1.6; ctx.fillRect(px, py, s, s);
      }
      ctx.globalAlpha = 1;
    });
  }

  heroField($('#field'));
  morphField($('#morph'), $('.morph-word'));
  ringField($('#ring'));

  /* ---------- globe (drag to spin) ---------- */
  const gCanvas = $('#globe');
  if (typeof GlobeLib !== 'undefined') {
    GlobeLib.createGlobe(gCanvas, { mobile: small(), dataUrl: 'data/earth.bin' }).then(g => {
      new IntersectionObserver(([en]) => g.setRunning(en.isIntersecting), { rootMargin: '100px' }).observe(gCanvas);
      let down = null;
      gCanvas.style.touchAction = 'pan-y'; gCanvas.style.cursor = 'grab';
      gCanvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; gCanvas.setPointerCapture(e.pointerId); gCanvas.style.cursor = 'grabbing'; });
      gCanvas.addEventListener('pointermove', e => { if (!down) return; g.nudge((e.clientX - down[0]) * 0.006, (e.clientY - down[1]) * 0.004); down = [e.clientX, e.clientY]; });
      const up = () => { down = null; gCanvas.style.cursor = 'grab'; };
      gCanvas.addEventListener('pointerup', up); gCanvas.addEventListener('pointercancel', up);
    }).catch(() => {});
  }

  /* ---------- typing helpers ---------- */
  const typeOnce = (el, speed = 16) => {
    const text = el.dataset.full; let i = 0;
    const typed = $('.typed', el) || el;
    const caret = $('.caret', el);
    const go = () => { i = Math.min(text.length, i + 1); typed.textContent = text.slice(0, i); if (i < text.length) setTimeout(go, speed + Math.random() * 22); else if (caret && !el.closest('.cta')) setTimeout(() => (caret.style.display = 'none'), 1400); };
    go();
  };

  /* ======================================================================
     GSAP choreography
     ====================================================================== */
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.1 });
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
    ScrollTrigger.create({ trigger: c, start: 'top 92%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => (c.textContent = fmt(o.v)) }); } });
  });

  // typing setup (keep text in HTML for no-JS, clear it for the effect)
  $$('.type-on').forEach(el => { el.dataset.full = el.textContent.trim(); });
  const cta = $('#cta-title'); cta.dataset.full = cta.dataset.text;
  const st = $('#typeLine'); const stText = st.dataset.text;

  if (reduce) {
    $$('.caret').forEach(c => (c.style.display = 'none'));
    return;
  }

  // hero intro
  const h1 = $('.hero h1');
  h1.innerHTML = h1.textContent.split(' ').map(w => `<span class="w"><span>${w}</span></span>`).join(' ');
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.hero-logo', { y: 16, autoAlpha: 0, duration: 1 })
    .from('.hero h1 .w > span', { yPercent: 110, duration: 1.2, stagger: 0.07 }, 0.1)
    .from('.hero .lead', { y: 18, autoAlpha: 0, duration: 1 }, 0.45)
    .from('.hero-cta .btn', { y: 16, autoAlpha: 0, duration: 0.9, stagger: 0.07 }, 0.55)
    .from('.hero-note', { y: 12, autoAlpha: 0, duration: 0.9 }, 0.7)
    .from('.nav-in > *', { y: -14, autoAlpha: 0, duration: 0.9, stagger: 0.05 }, 0.2);
  gsap.to('.hero-in', { y: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '35% top', end: 'bottom top', scrub: true } });

  // showreel grows to full width
  gsap.fromTo('#showreel', { scale: 0.86, borderRadius: 44 }, { scale: 1, borderRadius: 24, ease: 'none', scrollTrigger: { trigger: '#showreel', start: 'top bottom', end: 'top 12%', scrub: true } });

  // icon row drifts with scroll
  const iconLoop = gsap.to('#icons', { xPercent: -33.333, duration: 40, ease: 'none', repeat: -1 });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { gsap.to(iconLoop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 300, 6) * s.direction, duration: 0.2, overwrite: true }); gsap.to(iconLoop, { timeScale: 1, duration: 1.2, delay: 0.25 }); } });
  gsap.from('.ic', { y: 30, autoAlpha: 0, scale: 0.6, stagger: { each: 0.025, from: 'center' }, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: '.icons', start: 'top 92%', once: true } });

  // statement types as you scroll, with the rest ghosted
  const sTyped = $('.typed', st), sGhost = $('.ghost', st);
  const paint = p => { const n = Math.round(stText.length * p); sTyped.textContent = stText.slice(0, n); sGhost.textContent = stText.slice(n); };
  paint(0);
  ScrollTrigger.create({ trigger: st, start: 'top 80%', end: 'bottom 40%', scrub: true, onUpdate: s => paint(s.progress) });

  // features: card rises, copy types
  $$('.feature').forEach(f => {
    const card = $('.f-card', f), p = $('.type-on', f);
    p.textContent = '';
    gsap.from(card, { y: 90, scale: 0.94, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 80%', once: true } });
    gsap.from($('h3', f), { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 75%', once: true } });
    gsap.from($('.btn', f), { y: 16, autoAlpha: 0, duration: 1, delay: 0.4, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 75%', once: true } });
    ScrollTrigger.create({ trigger: f, start: 'top 72%', once: true, onEnter: () => typeOnce(p) });
    gsap.to($('.in', card), { yPercent: -4, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // feature 1 pieces
  gsap.from('.c-stat', { y: 30, autoAlpha: 0, stagger: 0.15, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.c-phone', start: 'top 70%', once: true } });
  gsap.to('.c-stat.s1', { y: -40, ease: 'none', scrollTrigger: { trigger: '.c-phone', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to('.c-stat.s2', { y: 30, ease: 'none', scrollTrigger: { trigger: '.c-phone', start: 'top bottom', end: 'bottom top', scrub: true } });
  const pv = $('.c-phone video');
  new IntersectionObserver(([en]) => { if (en.isIntersecting) { if (!pv.src) pv.src = pv.dataset.lazy; pv.play().catch(() => {}); } else pv.pause(); }, { threshold: 0.3 }).observe(pv);
  // feature 2 rows tick in
  gsap.from('.c-news .row', { x: -30, autoAlpha: 0, stagger: 0.18, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.c-news', start: 'top 70%', once: true } });

  // work + proof
  gsap.from('.rc', { x: 120, autoAlpha: 0, stagger: 0.06, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#carousel', start: 'top 85%', once: true } });
  gsap.from('.proof-box', { y: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.proof-box', start: 'top 85%', once: true } });

  // pricing
  gsap.from('.pricing-head > *', { y: 30, autoAlpha: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pricing-head', start: 'top 82%', once: true } });
  gsap.from('.plan', { y: 70, autoAlpha: 0, stagger: 0.09, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.plans', start: 'top 85%', once: true } });
  gsap.from('.custom', { y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.custom', start: 'top 90%', once: true } });
  gsap.from('.custom .mix span', { scale: 0.6, autoAlpha: 0, stagger: 0.05, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: '.custom', start: 'top 85%', once: true } });
  if (fine) $$('.plan').forEach(pl => {
    pl.addEventListener('pointermove', e => { const r = pl.getBoundingClientRect(); gsap.to(pl, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 6, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 6, transformPerspective: 900, duration: 0.5, ease: 'power3' }); });
    pl.addEventListener('pointerleave', () => gsap.to(pl, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1,0.5)' }));
  });

  // faq, about
  gsap.from('.qa', { y: 24, autoAlpha: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true } });
  gsap.from('.credit', { y: 24, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.credits', start: 'top 90%', once: true } });

  // CTA panel grows, heading types
  gsap.fromTo('.cta', { scale: 0.9, borderRadius: 48 }, { scale: 1, borderRadius: 28, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top 25%', scrub: true } });
  $('.typed', cta).textContent = '';
  ScrollTrigger.create({ trigger: '.cta', start: 'top 60%', once: true, onEnter: () => typeOnce(cta, 38) });
  gsap.from('.cta p, .cta-btns .btn', { y: 20, autoAlpha: 0, stagger: 0.08, duration: 1, delay: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 60%', once: true } });

  // footer wordmark rises
  gsap.fromTo('.wordmark', { yPercent: 70 }, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
