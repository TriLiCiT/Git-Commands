/*
 * Git Commands: the tree
 * Draws every command as a radial tree seen from above:
 *   - the heart is a sunflower whose seeds are the everyday commands
 *     (the most used one sits dead centre, then they spiral outward)
 *   - each command family grows out as a named branch
 *   - handy commands hang as leaves part-way out, plumbing sits at the tips as buds
 *
 *   GitTree.build(svg, { stops, lines, labels })   draw it, returns node and branch lookups
 *   GitTree.zoomable(svg, options)                 pan, pinch and zoom by moving the viewBox
 */
(() => {
   'use strict';

   const NS = 'http://www.w3.org/2000/svg';
   const GOLDEN = Math.PI * (3 - Math.sqrt(5));     // the sunflower angle, about 137.5°

   // How common each everyday command is, most used first (it lands in the very centre)
   const EVERYDAY_ORDER = ['status', 'add', 'commit', 'push', 'pull', 'log', 'diff', 'switch', 'branch',
      'checkout', 'merge', 'fetch', 'clone', 'stash', 'restore', 'reset', 'rebase', 'init', 'show', 'tag',
      'config', 'remote', 'cherry-pick', 'revert', 'blame', 'reflog', 'help', 'ignore'];

   // Geometry, in tree units
   const G = {
      seedC: 46,          // spacing of the sunflower spiral
      seedR: 12,
      R0: 285,            // sunflower disc
      R1: 410,            // where each branch forks
      R2: 535,            // handy leaves
      R3: 702,            // buds at the tips
      SPINE: 3,           // empty slots down the middle of each branch for its name
      GAP: 1.4,           // empty slots between branches
      EXTENT: 940,        // furthest label tip, for fitting the whole tree
   };

   const el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
   };
   const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
   const deg = (a) => (a * 180) / Math.PI;
   const f = (n) => Math.round(n * 10) / 10;

   function build(svg, { stops, lines, labels = true }) {
      svg.textContent = '';
      const nodes = new Map();
      const branches = new Map();

      const defs = el('defs', null, svg);
      const disc = el('radialGradient', { id: 'tDisc' }, defs);
      [['0%', '#7A4E26'], ['55%', '#4E301A'], ['100%', '#2A190C']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, disc));
      const petal = el('linearGradient', { id: 'tPetal', x1: '0', x2: '1', y1: '0', y2: '0' }, defs);
      [['0%', '#E39A12'], ['55%', '#FFC93C'], ['100%', '#FFE48A']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, petal));
      const petalBack = el('linearGradient', { id: 'tPetalBack', x1: '0', x2: '1', y1: '0', y2: '0' }, defs);
      [['0%', '#B86A0C'], ['100%', '#F0A824']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, petalBack));

      const gRings = el('g', { class: 't-rings' }, svg);
      const gLimbs = el('g', { class: 't-limbs' }, svg);
      const gTwigs = el('g', { class: 't-twigs' }, svg);
      const gPetals = el('g', { class: 't-petals' }, svg);
      const gDisc = el('g', { class: 't-disc' }, svg);
      const gSeeds = el('g', { class: 't-seeds' }, svg);
      const gLeaves = el('g', { class: 't-leaves' }, svg);
      const gSpines = el('g', { class: 't-spines' }, svg);

      // guide rings: handy and under-the-hood
      el('circle', { class: 't-ring', r: G.R2, cx: 0, cy: 0 }, gRings);
      el('circle', { class: 't-ring', r: G.R3, cx: 0, cy: 0 }, gRings);

      /* ---- sectors: each branch gets slots in proportion to its size ---- */
      const groups = lines.map((line) => {
         const own = stops.filter((s) => s.line === line && s.level !== 'everyday');
         const handy = own.filter((s) => s.level === 'handy');
         const deep = own.filter((s) => s.level === 'deep');
         const hA = handy.slice(0, Math.ceil(handy.length / 2)), hB = handy.slice(hA.length);
         const dA = deep.slice(0, Math.ceil(deep.length / 2)), dB = deep.slice(dA.length);
         // buds on the outside edges, leaves either side of the branch's name
         const order = [...dA, ...hA, ...Array(G.SPINE).fill(null), ...hB, ...dB];
         return { line, own, order, size: order.length };
      }).filter((g) => g.own.length);

      const totalSlots = groups.reduce((n, g) => n + g.size, 0) + G.GAP * groups.length;
      const slot = (Math.PI * 2) / totalSlots;
      let cursor = -Math.PI / 2 - (groups[0].size / 2) * slot;   // first branch points straight up

      groups.forEach((grp) => {
         const { line } = grp;
         const color = line.color;
         const code = line.code;
         const mid = cursor + (grp.size / 2) * slot;
         const n = grp.own.length + stops.filter((s) => s.line === line && s.level === 'everyday').length;
         const twigs = [];

         // limb: from behind the flower out to the fork, slightly curved like real wood
         const gLimb = el('g', { class: 't-limb', 'data-code': code }, gLimbs);
         gLimb.style.setProperty('--c', color);
         const [sx, sy] = pol(G.R0 - 40, mid);
         const [ex, ey] = pol(G.R1, mid);
         const [qx, qy] = pol((G.R0 + G.R1) / 2, mid + 0.045);
         const grad = el('linearGradient', { id: `tLimb-${code}`, gradientUnits: 'userSpaceOnUse', x1: f(sx), y1: f(sy), x2: f(ex), y2: f(ey) }, defs);
         el('stop', { offset: '0%', 'stop-color': '#6E4B2E' }, grad);
         el('stop', { offset: '100%', 'stop-color': color }, grad);
         const limb = el('path', {
            class: 't-limb-path',
            d: `M${f(sx)} ${f(sy)} Q${f(qx)} ${f(qy)} ${f(ex)} ${f(ey)}`,
            stroke: `url(#tLimb-${code})`,
            'stroke-width': f(5 + Math.sqrt(n) * 1.5),
         }, gLimb);
         // a couple of leaves sprouting from the limb
         [-1, 1].forEach((side, i) => {
            const r = G.R0 + 55 + i * 28;
            const [lx, ly] = pol(r, mid + 0.012 * side);
            el('path', {
               class: 't-limb-leaf',
               d: 'M0 0C5 -7 15 -7 20 0C15 7 5 7 0 0Z',
               transform: `translate(${f(lx)} ${f(ly)}) rotate(${f(deg(mid) + side * 48)})`,
            }, gLimb);
         });
         el('circle', { class: 't-knot', cx: f(ex), cy: f(ey), r: 7 }, gLimb);

         // branch name along its spine
         if (labels) {
            const flip = Math.cos(mid) < 0;
            const [tx, ty] = pol(G.R1 + 22, mid);
            const t = el('text', {
               class: 't-spine',
               'data-code': code,
               transform: `translate(${f(tx)} ${f(ty)}) rotate(${f(deg(mid) + (flip ? 180 : 0))})`,
               'text-anchor': flip ? 'end' : 'start',
               'dominant-baseline': 'central',
            }, gSpines);
            t.style.setProperty('--c', color);
            t.textContent = line.short || line.name;
         }

         // twigs and their leaves / buds
         grp.order.forEach((s, k) => {
            if (!s) return;
            const a = cursor + (k + 0.5) * slot;
            const handy = s.level === 'handy';
            const r = handy ? G.R2 : G.R3;
            const [p0x, p0y] = pol(G.R1, mid);
            const [c1x, c1y] = pol(G.R1 + 34, mid);
            const [c2x, c2y] = pol(G.R1 + 22, a);
            const [p1x, p1y] = pol(G.R1 + 58, a);
            const [p2x, p2y] = pol(r - (handy ? 4 : 6), a);
            const twig = el('path', {
               class: 't-twig' + (handy ? ' is-handy' : ''),
               'data-id': s.id,
               d: `M${f(p0x)} ${f(p0y)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p1x)} ${f(p1y)}L${f(p2x)} ${f(p2y)}`,
            }, gTwigs);
            twig.style.setProperty('--c', color);
            twigs.push(twig);

            const [x, y] = pol(r, a);
            const g = el('g', { class: `t-node t-${s.level}`, 'data-id': s.id, 'data-code': code }, gLeaves);
            g.style.setProperty('--c', color);
            el('circle', { class: 't-hit', cx: f(x), cy: f(y), r: 13 }, g);
            if (handy) {
               const [bx, by] = pol(r - 4, a);
               el('path', {
                  class: 't-shape',
                  d: 'M0 0C6 -9 19 -9 25 0C19 9 6 9 0 0Z',
                  transform: `translate(${f(bx)} ${f(by)}) rotate(${f(deg(a))})`,
               }, g);
            } else {
               el('circle', { class: 't-shape', cx: f(x), cy: f(y), r: 5.5 }, g);
            }
            if (labels) {
               const flip = Math.cos(a) < 0;
               const off = handy ? 28 : 13;
               const t = el('text', {
                  class: 't-label',
                  x: flip ? -off : off,
                  transform: `translate(${f(x)} ${f(y)}) rotate(${f(deg(a) + (flip ? 180 : 0))})`,
                  'text-anchor': flip ? 'end' : 'start',
                  'dominant-baseline': 'central',
               }, g);
               t.textContent = s.name;
            }
            nodes.set(s.id, { g, x, y, angle: a, code, twig, limb: gLimb });
         });

         branches.set(code, { code, line, limb: gLimb, twigs, mid, start: cursor, end: cursor + grp.size * slot });
         cursor += grp.size * slot + G.GAP * slot;
      });

      /* ---- the sunflower heart ---- */
      const PETALS = 34;
      [[gPetals, 'url(#tPetalBack)', 0.5, 70, 's-back'], [gPetals, 'url(#tPetal)', 0, 82, 's-front']].forEach(([parent, fill, shift, len, cls]) => {
         for (let i = 0; i < PETALS; i++) {
            const a = ((i + shift) / PETALS) * Math.PI * 2;
            const [px, py] = pol(G.R0 - 14, a);
            el('path', {
               class: `t-petal ${cls}`,
               d: `M0 0C${len * 0.25} -15 ${len * 0.75} -14 ${len} 0C${len * 0.75} 14 ${len * 0.25} 15 0 0Z`,
               fill,
               transform: `translate(${f(px)} ${f(py)}) rotate(${f(deg(a))})`,
            }, parent);
         }
      });
      el('circle', { class: 't-disc-face', cx: 0, cy: 0, r: G.R0, fill: 'url(#tDisc)' }, gDisc);
      [70, 130, 190, 250].forEach((r) => el('circle', { class: 't-disc-ring', cx: 0, cy: 0, r }, gDisc));

      const everyday = stops.filter((s) => s.level === 'everyday')
         .sort((a, b) => {
            const ia = EVERYDAY_ORDER.indexOf(a.name), ib = EVERYDAY_ORDER.indexOf(b.name);
            return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
         });
      everyday.forEach((s, i) => {
         const r = G.seedC * Math.sqrt(i + 0.5);
         const a = i * GOLDEN - Math.PI / 2;
         const [x, y] = pol(r, a);
         const branch = branches.get(s.line.code);
         const g = el('g', { class: 't-node t-everyday', 'data-id': s.id, 'data-code': s.line.code }, gSeeds);
         g.style.setProperty('--c', s.line.color);
         el('circle', { class: 't-hit', cx: f(x), cy: f(y), r: 20 }, g);
         el('circle', { class: 't-shape', cx: f(x), cy: f(y), r: G.seedR }, g);
         el('circle', { class: 't-shine', cx: f(x - 3.5), cy: f(y - 3.5), r: 3.2 }, g);
         if (labels) {
            const t = el('text', { class: 't-label t-seed-label', x: f(x), y: f(y + 29), 'text-anchor': 'middle' }, g);
            t.textContent = s.name;
         }
         nodes.set(s.id, { g, x, y, angle: a, code: s.line.code, twig: null, limb: branch ? branch.limb : null });
      });

      return { nodes, branches, extent: G.EXTENT, heart: G.R0 + 80, geometry: G };
   }

   /* ======================================================================
      Pan, pinch and zoom by moving the viewBox
      ====================================================================== */
   function zoomable(svg, { minScale = 0.2, maxScale = 4, onChange, onWheelHint } = {}) {
      let vb = { x: -500, y: -500, w: 1000, h: 1000 };
      let anim = 0;
      let moved = 0;
      const pointers = new Map();
      let pinch = null;

      const box = () => svg.getBoundingClientRect();
      const scale = () => box().width / vb.w;
      const apply = () => {
         svg.setAttribute('viewBox', `${f(vb.x)} ${f(vb.y)} ${f(vb.w)} ${f(vb.h)}`);
         if (onChange) onChange(scale());
      };
      const clampScale = (s) => Math.min(maxScale, Math.max(minScale, s));

      function to(target, animate) {
         cancelAnimationFrame(anim);
         if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vb = target; apply(); return; }
         const from = Object.assign({}, vb);
         const t0 = performance.now();
         const step = (t) => {
            const p = Math.min(1, (t - t0) / 520);
            const e = 1 - Math.pow(1 - p, 3);
            vb = {
               x: from.x + (target.x - from.x) * e,
               y: from.y + (target.y - from.y) * e,
               w: from.w + (target.w - from.w) * e,
               h: from.h + (target.h - from.h) * e,
            };
            apply();
            if (p < 1) anim = requestAnimationFrame(step);
         };
         anim = requestAnimationFrame(step);
      }

      // Fit a box (tree units) into the stage, keeping the stage's shape
      function fitBox(x0, y0, x1, y1, animate) {
         const { width: W, height: H } = box();
         if (!W || !H) return;
         const s = clampScale(Math.min(W / (x1 - x0), H / (y1 - y0)));
         const w = W / s, h = H / s;
         to({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h }, animate);
      }
      const fitCircle = (cx, cy, r, animate) => fitBox(cx - r, cy - r, cx + r, cy + r, animate);

      function zoomAt(clientX, clientY, factor, animate) {
         const b = box();
         const s = scale();
         const ns = clampScale(s * factor);
         const k = s / ns;
         const ux = vb.x + ((clientX - b.left) / b.width) * vb.w;
         const uy = vb.y + ((clientY - b.top) / b.height) * vb.h;
         const target = { w: vb.w * k, h: vb.h * k };
         target.x = ux - (ux - vb.x) * k;
         target.y = uy - (uy - vb.y) * k;
         to(target, animate);
      }
      const zoomBy = (factor) => {
         const b = box();
         zoomAt(b.left + b.width / 2, b.top + b.height / 2, factor, true);
      };

      // keep the same centre and zoom when the stage changes size
      let lastW = 0, lastH = 0;
      const ro = new ResizeObserver(() => {
         const { width: W, height: H } = box();
         if (!W || !H) return;
         if (lastW && lastH) {
            const s = lastW / vb.w;
            const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
            vb = { w: W / s, h: H / s, x: cx - W / s / 2, y: cy - H / s / 2 };
            apply();
         }
         lastW = W; lastH = H;
      });
      ro.observe(svg);

      svg.addEventListener('wheel', (e) => {
         if (!(e.ctrlKey || e.metaKey)) { if (onWheelHint) onWheelHint(); return; }
         e.preventDefault();
         zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022), false);
      }, { passive: false });

      svg.addEventListener('dblclick', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, 1.8, true); });

      svg.addEventListener('pointerdown', (e) => {
         pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
         moved = 0;
         if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
         }
      });
      svg.addEventListener('pointermove', (e) => {
         const p = pointers.get(e.pointerId);
         if (!p) return;
         const dx = e.clientX - p.x, dy = e.clientY - p.y;
         if (pointers.size === 1) {
            // touch: one finger pans sideways only, so the page can still scroll up and down
            const touch = e.pointerType === 'touch';
            moved += Math.abs(dx) + (touch ? 0 : Math.abs(dy));
            if (moved > 6 && !svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
            const s = scale();
            vb.x -= dx / s;
            if (!touch) vb.y -= dy / s;
            apply();
         } else if (pointers.size === 2 && pinch) {
            p.x = e.clientX; p.y = e.clientY;
            const [a, b] = [...pointers.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
            const s = scale();
            vb.x -= (cx - pinch.cx) / s;
            vb.y -= (cy - pinch.cy) / s;
            apply();
            zoomAt(cx, cy, d / pinch.d, false);
            pinch = { d, cx, cy };
            moved = 99;
            return;
         }
         p.x = e.clientX; p.y = e.clientY;
      });
      const up = (e) => {
         pointers.delete(e.pointerId);
         if (pointers.size < 2) pinch = null;
      };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);

      return {
         fitBox, fitCircle, zoomBy, zoomAt, scale,
         wasDrag: () => moved > 6,
         view: () => Object.assign({}, vb),
      };
   }

   window.GitTree = { build, zoomable, EVERYDAY_ORDER };
})();
