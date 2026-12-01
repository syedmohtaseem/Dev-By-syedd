/* =============================================
   COSMIC GALAXY ENGINE v2 — galaxy.js
   Scroll-reactive · requestAnimationFrame
   ─────────────────────────────────────────
   Changes from v1:
   • Scroll-velocity drives orbit speed burst
   • Scroll momentum spawns comet streaks
   • Planets use JS parallax (smooth & precise)
   • Section reveal re-checked on every scroll
   • Orbit ring pulses outward on fast scroll
   • Star twinkle accelerates during scroll
   • No content / layout changes
============================================= */
(function () {
  'use strict';

  /* ─── MATH HELPERS ───────────────────────── */
  const rand   = (a, b) => a + Math.random() * (b - a);
  const randI  = (a, b) => Math.floor(rand(a, b + 1));
  const lerp   = (a, b, t) => a + (b - a) * t;
  const clamp  = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const TAU    = Math.PI * 2;

  /* ─── CANVAS REFS ────────────────────────── */
  const gc   = document.getElementById('galaxyCanvas');
  const gctx = gc.getContext('2d');
  const oc   = document.getElementById('orbitCanvas');
  const octx = oc.getContext('2d');

  /* ─── ORBIT CANVAS SIZE ──────────────────── */
  const ORBIT_SIZE = window.innerWidth < 768 ? 300 : 380;
  oc.width  = ORBIT_SIZE;
  oc.height = ORBIT_SIZE;
  oc.style.width  = ORBIT_SIZE + 'px';
  oc.style.height = ORBIT_SIZE + 'px';
  const CX = ORBIT_SIZE / 2;
  const CY = ORBIT_SIZE / 2;

  /* =============================================
     SCROLL TRACKING
     scrollVel = smoothed pixels/frame
     scrollAcc = acceleration burst (0–1)
  ============================================= */
  let rawScrollY   = window.scrollY;
  let prevScrollY  = rawScrollY;
  let scrollVel    = 0;   // smoothed velocity
  let scrollAcc    = 0;   // 0–1 burst factor
  let lastScrollT  = performance.now();

  window.addEventListener('scroll', () => {
    rawScrollY = window.scrollY;
    lastScrollT = performance.now();
  }, { passive: true });

  /* =============================================
     PLANET ELEMENTS — JS parallax
  ============================================= */
  const planetEarth  = document.querySelector('.planet-earth');
  const planetMars   = document.querySelector('.planet-mars');
  const planetSaturn = document.querySelector('.planet-saturn');
  const galaxySpiral = document.querySelector('.galaxy-spiral');

  /* Base CSS top values (px) */
  const PLANET_BASE = {
    earth:  80,
    mars:   window.innerHeight * 0.70,
    saturn: window.innerHeight * 0.45,
  };

  /* =============================================
     RESIZE
  ============================================= */
  function resize() {
    gc.width  = window.innerWidth;
    gc.height = window.innerHeight;
    buildStars();
    buildNebula();
    PLANET_BASE.mars   = window.innerHeight * 0.70;
    PLANET_BASE.saturn = window.innerHeight * 0.45;
  }
  window.addEventListener('resize', debounce(resize, 250));

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  /* =============================================
     STARS  (1 200 desktop / 600 mobile)
  ============================================= */
  const STAR_COUNT = window.innerWidth < 768 ? 600 : 1200;
  let   stars = [];

  const STAR_COLORS = [
    '#ffffff','#eef2ff','#ffe8c0',
    '#bfdbfe','#f5d0fe','#a7f3d0',
    '#fef08a','#fecdd3','#c7d2fe',
  ];

  function buildStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const isFar = Math.random() < 0.4;          // deep-field stars
      stars.push({
        x:          rand(0, gc.width),
        y:          rand(0, gc.height),
        baseR:      isFar ? rand(0.2, 0.9) : rand(0.6, 2.2),
        r:          0,
        color:      STAR_COLORS[randI(0, STAR_COLORS.length - 1)],
        phase:      rand(0, TAU),
        speed:      rand(0.003, 0.022),
        vx:         rand(-0.03, 0.03),
        vy:         rand(-0.025, 0.025),
        depth:      isFar ? rand(0, 0.3) : rand(0.3, 1.0),
        sparkle:    !isFar && Math.random() < 0.10,
        sparkleAng: rand(0, TAU),
        sparkleSpd: rand(0.015, 0.05),
      });
    }
  }

  /* =============================================
     NEBULA — painted once, reused every frame
  ============================================= */
  let nebulaCanvas;
  function buildNebula() {
    nebulaCanvas = document.createElement('canvas');
    nebulaCanvas.width  = gc.width;
    nebulaCanvas.height = gc.height;
    const nctx = nebulaCanvas.getContext('2d');

    const blobs = [
      { x: 0.12, y: 0.18, r: 0.32, c: 'rgba(72,30,180,0.08)'  },
      { x: 0.82, y: 0.14, r: 0.26, c: 'rgba(20,70,210,0.09)'  },
      { x: 0.50, y: 0.58, r: 0.38, c: 'rgba(110,20,170,0.07)' },
      { x: 0.88, y: 0.78, r: 0.24, c: 'rgba(0,110,190,0.08)'  },
      { x: 0.08, y: 0.82, r: 0.30, c: 'rgba(50,0,130,0.07)'   },
      { x: 0.40, y: 0.30, r: 0.20, c: 'rgba(180,60,120,0.05)' },
    ];
    blobs.forEach(b => {
      const g = nctx.createRadialGradient(
        b.x * gc.width, b.y * gc.height, 0,
        b.x * gc.width, b.y * gc.height,
        b.r * Math.max(gc.width, gc.height)
      );
      g.addColorStop(0, b.c);
      g.addColorStop(1, 'transparent');
      nctx.fillStyle = g;
      nctx.fillRect(0, 0, gc.width, gc.height);
    });
  }

  /* =============================================
     SHOOTING STARS (auto-timed)
  ============================================= */
  let shooters = [];
  const SHOOTER_COLS = ['#ffffff','#93c5fd','#c4b5fd','#fde68a','#6ee7b7','#f9a8d4'];

  function spawnShooter() {
    const ang = rand(12, 38) * (Math.PI / 180);
    const spd = rand(10, 22);
    shooters.push({
      x:     rand(0, gc.width  * 0.65),
      y:     rand(0, gc.height * 0.55),
      vx:    Math.cos(ang) * spd,
      vy:    Math.sin(ang) * spd,
      len:   rand(90, 220),
      alpha: 1,
      color: SHOOTER_COLS[randI(0, SHOOTER_COLS.length - 1)],
      width: rand(0.8, 2.2),
    });
  }

  /* Auto-spawn every 3–7 s */
  function scheduleShooter() {
    spawnShooter();
    setTimeout(scheduleShooter, rand(3000, 7000));
  }
  setTimeout(scheduleShooter, 1500);

  /* =============================================
     SCROLL-TRIGGERED COMETS
     Fire when |scrollVel| > threshold
  ============================================= */
  let cometCooldown = 0;

  function maybeSpawnScrollComet() {
    if (Math.abs(scrollVel) < 3 || cometCooldown > 0) return;
    cometCooldown = 18; // frames

    const goingDown = scrollVel > 0;
    const ang  = goingDown
      ? rand(15, 40) * (Math.PI / 180)
      : rand(140, 165) * (Math.PI / 180);
    const spd  = clamp(Math.abs(scrollVel) * 0.6, 6, 20);
    shooters.push({
      x:     rand(0, gc.width),
      y:     goingDown ? rand(0, gc.height * 0.4) : rand(gc.height * 0.6, gc.height),
      vx:    Math.cos(ang) * spd,
      vy:    Math.sin(ang) * spd,
      len:   rand(60, 160),
      alpha: 0.9,
      color: SHOOTER_COLS[randI(0, SHOOTER_COLS.length - 1)],
      width: rand(1.0, 2.5),
    });
  }

  /* =============================================
     ORBIT PARTICLES
  ============================================= */
  const ORBIT_COLORS = [
    '#60a5fa','#a78bfa','#f472b6','#34d399',
    '#fbbf24','#818cf8','#c084fc','#38bdf8','#ffffff',
  ];

  /* 3 rings: outer, mid (counter), inner-sparse */
  const orbits = [
    { r: 155, baseSpeed:  0.006, count: 36, pSize: [1.0, 2.5], cols: ['#60a5fa','#a78bfa','#c7d2fe'] },
    { r: 128, baseSpeed: -0.010, count: 28, pSize: [0.7, 1.8], cols: ['#f472b6','#fbbf24','#c084fc'] },
    { r: 174, baseSpeed:  0.004, count: 20, pSize: [1.4, 3.2], cols: ['#34d399','#38bdf8','#ffffff'] },
  ];

  orbits.forEach(orb => {
    orb.angle       = 0;
    orb.currentR    = orb.r;      // expands on scroll burst
    orb.particles   = Array.from({ length: orb.count }, (_, i) => ({
      angleOffset: (TAU / orb.count) * i + rand(0, 0.25),
      size:        rand(orb.pSize[0], orb.pSize[1]),
      color:       orb.cols[randI(0, orb.cols.length - 1)],
      alpha:       rand(0.5, 1.0),
      alphaDelta:  rand(0.004, 0.018) * (Math.random() < 0.5 ? 1 : -1),
      glowSize:    rand(3, 9),
      // tail — length grows with orbit speed
      tailLen:     0,
    }));
  });

  /* Burst sparkles fired on scroll */
  let orbitBursts = [];

  function fireOrbitBurst(intensity) {
    const count = Math.floor(clamp(intensity * 15, 4, 20));
    for (let i = 0; i < count; i++) {
      const orb = orbits[randI(0, orbits.length - 1)];
      const ang  = rand(0, TAU);
      const dist = orb.r + rand(-20, 20);
      orbitBursts.push({
        x:     CX + dist * Math.cos(ang),
        y:     CY + dist * Math.sin(ang),
        r:     rand(1.5, 4.0),
        alpha: rand(0.7, 1.0),
        color: ORBIT_COLORS[randI(0, ORBIT_COLORS.length - 1)],
        vx:    rand(-1.5, 1.5),
        vy:    rand(-1.5, 1.5),
        decay: rand(0.012, 0.028),
      });
    }
  }

  /* Auto idle bursts (slower than scroll bursts) */
  setInterval(() => { fireOrbitBurst(0.25); }, 700);

  /* =============================================
     SECTION REVEAL (scroll-driven)
  ============================================= */
  const revealEls = document.querySelectorAll('.reveal');

  function checkReveal() {
    const viewH = window.innerHeight;
    revealEls.forEach(el => {
      if (el.classList.contains('visible')) return;
      const top = el.getBoundingClientRect().top;
      if (top < viewH * 0.88) el.classList.add('visible');
    });
  }

  window.addEventListener('scroll', checkReveal, { passive: true });
  checkReveal(); // run once on load

  /* =============================================
     SPIRAL GALAXY SVG
  ============================================= */
  function buildGalaxySpiral() {
    const el = document.querySelector('.galaxy-spiral');
    if (!el) return;

    // Build deterministic spiral (no rand in template to avoid re-randomising on rebuild)
    const arms = [
      { hue: 260, start: 0   },
      { hue: 200, start: 72  },
      { hue: 320, start: 144 },
      { hue: 180, start: 216 },
      { hue:  40, start: 288 },
    ];
    const armPaths = arms.map((a, i) => {
      const s = a.start * Math.PI / 180;
      const qx = (100 + 68 * Math.cos(s)).toFixed(1);
      const qy = (100 + 68 * Math.sin(s)).toFixed(1);
      const ex = (100 + 90 * Math.cos(s + 2.1)).toFixed(1);
      const ey = (100 + 90 * Math.sin(s + 2.1)).toFixed(1);
      return `<path d="M100,100 Q${qx},${qy} ${ex},${ey}" fill="none"
        stroke="hsl(${a.hue},80%,72%)" stroke-width="${1.4 + i * 0.3}"
        stroke-opacity="0.65" stroke-linecap="round"/>`;
    }).join('');

    // 44 mini stars — deterministic positions
    const miniStars = Array.from({ length: 44 }, (_, i) => {
      const ang = (i / 44) * TAU + (i % 3) * 0.8;
      const r   = 15 + (i % 7) * 10;
      const x   = (100 + r * Math.cos(ang)).toFixed(1);
      const y   = (100 + r * Math.sin(ang)).toFixed(1);
      const sz  = (0.5 + (i % 4) * 0.4).toFixed(1);
      const hue = 180 + (i * 7) % 140;
      const op  = (0.4 + (i % 5) * 0.1).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${sz}"
        fill="hsl(${hue},80%,80%)" opacity="${op}"/>`;
    }).join('');

    el.innerHTML = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width="180" height="180">
  <defs>
    <radialGradient id="gcore" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="#ffe4a0" stop-opacity="0.95"/>
      <stop offset="28%"  stop-color="#c084fc" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="transparent"/>
    </radialGradient>
    <filter id="gblur"><feGaussianBlur stdDeviation="2.2"/></filter>
    <radialGradient id="coronaGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="#ffe4a0" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="transparent"/>
    </radialGradient>
  </defs>
  <circle cx="100" cy="100" r="90" fill="url(#coronaGrad)"/>
  <g filter="url(#gblur)" opacity="0.75">${armPaths}</g>
  ${miniStars}
  <circle cx="100" cy="100" r="24" fill="url(#gcore)"/>
  <circle cx="100" cy="100" r="11" fill="#ffe4a0" opacity="0.85"/>
  <circle cx="100" cy="100" r="5"  fill="#ffffff"  opacity="0.9"/>
</svg>`;
  }

  /* =============================================
     PLANET PARALLAX (JS-driven)
     Each planet moves at a different depth ratio
  ============================================= */
  const PARALLAX = { earth: 0.06, mars: 0.10, saturn: 0.08, spiral: 0.04 };
  let   smoothScrollY = rawScrollY;

  function updatePlanets() {
    smoothScrollY = lerp(smoothScrollY, rawScrollY, 0.07);
    const s = smoothScrollY;

    if (planetEarth)  planetEarth.style.transform  =
      `translateY(${-s * PARALLAX.earth}px)`;
    if (planetMars)   planetMars.style.transform   =
      `translateY(${-s * PARALLAX.mars}px)`;
    if (planetSaturn) planetSaturn.style.transform =
      `translateY(${-s * PARALLAX.saturn}px)`;
    if (galaxySpiral) {
      const drift = -s * PARALLAX.spiral;
      // keep the CSS rotation by layering transforms via a wrapper class
      galaxySpiral.style.marginBottom = drift + 'px';
    }
  }

  /* =============================================
     MAIN GALAXY RENDER LOOP
  ============================================= */
  let frameCount = 0;

  function renderGalaxy(ts) {
    frameCount++;
    const W = gc.width, H = gc.height;

    /* ── update scroll velocity ── */
    const rawDelta  = rawScrollY - prevScrollY;
    prevScrollY     = rawScrollY;
    scrollVel       = lerp(scrollVel, rawDelta, 0.25);         // smoothed
    scrollAcc       = clamp(Math.abs(scrollVel) / 20, 0, 1);  // 0–1 burst
    if (cometCooldown > 0) cometCooldown--;

    /* clear */
    gctx.clearRect(0, 0, W, H);

    /* nebula */
    if (nebulaCanvas) gctx.drawImage(nebulaCanvas, 0, 0);

    /* ── planets JS parallax ── */
    updatePlanets();

    /* ── scroll comets ── */
    maybeSpawnScrollComet();

    /* ── stars ── */
    const twinkleBoost = 1 + scrollAcc * 2.5;   // scroll = faster twinkle
    stars.forEach(s => {
      s.x += s.vx;  s.y += s.vy;
      if (s.x < 0) s.x = W;  if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H;  if (s.y > H) s.y = 0;

      /* parallax Y */
      const py = s.y - smoothScrollY * s.depth * 0.09;

      /* twinkle */
      s.phase += s.speed * twinkleBoost;
      const tw = 0.35 + 0.65 * (Math.sin(s.phase) * 0.5 + 0.5);
      s.r = s.baseR * tw;

      gctx.save();
      gctx.globalAlpha = tw * 0.95;
      gctx.fillStyle   = s.color;
      gctx.shadowColor = s.color;
      gctx.shadowBlur  = s.r * (3 + scrollAcc * 4);
      gctx.beginPath();
      gctx.arc(s.x, py, s.r, 0, TAU);
      gctx.fill();

      /* sparkle cross — appears on bright twinkle phases */
      if (s.sparkle && tw > 0.72) {
        s.sparkleAng += s.sparkleSpd * (1 + scrollAcc * 2);
        const len = s.baseR * (4 + scrollAcc * 3);
        gctx.globalAlpha = (tw - 0.72) * 3;
        gctx.strokeStyle = s.color;
        gctx.lineWidth   = 0.5;
        gctx.shadowBlur  = 10;
        for (let a = 0; a < 4; a++) {
          const ang = s.sparkleAng + a * (Math.PI / 4);
          gctx.beginPath();
          gctx.moveTo(s.x, py);
          gctx.lineTo(s.x + Math.cos(ang) * len, py + Math.sin(ang) * len);
          gctx.stroke();
        }
      }
      gctx.restore();
    });

    /* ── shooting stars + scroll comets ── */
    shooters = shooters.filter(sh => sh.alpha > 0.015);
    shooters.forEach(sh => {
      sh.x += sh.vx;
      sh.y += sh.vy;
      sh.alpha -= 0.015 + scrollAcc * 0.008; // faster fade while scrolling

      const atan = Math.atan2(sh.vy, sh.vx);
      const tailX = sh.x - Math.cos(atan) * sh.len;
      const tailY = sh.y - Math.sin(atan) * sh.len;

      const grad = gctx.createLinearGradient(tailX, tailY, sh.x, sh.y);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, sh.color);

      gctx.save();
      gctx.globalAlpha = sh.alpha;
      gctx.strokeStyle = grad;
      gctx.lineWidth   = sh.width;
      gctx.shadowColor = sh.color;
      gctx.shadowBlur  = 12 + scrollAcc * 10;
      gctx.beginPath();
      gctx.moveTo(tailX, tailY);
      gctx.lineTo(sh.x, sh.y);
      gctx.stroke();
      gctx.restore();
    });

    requestAnimationFrame(renderGalaxy);
  }

  /* =============================================
     ORBIT RENDER LOOP
  ============================================= */
  function renderOrbit() {
    octx.clearRect(0, 0, ORBIT_SIZE, ORBIT_SIZE);

    /* scroll burst fires extra particles */
    if (scrollAcc > 0.15) fireOrbitBurst(scrollAcc * 0.4);

    orbits.forEach(orb => {
      /* ring radius pulses outward on scroll burst */
      const targetR = orb.r + scrollAcc * 18;
      orb.currentR  = lerp(orb.currentR, targetR, 0.08);

      /* orbit speed scales with |scrollVel| */
      const extraSpeed = scrollVel * 0.00018;
      orb.angle += orb.baseSpeed + extraSpeed;

      /* ── ghost trail ring ── */
      const ringColor = orb === orbits[0] ? '96,165,250'
                      : orb === orbits[1] ? '244,114,182'
                                           : '52,211,153';
      const ringAlpha = 0.06 + scrollAcc * 0.12;
      octx.beginPath();
      octx.arc(CX, CY, orb.currentR, 0, TAU);
      octx.strokeStyle = `rgba(${ringColor},${ringAlpha})`;
      octx.lineWidth   = 1 + scrollAcc * 2;
      octx.stroke();

      /* ── particles ── */
      orb.particles.forEach(p => {
        const ang = p.angleOffset + orb.angle;
        const x   = CX + orb.currentR * Math.cos(ang);
        const y   = CY + orb.currentR * Math.sin(ang);

        /* breathe alpha */
        p.alpha += p.alphaDelta;
        if (p.alpha > 1 || p.alpha < 0.3) p.alphaDelta *= -1;
        p.alpha = clamp(p.alpha, 0.3, 1.0);

        /* particle size swells on scroll */
        const drawR = p.size * (1 + scrollAcc * 0.6);
        const glow  = p.glowSize * (1 + scrollAcc * 1.5);

        /* tail — length proportional to speed+scroll */
        const tailLen = Math.abs(orb.baseSpeed + extraSpeed) * 180 + scrollAcc * 30;

        /* draw tail */
        if (tailLen > 1) {
          const tailAng = ang - Math.sign(orb.baseSpeed) * 0.08;
          const tx = CX + orb.currentR * Math.cos(tailAng);
          const ty = CY + orb.currentR * Math.sin(tailAng);

          const tailGrad = octx.createLinearGradient(tx, ty, x, y);
          tailGrad.addColorStop(0, 'transparent');
          tailGrad.addColorStop(1, p.color);

          octx.save();
          octx.globalAlpha = p.alpha * 0.55;
          octx.strokeStyle = tailGrad;
          octx.lineWidth   = drawR * 0.8;
          octx.shadowColor = p.color;
          octx.shadowBlur  = glow * 0.5;
          octx.beginPath();
          octx.moveTo(tx, ty);
          octx.lineTo(x, y);
          octx.stroke();
          octx.restore();
        }

        /* draw particle dot */
        octx.save();
        octx.globalAlpha = p.alpha;
        octx.fillStyle   = p.color;
        octx.shadowColor = p.color;
        octx.shadowBlur  = glow;
        octx.beginPath();
        octx.arc(x, y, drawR, 0, TAU);
        octx.fill();
        octx.restore();
      });
    });

    /* ── burst sparkles ── */
    orbitBursts = orbitBursts.filter(b => b.alpha > 0.02);
    orbitBursts.forEach(b => {
      b.x += b.vx;  b.y += b.vy;
      b.alpha -= b.decay;
      octx.save();
      octx.globalAlpha = b.alpha;
      octx.fillStyle   = b.color;
      octx.shadowColor = b.color;
      octx.shadowBlur  = 12;
      octx.beginPath();
      octx.arc(b.x, b.y, b.r, 0, TAU);
      octx.fill();
      octx.restore();
    });

    /* ── central core pulse ── */
    const coreR     = 18 + scrollAcc * 8;
    const coreAlpha = 0.06 + scrollAcc * 0.12;
    const coreGrad  = octx.createRadialGradient(CX, CY, 0, CX, CY, coreR);
    coreGrad.addColorStop(0,   `rgba(255,255,255,${coreAlpha})`);
    coreGrad.addColorStop(0.4, `rgba(129,140,248,${coreAlpha * 0.6})`);
    coreGrad.addColorStop(1,   'transparent');
    octx.fillStyle = coreGrad;
    octx.beginPath();
    octx.arc(CX, CY, coreR, 0, TAU);
    octx.fill();

    requestAnimationFrame(renderOrbit);
  }

  /* =============================================
     INIT
  ============================================= */
  function init() {
    resize();
    buildGalaxySpiral();
    renderGalaxy();
    renderOrbit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
