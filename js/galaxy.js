/*
 * Command Galaxy: the jungle map
 * ----------------------------------------------------------------------
 * Two canopy vines on one zoomable map: Terminal on top, Git below.
 *   - every family of commands hangs from its canopy as a vine (big families split into strands)
 *   - every command glows on its vine as a bloom, sized by how often you'll use it:
 *     everyday blooms hang near the canopy, deep ones down at the tips
 *   - blooms are coloured by their anatomy role: commands orange, Git subcommands yellow,
 *     shell operators pink (the same colours as the colour-coded anatomy)
 *   - zoom in and every bloom grows tiny green buds: its options
 *   - select a bloom and its options sprout around it, labelled
 *
 *   Galaxy.build(svg, stops, galaxies)  draw everything, returns lookups
 *   Galaxy.zoomable(svg, options)       pan, pinch and zoom by moving the viewBox
 */
window.Galaxy = (() => {
   'use strict';

   const NS = 'http://www.w3.org/2000/svg';
   const R_STAR = { everyday: 11, handy: 7.5, deep: 5 };
   // jungle geometry, in map units
   const J = { strandMax: 16, step: 38, strandGap: 150, familyGap: 64, rowGap: 280, firstPod: 58, sway: 9 };
   const ROLE_COLOR = { prog: '#FF7A1A', sub: '#FACC15', op: '#FF4D8D', flag: '#2FD27A', val: '#19E3D0', arg: '#A78BFA' };

   const el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
   };
   const f = (n) => Math.round(n * 10) / 10;

   function gradient(defs, id, stops) {
      const g = el('radialGradient', { id }, defs);
      stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a === undefined ? 1 : a }, g));
   }

   // a seeded random, so the jungle grows the same way every time
   const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
   const LEAF = 'M0 0C6-9 20-12 30-6C36-2 36 4 30 7C20 12 6 9 0 0Z';
   const BIGLEAF = 'M0 0C40-70 150-120 260-70C320-40 340 20 300 70C240 140 110 130 30 60C14 44 6 24 0 0Z';

   function build(svg, stops, galaxies) {
      svg.textContent = '';
      const defs = el('defs', null, svg);
      const LIGHT = { prog: '#FFD3AE', sub: '#FFF3B8', op: '#FFC7DA', arg: '#DCD0FF' };
      Object.keys(LIGHT).forEach((r) => {
         gradient(defs, 'gl-' + r, [['0%', LIGHT[r], 0.9], ['30%', ROLE_COLOR[r], 0.35], ['100%', ROLE_COLOR[r], 0]]);
         gradient(defs, 'co-' + r, [['0%', '#FFFFFF'], ['45%', LIGHT[r]], ['100%', ROLE_COLOR[r]]]);
      });
      const hazeIds = new Map();
      const haze = (color) => {
         if (!hazeIds.has(color)) {
            const id = 'neb' + hazeIds.size;
            gradient(defs, id, [['0%', color, 0.16], ['60%', color, 0.05], ['100%', color, 0]]);
            hazeIds.set(color, id);
         }
         return hazeIds.get(color);
      };

      const L = {};
      ['dust', 'bridge', 'nebula', 'lines', 'cores', 'stars', 'labels', 'system'].forEach((k) => { L[k] = el('g', { class: 'g-' + k }, svg); });

      const nodes = new Map();
      const clusters = new Map();
      const galaxyInfo = {};
      const rnd = seeded(7);
      let rowY = 0;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const grow = (x0, y0, x1, y1) => { minX = Math.min(minX, x0); minY = Math.min(minY, y0); maxX = Math.max(maxX, x1); maxY = Math.max(maxY, y1); };
      const cores = [];

      galaxies.forEach((gal, gi) => {
         // families, everyday commands first; big families split into strands, dealt like cards
         // so every strand starts with its everyday blooms near the canopy
         const fams = gal.lines.map((line) => {
            const own = stops.filter((s) => s.galaxy === gal.key && s.lineId === line.id)
               .sort((a, b) => ['everyday', 'handy', 'deep'].indexOf(a.level) - ['everyday', 'handy', 'deep'].indexOf(b.level));
            const n = Math.max(1, Math.ceil(own.length / J.strandMax));
            const strands = Array.from({ length: n }, () => []);
            own.forEach((s, i) => strands[i % n].push(s));
            return { line, own, strands };
         }).filter((f) => f.own.length);

         const phase = gi * 1.7;
         const canopyY = (x) => rowY + Math.sin(x / 170 + phase) * 16;        // the canopy vine's gentle wave
         let x = 0, rowBottom = rowY;
         const famLay = fams.map((fam) => {
            const xs = fam.strands.map((_, i) => x + i * J.strandGap);
            x += fam.strands.length * J.strandGap + J.familyGap;
            return { fam, xs };
         });
         const rowX1 = x - J.familyGap - J.strandGap + 40;
         const coreX = -170;

         // the canopy vine itself, growing out of a glowing heart on the left
         const pts = [];
         for (let px = coreX; px <= rowX1 + 60; px += 24) pts.push(`${f(px)} ${f(canopyY(px))}`);
         const dCanopy = 'M' + pts.join('L');
         el('path', { class: 'canopy-glow', d: dCanopy, style: `--c:${gal.coreColor}` }, L.lines);
         el('path', { class: 'canopy-vine', d: dCanopy, style: `--c:${gal.coreColor}` }, L.lines);
         for (let px = coreX + 60; px <= rowX1; px += 90 + rnd() * 60) {
            const up = rnd() < 0.5;
            el('path', { class: 'vleaf big', d: LEAF, transform: `translate(${f(px)} ${f(canopyY(px))}) rotate(${f(up ? -40 - rnd() * 50 : 20 + rnd() * 60)}) scale(${f(1.3 + rnd() * 0.9)})`, style: `--c:${gal.coreColor}` }, L.nebula);
         }

         famLay.forEach(({ fam, xs }, k) => {
            const key = `${gal.key}:${fam.line.code}`;
            const color = fam.line.nebula || gal.coreColor;
            let famBottom = rowY;
            fam.strands.forEach((list, si) => {
               const ax = xs[si], ay = canopyY(ax);
               const swayPh = rnd() * 6;
               const vx = (y) => ax + Math.sin((y - ay) / 95 + swayPh) * J.sway;
               const end = ay + J.firstPod + (list.length - 1) * J.step + 34;
               famBottom = Math.max(famBottom, end + 30);
               // the hanging vine, with a little curl at its tip
               const vp = [];
               for (let y = ay; y <= end; y += 16) vp.push(`${f(vx(y))} ${f(y)}`);
               const tx = vx(end);
               const d = 'M' + vp.join('L') + `Q${f(tx + 14)} ${f(end + 18)} ${f(tx + 4)} ${f(end + 26)}Q${f(tx - 8)} ${f(end + 30)} ${f(tx - 4)} ${f(end + 20)}`;
               const glow = el('path', { class: 'c-line strand-glow', d, 'data-key': key }, L.lines);
               glow.style.setProperty('--c', color);
               const ln = el('path', { class: 'c-line strand', d, 'data-key': key }, L.lines);
               ln.style.setProperty('--c', color);

               list.forEach((s, i) => {
                  const y = ay + J.firstPod + i * J.step;
                  const side = i % 2 ? 1 : -1;
                  const px = vx(y) + side * 9, py = y;
                  const R0 = R_STAR[s.level];
                  const role = s.role;
                  // a short stem from the vine, and a leaf on the other side every so often
                  const stem = el('path', { class: 'c-line stem', d: `M${f(vx(y - 8))} ${f(y - 8)}Q${f(vx(y) + side * 2)} ${f(y - 4)} ${f(px)} ${f(py)}`, 'data-key': key }, L.lines);
                  stem.style.setProperty('--c', color);
                  if (i % 2 === 0) el('path', { class: 'vleaf', d: LEAF, transform: `translate(${f(vx(y + 16))} ${f(y + 16)}) rotate(${f(side > 0 ? 160 + rnd() * 30 : -10 - rnd() * 30)}) scale(${f(0.7 + rnd() * 0.4)})`, style: `--c:${color}` }, L.nebula);

                  const g = el('g', { class: `star lv-${s.level} r-${role}`, 'data-id': s.id, 'data-key': key, style: `--fd:${(rnd() * 4.5).toFixed(2)}` }, L.stars);
                  g.style.setProperty('--c', ROLE_COLOR[role]);
                  el('circle', { class: 'glow', cx: f(px), cy: f(py), r: f(R0 * 3.4), fill: `url(#gl-${role})` }, g);
                  if (s.level === 'everyday') {
                     // everyday commands bloom: five glowing petals
                     const pet = el('g', { class: 'petals', transform: `translate(${f(px)} ${f(py)}) rotate(${f(rnd() * 72)})` }, g);
                     for (let q = 0; q < 5; q++) el('ellipse', { cx: 0, cy: f(-R0 * 1.25), rx: f(R0 * 0.62), ry: f(R0 * 1.05), transform: `rotate(${q * 72})` }, pet);
                  }
                  el('circle', { class: 'body', cx: f(px), cy: f(py), r: R0, fill: `url(#co-${role})` }, g);
                  if (s.options.length) {
                     const mg = el('g', { class: 'moons' }, g);
                     const mr = R0 + 11;
                     el('circle', { class: 'moon-orbit', cx: f(px), cy: f(py), r: mr }, mg);
                     s.options.slice(0, 12).forEach((o, oi, arr) => {
                        const t = -Math.PI / 2 + (oi / arr.length) * Math.PI * 2;
                        const m = el('circle', { class: 'moon', cx: f(px + Math.cos(t) * mr), cy: f(py + Math.sin(t) * mr), r: 2.1 }, mg);
                        m.style.setProperty('--m', ROLE_COLOR[o.role] || ROLE_COLOR.flag);
                     });
                  }
                  el('circle', { class: 'learned-ring', cx: f(px), cy: f(py), r: f(R0 + 5) }, g);
                  el('circle', { class: 'hit', cx: f(px), cy: f(py), r: f(Math.max(16, R0 * 2)) }, g);
                  const lab = el('text', { class: 'star-label', x: f(px + R0 + 7), y: f(py) }, g);
                  lab.textContent = s.label || s.name;
                  nodes.set(s.id, { g, x: px, y: py, R: R0, stop: s, key });
               });
            });

            // the family's name hangs just under the canopy, its haze glows behind the vines
            const fx0 = xs[0] - 50, fx1 = xs[xs.length - 1] + 110;
            const fcx = (fx0 + fx1) / 2, fcy = (rowY + famBottom) / 2;
            el('ellipse', { class: 'nebula', cx: f(fcx), cy: f(fcy + 20), rx: f((fx1 - fx0) / 2 + 30), ry: f((famBottom - rowY) / 2 + 40), fill: `url(#${haze(color)})` }, L.nebula);
            // a signpost above the canopy, tilted so neighbours never collide
            const lx = xs[0] - 6, ly = canopyY(xs[0]) - 18;
            const cl = el('text', { class: 'const-label', x: f(lx), y: f(ly), transform: `rotate(-32 ${f(lx)} ${f(ly)})`, 'data-key': key }, L.labels);
            cl.style.setProperty('--c', color);
            cl.textContent = fam.line.short || fam.line.name;
            clusters.set(key, { key, galaxy: gal.key, line: fam.line, cx: fcx, cy: fcy, cr: Math.max((fx1 - fx0) / 2, (famBottom - rowY) / 2) + 20, ids: fam.own.map((s) => s.id) });
            rowBottom = Math.max(rowBottom, famBottom);
         });

         // the glowing heart the canopy grows from, and the row's name above it
         const core = el('g', { class: 'core', 'data-galaxy': gal.key, tabindex: -1 }, L.cores);
         core.style.setProperty('--c', gal.coreColor);
         const cy0 = canopyY(coreX);
         el('circle', { class: 'core-glow', cx: f(coreX), cy: f(cy0), r: 150, fill: `url(#${gal.coreGlow})` }, core);
         el('circle', { class: 'core-ring', cx: f(coreX), cy: f(cy0), r: 62 }, core);
         el('circle', { class: 'core-star', cx: f(coreX), cy: f(cy0), r: 28, fill: `url(#${gal.coreFill})` }, core);
         const ct = el('text', { class: 'core-label', x: f(coreX - 40), y: f(cy0 + 8) }, core);
         ct.textContent = gal.coreLabel;
         const title = el('text', { class: 'galaxy-title', x: f(coreX - 100), y: f(cy0 - 46), 'data-galaxy': gal.key }, L.labels);
         title.textContent = gal.title;
         cores.push({ x: coreX, y: cy0 });

         const box = [coreX - 860, rowY - 260, rowX1 + 140, rowBottom + 40];
         galaxyInfo[gal.key] = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, r: Math.max(box[2] - box[0], box[3] - box[1]) / 2, title: gal.title, box };
         grow(...box);
         rowY = rowBottom + J.rowGap;
      });

      // a vine from one heart to the other: Git lives inside the terminal
      if (cores.length === 2) {
         const [a, b] = cores;
         const d = `M${f(a.x - 24)} ${f(a.y + 34)}C${f(a.x - 120)} ${f(a.y + 220)} ${f(b.x - 120)} ${f(b.y - 240)} ${f(b.x - 24)} ${f(b.y - 34)}`;
         el('path', { class: 'bridge-glow', d }, L.bridge);
         el('path', { id: 'bridgePath', class: 'bridge', d }, L.bridge);
         const t = el('text', { class: 'bridge-label', dy: -12 }, L.bridge);
         const tp = el('textPath', { href: '#bridgePath', startOffset: '50%' }, t);
         tp.textContent = 'git runs inside your terminal';
         grow(Math.min(a.x, b.x) - 260, a.y, a.x, b.y);
      }

      // big dark leaves in the background, catching a little neon on their edges
      const bg = seeded(19);
      const tint = ['#2FD27A', '#19E3D0', '#B6FF3B', '#2FD27A'];
      for (let i = 0; i < 26; i++) {
         const lx = minX + bg() * (maxX - minX), ly = minY + bg() * (maxY - minY);
         el('path', { class: 'bgleaf', d: BIGLEAF, transform: `translate(${f(lx)} ${f(ly)}) rotate(${f(bg() * 360)}) scale(${f(0.8 + bg() * 1.6)})`, style: `--c:${tint[i % tint.length]}` }, L.dust);
      }

      const pad = 40;
      return { nodes, clusters, galaxies: galaxyInfo, layers: L, bounds: [minX - pad, minY - pad, maxX + pad, maxY + pad], totalW: maxX - minX, totalH: maxY - minY };
   }

   /* ---------- the selected star's options, as orbiting planets ---------- */
   function showSystem(map, id, { onPlanet, onHover } = {}) {
      const sys = map.layers.system;
      sys.textContent = '';
      const n = map.nodes.get(id);
      if (!n) return;
      const opts = n.stop.options;
      const RO = n.R + 70 + Math.max(0, opts.length - 6) * 5;
      el('circle', { class: 'sys-orbit', cx: f(n.x), cy: f(n.y), r: f(RO) }, sys);
      el('circle', { class: 'sys-pulse', cx: f(n.x), cy: f(n.y), r: f(n.R + 6) }, sys);
      opts.forEach((o, i) => {
         const t = -Math.PI / 2 + (i / opts.length) * Math.PI * 2;
         const px = n.x + Math.cos(t) * RO, py = n.y + Math.sin(t) * RO;
         const g = el('g', { class: 'planet', 'data-id': id, 'data-opt': i, tabindex: 0, role: 'button', 'aria-label': `${o.flag}: ${o.name}` }, sys);
         g.style.setProperty('--c', ROLE_COLOR[o.role] || ROLE_COLOR.flag);
         g.style.setProperty('--d', `${i * 45}ms`);
         el('line', { class: 'planet-tether', x1: f(n.x), y1: f(n.y), x2: f(px), y2: f(py) }, g);
         el('circle', { class: 'planet-glow', cx: f(px), cy: f(py), r: 15 }, g);
         el('circle', { class: 'planet-body', cx: f(px), cy: f(py), r: 6.5 }, g);
         const right = Math.cos(t) >= -0.2;
         const lab = el('text', { class: 'planet-label', x: f(px), y: f(py), 'data-side': Math.abs(Math.cos(t)) < 0.35 ? (Math.sin(t) < 0 ? 'top' : 'bottom') : (right ? 'right' : 'left') }, g);
         lab.textContent = o.flag.length > 18 ? o.flag.slice(0, 17) + '…' : o.flag;
         g.addEventListener('click', (e) => { e.stopPropagation(); if (onPlanet) onPlanet(id, i, e); });
         g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (onPlanet) onPlanet(id, i, e); } });
         g.addEventListener('pointerenter', () => onHover && onHover(g, o));
         g.addEventListener('pointerleave', () => onHover && onHover(null));
      });
      return RO;
   }
   const clearSystem = (map) => { map.layers.system.textContent = ''; };

   /* ---------- pan, pinch and zoom by moving the viewBox ---------- */
   function zoomable(svg, { minScale = 0.1, maxScale = 4, onChange, onWheelHint } = {}) {
      let vb = { x: -500, y: -500, w: 1000, h: 1000 };
      let anim = 0, moved = 0, pinch = null, lastScale = 0;
      const pointers = new Map();
      const box = () => svg.getBoundingClientRect();
      const scale = () => box().width / vb.w;
      const apply = () => {
         svg.setAttribute('viewBox', `${f(vb.x)} ${f(vb.y)} ${f(vb.w)} ${f(vb.h)}`);
         const s = scale();
         if (Math.abs(s - lastScale) > 1e-4) { lastScale = s; if (onChange) onChange(s); }
      };
      const clampScale = (s) => Math.min(maxScale, Math.max(minScale, s));
      function to(target, animate) {
         cancelAnimationFrame(anim);
         if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vb = target; apply(); return; }
         const from = Object.assign({}, vb);
         const t0 = performance.now();
         const dur = 700;
         const step = (t) => {
            const p = Math.min(1, (t - t0) / dur);
            const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
            vb = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
            apply();
            if (p < 1) anim = requestAnimationFrame(step);
         };
         anim = requestAnimationFrame(step);
      }
      // fit a box, leaving room for panels that cover the map: pad = { left, right, bottom } in screen pixels
      // (a plain number means right)
      function fitBox(x0, y0, x1, y1, animate, pad = 0) {
         const { width: W, height: H } = box();
         if (!W || !H) return;
         const p = typeof pad === 'number' ? { right: pad } : (pad || {});
         const L = p.left || 0, R = p.right || 0, B = p.bottom || 0;
         const s = clampScale(Math.min(Math.max(200, W - L - R) / (x1 - x0), Math.max(160, H - B) / (y1 - y0)));
         const w = W / s, h = H / s;
         const cx = (x0 + x1) / 2 + ((R - L) / 2) / s;
         const cy = (y0 + y1) / 2 + (B / 2) / s;
         to({ x: cx - w / 2, y: cy - h / 2, w, h }, animate);
      }
      const fitCircle = (cx, cy, r, animate, pad) => fitBox(cx - r, cy - r, cx + r, cy + r, animate, pad);
      function zoomAt(clientX, clientY, factor, animate) {
         const b = box();
         const s = scale();
         const ns = clampScale(s * factor);
         const k = s / ns;
         const ux = vb.x + ((clientX - b.left) / b.width) * vb.w;
         const uy = vb.y + ((clientY - b.top) / b.height) * vb.h;
         to({ w: vb.w * k, h: vb.h * k, x: ux - (ux - vb.x) * k, y: uy - (uy - vb.y) * k }, animate);
      }
      const zoomBy = (factor) => { const b = box(); zoomAt(b.left + b.width / 2, b.top + b.height / 2, factor, true); };

      let lastW = 0, lastH = 0;
      new ResizeObserver(() => {
         const { width: W, height: H } = box();
         if (!W || !H) return;
         if (lastW && lastH) {
            const s = lastW / vb.w;
            const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
            vb = { w: W / s, h: H / s, x: cx - W / s / 2, y: cy - H / s / 2 };
            apply();
         }
         lastW = W; lastH = H;
      }).observe(svg);

      svg.addEventListener('wheel', (e) => {
         if (!(e.ctrlKey || e.metaKey)) { if (onWheelHint) onWheelHint(); return; }
         e.preventDefault();
         zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0022), false);
      }, { passive: false });
      svg.addEventListener('dblclick', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, 2, true); });
      svg.addEventListener('pointerdown', (e) => {
         pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
         moved = 0;
         cancelAnimationFrame(anim);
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
      const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);

      return { fitBox, fitCircle, zoomBy, zoomAt, scale, wasDrag: () => moved > 6, view: () => Object.assign({}, vb) };
   }

   return { build, showSystem, clearSystem, zoomable, ROLE_COLOR };
})();
