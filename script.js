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
  $('vm-replay').addEventListener('click', () => {
    if (busy) return;
    busy = true;
    const btn = $('vm-replay');
    btn.disabled = true;
    coinBtns.forEach(b => { b.disabled = true; });
    $('vm-reset').disabled = true;
    reset();
    let n = 0, errors = 0;
    const speed = 260;
    (function next() {
      if (n === vectors.length) {
        $('vm-log').textContent = vectors.length + ' vectors replayed, ' + errors + ' mismatches.';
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
      btn.textContent = 'Vector ' + n + ' of ' + vectors.length;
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
