const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header background once you scroll past the top
const header = document.querySelector('.site-header');
const onScroll = () => {
  header.classList.toggle('scrolled', window.scrollY > 10);
  if (window.scrollY < 200) document.querySelectorAll('.site-nav a.active').forEach(a => a.classList.remove('active'));
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
const closeMenu = () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'Menu';
};
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
  header.classList.add('scrolled');
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

if ('IntersectionObserver' in window) {
  // Highlight the nav link for the section in view
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });

  // Fade blocks in as they arrive
  const targets = document.querySelectorAll('.about-grid, .job, .project, .course, .skill-row, .timeline li, .contact .container');
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      reveal.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  targets.forEach((t, i) => {
    t.classList.add('reveal');
    // Stagger siblings in grids
    if (t.matches('.course, .timeline li')) t.style.transitionDelay = (i % 3) * 80 + 'ms';
    reveal.observe(t);
  });

  // Count numbers up when they come into view
  const counters = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      counters.unobserve(e.target);
      const el = e.target, end = +el.dataset.count;
      if (reduceMotion) return;
      const start = performance.now(), dur = 1200;
      const tick = now => {
        const t = Math.min(1, (now - start) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => counters.observe(el));
}

// 4-bit carry-lookahead adder, same logic as the Verilog design:
// g = a & b, p = a ^ b, carries computed from g, p and cin.
(function claDemo() {
  const ledsEl = document.getElementById('cla-leds');
  const swEl = document.getElementById('cla-switches');
  const readout = document.getElementById('cla-readout');
  if (!ledsEl || !swEl) return;

  // Start on 4 + 5 = 9
  const state = { a: 4, b: 5, cin: 0 };
  const bit = (v, i) => (v >> i) & 1;

  function compute({ a, b, cin }) {
    const g = [0, 1, 2, 3].map(i => bit(a, i) & bit(b, i));
    const p = [0, 1, 2, 3].map(i => bit(a, i) ^ bit(b, i));
    const c = [cin];
    c[1] = g[0] | (p[0] & c[0]);
    c[2] = g[1] | (p[1] & g[0]) | (p[1] & p[0] & c[0]);
    c[3] = g[2] | (p[2] & g[1]) | (p[2] & p[1] & g[0]) | (p[2] & p[1] & p[0] & c[0]);
    const G = g[3] | (p[3] & g[2]) | (p[3] & p[2] & g[1]) | (p[3] & p[2] & p[1] & g[0]);
    const P = p[3] & p[2] & p[1] & p[0];
    const cout = G | (P & cin);
    const s = [0, 1, 2, 3].map(i => p[i] ^ c[i]);
    const sum = s.reduce((acc, v, i) => acc | (v << i), 0);
    return { sum, s, cout, G, P };
  }

  function bank(label, items) {
    const wrap = document.createElement('div');
    wrap.className = 'bank';
    const l = document.createElement('span');
    l.className = 'bank-label';
    l.textContent = label;
    const row = document.createElement('div');
    row.className = 'bank-row';
    items.forEach(n => row.appendChild(n));
    wrap.append(l, row);
    return wrap;
  }

  function led(name) {
    const el = document.createElement('div');
    el.className = 'led';
    el.innerHTML = '<i></i><span>' + name + '</span>';
    return el;
  }

  function sw(name, key, i) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sw';
    el.setAttribute('aria-label', 'Switch ' + name);
    el.innerHTML = '<span class="track"><span class="knob"></span></span><span>' + name + '</span>';
    el.addEventListener('click', () => {
      if (key === 'cin') state.cin ^= 1;
      else state[key] ^= (1 << i);
      render();
    });
    el.dataset.key = key;
    el.dataset.i = i;
    return el;
  }

  const sumLeds = [3, 2, 1, 0].map(i => led('S' + i));
  const coutLed = led('Cout');
  const pLed = led('P');
  const gLed = led('G');
  ledsEl.append(bank('Sum', sumLeds), bank('Carry', [coutLed]), bank('Group', [pLed, gLed]));

  const aSw = [3, 2, 1, 0].map(i => sw('A' + i, 'a', i));
  const bSw = [3, 2, 1, 0].map(i => sw('B' + i, 'b', i));
  const cSw = sw('Cin', 'cin', 0);
  swEl.append(bank('A', aSw), bank('B', bSw), bank('Cin', [cSw]));

  function render() {
    const r = compute(state);
    [3, 2, 1, 0].forEach((i, k) => sumLeds[k].classList.toggle('on', !!r.s[i]));
    coutLed.classList.toggle('on', !!r.cout);
    pLed.classList.toggle('on', !!r.P);
    gLed.classList.toggle('on', !!r.G);
    [...aSw, ...bSw, cSw].forEach(el => {
      const key = el.dataset.key;
      const on = key === 'cin' ? state.cin : bit(state[key], +el.dataset.i);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const total = r.cout * 16 + r.sum;
    readout.innerHTML = state.a + ' + ' + state.b + (state.cin ? ' + 1' : '') + ' = <b>' + total + '</b>';
  }

  render();
})();

// VoyageAI flow: a query travels through the agents and returns, on a loop
(function flowDemo() {
  const flow = document.getElementById('flow');
  const packet = document.getElementById('flow-packet');
  const status = document.getElementById('flow-status');
  const svg = flow && flow.querySelector('.flow-edges');
  if (!flow) return;

  const nodes = {};
  flow.querySelectorAll('[data-n]').forEach(n => { nodes[n.dataset.n] = n; });
  const edges = [['query', 'api'], ['api', 'response'], ['api', 'master'], ['master', 'preference'],
    ['master', 'destination'], ['master', 'itinerary'], ['master', 'explanation'], ['destination', 'db']];

  const centerOf = n => {
    const f = flow.getBoundingClientRect(), r = n.getBoundingClientRect();
    return [r.left - f.left + r.width / 2, r.top - f.top + r.height / 2];
  };
  const edgeEls = {};
  function drawEdges() {
    const f = flow.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + f.width + ' ' + f.height);
    edges.forEach(([a, b]) => {
      const key = a + '|' + b;
      let l = edgeEls[key];
      if (!l) {
        l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        svg.appendChild(l);
        edgeEls[key] = l;
      }
      const [x1, y1] = centerOf(nodes[a]), [x2, y2] = centerOf(nodes[b]);
      l.setAttribute('x1', x1); l.setAttribute('y1', y1);
      l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    });
  }
  drawEdges();
  window.addEventListener('resize', drawEdges);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawEdges);

  const route = [
    ['query', 'hiking + food · 5 days', 'A query comes in with interests and a number of days.'],
    ['api', 'hiking + food · 5 days', 'A FastAPI endpoint takes the request.'],
    ['master', 'hiking + food · 5 days', 'It goes to the master agent, which coordinates the rest.'],
    ['preference', 'keywords', 'The preference agent pulls out interests and normalizes the keywords.'],
    ['master', 'keywords', 'Keywords go back to the master agent.'],
    ['destination', 'keywords', 'The destination agent scores cities against the keywords.'],
    ['db', '476 cities', 'Every city in the SQLite database gets scored, with a boost for matching activities.'],
    ['destination', 'best cities', 'AI scoring runs on the best candidates, and weak matches are dropped.'],
    ['master', 'best cities', 'The best cities go back to the master agent.'],
    ['itinerary', 'best cities', 'The itinerary agent splits the days across the cities.'],
    ['master', 'daily plans', 'It sends back a plan for each day.'],
    ['explanation', 'daily plans', 'The explanation agent writes the reason for each pick.'],
    ['master', 'full plan', 'The master agent now has the whole trip.'],
    ['api', 'full plan', 'It goes back out through the API.'],
    ['response', 'multi-city itinerary', 'The user gets a multi-city itinerary with day-by-day plans and reasons.'],
  ];

  let visible = false, i = 0, prev = null;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(flow);

  const moveTo = (name, animate) => {
    packet.style.transition = animate ? '' : 'none';
    const [x, y] = centerOf(nodes[name]);
    // Sit on the box's bottom edge so its title stays readable
    const edge = y + nodes[name].getBoundingClientRect().height / 2;
    packet.style.transform = 'translate(' + x + 'px,' + edge + 'px) translate(-50%,-50%)';
  };

  function step() {
    if (!visible) { setTimeout(step, 400); return; }
    const [name, label, text] = route[i];
    Object.values(nodes).forEach(n => n.classList.remove('active'));
    Object.values(edgeEls).forEach(l => l.classList.remove('on'));
    if (i === 0) {
      moveTo(name, false);
      void packet.offsetWidth;
      Object.values(nodes).forEach(n => n.classList.remove('done'));
      packet.classList.add('show');
    } else {
      const el = edgeEls[prev + '|' + name] || edgeEls[name + '|' + prev];
      if (el) el.classList.add('on');
      moveTo(name, true);
    }
    packet.textContent = label;
    nodes[name].classList.add('active');
    status.textContent = text;
    prev = name;
    i += 1;
    if (i < route.length) { setTimeout(step, 3500); return; }
    nodes[name].classList.add('done');
    setTimeout(() => {
      packet.classList.remove('show');
      i = 0;
      setTimeout(step, 700);
    }, 3500);
  }
  step();
})();

