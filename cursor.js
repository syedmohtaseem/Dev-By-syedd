/* =============================================
   CURSOR SPARKLE — cursor.js
   • Keeps native cursor speed & feel
   • Only adds a small glitter trail behind it
   • Click burst on mousedown
   • Touch devices: fully skipped
============================================= */
(function () {
  'use strict';

  /* Skip touch-only devices */
  if (window.matchMedia('(hover: none)').matches) return;

  /* ── helpers ── */
  const rand  = (a, b) => a + Math.random() * (b - a);
  const randI = (a, b) => Math.floor(rand(a, b + 1));
  const TAU   = Math.PI * 2;

  const COLORS = [
    '#ffffff', '#93c5fd', '#c4b5fd',
    '#f9a8d4', '#6ee7b7', '#fde68a',
    '#818cf8', '#38bdf8', '#B6FF00',
  ];

  /* ── canvas ── */
  const cv  = document.createElement('canvas');
  cv.id     = 'cursorCanvas';
  Object.assign(cv.style, {
    position:      'fixed',
    top: '0', left: '0',
    width: '100%', height: '100%',
    pointerEvents: 'none',
    zIndex:        '99999',
  });
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');

  function resize() { cv.width = innerWidth; cv.height = innerHeight; }
  window.addEventListener('resize', resize);
  resize();

  /* ── particles ── */
  let pts = [];
  let mx = -999, my = -999;

  /* throttle trail spawning — only every 2nd mousemove */
  let moveCount = 0;
  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    if (++moveCount % 2 !== 0) return;   // spawn every other move
    spawnTrail(mx, my);
  }, { passive: true });

  window.addEventListener('mousedown', () => spawnBurst(mx, my));

  /* ── spawn ── */
  function spawnTrail(x, y) {
    /* 1–2 tiny sparkles per move event */
    for (let i = 0; i < randI(1, 2); i++) {
      const angle = rand(0, TAU);
      const spd   = rand(0.4, 1.4);
      pts.push({
        x, y,
        vx:    Math.cos(angle) * spd,
        vy:    Math.sin(angle) * spd - rand(0.2, 0.8),
        alpha: rand(0.6, 0.9),
        decay: rand(0.025, 0.045),
        r:     rand(1.0, 2.5),
        color: COLORS[randI(0, COLORS.length - 1)],
        rot:   rand(0, TAU),
        rSpd:  rand(-0.12, 0.12),
        star:  Math.random() < 0.35,
      });
    }
  }

  function spawnBurst(x, y) {
    for (let i = 0; i < 14; i++) {
      const angle = rand(0, TAU);
      const spd   = rand(1.5, 5);
      pts.push({
        x, y,
        vx:    Math.cos(angle) * spd,
        vy:    Math.sin(angle) * spd,
        alpha: rand(0.7, 1.0),
        decay: rand(0.020, 0.040),
        r:     rand(1.5, 3.5),
        color: COLORS[randI(0, COLORS.length - 1)],
        rot:   rand(0, TAU),
        rSpd:  rand(-0.2, 0.2),
        star:  Math.random() < 0.5,
      });
    }
  }

  /* ── render ── */
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);

    pts = pts.filter(p => p.alpha > 0.01);

    pts.forEach(p => {
      p.x    += p.vx;
      p.y    += p.vy;
      p.vy   += 0.06;      /* gentle gravity */
      p.vx   *= 0.95;      /* drag */
      p.alpha -= p.decay;
      p.rot  += p.rSpd;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle   = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur  = 8;

      if (p.star) {
        /* 4-point star */
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const o = p.r, inn = o * 0.38;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU - Math.PI / 2;
          const r = k % 2 === 0 ? o : inn;
          k === 0
            ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
            : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        /* glowing dot */
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      }

      ctx.restore();
    });

    requestAnimationFrame(draw);
  }

  draw();
})();
