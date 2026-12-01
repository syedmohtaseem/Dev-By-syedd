/* =============================================
   CINEMATIC INTRO ENGINE — intro.js
   • Plays once per browser session
   • Canvas star-field + particle burst
   • Auto-dismisses after ~6 s
   • Skip button for impatient visitors
   • No existing files modified
============================================= */
(function () {
  'use strict';

  /* ── Play only once per session ── */
  if (sessionStorage.getItem('introPlayed')) return;
  sessionStorage.setItem('introPlayed', '1');

  /* ── Helpers ── */
  const rand  = (a, b) => a + Math.random() * (b - a);
  const randI = (a, b) => Math.floor(rand(a, b + 1));
  const TAU   = Math.PI * 2;

  /* ── Build overlay DOM ── */
  const overlay = document.createElement('div');
  overlay.id    = 'cinematic-intro';
  overlay.innerHTML = `
    <div class="bar-top"></div>
    <div class="bar-bottom"></div>
    <canvas id="introCanvas"></canvas>
    <div class="intro-stage">
      <div class="intro-logo">
        <span class="lb">&lt;</span>SM<span class="lb">/&gt;</span>
      </div>
      <div class="intro-name">Syed Mohtaseem</div>
      <div class="intro-role">Computer Science Engineer &nbsp;·&nbsp; Aspiring Developer</div>
      <div class="intro-line"></div>
      <div class="intro-desc">
        Python &nbsp;·&nbsp; Java &nbsp;·&nbsp; C &nbsp;·&nbsp;
        Software Development &nbsp;·&nbsp; Problem Solving
      </div>
    </div>
    <button class="intro-skip" id="introSkip">Skip &nbsp;›</button>
    <div class="intro-progress"><div class="intro-progress-fill" id="introFill"></div></div>
  `;
  document.body.classList.add('intro-active');
  document.body.prepend(overlay);

  /* ── Canvas star-field ── */
  const cv   = document.getElementById('introCanvas');
  const ctx  = cv.getContext('2d');

  function resizeCV() {
    cv.width  = window.innerWidth;
    cv.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCV);
  resizeCV();

  /* Stars */
  const STAR_COLS = ['#ffffff','#c4b5fd','#93c5fd','#fde68a','#B6FF00','#f9a8d4'];
  const stars = Array.from({ length: 320 }, () => ({
    x:     rand(0, cv.width),
    y:     rand(0, cv.height),
    r:     rand(0.3, 1.8),
    phase: rand(0, TAU),
    spd:   rand(0.008, 0.025),
    col:   STAR_COLS[randI(0, STAR_COLS.length - 1)],
  }));

  /* Floating particles */
  const PART_COLS = ['#B6FF00','#818cf8','#c084fc','#60a5fa','#f472b6','#ffffff'];
  let   parts = [];

  function burstParticles(cx, cy, n) {
    for (let i = 0; i < n; i++) {
      const ang = rand(0, TAU);
      const spd = rand(0.5, 2.5);
      parts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: rand(0.6, 1),
        decay: rand(0.004, 0.012),
        r:     rand(1, 3),
        col:   PART_COLS[randI(0, PART_COLS.length - 1)],
      });
    }
  }

  /* initial burst from centre */
  setTimeout(() => burstParticles(cv.width / 2, cv.height / 2, 80), 900);
  /* second burst when name appears */
  setTimeout(() => burstParticles(cv.width / 2, cv.height / 2, 60), 1600);

  let animRunning = true;
  function renderFrame() {
    if (!animRunning) return;
    ctx.clearRect(0, 0, cv.width, cv.height);

    /* stars */
    stars.forEach(s => {
      s.phase += s.spd;
      const tw = 0.3 + 0.7 * (Math.sin(s.phase) * 0.5 + 0.5);
      ctx.save();
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle   = s.col;
      ctx.shadowColor = s.col;
      ctx.shadowBlur  = s.r * 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * tw, 0, TAU);
      ctx.fill();
      ctx.restore();
    });

    /* particles */
    parts = parts.filter(p => p.alpha > 0.01);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.015;
      p.alpha -= p.decay;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle   = p.col;
      ctx.shadowColor = p.col;
      ctx.shadowBlur  = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    });

    requestAnimationFrame(renderFrame);
  }
  renderFrame();

  /* ── Open cinematic bars after small delay ── */
  setTimeout(() => overlay.classList.add('bars-open'), 300);

  /* ── Progress bar ── */
  const TOTAL_MS  = 6000;   /* total intro duration */
  const START_MS  = 2500;   /* when progress bar begins */
  const fill      = document.getElementById('introFill');
  let   startTime = null;

  function tickProgress(ts) {
    if (!startTime) startTime = ts;
    const elapsed = ts - startTime;
    const pct     = Math.min((elapsed / (TOTAL_MS - START_MS)) * 100, 100);
    if (fill) fill.style.width = pct + '%';
    if (pct < 100) requestAnimationFrame(tickProgress);
  }
  setTimeout(() => requestAnimationFrame(tickProgress), START_MS);

  /* ── Dismiss function ── */
  function dismiss() {
    animRunning = false;
    overlay.classList.add('outro');
    document.body.classList.remove('intro-active');
    setTimeout(() => {
      overlay.remove();
    }, 1200);
  }

  /* Auto-dismiss */
  setTimeout(dismiss, TOTAL_MS);

  /* Skip button */
  document.getElementById('introSkip').addEventListener('click', dismiss);

  /* Also dismiss on any key press */
  document.addEventListener('keydown', dismiss, { once: true });

})();