// Vending machine: same next state and outputs as the Verilog design
(function vendingDemo() {
  const vend = document.getElementById('vend');
  if (!vend) return;
  const $ = id => document.getElementById(id);

  const NEXT = [[1, 2, 0], [2, 3, 0], [3, 4, 0], [4, 0, 0], [0, 0, 0]];
  // Outputs: dispense, returnNickel, returnDime, returnTwoDimes
  const OUT = [
    ['0000', '0000', '1000'],
    ['0000', '0000', '1100'],
    ['0000', '0000', '1010'],
    ['0000', '1000', '1110'],
    ['1000', '1100', '1001'],
  ];
  const VALUE = [5, 10, 25], NAME = ['nickel', 'dime', 'quarter'];
  const vectors = JSON.parse(vend.dataset.vectors);

  // ---- State diagram ----
  const fsm = $('vm-fsm');
  const X = [40, 140, 240, 340, 440], Y = 70, R = 22;
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function pathFor(a, b) {
    if (b === 0 && a === 0) return 'M30 ' + (Y + R - 2) + ' C-2 ' + (Y + 82) + ' 82 ' + (Y + 82) + ' 50 ' + (Y + R - 2);
    if (b === 0) return 'M' + X[a] + ' ' + (Y + R) + ' Q' + (X[a] + X[0]) / 2 + ' ' + (Y + 52 + a * 11) + ' ' + (X[0] + 8) + ' ' + (Y + R);
    if (b === a + 1) return 'M' + (X[a] + R) + ' ' + Y + ' L' + (X[b] - R - 3) + ' ' + Y;
    return 'M' + X[a] + ' ' + (Y - R) + ' Q' + (X[a] + X[b]) / 2 + ' ' + (Y - 88) + ' ' + X[b] + ' ' + (Y - R - 3);
  }
  const defs = make('defs', {});
  const marker = make('marker', { id: 'vm-arrow', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
  marker.appendChild(make('path', { d: 'M0 0L8 4L0 8Z' }));
  defs.appendChild(marker);
  fsm.appendChild(defs);
  const drawn = new Set();
  NEXT.forEach((row, a) => row.forEach(b => {
    const k = a + '-' + b;
    if (drawn.has(k)) return;
    drawn.add(k);
    fsm.appendChild(make('path', { class: 'vm-edge', d: pathFor(a, b), 'data-edge': k, 'marker-end': 'url(#vm-arrow)' }));
  }));
  const circles = X.map((x, i) => {
    const g = make('g', { class: 'vm-state', transform: 'translate(' + x + ',' + Y + ')' });
    g.appendChild(make('circle', { r: R }));
    g.appendChild(make('text', { 'text-anchor': 'middle', y: -1, class: 'st' }, 'S' + i));
    g.appendChild(make('text', { 'text-anchor': 'middle', y: 12, class: 'ct' }, (i * 5) + '¢'));
    fsm.appendChild(g);
    return g;
  });

  // ---- Machine state ----
  let state = 0, held = '0000', inserted = 0, sodas = 0, change = 0, busy = false, edgeTimer = 0;
  const leds = [...vend.querySelectorAll('[data-led]')];
  const coinBtns = [...vend.querySelectorAll('[data-coin]')];

  function render() {
    vend.dataset.state = state;
    vend.dataset.held = held;
    vend.dataset.inserted = inserted;
    vend.dataset.sodas = sodas;
    vend.dataset.change = change;
    $('vm-amount').textContent = (state * 5) + '¢';
    $('vm-bar').style.width = (state * 5 / 25 * 100) + '%';
    circles.forEach((c, i) => c.classList.toggle('on', i === state));
    leds.forEach((l, i) => l.classList.toggle('on', held[i] === '1'));
    $('vm-in').textContent = inserted + '¢';
    $('vm-sodas').textContent = sodas;
    $('vm-change').textContent = change + '¢';
  }

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function flyCoin(c) {
    const t = document.createElement('i');
    t.className = 'vm-fly ' + ['n', 'd', 'q'][c];
    $('vm-slot').appendChild(t);
    setTimeout(() => t.remove(), 600);
    restart($('vm-slot'), 'hit');
  }

  function dropCan() {
    const tray = $('vm-tray');
    tray.querySelectorAll('.vm-can').forEach(e => e.remove());
    const can = document.createElement('i');
    can.className = 'vm-can';
    tray.appendChild(can);
  }

  function giveChange(out) {
    const box = $('vm-return');
    box.querySelectorAll('.vm-back').forEach(e => e.remove());
    const list = [];
    if (out[1] === '1') list.push(['n', 5]);
    if (out[2] === '1') list.push(['d', 10]);
    if (out[3] === '1') list.push(['d', 10], ['d', 10]);
    list.forEach(([cls, v], i) => {
      const e = document.createElement('i');
      e.className = 'vm-back ' + cls;
      e.textContent = v;
      e.style.animationDelay = i * 90 + 'ms';
      box.appendChild(e);
    });
    return list.reduce((a, b) => a + b[1], 0);
  }

  function clearOutputs() {
    $('vm-tray').querySelectorAll('.vm-can').forEach(e => e.remove());
    $('vm-return').querySelectorAll('.vm-back').forEach(e => e.remove());
  }

  // One clock with a coin. Returns the outputs for that cycle.
  function clock(c) {
    const from = state, to = NEXT[from][c], out = OUT[from][c];
    inserted += VALUE[c];
    flyCoin(c);
    fsm.querySelectorAll('.vm-edge.on').forEach(e => e.classList.remove('on'));
    const edge = fsm.querySelector('[data-edge="' + from + '-' + to + '"]');
    if (edge) edge.classList.add('on');
    clearTimeout(edgeTimer);
    edgeTimer = setTimeout(() => { if (edge) edge.classList.remove('on'); }, 1100);

    let msg = 'S' + from + ' + ' + NAME[c] + ' → S' + to + ': ';
    if (out[0] === '1') {
      sodas += 1;
      dropCan();
      const back = giveChange(out);
      change += back;
      held = out;
      msg += (from * 5 + VALUE[c]) + '¢ reached, soda' + (back ? ' and ' + back + '¢ change' : ', exact payment');
    } else {
      clearOutputs();
      held = '0000';
      msg += (to * 5) + '¢ so far';
    }
    state = to;
    $('vm-log').textContent = msg;
    render();
    return out;
  }

  function reset() {
    state = 0; held = '0000'; inserted = 0; sodas = 0; change = 0;
    clearOutputs();
    fsm.querySelectorAll('.vm-edge.on').forEach(e => e.classList.remove('on'));
    render();
  }

  coinBtns.forEach(b => b.addEventListener('click', () => { if (!busy) clock(+b.dataset.coin); }));
  $('vm-reset').addEventListener('click', () => {
    if (busy) return;
    reset();
    $('vm-log').textContent = 'Reset. Back to S0 with nothing inserted.';
  });

  // Replay the real test vector file through the demo
  let vmStop = false;
  $('vm-replay').addEventListener('click', () => {
    const btn = $('vm-replay');
    if (busy) { vmStop = true; return; }
    busy = true;
    vmStop = false;
    coinBtns.forEach(b => { b.disabled = true; });
    $('vm-reset').disabled = true;
    reset();
    let n = 0, errors = 0;
    const speed = 260;
    (function next() {
      if (vmStop || n === vectors.length) {
        $('vm-log').textContent = n === vectors.length
          ? vectors.length + ' vectors replayed, ' + errors + ' mismatches.'
          : 'Stopped after ' + n + ' of ' + vectors.length + ' vectors, ' + errors + ' mismatches so far.';
        vend.dataset.replay = vectors.length + ':' + errors;
        btn.textContent = 'Run the test vectors';
        btn.disabled = false;
        coinBtns.forEach(b => { b.disabled = false; });
        $('vm-reset').disabled = false;
        busy = false;
        return;
      }
      const v = vectors[n], coin = v.indexOf('1') < 3 && v.slice(0, 3).indexOf('1');
      const out = v.slice(0, 3) === '000' ? '0000' : clock(coin);
      if (out !== v.slice(3)) errors += 1;
      n += 1;
      btn.textContent = 'Stop (' + n + ' of ' + vectors.length + ')';
      setTimeout(next, speed);
    })();
  });

  render();
})();

// Solar tracker: the panel steps 1 degree at a time toward the light
// whenever the error passes a fixed dead band, like the Arduino code.
(function trackerDemo() {
  const box = document.getElementById('tracker');
  const sun = document.getElementById('sun');
  const panel = document.getElementById('panel');
  const readout = document.getElementById('tracker-readout');
  const wire = document.getElementById('wire');
  const cells = [...document.querySelectorAll('#battery .cells i')];
  if (!box) return;

  const ldr = {
    tl: panel.querySelector('.tl'), tr: panel.querySelector('.tr'),
    bl: panel.querySelector('.bl'), br: panel.querySelector('.br'),
  };
  const PAN_MAX = 80, TILT_MAX = 20, BAND = 2;
  let pan = 0, tilt = 0, stored = 0, last = performance.now();
  let sx = 0.7, sy = 0.25;            // light position, as a fraction of the box
  let userUntil = 0, t0 = performance.now();
  let visible = false;

  function setSun(px, py) {
    sx = Math.min(0.97, Math.max(0.03, px));
    sy = Math.min(0.9, Math.max(0.03, py));
  }

  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    setSun((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    userUntil = performance.now() + 2500;
  });

  function frame(now) {
    if (visible) {
      // Drift the light on its own until someone moves it
      if (now > userUntil && !reduceMotion) {
        const t = (now - t0) / 1000;
        setSun(0.5 + 0.38 * Math.sin(t * 0.45), 0.3 - 0.18 * Math.cos(t * 0.7));
      }
      const r = box.getBoundingClientRect();
      sun.style.left = sx * 100 + '%';
      sun.style.top = sy * 100 + '%';

      // Where the light sits relative to the panel
      const dx = (sx - 0.5) * r.width;
      const dy = (r.height - 130) - sy * r.height;
      const targetPan = Math.max(-PAN_MAX, Math.min(PAN_MAX, Math.atan2(dx, 160) * 180 / Math.PI));
      const targetTilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan2(dy, 260) * 180 / Math.PI - 10));

      const eh = targetPan - pan, ev = targetTilt - tilt;
      if (Math.abs(eh) > BAND) pan += Math.sign(eh);
      if (Math.abs(ev) > BAND) tilt += Math.sign(ev);

      panel.style.transform = 'rotateY(' + pan + 'deg) rotateX(' + tilt + 'deg)';
      const right = eh > -BAND, left = eh < BAND, top = ev > -BAND, bottom = ev < BAND;
      ldr.tl.classList.toggle('lit', left && top);
      ldr.tr.classList.toggle('lit', right && top);
      ldr.bl.classList.toggle('lit', left && bottom);
      ldr.br.classList.toggle('lit', right && bottom);

      // The battery fills while the panel faces the light
      const aligned = Math.abs(eh) <= 6 && Math.abs(ev) <= 6;
      const dt = Math.min(0.5, (now - last) / 1000);
      stored = Math.max(0, Math.min(100, stored + (aligned ? 14 : -3) * dt));
      wire.classList.toggle('live', aligned);
      cells.forEach((c, i) => c.classList.toggle('on', stored > i * 20));

      readout.textContent = 'pan ' + Math.round(pan) + '°  tilt ' + Math.round(tilt) + '°';
    }
    last = now;
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
  } else {
    visible = true;
  }
  requestAnimationFrame(frame);
})();

