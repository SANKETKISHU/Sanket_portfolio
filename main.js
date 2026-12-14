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

  // Rotating focus line — swaps whole phrases with a fade, never empty
  const roles = [
    'Event-driven systems on AWS',
    'Airflow pipelines & serverless automation',
    'MCP servers & AI integrations',
    'Python · Java Spring Boot APIs',
  ];
  const typed = $('#typed');
  if (typed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ri = 0;
    typed.textContent = roles[0];
    setInterval(() => {
      typed.classList.add('swap');
      setTimeout(() => {
        ri = (ri + 1) % roles.length;
        typed.textContent = roles[ri];
        typed.classList.remove('swap');
      }, 350);
    }, 3200);
  }

  // Architecture diagrams — nodes on a grid [col, row, title, subtitle, accent]
  const DIAGRAMS = {
    leads: {
      n: {
        agent: [0, 0, 'MCP Client', 'AI agent'],
        mcp:   [1, 0, 'MCP Server', 'tool interface', 1],
        tools: [2, 0, 'Tools', 'claim · check · log'],
        svc:   [3, 0, 'Leads Service', 'REST API'],
        db:    [3, 1, 'Lead Store', 'PostgreSQL'],
        out:   [2, 1, 'Outreach', 'Meta via Fyno'],
        chk:   [1, 1, 'Pre-send Check', 'guardrail'],
      },
      e: [['agent','mcp'], ['mcp','tools'], ['tools','svc'], ['svc','db'], ['mcp','chk'], ['chk','out'], ['out','db']],
    },
    retention: {
      n: {
        list: [0, 0, 'Call Lists', 'data warehouse'],
        bot:  [1, 0, 'AI Voice Bot', 'Plivo voice'],
        ai:   [2, 0, 'AI Report Processor', 'call analysis', 1],
        tkt:  [3, 0, 'Ticket Engine', 'auto-created'],
        api:  [3, 1, 'Backend APIs', 'Python REST'],
        app:  [2, 1, 'Telecaller App', 'React + TypeScript', 1],
        back: [1, 1, 'Rider Re-engaged', 'back on road'],
        dash: [0, 1, 'Outcome Tracking', 'Metabase'],
      },
      e: [['list','bot'], ['bot','ai'], ['ai','tkt'], ['tkt','api'], ['api','app'], ['app','back'], ['back','dash']],
    },
    pincode: {
      n: {
        fd:  [0, 0, 'Incoming Request', 'failed delivery'],
        q:   [1, 0, 'Event Queue', 'AWS SQS'],
        pv:  [2, 0, 'Verification', 'AWS Lambda', 1],
        ext: [3, 0, 'Pincode Check', 'serviceability data'],
        ok:  [3, 1, 'Auto-Verified', 'closed'],
        bal: [2, 1, '0fake Balancer', 'AWS Lambda', 1],
        cx:  [1, 1, 'CX Partners', 'Futwork calling'],
        res: [0, 1, 'Verification Result', 'synced back'],
      },
      e: [['fd','q'], ['q','pv'], ['pv','ext'], ['ext','ok'], ['pv','bal'], ['bal','cx'], ['cx','res']],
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
        cand: [0, 0, 'Candidate', 'Meta'],
        msg:  [1, 0, 'Messaging Layer', 'Fyno'],
        ai:   [2, 0, 'AI Hiring Agent', 'AWS Lambda', 1],
        svc:  [3, 0, 'Serviceability', 'pincode check'],
        onb:  [3, 1, 'Onboarding', 'handoff'],
      },
      e: [['cand','msg'], ['msg','ai'], ['ai','svc'], ['svc','onb']],
    },
    airflow: {
      n: {
        dag:   [0, 0, 'Airflow DAG', 'scheduled'],
        gen:   [1, 0, 'PDF Generator', 'UCC documents'],
        s3:    [2, 0, 'Storage', 'AWS S3'],
        api:   [3, 0, 'External API', 'Plivo', 1],
        retry: [3, 1, 'Retry & Alert', 'on failure'],
        mon:   [2, 1, 'Run Monitoring', 'per-run status'],
      },
      e: [['dag','gen'], ['gen','s3'], ['s3','api'], ['api','retry'], ['retry','mon']],
    },
    futwork: {
      n: {
        evt: [0, 0, 'Lead Event', 'shipment context'],
        q:   [1, 0, 'Event Queue', 'AWS SQS'],
        fn:  [2, 0, 'Sync Lambda', 'batched consumer', 1],
        fw:  [3, 0, 'Calling Partner', 'Futwork'],
        rep: [3, 1, 'Reporting', 'call outcomes'],
      },
      e: [['evt','q'], ['q','fn'], ['fn','fw'], ['fw','rep']],
    },
  };

  // Render: nodes appear in flow order, lines draw in, then green packets
  // travel each connection and light up the node they reach. On narrow
  // screens the grid is transposed so the flow reads top-to-bottom.
  const BW = 160, BH = 52, PAD = 8, STEP = 0.9;
  const isNarrow = wrap => wrap.clientWidth < 560;

  function buildDiagram(wrap, di, vertical) {
    const d = DIAGRAMS[wrap.dataset.diagram];
    const ids = Object.keys(d.n);
    const cell = id => (vertical ? [d.n[id][1], d.n[id][0]] : [d.n[id][0], d.n[id][1]]);
    const CX = vertical ? 186 : 200, RY = vertical ? 82 : 92;
    const cols = Math.max(...ids.map(id => cell(id)[0])) + 1;
    const rows = Math.max(...ids.map(id => cell(id)[1])) + 1;
    const W = PAD * 2 + (cols - 1) * CX + BW;
    const H = PAD * 2 + (rows - 1) * RY + BH;
    const pos = id => ({ x: PAD + cell(id)[0] * CX, y: PAD + cell(id)[1] * RY });
    const mid = `ah${di}`;

    const level = {};
    const targets = new Set(d.e.map(e => e[1]));
    let frontier = ids.filter(id => !targets.has(id));
    frontier.forEach(id => { level[id] = 0; });
    while (frontier.length) {
      const next = [];
      for (const [a, b] of d.e) {
        if (frontier.includes(a) && level[b] === undefined) { level[b] = level[a] + 1; next.push(b); }
      }
      frontier = next;
    }
    ids.forEach(id => { level[id] ??= 0; });

    const pulses = Object.fromEntries(ids.map(id => [id, targets.has(id) ? [] : [0]]));
    const edges = d.e.map(([a, b]) => {
      const A = pos(a), B = pos(b);
      let x1, y1, x2, y2;
      if (A.y === B.y) {
        y1 = y2 = A.y + BH / 2;
        if (B.x > A.x) { x1 = A.x + BW; x2 = B.x - 3; } else { x1 = A.x; x2 = B.x + BW + 3; }
      } else {
        x1 = x2 = A.x + BW / 2;
        if (B.y > A.y) { y1 = A.y + BH; y2 = B.y - 3; } else { y1 = A.y; y2 = B.y + BH + 3; }
      }
      const start = level[a] * STEP;
      pulses[b].push(start + STEP);
      return { x1, y1, x2, y2, len: Math.hypot(x2 - x1, y2 - y1), start, delay: 0.15 + level[a] * 0.15 };
    });

    let svg = `<svg class="arch-svg" viewBox="0 0 ${W} ${H}" style="max-width:${W}px" fill="none" role="img">
      <defs><marker id="${mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#777"/></marker></defs>`;
    for (const e of edges) {
      svg += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" class="arch-arrow" style="--len:${e.len.toFixed(1)};--d:${e.delay}s" marker-end="url(#${mid})"/>`;
    }
    for (const id of ids) {
      const n = d.n[id], { x, y } = pos(id);
      svg += `<g class="arch-node" style="--d:${level[id] * 0.15}s">
        <rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="8" class="arch-box${n[4] ? ' arch-box-accent' : ''}" data-id="${id}"/>
        <text x="${x + BW / 2}" y="${y + 21}" class="arch-text">${n[2]}</text>
        <text x="${x + BW / 2}" y="${y + 37}" class="arch-sub">${n[3]}</text></g>`;
    }
    edges.forEach(() => { svg += '<circle class="arch-packet" r="3.2" cx="-20" cy="-20"/>'; });
    wrap.innerHTML = svg + '</svg>';

    return {
      vertical, edges, pulses,
      T: Math.max(...edges.map(e => e.start)) + STEP + 1.2,
      svg: wrap.querySelector('svg'),
      packets: [...wrap.querySelectorAll('.arch-packet')],
      rects: Object.fromEntries([...wrap.querySelectorAll('rect[data-id]')].map(r => [r.dataset.id, r])),
    };
  }

  const liveDiagrams = $$('[data-diagram]')
    .filter(wrap => DIAGRAMS[wrap.dataset.diagram])
    .map((wrap, di) => ({ wrap, di, t0: null, visible: false, ...buildDiagram(wrap, di, isNarrow(wrap)) }));

  let archResize = 0;
  addEventListener('resize', () => {
    clearTimeout(archResize);
    archResize = setTimeout(() => {
      for (const D of liveDiagrams) {
        const v = isNarrow(D.wrap);
        if (v === D.vertical) continue;
        Object.assign(D, buildDiagram(D.wrap, D.di, v));
        if (D.t0 !== null) D.svg.classList.add('drawn');
      }
    }, 150);
  });

  const archIO = new IntersectionObserver(entries => {
    for (const en of entries) {
      const D = liveDiagrams.find(x => x.wrap === en.target);
      D.visible = en.isIntersecting;
      if (en.isIntersecting && D.t0 === null) {
        D.svg.classList.add('drawn');
        D.t0 = performance.now() + 1100;
      }
    }
  }, { threshold: 0.25 });
  liveDiagrams.forEach(D => archIO.observe(D.wrap));

  const ease = p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  function archTick(now) {
    for (const D of liveDiagrams) {
      if (!D.visible || D.t0 === null || now < D.t0) continue;
      const tm = ((now - D.t0) / 1000) % D.T;
      D.edges.forEach((e, i) => {
        const p = (tm - e.start) / STEP, c = D.packets[i];
        if (p >= 0 && p <= 1) {
          const q = ease(p);
          c.setAttribute('cx', e.x1 + (e.x2 - e.x1) * q);
          c.setAttribute('cy', e.y1 + (e.y2 - e.y1) * q);
          c.style.opacity = p > 0.92 ? (1 - p) / 0.08 : 1;
        } else c.style.opacity = 0;
      });
      for (const id in D.rects) {
        D.rects[id].classList.toggle('hot', D.pulses[id].some(s => tm >= s && tm < s + 0.5));
      }
    }
    requestAnimationFrame(archTick);
  }
  if (!reduce) requestAnimationFrame(archTick);

  // Scroll reveal
  const revealTargets = $$(
    '.sec > *, .hero-center > *, .achv, .skill-row, .case, .more, .decision, .edu-card, .tl-company, .certs, .graph-card, .terminal, .arch-card'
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
  const navToggle = $('#navToggle');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open);
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!nav.contains(e.target)) setMenu(false); });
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
    const termIO = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      termIO.disconnect();
      setTimeout(runTerminal, 900);
    }, { threshold: 0.4 });
    termIO.observe(termBody);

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

  // Kishu — pixel AI guide: greets on arrival, offers CV/contact, then wanders
  const kishu = $('#kishu');
  if (kishu) {
    const bot = kishu.querySelector('.kishu-bot');
    const art = bot.querySelector('svg');
    const bubble = kishu.querySelector('.kishu-bubble');
    const msg = kishu.querySelector('.kishu-msg');
    const SIZE = 56, EDGE = 14, SPEED = 46;
    const maxX = () => innerWidth - SIZE - EDGE;
    let x = maxX() - 10, target = x, pauseUntil = 0, open = false, last = 0;
    let typer = 0, autoClose = 0, hovering = false, said = 0;

    const place = () => {
      kishu.style.setProperty('--x', `${x}px`);
      const bw = bubble.offsetWidth, botMid = x + SIZE / 2;
      const absLeft = Math.min(Math.max(botMid - bw + 34, 10), innerWidth - 10 - bw);
      const tail = Math.min(Math.max(botMid - absLeft - 5, 14), bw - 24);
      kishu.style.setProperty('--bl', `${absLeft - x}px`);
      kishu.style.setProperty('--tl', `${tail}px`);
    };
    const hop = () => { art.classList.remove('hop'); void art.getBoundingClientRect(); art.classList.add('hop'); };

    function say(html, withActions, holdMs = 15000) {
      const id = ++said;
      clearInterval(typer); clearTimeout(autoClose);
      open = true;
      kishu.classList.remove('walking', 'look-l', 'look-r');
      bot.style.rotate = '0deg';
      bubble.classList.remove('with-actions');
      bubble.classList.add('show');
      const text = Object.assign(document.createElement('div'), { innerHTML: html }).textContent;
      let i = 0;
      msg.textContent = '';
      typer = setInterval(() => {
        msg.textContent = text.slice(0, ++i);
        if (i < text.length) return;
        clearInterval(typer);
        msg.innerHTML = html;
        bubble.classList.toggle('with-actions', withActions);
      }, reduce ? 0 : 24);
      autoClose = setTimeout(function close() {
        if (said !== id) return;
        if (hovering) { autoClose = setTimeout(close, 2000); return; }
        hush();
      }, holdMs);
      return id;
    }
    function hush() {
      open = false;
      clearInterval(typer); clearTimeout(autoClose);
      bubble.classList.remove('show');
      pauseUntil = performance.now() + 1200;
    }
    const offer = () => say("Want Sanket's CV, or want to get in touch?", true);

    bot.addEventListener('click', () => { hop(); open ? hush() : offer(); });
    kishu.querySelector('.kishu-x').addEventListener('click', hush);
    kishu.querySelectorAll('.kishu-btn').forEach(b => b.addEventListener('click', () => setTimeout(hush, 250)));
    bubble.addEventListener('pointerenter', () => { hovering = true; });
    bubble.addEventListener('pointerleave', () => { hovering = false; });

    addEventListener('load', () => setTimeout(() => {
      place();
      kishu.classList.add('on');
      setTimeout(() => {
        hop();
        const hi = say("Hi, I'm <b>Kishu</b> — Sanket's AI.", false);
        setTimeout(() => { if (open && said === hi) offer(); }, 2600);
      }, 600);
    }, 1400));

    setInterval(() => {
      if (open || !kishu.classList.contains('on') || document.hidden) return;
      hop();
      say("Need Sanket's CV? Click me.", false, 4000);
    }, 45000);

    function walk(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduce && !open && kishu.classList.contains('on') && now > pauseUntil) {
        const dx = target - x;
        if (Math.abs(dx) < 2) {
          kishu.classList.remove('walking', 'look-l', 'look-r');
          bot.style.rotate = '0deg';
          pauseUntil = now + 1500 + Math.random() * 3500;
          target = EDGE + Math.random() * (maxX() - EDGE);
          if (Math.random() < 0.3) hop();
        } else {
          x += Math.sign(dx) * Math.min(Math.abs(dx), SPEED * dt);
          kishu.classList.add('walking');
          kishu.classList.toggle('look-r', dx > 0);
          kishu.classList.toggle('look-l', dx < 0);
          bot.style.rotate = `${dx > 0 ? 4 : -4}deg`;
          place();
        }
      }
      requestAnimationFrame(walk);
    }
    requestAnimationFrame(t => { last = t; walk(t); });
    addEventListener('resize', () => {
      x = Math.min(x, maxX()); target = Math.min(target, maxX()); place();
    });
    place();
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
