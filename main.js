(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Year
  $('#yr').textContent = new Date().getFullYear();

  // Blitz tenure calc
  const start = new Date(2025, 0, 1); // Jan 2025
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
  const yrs = Math.floor(months / 12);
  const mos = months % 12;
  const dur = yrs > 0 ? `${yrs} yr ${mos} mos` : `${mos} mos`;
  const el = $('#blitzDur');
  if (el) el.textContent = dur;

  // Loader
  window.addEventListener('load', () => setTimeout(() => $('#loader').classList.add('done'), 700));

  // Typing
  const roles = [
    'Operation Automation Engineer',
    'Backend Engineer — Python · Java',
    'AWS · Airflow · Serverless',
    'Building AI-powered automation',
  ];
  const typed = $('#typed');
  let ri = 0, ci = 0, deleting = false;
  (function tick() {
    const word = roles[ri];
    typed.textContent = word.slice(0, ci += deleting ? -1 : 1);
    let delay = deleting ? 28 : 55;
    if (!deleting && ci === word.length) { deleting = true; delay = 1800; }
    else if (deleting && ci === 0) { deleting = false; ri = (ri + 1) % roles.length; delay = 350; }
    setTimeout(tick, delay);
  })();

  // Scroll reveal
  const revealTargets = $$(
    '.sec > *, .hero > *, .num, .skill-item, .edu-card, .tl-company, .proj, .certs, .terminal'
  );
  revealTargets.forEach(el => el.classList.add('reveal'));

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
  revealTargets.forEach(el => io.observe(el));

  // Count-up numbers
  const cio = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target;
      const to = +el.dataset.count;
      const dec = +el.dataset.dec || 0;
      const suf = el.dataset.suffix || '';
      const start = performance.now();
      (function frame(t) {
        const p = Math.min((t - start) / 1400, 1);
        const v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(frame);
      })(start);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(n => cio.observe(n));

  // Nav scroll
  const nav = $('#nav');
  const bar = $('#progress');
  addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', scrollY > 50);
    bar.style.transform = `scaleX(${scrollY / (document.documentElement.scrollHeight - innerHeight)})`;
  }, { passive: true });

  // Terminal animation
  const termBody = $('#termBody');
  if (termBody) {
    const lines = [...termBody.children];
    let idx = 0;
    const termIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        termIO.unobserve(e.target);
        runTerminal();
      });
    }, { threshold: 0.3 });
    termIO.observe(termBody.closest('.terminal'));

    function runTerminal() {
      if (idx >= lines.length) return;
      const line = lines[idx];
      line.classList.remove('hidden');

      if (line.classList.contains('prompt')) {
        const cmd = line.querySelector('.term-cmd');
        if (cmd) {
          const text = cmd.dataset.text || '';
          let ci = 0;
          cmd.textContent = '';
          const typeInterval = setInterval(() => {
            cmd.textContent = text.slice(0, ++ci);
            if (ci >= text.length) {
              clearInterval(typeInterval);
              cmd.classList.add('done');
              idx++;
              setTimeout(runTerminal, 300);
            }
          }, 35);
        } else {
          idx++;
          setTimeout(runTerminal, 100);
        }
      } else if (line.classList.contains('cursor')) {
        // last line — just show it
      } else {
        idx++;
        const isMuted = line.querySelector('.term-muted');
        if (isMuted) {
          setTimeout(() => {
            isMuted.textContent = isMuted.textContent.replace('⠋', '✓');
            isMuted.style.color = '#28c840';
            setTimeout(runTerminal, 200);
          }, 600);
        } else {
          setTimeout(runTerminal, 120);
        }
      }
    }
  }

  // Particle network — white on black
  const cv = $('#bg');
  const g = cv.getContext('2d');
  let W, H, particles = [];
  let mouse = { x: -9999, y: -9999 };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(Math.floor((W * H) / 18000), 80);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
    }));
  }
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  (function draw() {
    g.clearRect(0, 0, W, H);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, dist = Math.hypot(dx, dy);
      if (dist < 110) { p.x += (dx / dist) * .8; p.y += (dy / dist) * .8; }
      g.fillStyle = 'rgba(255,255,255,.45)';
      g.beginPath(); g.arc(p.x, p.y, 1.1, 0, 7); g.fill();
    }
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const d = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
        if (d < 110) {
          g.strokeStyle = `rgba(255,255,255,${0.1 * (1 - d / 110)})`;
          g.beginPath();
          g.moveTo(particles[i].x, particles[i].y);
          g.lineTo(particles[j].x, particles[j].y);
          g.stroke();
        }
      }
    }
    if (!reduce) requestAnimationFrame(draw);
  })();
})();