// ALU at 4 bits, same logic as the Verilog design (and the board version):
// F[2] means use -B, F[1:0] picks AND, OR, the adder or set less than.
(function aluDemo() {
  const ledsEl = document.getElementById('alu-leds');
  const swEl = document.getElementById('alu-switches');
  const opsEl = document.getElementById('alu-ops');
  const readout = document.getElementById('alu-readout');
  const note = document.getElementById('alu-note');
  if (!ledsEl || !swEl) return;

  const N = 4, MASK = 15;
  // Start on 5 - 3
  const state = { a: 5, b: 3, f: 6 };
  const bit = (v, i) => (v >> i) & 1;
  const signed = v => (v & 8 ? v - 16 : v);
  const bin = v => v.toString(2).padStart(N, '0');

  function compute({ a, b, f }) {
    const f2 = bit(f, 2), op = f & 3;
    const bb = f2 ? (~b & MASK) : b;
    const raw = a + bb + f2;
    const s = raw & MASK, carry = raw >> N;
    const addOverflow = (bit(a, 3) === bit(bb, 3)) && (bit(a, 3) !== bit(s, 3)) ? 1 : 0;
    const y = [a & bb, a | bb, s, bit(s, 3) ^ addOverflow][op];
    return { y, cout: op === 2 ? carry : 0, v: op === 2 ? addOverflow : 0, z: y === 0 ? 1 : 0 };
  }

  function bank(label, items) {
    const wrap = document.createElement('div');
    wrap.className = 'bank';
    const l = document.createElement('span');
    l.className = 'bank-label';
    l.textContent = label;
    const row = document.createElement('div');
    row.className = 'bank-row';
    items.forEach(n => row.appendChild(n));
    wrap.append(l, row);
    return wrap;
  }
  function led(name) {
    const el = document.createElement('div');
    el.className = 'led';
    el.innerHTML = '<i></i><span>' + name + '</span>';
    return el;
  }
  function sw(name, key, i) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sw';
    el.setAttribute('aria-label', 'Switch ' + name);
    el.innerHTML = '<span class="track"><span class="knob"></span></span><span>' + name + '</span>';
    el.addEventListener('click', () => { state[key] ^= (1 << i); render(); });
    el.dataset.key = key;
    el.dataset.i = i;
    return el;
  }

  const OPS = [
    [0, 'AND', '&'], [1, 'OR', '|'], [2, 'ADD', '+'], [4, 'AND ~B', '& ~'],
    [5, 'OR ~B', '| ~'], [6, 'SUB', '-'], [7, 'SLT', '<'],
  ];
  const opBtns = OPS.map(([f, name]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'alu-op';
    b.innerHTML = '<b>' + name + '</b><span>' + f.toString(2).padStart(3, '0') + '</span>';
    b.addEventListener('click', () => { state.f = f; render(); });
    b.dataset.f = f;
    opsEl.appendChild(b);
    return b;
  });

  const yLeds = [3, 2, 1, 0].map(i => led('Y' + i));
  const cLed = led('Cout'), vLed = led('V'), zLed = led('Zero');
  ledsEl.append(bank('Y', yLeds), bank('Flags', [cLed, vLed, zLed]));

  const fSw = [2, 1, 0].map(i => sw('F' + i, 'f', i));
  const bSw = [3, 2, 1, 0].map(i => sw('B' + i, 'b', i));
  const aSw = [3, 2, 1, 0].map(i => sw('A' + i, 'a', i));
  swEl.append(bank('F', fSw), bank('B', bSw), bank('A', aSw));

  function render() {
    const r = compute(state);
    const { a, b, f } = state;
    [3, 2, 1, 0].forEach((i, k) => yLeds[k].classList.toggle('on', !!bit(r.y, i)));
    cLed.classList.toggle('on', !!r.cout);
    vLed.classList.toggle('on', !!r.v);
    zLed.classList.toggle('on', !!r.z);
    [...fSw, ...bSw, ...aSw].forEach(el => {
      el.setAttribute('aria-pressed', bit(state[el.dataset.key], +el.dataset.i) ? 'true' : 'false');
    });
    opBtns.forEach(el => el.setAttribute('aria-pressed', +el.dataset.f === f ? 'true' : 'false'));

    const op = OPS.find(o => o[0] === f);
    if (!op) {
      readout.innerHTML = 'F = 011 <b>unused</b>';
      note.textContent = 'F = 011 is not one of the operations. The output is the sign of A + B.';
      return;
    }
    const sym = op[2];
    readout.innerHTML = bin(a) + ' ' + sym + (sym.endsWith('~') ? '' : ' ') + bin(b) + ' = <b>' + bin(r.y) + '</b>';
    const sa = signed(a), sb = signed(b);
    if (f === 2 || f === 6) {
      const exact = f === 2 ? sa + sb : sa - sb;
      note.textContent = 'Signed: ' + sa + (f === 2 ? ' + ' : ' - ') + (sb < 0 && f === 6 ? '(' + sb + ')' : sb) +
        ' = ' + exact + (r.v ? '. That doesn\'t fit in 4 bits, so V is on and Y reads ' + signed(r.y) + '.' : '.');
    } else if (f === 7) {
      note.textContent = 'Signed: is ' + sa + ' less than ' + sb + '? ' + (r.y ? 'Yes, Y = 1.' : 'No, Y = 0.');
    } else {
      note.textContent = 'Bitwise ' + op[1] + ', one bit at a time.';
    }
  }

  render();
})();

