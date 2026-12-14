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

  // Architecture diagrams — nodes on a grid [col, row, title, subtitle, accent]
  const DIAGRAMS = {
    leads: {
      n: {
        agent: [0, 0, 'AI Agent', 'MCP client'],
        mcp:   [1, 0, 'MCP Server', 'tool interface', 1],
        svc:   [2, 0, 'Leads Service', 'REST API'],
        db:    [3, 0, 'Lead Store', 'PostgreSQL'],
        chk:   [1, 1, 'Pre-send Check', 'guardrail'],
        out:   [2, 1, 'Outreach', 'Meta via Fyno'],
        log:   [3, 1, 'Touch Log', 'outcomes'],
      },
      e: [['agent','mcp'], ['mcp','svc'], ['svc','db'], ['mcp','chk'], ['chk','out'], ['out','log'], ['log','db']],
    },
    retention: {
      n: {
        act:  [0, 0, 'Rider Activity', 'Spring Boot API'],
        sch:  [1, 0, 'Scheduler', 'Apache Airflow'],
        bot:  [2, 0, 'AI Call Bot', 'voice outreach', 1],
        rep:  [3, 0, 'Call Reports', 'AWS S3'],
        tkt:  [3, 1, 'Ticket Engine', 'auto-created'],
        app:  [2, 1, 'Telecaller App', 'React + TypeScript', 1],
        back: [1, 1, 'Rider Re-engaged', 'back on road'],
      },
      e: [['act','sch'], ['sch','bot'], ['bot','rep'], ['rep','tkt'], ['tkt','app'], ['app','back']],
    },
    pincode: {
      n: {
        fd:  [0, 0, 'Failed Delivery', 'request'],
        q:   [1, 0, 'Event Queue', 'AWS SQS'],
        pv:  [2, 0, 'Pincode Verifier', 'AWS Lambda', 1],
        ok:  [3, 0, 'Auto-Verified', 'closed'],
        bal: [2, 1, '0fake Balancer', 'AWS Lambda', 1],
        cx:  [3, 1, 'CX Partners', 'calling pool'],
        mon: [1, 1, 'Monitoring', 'CloudWatch'],
      },
      e: [['fd','q'], ['q','pv'], ['pv','ok'], ['pv','bal'], ['bal','cx'], ['bal','mon']],
    },
    masking: {
      n: {
        ros:  [0, 0, 'Agent Roster', 'live shift'],
        ses:  [1, 0, 'Session Manager', 'create · extend', 1],
        exp:  [2, 0, 'Expiry Job', 'auto cleanup'],
        cust: [0, 1, 'Customer / Rider', 'caller'],
        mask: [1, 1, 'Masked Number', 'Plivo'],
        agt:  [2, 1, 'On-Shift Agent', 'receiver'],
      },
      e: [['ros','ses'], ['ses','exp'], ['ses','mask'], ['cust','mask'], ['mask','agt']],
    },
    hiring: {
      n: {
        cand: [0, 0, 'Candidate', 'Meta (WhatsApp)'],
        msg:  [1, 0, 'Messaging Layer', 'Fyno'],
        ai:   [2, 0, 'AI Hiring Agent', 'AWS Lambda', 1],
        svc:  [3, 0, 'Serviceability', 'pincode check'],
        onb:  [3, 1, 'Onboarding', 'handoff'],
      },
      e: [['cand','msg'], ['msg','ai'], ['ai','svc'], ['svc','onb']],
    },
  };

  const BW = 160, BH = 52, CX = 200, RY = 92, PAD = 8;
  $$('[data-diagram]').forEach((wrap, di) => {
    const d = DIAGRAMS[wrap.dataset.diagram];
    if (!d) return;
    const nodes = Object.values(d.n);
    const cols = Math.max(...nodes.map(n => n[0])) + 1;
    const rows = Math.max(...nodes.map(n => n[1])) + 1;
    const W = PAD * 2 + (cols - 1) * CX + BW;
    const H = PAD * 2 + (rows - 1) * RY + BH;
    const pos = n => ({ x: PAD + n[0] * CX, y: PAD + n[1] * RY });
    const mid = `ah${di}`;

    let svg = `<svg class="arch-svg" viewBox="0 0 ${W} ${H}" style="max-width:${W}px" fill="none" role="img">
      <defs><marker id="${mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#777"/></marker></defs>`;

    for (const [a, b] of d.e) {
      const A = pos(d.n[a]), B = pos(d.n[b]);
      let x1, y1, x2, y2;
      if (A.y === B.y) {
        y1 = y2 = A.y + BH / 2;
        if (B.x > A.x) { x1 = A.x + BW; x2 = B.x - 3; } else { x1 = A.x; x2 = B.x + BW + 3; }
      } else {
        x1 = x2 = A.x + BW / 2;
        if (B.y > A.y) { y1 = A.y + BH; y2 = B.y - 3; } else { y1 = A.y; y2 = B.y + BH + 3; }
      }
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="arch-arrow" marker-end="url(#${mid})"/>`;
    }

    for (const n of nodes) {
      const { x, y } = pos(n);
      svg += `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="8" class="arch-box${n[4] ? ' arch-box-accent' : ''}"/>
        <text x="${x + BW / 2}" y="${y + 21}" class="arch-text">${n[2]}</text>
        <text x="${x + BW / 2}" y="${y + 37}" class="arch-sub">${n[3]}</text>`;
    }
    wrap.innerHTML = svg + '</svg>';
  });

  // Scroll reveal
  const revealTargets = $$(
    '.sec > *, .hero-center > *, .num, .skill-item, .edu-card, .tl-company, .proj, .certs, .graph-card, .terminal, .arch-card'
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
    setTimeout(runTerminal, 1800);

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
