// Spartan Maps demo: BST autocomplete, Dijkstra with a min-heap, nearest buildings.
// The two data files (~400 KB) load only when the map is about to scroll into view.
(() => {
  const box = document.getElementById('sm');
  if (!box) return;
  const VER = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  const load = (src) => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src + (VER ? '?' + VER : '');
    s.onload = ok; s.onerror = fail;
    document.body.appendChild(s);
  });
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    Promise.all([load('spartan-data.js'), load('spartan-base.js')]).then(initMap)
      .catch(() => { const r = document.getElementById('sm-result'); if (r) r.textContent = 'The map data could not load. Try refreshing the page.'; });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '900px 0px' });
    io.observe(box);
  } else start();
  // Typing in the boxes before the data arrives also starts the load
  box.addEventListener('focusin', start);
})();

function initMap() {
  const root = document.getElementById('sm');
  const S = window.SPARTAN;
  if (!root || !S) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (id) => document.getElementById(id);
  const nx = (i) => S.n[2 * i], ny = (i) => S.n[2 * i + 1];
  const nV = S.n.length / 2, nE = S.len.length;

  // Buildings: [name, abbreviation, onCampus, x, y, entrances]
  const B = S.b.map((b, id) => ({ id, name: b[0], abbr: b[1], on: b[2] === 1, x: b[3], y: b[4], ent: b[5] }));

  // ---------- Min-heap (same siftUp / siftDown as minHeap.h) ----------
  class MinHeap {
    constructor(less, initial) {
      this.less = less;
      this.items = initial || [];
      for (let i = (this.items.length >> 1) - 1; i >= 0; i--) this.siftDown(i);
    }
    get size() { return this.items.length; }
    siftUp(i) {
      const a = this.items;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (!this.less(a[i], a[p])) return;
        [a[i], a[p]] = [a[p], a[i]];
        i = p;
      }
    }
    siftDown(i) {
      const a = this.items, n = a.length;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let s = i;
        if (l < n && this.less(a[l], a[s])) s = l;
        if (r < n && this.less(a[r], a[s])) s = r;
        if (s === i) return;
        [a[i], a[s]] = [a[s], a[i]];
        i = s;
      }
    }
    push(x) { this.items.push(x); this.siftUp(this.items.length - 1); }
    pop() {
      const a = this.items, top = a[0], last = a.pop();
      if (a.length) { a[0] = last; this.siftDown(0); }
      return top;
    }
  }

  // ---------- Graph: adjacency lists of [neighbor, edge] ----------
  const adj = Array.from({ length: nV }, () => []);
  for (let k = 0; k < nE; k++) {
    const u = S.e[2 * k], v = S.e[2 * k + 1];
    adj[u].push(v, k);
    if (u !== v) adj[v].push(u, k);
  }

  // Multi-source Dijkstra with lazy deletion, stops at the first target it finishes.
  function shortestPath(sources, targets) {
    const dist = new Float64Array(nV).fill(Infinity);
    const prevEdge = new Int32Array(nV).fill(-1);
    const done = new Uint8Array(nV), isTarget = new Uint8Array(nV);
    const settled = [];
    targets.forEach((t) => { isTarget[t] = 1; });
    const heap = new MinHeap((a, b) => a[1] < b[1]);
    sources.forEach((s) => { dist[s] = 0; heap.push([s, 0]); });
    while (heap.size) {
      const u = heap.pop()[0];
      if (done[u]) continue;
      done[u] = 1;
      settled.push(u);
      if (isTarget[u]) {
        const verts = [u];
        let v = u;
        while (prevEdge[v] !== -1) {
          const k = prevEdge[v];
          v = S.e[2 * k + 1] === v ? S.e[2 * k] : S.e[2 * k + 1];
          verts.push(v);
        }
        return { found: true, length: dist[u], vertices: verts.reverse(), settled };
      }
      const list = adj[u];
      for (let i = 0; i < list.length; i += 2) {
        const w = list[i], nd = dist[u] + S.len[list[i + 1]];
        if (nd < dist[w]) { dist[w] = nd; prevEdge[w] = list[i + 1]; heap.push([w, nd]); }
      }
    }
    return { found: false, length: 0, vertices: [], settled };
  }

  // ---------- BST autocomplete (same keys, shuffle and prefix walk as autocomplete.cpp) ----------
  const entries = [];
  B.forEach((b) => {
    entries.push({ key: b.name.toLowerCase(), id: b.id });
    if (b.abbr) entries.push({ key: b.abbr.toLowerCase(), id: b.id });
  });
  let state = 2026;
  for (let i = entries.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    const j = (state >>> 16) % (i + 1);
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  let tree = null;
  entries.forEach((e) => {
    const node = { e, left: null, right: null };
    if (!tree) { tree = node; return; }
    let cur = tree;
    for (;;) {
      if (e.key === cur.e.key) return;
      const side = e.key < cur.e.key ? 'left' : 'right';
      if (!cur[side]) { cur[side] = node; return; }
      cur = cur[side];
    }
  });
  function startingWith(prefix, limit, allow) {
    const out = [];
    const walk = (node) => {
      if (!node || out.length >= limit) return;
      const key = node.e.key, match = key.startsWith(prefix);
      if (match || prefix < key) walk(node.left);
      if (match && out.length < limit && allow(node.e.id) && !out.includes(node.e.id)) out.push(node.e.id);
      if (match || key < prefix) walk(node.right);
    };
    walk(tree);
    return out;
  }

  // ---------- Drawing ----------
  const svg = $('sm-map');
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // On wide screens the panel sits over the left of the map, so the view
  // extends left to keep campus clear of it.
  const VB_CAMPUS = [-420, -330, 820, 740], VB_ALL = [-640, -460, 1260, 980];
  const VB_WIDE = [-830, -400, 1230, 880], VB_WIDE_ALL = [-1100, -520, 1720, 1200];
  const wide = window.matchMedia('(min-width: 861px)');
  const inBox = (x, y) => x > -700 && x < 680 && y > -520 && y < 560;
  const indoor = new Set(S.indoor);
  let dOut = '', dIn = '';
  for (let k = 0; k < nE; k++) {
    const u = S.e[2 * k], v = S.e[2 * k + 1];
    if (!inBox(nx(u), ny(u)) && !inBox(nx(v), ny(v))) continue;
    const seg = `M${nx(u)} ${ny(u)}L${nx(v)} ${ny(v)}`;
    if (indoor.has(k)) dIn += seg; else dOut += seg;
  }
  // Base map: lawns, parking, pools and building outlines
  const BASE = window.SPARTAN_BASE;
  if (BASE) {
    const gBase = el('g', { class: 'sm-base' }, svg);
    [['park', 'sm-park'], ['green', 'sm-green'], ['pool', 'sm-pool'], ['bld', 'sm-bldg'], ['named', 'sm-bldg named']]
      .forEach(([k, cls]) => { if (BASE[k]) el('path', { d: BASE[k], class: cls }, gBase); });
  }
  const gWalk = el('g', { class: 'sm-walk' }, svg);
  el('path', { d: dOut, class: 'sm-case' }, gWalk);
  el('path', { d: dOut, class: 'sm-out' }, gWalk);
  el('path', { d: dIn, class: 'sm-indoor' }, gWalk);
  const settledPath = el('path', { class: 'sm-settled', d: '' }, svg);
  const routeCase = el('polyline', { class: 'sm-route-case', points: '' }, svg);
  const routeLine = el('polyline', { class: 'sm-route', points: '' }, svg);
  const setRoute = (pts) => { routeCase.setAttribute('points', pts); routeLine.setAttribute('points', pts); };
  const gNear = el('g', { class: 'sm-near' }, svg);
  const gB = el('g', { class: 'sm-bld' }, svg);
  B.forEach((b) => {
    const g = el('g', { class: 'sm-b' + (b.on ? '' : ' off') }, gB);
    el('circle', { cx: b.x, cy: b.y, r: 6 }, g);
    if (b.abbr) el('text', { x: b.x + 9, y: b.y + 4 }, g).textContent = b.abbr;
  });
  const gEnd = el('g', { class: 'sm-ends' }, svg);

  const setVB = (v) => svg.setAttribute('viewBox', v.join(' '));
  const fitVB = () => setVB(wide.matches ? (showOff() ? VB_WIDE_ALL : VB_WIDE) : (showOff() ? VB_ALL : VB_CAMPUS));
  const offBox = $('sm-off'), walkBox = $('sm-walkways');
  const showOff = () => offBox.checked;
  fitVB();
  wide.addEventListener('change', fitVB);
  const visible = (id) => B[id].on || showOff();
  offBox.addEventListener('change', () => {
    root.classList.toggle('show-off', showOff());
    fitVB();
  });
  walkBox.addEventListener('change', () => root.classList.toggle('show-walk', walkBox.checked));

  // ---------- Inputs with suggestions ----------
  const fields = ['from', 'to'].map((name) => {
    const input = $('sm-' + name), list = $('sm-' + name + '-list');
    const f = { input, list, id: null, active: -1, items: [] };
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); f.active = -1; };
    const pick = (id) => { f.id = id; input.value = label(id); close(); };
    const render = () => {
      const q = input.value.trim().toLowerCase();
      f.items = q ? startingWith(q, 8, visible) : [];
      list.textContent = '';
      f.items.forEach((id, i) => {
        const li = document.createElement('li');
        li.id = `sm-${name}-opt-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === f.active));
        li.innerHTML = '<span></span><b></b>';
        li.firstChild.textContent = B[id].name;
        li.lastChild.textContent = B[id].abbr;
        li.addEventListener('mousedown', (ev) => { ev.preventDefault(); pick(id); });
        list.appendChild(li);
      });
      const open = f.items.length > 0;
      list.hidden = !open;
      input.setAttribute('aria-expanded', String(open));
      if (f.active >= 0) input.setAttribute('aria-activedescendant', `sm-${name}-opt-${f.active}`);
      else input.removeAttribute('aria-activedescendant');
    };
    input.addEventListener('input', () => { f.id = null; f.active = -1; render(); });
    input.addEventListener('focus', () => { if (input.value && f.id === null) render(); });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        if (list.hidden) render();
        if (!f.items.length) return;
        ev.preventDefault();
        const d = ev.key === 'ArrowDown' ? 1 : -1;
        f.active = (f.active + d + f.items.length) % f.items.length;
        render();
      } else if (ev.key === 'Enter') {
        if (!list.hidden && f.active >= 0) { ev.preventDefault(); pick(f.items[f.active]); }
        else { ev.preventDefault(); go(); }
      } else if (ev.key === 'Escape') close();
    });
    f.pick = pick;
    f.resolve = () => {
      if (f.id !== null && input.value === label(f.id)) return f.id;
      const q = input.value.trim().toLowerCase();
      if (!q) return null;
      const exact = B.find((b) => visible(b.id) && (b.name.toLowerCase() === q || b.abbr.toLowerCase() === q));
      if (exact) return exact.id;
      const m = startingWith(q, 1, visible);
      return m.length ? m[0] : null;
    };
    return f;
  });
  const [from, to] = fields;
  function label(id) { return B[id].abbr ? `${B[id].name} (${B[id].abbr})` : B[id].name; }

  $('sm-swap').addEventListener('click', () => {
    const a = from.resolve(), b = to.resolve();
    const fv = from.input.value;
    from.input.value = to.input.value; from.id = b;
    to.input.value = fv; to.id = a;
  });

  // ---------- Results ----------
  const out = $('sm-result');
  let runId = 0;

  function marker(b, cls, text) {
    const g = el('g', { class: cls }, gEnd);
    el('circle', { cx: b.x, cy: b.y, r: 11 }, g);
    const t = el('text', { x: b.x, y: b.y + 4 }, g);
    t.textContent = text;
  }

  function go() {
    const a = from.resolve(), b = to.resolve();
    if (a === null || b === null) {
      out.textContent = 'Pick a building from the list for both From and To.';
      return;
    }
    from.pick(a); to.pick(b);
    const my = ++runId;
    gNear.textContent = '';
    gEnd.textContent = '';
    setRoute('');
    settledPath.setAttribute('d', '');
    settledPath.classList.remove('done');
    const p = shortestPath(B[a].ent, B[b].ent);
    if (!p.found) { out.textContent = 'No walking route found between these buildings.'; return; }
    const minutes = Math.max(1, Math.round(p.length / 1.4 / 60));
    marker(B[a], 'sm-start', 'A');
    marker(B[b], 'sm-end', 'B');
    const pts = p.vertices.map((v) => `${nx(v)},${ny(v)}`);
    const finish = () => {
      setRoute(pts.join(' '));
      settledPath.classList.add('done');
      out.innerHTML = '<strong></strong><span class="sm-line"></span><span class="sm-sub"></span>';
      out.children[0].textContent = `${minutes} min walk`;
      out.children[1].textContent = `${Math.round(p.length)} m · ${p.vertices.length} points on the path`;
      out.children[2].textContent = `Entrances searched: ${B[a].ent.length} at the start, ${B[b].ent.length} at the destination. ` +
        `${p.settled.length.toLocaleString()} points settled before the route was found.`;
    };
    const settledD = (n) => p.settled.slice(0, n).map((v) => `M${nx(v)} ${ny(v)}h0`).join('');
    if (reduce) { settledPath.setAttribute('d', settledD(p.settled.length)); finish(); return; }
    out.textContent = 'Searching...';
    const total = p.settled.length, spread = 1100, draw = 600;
    let start = null, d = '', shown = 0;
    const frame = (now) => {
      if (my !== runId) return;
      if (start === null) start = now;
      const t = now - start;
      const want = Math.min(total, Math.ceil(total * Math.min(1, t / spread)));
      for (; shown < want; shown++) d += `M${nx(p.settled[shown])} ${ny(p.settled[shown])}h0`;
      settledPath.setAttribute('d', d);
      if (t < spread) { requestAnimationFrame(frame); return; }
      const f = Math.min(1, (t - spread) / draw);
      setRoute(pts.slice(0, Math.max(1, Math.ceil(pts.length * f))).join(' '));
      if (f < 1) requestAnimationFrame(frame); else finish();
    };
    requestAnimationFrame(frame);
  }
  $('sm-form').addEventListener('submit', (ev) => { ev.preventDefault(); go(); });

  // ---------- Click the map: k nearest buildings with a heap ----------
  const nearList = $('sm-near');
  svg.addEventListener('click', (ev) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    const all = B.filter((b) => visible(b.id)).map((b) => ({ m: Math.hypot(b.x - pt.x, b.y - pt.y), id: b.id }));
    const heap = new MinHeap((p, q) => p.m < q.m || (p.m === q.m && p.id < q.id), all);
    const ids = [];
    while (ids.length < 5 && heap.size) ids.push(heap.pop());
    gNear.textContent = '';
    el('circle', { cx: pt.x, cy: pt.y, r: 5, class: 'sm-click' }, gNear);
    nearList.textContent = '';
    ids.forEach((r, i) => {
      const b = B[r.id];
      el('line', { x1: pt.x, y1: pt.y, x2: b.x, y2: b.y }, gNear);
      const g = el('g', {}, gNear);
      el('circle', { cx: b.x, cy: b.y, r: 10 }, g);
      el('text', { x: b.x, y: b.y + 4 }, g).textContent = i + 1;
      const li = document.createElement('li');
      li.innerHTML = '<span class="sm-n"></span><span class="sm-nm"></span><span class="sm-m"></span><button type="button">From</button><button type="button">To</button>';
      li.children[0].textContent = i + 1;
      li.children[1].textContent = b.name;
      li.children[2].textContent = Math.round(r.m) + ' m';
      li.children[3].setAttribute('aria-label', 'Set ' + b.name + ' as From');
      li.children[4].setAttribute('aria-label', 'Set ' + b.name + ' as To');
      li.children[3].addEventListener('click', () => from.pick(r.id));
      li.children[4].addEventListener('click', () => to.pick(r.id));
      nearList.appendChild(li);
    });
    $('sm-near-wrap').hidden = false;
  });

  // ---------- Start with the route from the screenshot ----------
  const eng = B.findIndex((b) => b.abbr === 'ENG'), mh = B.findIndex((b) => b.abbr === 'MH');
  from.pick(eng); to.pick(mh);
  let started = false;
  const kick = () => { if (!started) { started = true; go(); } };
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); kick(); } }, { threshold: 0.3 });
    io.observe(svg);
  } else kick();

}