// Dual-port RAM, 128 x 8. Reads follow the address right away; writes wait
// for a rising edge of that port's clock, like the Verilog designs.
(function ramDemo() {
  const root = document.getElementById('ram');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const gridEl = $('ram-grid'), portsEl = $('ram-ports'), clocksEl = $('ram-clocks'), log = $('ram-log');
  const modeBtns = [...root.querySelectorAll('.ram-mode')];
  const hex = (v, n) => v.toString(16).toUpperCase().padStart(n, '0');

  let mode = 'true';
  const mem = new Array(128).fill(0);
  const ports = [
    { a: 0, d: 0x01, pending: null },
    { a: 2, d: 0x02, pending: null },
  ];
  let busy = false;

  // Memory grid: 8 rows of 16
  const cells = [];
  for (let r = 0; r < 8; r++) {
    const lab = document.createElement('span');
    lab.className = 'ram-row';
    lab.textContent = hex(r * 16, 2);
    gridEl.appendChild(lab);
    for (let c = 0; c < 16; c++) {
      const el = document.createElement('i');
      gridEl.appendChild(el);
      cells.push(el);
    }
  }

  // Clocks: each port has a rising edge it waits for
  const clocks = [
    { name: 'clk1', period: 1000, el: null, t: 0 },
    { name: 'clk2', period: 1400, el: null, t: 0 },
  ];
  clocks.forEach(c => {
    const el = document.createElement('span');
    el.className = 'ram-clk';
    el.innerHTML = '<i></i>' + c.name;
    clocksEl.appendChild(el);
    c.el = el;
  });

  function stepper(label, get, set, max, digits) {
    const wrap = document.createElement('div');
    wrap.className = 'ram-field';
    wrap.innerHTML = '<span class="ram-label">' + label + '</span>';
    const row = document.createElement('div');
    row.className = 'ram-step';
    const minus = document.createElement('button');
    const plus = document.createElement('button');
    const val = document.createElement('output');
    minus.type = plus.type = 'button';
    minus.textContent = '-'; plus.textContent = '+';
    minus.setAttribute('aria-label', label + ' down');
    plus.setAttribute('aria-label', label + ' up');
    minus.addEventListener('click', () => { if (!busy) { set((get() + max) % (max + 1)); render(); } });
    plus.addEventListener('click', () => { if (!busy) { set((get() + 1) % (max + 1)); render(); } });
    row.append(minus, val, plus);
    wrap.appendChild(row);
    wrap.update = () => { val.textContent = '0x' + hex(get(), digits); };
    return wrap;
  }

  const portEls = ports.map((p, k) => {
    const el = document.createElement('div');
    el.className = 'ram-port p' + (k + 1);
    const head = document.createElement('div');
    head.className = 'ram-port-head';
    head.innerHTML = '<b>Port ' + (k + 1) + '</b>';
    const q = document.createElement('span');
    q.className = 'ram-q';
    head.appendChild(q);
    const fa = stepper('a' + (k + 1), () => p.a, v => { p.a = v; }, 127, 2);
    const fd = stepper('d' + (k + 1), () => p.d, v => { p.d = v; }, 255, 2);
    const wr = document.createElement('button');
    wr.type = 'button';
    wr.className = 'vm-btn ram-we';
    wr.textContent = 'Write';
    wr.addEventListener('click', () => { if (!busy) request(k); });
    el.append(head, fa, fd, wr);
    portsEl.appendChild(el);
    return { el, q, fa, fd, wr };
  });

  // Which clock drives each port in each memory
  const clockOf = k => (mode === 'dual' ? k : 0);

  function request(k) {
    const p = ports[k];
    p.pending = { a: p.a, d: p.d };
    log.textContent = 'we' + (k + 1) + ' is on. Waiting for the next rising edge of ' + clocks[clockOf(k)].name + '.';
    render();
  }

  function flash(a, cls) {
    const el = cells[a];
    el.classList.remove('hit', 'lost');
    void el.offsetWidth;
    el.classList.add(cls);
  }

  // One rising edge on clock c: every port waiting on it writes.
  // Port 2 is written first, so port 1 wins a same-address write.
  function edge(c) {
    const waiting = [1, 0].filter(k => ports[k].pending && clockOf(k) === c && (mode !== 'single' || k === 0));
    if (!waiting.length) return;
    const done = waiting.map(k => {
      const w = ports[k].pending;
      mem[w.a] = w.d;
      ports[k].pending = null;
      flash(w.a, 'hit');
      return { k, a: w.a, d: w.d };
    }).reverse();
    if (done.length === 2 && done[0].a === done[1].a) {
      log.textContent = 'Same address on one edge. Port 1 is assigned last, so its 0x' + hex(done[0].d, 2) + ' wins.';
    } else {
      log.textContent = clocks[c].name.replace(/1$/, mode === 'dual' ? '1' : '') + ' rose: ' +
        done.map(w => 'port ' + (w.k + 1) + ' wrote 0x' + hex(w.d, 2) + ' to 0x' + hex(w.a, 2)).join(', ') + '.';
    }
    render();
  }

  function render() {
    const nPorts = mode === 'single' ? 1 : 2;
    root.dataset.mode = mode;
    modeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'));
    clocks[1].el.hidden = mode !== 'dual';
    clocks[0].el.lastChild.textContent = mode === 'dual' ? 'clk1' : 'clk';
    $('ram-both').hidden = mode === 'single';
    cells.forEach((el, i) => {
      el.textContent = mem[i] ? hex(mem[i], 2) : '';
      el.classList.toggle('set', mem[i] !== 0);
      el.classList.toggle('a1', ports[0].a === i);
      el.classList.toggle('a2', nPorts === 2 && ports[1].a === i);
    });
    portEls.forEach((pe, k) => {
      pe.el.hidden = k >= nPorts;
      const p = ports[k];
      const name = nPorts === 1 ? '' : (k + 1);
      pe.q.innerHTML = 'q' + name + ' = <b>0x' + hex(mem[p.a], 2) + '</b>';
      pe.fa.update();
      pe.fd.update();
      pe.wr.classList.toggle('waiting', !!p.pending);
      pe.wr.textContent = p.pending ? 'Waiting for edge' : 'Write';
      pe.wr.disabled = busy;
    });
    modeBtns.forEach(b => { b.disabled = busy; });
    $('ram-both').disabled = busy;
    $('ram-clear').disabled = busy;
  }

  // Free-running clocks, only while the demo is on screen
  let visible = false, last = performance.now();
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; })).observe(root);
  function tick(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    if (visible && !busy) {
      clocks.forEach((c, i) => {
        if (i === 1 && mode !== 'dual') return;
        const before = c.t;
        c.t = (c.t + dt) % c.period;
        const high = c.t < c.period / 2;
        c.el.classList.toggle('high', high);
        if (c.t < before) edge(i);
      });
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function clearAll(text) {
    mem.fill(0);
    ports.forEach(p => { p.pending = null; });
    cells.forEach(el => el.classList.remove('hit', 'lost'));
    log.textContent = text;
    render();
  }

  modeBtns.forEach(b => b.addEventListener('click', () => {
    if (busy) return;
    mode = b.dataset.mode;
    clocks.forEach(c => { c.t = 0; });
    const text = {
      single: 'One port, one clock. q follows the address right away; a write lands on the next clock edge.',
      dual: 'Two ports, each on its own clock. Port 1 writes on clk1, port 2 on clk2.',
      true: 'Two ports on one clock. Both can write on the same edge.',
    }[mode];
    clearAll(text);
  }));
  $('ram-both').addEventListener('click', () => { if (!busy) { request(0); request(1); log.textContent = 'Both ports waiting to write.'; } });
  $('ram-clear').addEventListener('click', () => { if (!busy) clearAll('Memory cleared.'); });

  // Full test: every one of the 128 addresses gets random data and is read
  // back, the same sequence as the full-memory Verilog testbench.
  const rnd = () => (Math.random() * 256) | 0;
  const ALL = [...Array(128).keys()];
  function plan(m) {
    const steps = [];
    const writeAll = (k) => ALL.forEach(a => steps.push({ w: [[k, a, rnd()]] }));
    const readAll = (k, pass) => { ALL.forEach(a => steps.push({ r: [[k, a]] })); steps.push({ pass }); };
    if (m === 'single') {
      writeAll(0); readAll(0, 'PASS, all 128 addresses read back');
    } else if (m === 'dual') {
      writeAll(0); readAll(1, 'PASS, port 1 wrote all 128 on clk1, port 2 read them back');
      writeAll(1); readAll(0, 'PASS, port 2 wrote all 128 on clk2, port 1 read them back');
    } else {
      for (let i = 0; i < 64; i++) steps.push({ w: [[0, 2 * i, rnd()], [1, 2 * i + 1, rnd()]] });
      ALL.forEach(a => steps.push({ r: [[0, a], [1, 127 - a]] }));
      steps.push({ pass: 'PASS, both ports wrote at once, all 128 read back through both' });
      ALL.forEach(a => { const v = rnd(); steps.push({ w: [[0, a, v], [1, a, v ^ 0xff]] }); });
      readAll(1, 'PASS, same address on one edge, port 1 won at all 128');
    }
    return steps;
  }

  let stopReq = false;
  $('ram-replay').addEventListener('click', () => {
    const btn = $('ram-replay');
    if (busy) { stopReq = true; return; }
    busy = true;
    stopReq = false;
    clearAll('Running the full ' + { single: 'single port', dual: 'two-clock', true: 'true dual-port' }[mode] + ' test.');
    busy = true;
    render();
    btn.disabled = false;
    btn.textContent = 'Stop';
    const steps = plan(mode);
    const ref = new Array(128).fill(0);
    const lines = [];
    let n = 0, errors = 0, phaseErrors = 0;
    const end = (text) => {
      log.textContent = text;
      btn.textContent = 'Run the test';
      busy = false;
      root.dataset.replay = lines.length + ':' + errors;
      render();
    };
    (function next() {
      if (stopReq) { end((lines.length ? lines.join('\n') + '\n' : '') + 'Stopped after ' + n + ' of ' + steps.length + ' steps.'); return; }
      if (n === steps.length) { end(lines.join('\n')); return; }
      // Several steps per frame so the whole memory fills in a few seconds
      let wait = 22;
      for (let batch = 0; batch < 2 && n < steps.length; batch++) {
        const s = steps[n++];
        if (s.w) {
          // Port 2 first, so port 1 wins a same-address write
          [...s.w].reverse().forEach(([k, a, d]) => { ports[k].a = a; ports[k].d = d; mem[a] = d; ref[a] = d; });
          s.w.forEach(([k, a, d]) => { if (k === 0) ref[a] = d; });
          s.w.forEach(([, a]) => flash(a, 'hit'));
          log.textContent = lines.join('\n') + (lines.length ? '\n' : '') +
            s.w.map(([k, a, d]) => 'port ' + (k + 1) + ' writes 0x' + hex(d, 2) + ' to 0x' + hex(a, 2)).join(', ');
        } else if (s.r) {
          s.r.forEach(([k, a]) => {
            ports[k].a = a;
            if (mem[a] !== ref[a]) phaseErrors++;
          });
          log.textContent = lines.join('\n') + (lines.length ? '\n' : '') +
            s.r.map(([k, a]) => 'q' + (k + 1) + ' reads 0x' + hex(mem[a], 2) + ' at 0x' + hex(a, 2)).join(', ');
        } else {
          lines.push(phaseErrors ? 'FAIL, ' + phaseErrors + ' wrong reads' : s.pass);
          errors += phaseErrors ? 1 : 0;
          phaseErrors = 0;
          log.textContent = lines.join('\n');
          wait = 700;
          break;
        }
      }
      render();
      btn.disabled = false;
      btn.textContent = 'Stop (' + Math.round(100 * n / steps.length) + '%)';
      setTimeout(next, wait);
    })();
  });

  clearAll('Two ports on one clock. Both can write on the same edge.');
})();

