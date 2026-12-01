/* =============================================
   MAGIC CURSOR SPARKLE ENGINE — cursor.js
   ─────────────────────────────────────────
   • Custom glowing cursor ring + dot
   • Trail of fading sparkle particles
   • Burst of stars on click
   • Twinkling glitter that follows movement
   • Canvas-based — zero DOM thrash
   • Skips touch-only devices
   • No changes to any existing file logic
============================================= */
(function () {
  'use strict';

  /* ── Skip touch-only devices ─────────────── */
  if (window.matchMedia('(hover: none)').matches) return;

  /* ── HELPERS ─────────────────────────────── */
  const rand   = (a, b) => a + Math.random() * (b - a);
  const randI  = (a, b) => Math.floor(rand(a, b + 1));
  const lerp   = (a, b, t) => a + (b - a) * t;
  const TAU    = Math.PI * 2;

  /* ── CANVAS ──────────────────────────────── */
  const canvas = document.createElement('canvas');
  canvas.id    = 'cursorCanvas';
  Object.assign(canvas.style, {
    position:      'fixed',
    top:           '0',
    left:          '0',
    width:         '100%',
    height:        '100%',
    pointerEvents: 'none',
    zIndex:        '99999',
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  /* ── HIDE DEFAULT CURSOR on desktop ─────── */
  document.documentElement.style.cursor = 'none';
  /* Restore pointer on interactive elements */
  const INTERACTIVE = 'a,button,input,textarea,select,[role="button"],label';
  let   isCursorPointer = false;
  document.addEventListener('mouseover', e => {
    isCursorPointer = !!e.target.closest(INTERACTIVE);
    document.documentElement.style.cursor = 'none'; // keep hidden
  });

  /* ── MOUSE STATE ─────────────────────────── */
  let mx = -300, my = -300;         // actual mouse position
  let cx = -300, cy = -300;         // smoothed cursor ring position
  let isClicking = false;
  let isMoving   = false;
  let moveTimer;

  window.addEventListener('mousemove', e => {
    mx = e.clientX;
    my = e.clientY;
    isMoving = true;
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => { isMoving = false; }, 100);
    spawnTrail(mx, my);
  }, { passive: true });

  window.addEventListener('mousedown', () => { isClicking = true;  spawnClickBurst(mx, my); });
  window.addEventListener('mouseup',   () => { isClicking = false; });

  /* ── COLOUR PALETTE ──────────────────────── */
  const COLORS = [
    '#ffffff',   // white
    '#93c5fd',   // blue
    '#c4b5fd',   // violet
    '#f9a8d4',   // pink
    '#6ee7b7',   // teal
    '#fde68a',   // gold
    '#f472b6',   // hot pink
    '#818cf8',   // indigo
    '#38bdf8',   // sky
    '#a78bfa',   // purple
    '#B6FF00',   // neon green (matches accent)
  ];

  /* ── PARTICLE POOL ───────────────────────── */
  let particles = [];

  /*
    Particle types:
      'sparkle'  — tiny glowing dot that drifts and fades
      'star'     — 4-point cross / starburst
      'glitter'  — diamond-rotate square
      'ring'     — expanding circle outline
  */

  function spawnTrail(x, y) {
    const count = isClicking ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const type = ['sparkle','sparkle','star','glitter'][randI(0,3)];
      particles.push(makeParticle(type, x, y));
    }
  }

  function spawnClickBurst(x, y) {
    /* central ring */
    particles.push({
      type: 'ring', x, y,
      r: 4, maxR: 55,
      alpha: 0.9, decay: 0.03,
      color: COLORS[randI(0, COLORS.length - 1)],
      lineWidth: 2,
    });
    /* burst sparkles */
    for (let i = 0; i < 22; i++) {
      particles.push(makeParticle(
        Math.random() < 0.5 ? 'star' : 'sparkle',
        x, y, true
      ));
    }
    /* extra glitters */
    for (let i = 0; i < 8; i++) {
      particles.push(makeParticle('glitter', x, y, true));
    }
  }

  function makeParticle(type, x, y, burst = false) {
    const angle = rand(0, TAU);
    const speed = burst ? rand(2.5, 7) : rand(0.5, 2.5);
    const color = COLORS[randI(0, COLORS.length - 1)];
    const life  = burst ? rand(0.55, 1.0) : rand(0.6, 1.0);

    return {
      type,
      x, y,
      vx:    Math.cos(angle) * speed,
      vy:    Math.sin(angle) * speed - (burst ? rand(0.5, 2) : rand(0, 1)),
      alpha: life,
      decay: burst ? rand(0.018, 0.035) : rand(0.012, 0.028),
      size:  rand(1.5, type === 'star' ? 5 : 3.5),
      color,
      rotation:      rand(0, TAU),
      rotationSpeed: rand(-0.15, 0.15),
      // sparkle pulse
      phase:     rand(0, TAU),
      phaseSpeed:rand(0.08, 0.20),
    };
  }

  /* ── CURSOR RING STATE ───────────────────── */
  let ringScale      = 1;
  let ringTargetScale= 1;
  let ringRotation   = 0;
  let trailHistory   = [];   // last N positions for ghost trail

  /* ── RENDER LOOP ─────────────────────────── */
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    /* smooth cursor movement */
    cx = lerp(cx, mx, 0.14);
    cy = lerp(cy, my, 0.14);

    /* ring scale: bigger on click, pointer size on links */
    ringTargetScale = isClicking ? 0.6 : isCursorPointer ? 1.6 : 1.0;
    ringScale       = lerp(ringScale, ringTargetScale, 0.12);

    /* slow ring rotation */
    ringRotation += 0.03;

    /* ── Ghost trail dots ── */
    trailHistory.push({ x: cx, y: cy });
    if (trailHistory.length > 12) trailHistory.shift();
    trailHistory.forEach((p, i) => {
      const a = (i / trailHistory.length) * 0.18;
      const r = 2 + (i / trailHistory.length) * 3;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle   = '#a78bfa';
      ctx.shadowColor = '#a78bfa';
      ctx.shadowBlur  = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    });

    /* ── Outer cursor ring ── */
    const outerR = 20 * ringScale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ringRotation);
    ctx.globalAlpha = 0.75;

    /* dashed-arc segments to look like a rotating ring */
    for (let i = 0; i < 4; i++) {
      const startA = (i / 4) * TAU;
      const endA   = startA + TAU * 0.18;
      const hue    = (i * 90 + ringRotation * 30) % 360;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, startA, endA);
      ctx.strokeStyle = `hsl(${hue},90%,75%)`;
      ctx.lineWidth   = 1.5;
      ctx.shadowColor = `hsl(${hue},90%,75%)`;
      ctx.shadowBlur  = 8;
      ctx.stroke();
    }

    /* inner dot */
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, isCursorPointer ? 5 : 3, 0, TAU);
    ctx.fillStyle   = isClicking ? '#B6FF00' : '#ffffff';
    ctx.shadowColor = isClicking ? '#B6FF00' : '#c4b5fd';
    ctx.shadowBlur  = isClicking ? 20 : 10;
    ctx.fill();

    ctx.restore();

    /* ── Particles ── */
    particles = particles.filter(p => p.alpha > 0.01);
    particles.forEach(p => {
      p.x    += p.vx;
      p.y    += p.vy;
      p.vy   += 0.04;          // gravity
      p.vx   *= 0.97;          // drag
      p.alpha -= p.decay;
      p.phase += p.phaseSpeed;
      p.rotation += p.rotationSpeed;

      const a   = Math.max(0, p.alpha);
      const pls = 0.5 + 0.5 * Math.sin(p.phase); // pulse 0–1

      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle   = p.color;
      ctx.strokeStyle = p.color;
      ctx.shadowColor = p.color;

      if (p.type === 'sparkle') {
        /* glowing circle */
        const r = p.size * (0.8 + pls * 0.4);
        ctx.shadowBlur = 10 + pls * 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();

        /* tiny cross gleam on bright phase */
        if (pls > 0.6) {
          ctx.globalAlpha = a * (pls - 0.6) * 2.5;
          ctx.lineWidth   = 0.8;
          ctx.shadowBlur  = 14;
          const len = p.size * 3.5;
          for (let k = 0; k < 2; k++) {
            const ang = p.rotation + k * (Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(p.x - Math.cos(ang)*len, p.y - Math.sin(ang)*len);
            ctx.lineTo(p.x + Math.cos(ang)*len, p.y + Math.sin(ang)*len);
            ctx.stroke();
          }
        }

      } else if (p.type === 'star') {
        /* 4-point star */
        ctx.shadowBlur = 14 + pls * 10;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const outer = p.size * (1 + pls * 0.3);
        const inner = outer * 0.38;
        const pts   = 4;
        ctx.beginPath();
        for (let k = 0; k < pts * 2; k++) {
          const ang = (k / (pts * 2)) * TAU - Math.PI / 2;
          const r   = k % 2 === 0 ? outer : inner;
          k === 0
            ? ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r)
            : ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();

      } else if (p.type === 'glitter') {
        /* rotating diamond square */
        ctx.shadowBlur = 12;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const s = p.size * (0.9 + pls * 0.2);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0,  s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();

      } else if (p.type === 'ring') {
        /* expanding ring */
        p.r = lerp(p.r, p.maxR, 0.07);
        ctx.shadowBlur  = 12;
        ctx.lineWidth   = p.lineWidth * a;
        ctx.globalAlpha = a * 0.7;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.stroke();
      }

      ctx.restore();
    });

    requestAnimationFrame(draw);
  }

  /* ── INIT ────────────────────────────────── */
  draw();

})();
