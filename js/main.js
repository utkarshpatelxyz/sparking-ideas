(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= 760;
  const fmt = n => Math.round(n).toLocaleString('en-IN');
  const fmtUS = n => Math.round(n).toLocaleString('en-US');

  const REELS = [
    { k: 'bengal', t: 'Inside the Bengal mine blast', c: 'Current affairs' },
    { k: 'indigo', t: 'The IndiGo outage, explained', c: 'Aviation news' },
    { k: 'chandrayaan', t: "Chandrayaan and the moon's south pole", c: 'Space' },
    { k: 'blackbox', t: 'Why the black box is orange', c: 'Aviation' },
    { k: 'window', t: 'The tiny hole in a plane window', c: 'Aviation' },
    { k: 'oxygen', t: 'How cabin oxygen masks work', c: 'Aviation' },
    { k: 'contrails', t: 'What a contrail really is', c: 'Aviation' },
    { k: 'tyres', t: 'Why aircraft tyres hold nitrogen', c: 'Aviation' }
  ];
  const LEN = { bengal: '0:45', indigo: '0:36', chandrayaan: '0:55', blackbox: '0:52', window: '1:01', oxygen: '0:37', contrails: '1:01', tyres: '0:56', a350: '0:43' };
  const TITLES = Object.fromEntries(REELS.map(r => [r.k, r.t]));
  TITLES.a350 = "Air India's first A350-1000 lands in Delhi";

  /* ---------- clock ---------- */
  const tick = () => {
    const s = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date());
    $$('.clock').forEach(c => (c.textContent = s));
  };
  tick(); setInterval(tick, 15000);

  /* ---------- reels rail ---------- */
  const rail = $('#rail');
  rail.innerHTML = REELS.map(r => `
    <button class="reel" type="button" data-open="${r.k}" data-cursor="play" aria-label="Play: ${r.t}">
      <div class="reel-media"><img src="media/${r.k}.jpg" alt="" loading="lazy" decoding="async"><span class="reel-len">${LEN[r.k]}</span></div>
      <h3>${r.t}</h3><p>${r.c}</p>
    </button>`).join('') + `
    <div class="rail-end"><p>Want one about your aircraft, mission or launch?</p><a href="#contact" class="btn btn-amber magnetic" style="justify-self:start">Start a project</a></div>`;

  if (fine) {
    $$('.reel', rail).forEach(card => {
      let v;
      card.addEventListener('mouseenter', () => {
        if (!v) {
          v = document.createElement('video');
          Object.assign(v, { src: `media/${card.dataset.open}.mp4`, muted: true, loop: true, playsInline: true, preload: 'auto' });
          v.setAttribute('aria-hidden', 'true');
          $('.reel-media', card).prepend(v);
        }
        v.currentTime = 0;
        v.play().then(() => card.classList.add('playing')).catch(() => {});
      });
      card.addEventListener('mouseleave', () => { card.classList.remove('playing'); v && v.pause(); });
    });
  }

  /* ---------- modal ---------- */
  const modal = $('#modal'), mv = $('#modalVideo');
  const openReel = k => {
    mv.src = `media/${k}.mp4`; mv.poster = `media/${k}.jpg`;
    $('#modalTitle').textContent = TITLES[k] || '';
    modal.showModal(); lenis && lenis.stop();
    mv.play().catch(() => {});
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (b) { e.preventDefault(); openReel(b.dataset.open); }
  });
  $('.modal-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => { if (e.target === modal || e.target.classList.contains('modal-in')) modal.close(); });
  modal.addEventListener('close', () => { mv.pause(); mv.removeAttribute('src'); mv.load(); lenis && lenis.start(); });

  /* ---------- menu ---------- */
  const menuBtn = $('.menu-btn'), sheet = $('.sheet');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.setAttribute('aria-hidden', !open);
    open ? lenis && lenis.stop() : lenis && lenis.start();
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- split-flap ---------- */
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
  function flap(el, text, speed = 38) {
    el.innerHTML = '';
    const cells = [...text].map(ch => {
      const i = document.createElement('i');
      i.textContent = ch === ' ' ? ' ' : CH[Math.floor(Math.random() * CH.length)];
      if (ch === ' ') i.style.background = 'transparent';
      el.appendChild(i); return { i, ch };
    });
    if (reduce) { cells.forEach(c => (c.i.textContent = c.ch === ' ' ? ' ' : c.ch)); return; }
    let n = 0;
    const id = setInterval(() => {
      n++;
      let done = true;
      cells.forEach((c, k) => {
        if (c.ch === ' ') return;
        if (n > 6 + k * 2) c.i.textContent = c.ch;
        else { c.i.textContent = CH[Math.floor(Math.random() * CH.length)]; done = false; }
      });
      if (done) clearInterval(id);
    }, speed);
  }

  /* ---------- wait for libs ---------- */
  let lenis = null;
  const ready = () => typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (!ready()) { $('.loader') && $('.loader').remove(); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText, MotionPathPlugin);

  /* ---------- smooth scroll ---------- */
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t, { offset: id === '#top' ? 0 : -10, duration: 1.4 }) : t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- progress + nav ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: s => {
      nav.classList.toggle('solid', s.scroll() > 40);
      nav.classList.toggle('hide', s.direction === 1 && s.scroll() > 400 && !document.body.classList.contains('menu-open'));
    }
  });

  /* ---------- cursor + magnetic ---------- */
  if (fine && !reduce) {
    const cur = $('.cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.45, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); cur.style.opacity = 1; }, { passive: true });
    document.addEventListener('pointerover', e => {
      const play = e.target.closest('[data-cursor="play"],.phone');
      const link = !play && e.target.closest('a,button');
      cur.classList.toggle('is-play', !!play); cur.classList.toggle('is-link', !!link);
    });
    document.documentElement.addEventListener('pointerleave', () => (cur.style.opacity = 0));
    $$('.magnetic').forEach(m => {
      const mx = gsap.quickTo(m, 'x', { duration: 0.6, ease: 'elastic.out(1,0.4)' }), my = gsap.quickTo(m, 'y', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
      m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.35); });
      m.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* ---------- globe ---------- */
  let globe = null;
  const canvas = $('#globe');
  const startGlobe = () => {
    if (typeof GlobeLib === 'undefined') return;
    try {
      GlobeLib.createGlobe(canvas, { mobile: mobile(), dataUrl: 'data/earth.bin' }).then(g => {
        globe = g;
        new IntersectionObserver(([en]) => g.setRunning(en.isIntersecting), { rootMargin: '100px' }).observe(canvas);
        if (fine) addEventListener('pointermove', e => g.setPointer(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5), { passive: true });
      }).catch(() => {});
    } catch (e) { /* WebGL unavailable: page still works */ }
  };

  /* ---------- preloader + intro ---------- */
  const loader = $('.loader');
  const heroLines = $$('.hero h1 .ln > span');
  const intro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(heroLines, { yPercent: 110, duration: 1.3, stagger: 0.09 })
      .from('.hero-sub', { y: 24, autoAlpha: 0, duration: 1 }, '-=1')
      .from('.hero-cta > *', { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, '-=0.85')
      .from('.globe-wrap', { autoAlpha: 0, scale: 0.86, duration: 2.2 }, 0)
      .from('.nav-in > *', { y: -20, autoAlpha: 0, duration: 0.9, stagger: 0.06 }, 0.2)
      .from('.hero-foot .wrap > *', { autoAlpha: 0, duration: 1 }, 0.6);
  };
  if (reduce || !loader) {
    loader && loader.remove(); startGlobe();
  } else {
    const board = $('.board');
    const text = board.dataset.text;
    board.innerHTML = [...text].map(ch => `<span class="cell${ch === ' ' ? ' gap' : ''}">${ch === ' ' ? '' : ''}</span>`).join('');
    const cells = $$('.cell', board);
    let n = 0;
    const id = setInterval(() => {
      n++;
      cells.forEach((c, k) => {
        const ch = text[k]; if (ch === ' ') return;
        c.textContent = n > 5 + k * 1.6 ? ch : CH[Math.floor(Math.random() * 26)];
      });
      if (n > 5 + text.length * 1.6 + 2) clearInterval(id);
    }, 42);
    lenis && lenis.stop();
    gsap.set(heroLines, { yPercent: 110 });
    startGlobe();
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    gsap.to('.loader-bar i', { width: '100%', duration: 1.5, ease: 'power2.inOut' });
    Promise.all([fontsReady, new Promise(r => setTimeout(r, 1650))]).then(() => {
      gsap.timeline()
        .to('.loader-inner', { y: -40, autoAlpha: 0, duration: 0.5, ease: 'power2.in' })
        .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=0.1')
        .add(() => { gsap.set(heroLines, { clearProps: 'transform' }); intro(); }, '-=0.55')
        .add(() => { loader.remove(); lenis && lenis.start(); ScrollTrigger.refresh(); });
    });
  }
  if (reduce) { /* no intro motion */ }

  /* ---------- line reveals ---------- */
  const splitReveal = (sel, vars = {}) => $$(sel).forEach(el => {
    if (reduce) return;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: self => gsap.from(self.lines, { yPercent: 135, duration: 1.1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%', once: true }, ...vars })
    });
  });
  document.fonts && document.fonts.ready.then(() => splitReveal('.reveal-lines'));

  /* ---------- marquee (velocity aware) ---------- */
  const track = $('.marquee-track');
  if (!reduce) {
    const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
    let dir = 1;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: s => {
        const v = s.getVelocity();
        if (s.direction !== dir) { dir = s.direction; }
        gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(v) / 400, 5)), duration: 0.3, overwrite: true });
        gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.3, ease: 'power2.out' });
      }
    });
  }

  /* ---------- manifesto word fill ---------- */
  const man = $('.scrub-words');
  man.innerHTML = man.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  if (reduce) gsap.set('.manifesto .w', { color: '#f2f5fa' });
  else gsap.to('.manifesto .w', {
    color: '#f2f5fa', stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: man, start: 'top 78%', end: 'bottom 42%', scrub: 0.6 }
  });

  /* ---------- count helper ---------- */
  const countUp = (el, f = fmtUS) => {
    const to = +el.dataset.to, o = { v: 0 };
    if (reduce) { el.textContent = f(to); return; }
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => (el.textContent = f(o.v)) });
  };

  /* ---------- responsive motion ---------- */
  const mm = gsap.matchMedia();
  const heroReel = $('#heroReel');
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { heroReel.preload = 'auto'; heroReel.play().catch(() => {}); } else heroReel.pause();
  }, { threshold: 0.25 }).observe(heroReel);

  mm.add({ desk: '(min-width: 761px)', phone: '(max-width: 760px)', motion: '(prefers-reduced-motion: no-preference)' }, ctx => {
    const { desk, phone, motion } = ctx.conditions;

    // hero scroll: globe drifts and spins, headline parallax
    if (motion) {
      ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => globe && globe.setScroll(s.progress) });
      gsap.to('.globe-wrap', { yPercent: desk ? -22 : 10, scale: desk ? 1.12 : 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      $$('.hero h1 .ln').forEach((l, i) => gsap.to(l, { y: -(i + 1) * (desk ? 50 : 20), ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));
      gsap.to('.hero-sub, .hero-cta', { autoAlpha: 0, y: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: '70% top', scrub: true } });
    }

    // case study
    const counts = $$('.case .count');
    if (desk && motion) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.case-pin', start: 'top top', end: '+=130%', pin: true, scrub: 1, anticipatePin: 1 } });
      tl.fromTo('.phone', { scale: 0.62, rotate: -8, yPercent: 8 }, { scale: 1, rotate: 0, yPercent: 0, ease: 'power2.out', duration: 1 })
        .from('.case-copy > *', { x: -60, autoAlpha: 0, stagger: 0.12, duration: 0.6 }, 0.15)
        .from('.stat', { x: 60, autoAlpha: 0, stagger: 0.1, duration: 0.5 }, 0.3)
        .add(() => {}, 1.4);
      counts.forEach((c, i) => {
        const o = { v: 0 }; const to = +c.dataset.to;
        tl.to(o, { v: to, duration: 0.7, ease: 'power2.out', onUpdate: () => (c.textContent = fmtUS(o.v)) }, 0.35 + i * 0.1);
      });
      gsap.fromTo('.case-glow', { autoAlpha: 0 }, { autoAlpha: 1, scrollTrigger: { trigger: '.case', start: 'top 60%', end: 'top top', scrub: true } });
    } else {
      counts.forEach(c => ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true, onEnter: () => countUp(c) }));
    }

    // reels rail: horizontal pin on desktop
    if (desk && motion) {
      const dist = () => rail.scrollWidth - innerWidth;
      const tw = gsap.to(rail, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.reels', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
      const skewTo = gsap.quickTo('.reel', 'skewX', { duration: 0.5, ease: 'power3' });
      ScrollTrigger.create({ trigger: '.rail-pin', start: 'top bottom', end: 'bottom top', onUpdate: s => skewTo(gsap.utils.clamp(-6, 6, s.getVelocity() / -300)) });
      gsap.from('.reel', { y: 80, autoAlpha: 0, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.rail-pin', start: 'top 85%', once: true } });
    } else if (motion) {
      gsap.from('.reel', { y: 40, autoAlpha: 0, stagger: 0.06, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.rail-pin', start: 'top 85%', once: true } });
    }

    // stacked browser cards
    if (motion) {
      const cards = $$('.stack-card');
      cards.forEach((card, i) => {
        const b = $('.browser', card);
        gsap.from(b, { y: 120, rotateX: -12, transformPerspective: 1400, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 92%', once: true } });
        if (i < cards.length - 1) {
          gsap.fromTo(b, { scale: 1, filter: 'brightness(1)' }, { scale: 0.9 - (cards.length - 2 - i) * 0.03, filter: 'brightness(0.8)', ease: 'none', immediateRender: false, scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 15%', scrub: true } });
        }
      });
      gsap.fromTo('.web', { borderRadius: phone ? '28px 28px 0 0' : '120px 120px 0 0' }, { borderRadius: phone ? '20px 20px 0 0' : '40px 40px 0 0', ease: 'none', scrollTrigger: { trigger: '.web', start: 'top bottom', end: 'top top', scrub: true } });
    }
    $$('.tick').forEach(t => ScrollTrigger.create({ trigger: t, start: 'top 85%', once: true, onEnter: () => countUp(t) }));

    // services board
    $$('.bt-row:not(.head)').forEach((row, i) => {
      const f = $('.flap', row);
      ScrollTrigger.create({ trigger: row, start: 'top 88%', once: true, onEnter: () => setTimeout(() => flap(f, f.dataset.flap), i * 120) });
      if (motion) gsap.from(row, { x: phone ? 0 : -40, y: phone ? 30 : 0, autoAlpha: 0, duration: 1, ease: 'expo.out', delay: i * 0.08, scrollTrigger: { trigger: row, start: 'top 90%', once: true } });
    });

    // process flight path
    if (desk && motion) {
      const trail = $('.flight .trail'); const L = trail.getTotalLength();
      gsap.set(trail, { strokeDasharray: L, strokeDashoffset: L });
      const legs = $$('.legs .leg');
      gsap.set(legs, { autoAlpha: 0.22 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.process', start: 'top 55%', end: 'bottom 75%', scrub: 0.8, onUpdate: s => legs.forEach((l, i) => gsap.to(l, { autoAlpha: s.progress >= i / 5 - 0.02 ? 1 : 0.22, duration: 0.4, overwrite: 'auto' })) } });
      tl.to(trail, { strokeDashoffset: 0, ease: 'none' }, 0)
        .to('#plane', { motionPath: { path: '#flightPath', align: '#flightPath', alignOrigin: [0.5, 0.5], autoRotate: true }, ease: 'none' }, 0);
    } else {
      gsap.set('#plane', { autoAlpha: 0 });
      if (motion) gsap.to('.legs-v .fill', { height: 'calc(100% - 12px)', ease: 'none', scrollTrigger: { trigger: '.legs-v', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    }

    // contact
    if (motion) {
      gsap.from('.contact h2 .ln > span', { yPercent: 110, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 70%', once: true } });
      gsap.from('.mail-btn', { scale: 0, rotate: -90, duration: 1.4, ease: 'elastic.out(1,0.6)', scrollTrigger: { trigger: '.contact-row', start: 'top 85%', once: true } });
      gsap.from('.links a', { y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.contact-row', start: 'top 85%', once: true } });
      gsap.from('.credit', { y: 24, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.credits', start: 'top 88%', once: true } });
      gsap.from('.web-note > div', { y: 40, autoAlpha: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.web-note', start: 'top 88%', once: true } });
    }
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