// Hash table with linear probing: the same locate, insert, insertRecycle and
// erase logic as the C++ version, on a small table so every bucket is visible.
(function hashDemo() {
  const root = document.getElementById('ht');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const grid = $('ht-grid'), log = $('ht-log'), input = $('ht-id'), recycle = $('ht-recycle');
  const CAP = 97, EMPTY = 0, OCCUPIED = 1, DELETED = 2;
  let buckets = [], busy = false;

  // A simple string hash (FNV-1a). The C++ version uses std::hash; the
  // probing that follows the home bucket is identical.
  const home = key => {
    let h = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h % CAP;
  };
  const randomId = () => String(100000000 + Math.floor(Math.random() * 900000000));

  const cells = [];
  for (let i = 0; i < CAP; i++) {
    const c = document.createElement('i');
    grid.appendChild(c);
    cells.push(c);
  }

  function reset() {
    buckets = Array.from({ length: CAP }, () => ({ key: '', state: EMPTY }));
  }

  // Returns the index and the list of buckets checked
  function locate(key) {
    const h = home(key), path = [];
    for (let i = 0; i < CAP; i++) {
      const idx = (h + i) % CAP;
      path.push(idx);
      if (buckets[idx].state === EMPTY) return { index: -1, path };
      if (buckets[idx].state === OCCUPIED && buckets[idx].key === key) return { index: idx, path };
    }
    return { index: -1, path };
  }

  function insert(key) {
    const h = home(key), path = [];
    for (let i = 0; i < CAP; i++) {
      const idx = (h + i) % CAP;
      path.push(idx);
      const b = buckets[idx];
      if (b.state === EMPTY) { b.key = key; b.state = OCCUPIED; return { ok: true, index: idx, path }; }
      if (b.state === OCCUPIED && b.key === key) return { ok: true, index: idx, path, dup: true };
    }
    return { ok: false, path };
  }

  function insertRecycle(key) {
    const h = home(key), path = [];
    let firstDeleted = -1, firstEmpty = -1;
    for (let i = 0; i < CAP; i++) {
      const idx = (h + i) % CAP;
      path.push(idx);
      const b = buckets[idx];
      if (b.state === EMPTY) { firstEmpty = idx; break; }
      if (b.state === OCCUPIED) { if (b.key === key) return { ok: true, index: idx, path, dup: true }; }
      else if (firstDeleted === -1) firstDeleted = idx;
    }
    const target = firstDeleted !== -1 ? firstDeleted : firstEmpty;
    if (target === -1) return { ok: false, path };
    const recycled = buckets[target].state === DELETED;
    buckets[target].key = key;
    buckets[target].state = OCCUPIED;
    return { ok: true, index: target, path, recycled };
  }

  function erase(key) {
    const r = locate(key);
    if (r.index !== -1) { buckets[r.index].state = DELETED; buckets[r.index].key = ''; }
    return r;
  }

  const count = s => buckets.filter(b => b.state === s).length;

  // Average buckets checked for every stored key, and for 300 ids that aren't stored
  function averages() {
    const keys = buckets.filter(b => b.state === OCCUPIED).map(b => b.key);
    const hit = keys.length ? keys.reduce((t, k) => t + locate(k).path.length, 0) / keys.length : null;
    let miss = 0;
    for (let i = 0; i < 300; i++) miss += locate('x' + i).path.length;
    return { hit, miss: miss / 300 };
  }

  function render(path, mark) {
    cells.forEach((c, i) => {
      const b = buckets[i];
      c.className = b.state === OCCUPIED ? 'o' : b.state === DELETED ? 'd' : '';
      c.textContent = b.state === OCCUPIED ? b.key.slice(-3) : b.state === DELETED ? '×' : '';
      c.title = b.state === OCCUPIED ? 'Bucket ' + i + ': ' + b.key : 'Bucket ' + i + (b.state === DELETED ? ': deleted' : ': empty');
    });
    if (path) path.forEach(i => cells[i].classList.add('p'));
    if (mark !== undefined && mark !== -1) cells[mark].classList.add('hit');
    const n = count(OCCUPIED), a = averages();
    const set = (k, v) => { root.querySelector('[data-k="' + k + '"]').textContent = v; };
    set('lf', (n / CAP).toFixed(2));
    set('hit', a.hit === null ? '-' : a.hit.toFixed(2));
    set('miss', a.miss.toFixed(2));
    set('del', count(DELETED));
  }

  // Walk the probe path one bucket at a time, then show the result
  function animate(path, mark, text) {
    if (reduceMotion || path.length <= 1) { render(path, mark); log.textContent = text; return; }
    busy = true;
    let i = 0;
    (function step() {
      render(path.slice(0, i + 1));
      log.textContent = 'Checking bucket ' + path[i] + ' (' + (i + 1) + ')';
      if (++i < path.length) { setTimeout(step, 70); return; }
      render(path, mark);
      log.textContent = text;
      busy = false;
    })();
  }

  function run(op) {
    if (busy) return;
    let key = input.value.replace(/\D/g, '');
    if (!key) { key = randomId(); input.value = key; }
    const h = home(key);
    if (op === 'insert') {
      const r = recycle.checked ? insertRecycle(key) : insert(key);
      const where = r.ok ? (r.dup ? 'already in bucket ' + r.index + ', value replaced' : 'stored in bucket ' + r.index + (r.recycled ? ', a recycled deleted bucket' : '')) : 'no bucket available, insert failed';
      animate(r.path, r.index, key + ': home bucket ' + h + ', ' + where + '. ' + r.path.length + ' checked.');
      input.value = '';
    } else if (op === 'find') {
      const r = locate(key);
      animate(r.path, r.index, key + ': ' + (r.index === -1 ? 'not found' : 'found in bucket ' + r.index) + ' after checking ' + r.path.length + ' bucket' + (r.path.length === 1 ? '' : 's') + '.');
    } else {
      const r = erase(key);
      animate(r.path, -1, key + ': ' + (r.index === -1 ? 'not in the table' : 'bucket ' + r.index + ' marked deleted') + '. ' + r.path.length + ' checked.');
    }
  }

  root.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => run(b.dataset.op)));
  $('ht-form').addEventListener('submit', e => { e.preventDefault(); run('insert'); });

  root.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => {
    if (busy) return;
    const target = Math.round(parseFloat(b.dataset.fill) * CAP);
    let added = 0, failed = false;
    while (count(OCCUPIED) < target) {
      const r = recycle.checked ? insertRecycle(randomId()) : insert(randomId());
      if (!r.ok) { failed = true; break; }
      added++;
    }
    render();
    log.textContent = 'Added ' + added + ' students. ' + (failed
      ? 'Then an insert failed: no empty bucket is left, and the ' + count(DELETED) + ' deleted buckets still count as taken. Turn on recycling to use them.'
      : 'Watch the average for not-found searches climb as clusters grow.');
  }));

  $('ht-grad').addEventListener('click', () => {
    if (busy) return;
    const keys = buckets.filter(b => b.state === OCCUPIED).map(b => b.key);
    const leaving = keys.filter((_, i) => i % 2 === 0);
    leaving.forEach(k => erase(k));
    render();
    log.textContent = leaving.length + ' students graduated. Their buckets are marked deleted, not emptied, so searches still walk past them.' +
      (recycle.checked ? '' : ' Turn on recycling to reuse them.');
  });

  $('ht-reset').addEventListener('click', () => { if (busy) return; reset(); render(); log.textContent = 'Empty table with ' + CAP + ' buckets.'; });

  reset();
  for (let i = 0; i < 40; i++) insert(randomId());
  render();
  log.textContent = CAP + ' buckets with 40 students. Type an id, or leave it blank for a random one.';
})();
