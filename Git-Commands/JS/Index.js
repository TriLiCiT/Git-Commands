/*
 * Git Commands: the launch pad
 * Starfield sky, constellation hero, planets, random command and the warp jump.
 * Reads the same data as the map (Git-Commands-Data.js).
 */
(() => {
   'use strict';

   const LINES = window.GIT_LINES || [];
   const MAP = 'Git-Commands/HTML/Git-Commands.html';
   const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const NEBULA = ['#F05033', '#E255D0', '#3CC8F0', '#9B6BFF', '#F2E14C'];

   const $ = (sel, root = document) => root.querySelector(sel);
   const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

   /* ---------- Data ---------- */
   const STOPS = [];
   LINES.forEach((line) => line.stops.forEach((s) => {
      const prefix = s.prefix !== undefined ? s.prefix : line.prefix;
      STOPS.push(Object.assign({}, s, {
         line, prefix,
         id: line.code.toLowerCase() + '-' + s.name,
         full: (prefix ? prefix + ' ' : '') + s.name,
      }));
   }));
   const byId = new Map(STOPS.map((s) => [s.id, s]));
   const prefixHTML = (s) => (s.prefix ? `<span class="pre">${esc(s.prefix)}</span>` : '');

   document.querySelectorAll('[data-stat="stops"]').forEach((el) => { el.textContent = STOPS.length; });
   document.querySelectorAll('[data-stat="lines"]').forEach((el) => { el.textContent = LINES.length; });

   // Everyday commands come up most, deep plumbing least
   const WEIGHT = { everyday: 3, handy: 2, deep: 1 };
   const weighted = STOPS.flatMap((s) => Array(WEIGHT[s.level] || 1).fill(s));
   const randomStop = (not) => {
      let s;
      do { s = weighted[Math.floor(Math.random() * weighted.length)]; } while (not && s.id === not && STOPS.length > 1);
      return s;
   };

   /* ======================================================================
      Starfield sky: depth parallax, twinkle, shooting stars, warp
      ====================================================================== */
   const canvas = $('#sky');
   const ctx = canvas.getContext('2d');
   const TINTS = ['#EEF1FA', '#EEF1FA', '#EEF1FA', '#EEF1FA', '#EEF1FA', '#CFE3FF', '#FFD8CC', '#EBCBFF', '#C6F1FF'];
   let W = 0, H = 0;
   let stars = [];
   let shooters = [];
   const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
   let warpStart = 0;
   let warping = false;
   let nextShoot = performance.now() + 3500;

   function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(900, Math.round((W * H) / 2300));
      stars = Array.from({ length: count }, () => ({
         x: Math.random() * W,
         y: Math.random() * H,
         z: 0.1 + Math.pow(Math.random(), 1.7) * 0.9,     // depth: most stars far away
         tw: Math.random() * Math.PI * 2,
         sp: 0.6 + Math.random() * 1.8,
         c: TINTS[(Math.random() * TINTS.length) | 0],
      }));
      if (reduceMotion) drawSky(0);
   }

   function drawSky(t) {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      const scroll = window.scrollY || 0;
      const w = warping ? Math.min(1, (t - warpStart) / 760) : 0;
      const e = w * w * w;

      for (const s of stars) {
         const ox = pointer.x * s.z * 30;
         const oy = pointer.y * s.z * 30 - scroll * s.z * 0.18;
         const px = (((s.x + ox) % W) + W) % W;
         const py = (((s.y + oy) % H) + H) % H;
         const r = 0.35 + s.z * 1.4;
         const twinkle = reduceMotion ? 0.8 : 0.5 + 0.5 * Math.sin((t / 1000) * s.sp + s.tw);
         const a = (0.3 + 0.7 * twinkle) * (0.35 + 0.65 * s.z);

         if (e > 0.001) {
            // warp: every star streaks away from the centre
            const dx = px - cx, dy = py - cy;
            const head = 1 + e * 3.2 * s.z;
            const tail = 1 + e * 3.2 * s.z * 0.45;
            ctx.strokeStyle = s.c;
            ctx.globalAlpha = Math.min(1, a + e);
            ctx.lineWidth = r * (1 + e * 1.6);
            ctx.beginPath();
            ctx.moveTo(cx + dx * tail, cy + dy * tail);
            ctx.lineTo(cx + dx * head, cy + dy * head);
            ctx.stroke();
            continue;
         }

         ctx.globalAlpha = a;
         ctx.fillStyle = s.c;
         ctx.beginPath();
         ctx.arc(px, py, r, 0, Math.PI * 2);
         ctx.fill();
         if (s.z > 0.86) {               // the brightest few get a soft glow
            ctx.globalAlpha = a * 0.16;
            ctx.beginPath();
            ctx.arc(px, py, r * 4, 0, Math.PI * 2);
            ctx.fill();
         }
      }

      // shooting stars
      for (const m of shooters) {
         m.life++;
         m.x += m.vx;
         m.y += m.vy;
         const fade = 1 - m.life / m.max;
         const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 16, m.y - m.vy * 16);
         g.addColorStop(0, `rgba(255,255,255,${fade})`);
         g.addColorStop(1, 'rgba(255,255,255,0)');
         ctx.globalAlpha = 1;
         ctx.strokeStyle = g;
         ctx.lineWidth = 1.8;
         ctx.beginPath();
         ctx.moveTo(m.x, m.y);
         ctx.lineTo(m.x - m.vx * 16, m.y - m.vy * 16);
         ctx.stroke();
      }
      shooters = shooters.filter((m) => m.life < m.max);
      ctx.globalAlpha = 1;
   }

   function loop(t) {
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      if (!warping && t > nextShoot) {
         const dir = Math.random() < 0.5 ? -1 : 1;
         shooters.push({
            x: W * (0.15 + Math.random() * 0.7),
            y: H * Math.random() * 0.35,
            vx: dir * (7 + Math.random() * 5),
            vy: 2.6 + Math.random() * 2.4,
            life: 0,
            max: 46 + Math.random() * 24,
         });
         nextShoot = t + 6500 + Math.random() * 9000;
      }
      drawSky(t);
      requestAnimationFrame(loop);
   }

   resize();
   window.addEventListener('resize', resize);
   if (!reduceMotion) {
      window.addEventListener('pointermove', (e) => {
         pointer.tx = e.clientX / W - 0.5;
         pointer.ty = e.clientY / H - 0.5;
      }, { passive: true });
      requestAnimationFrame(loop);
   } else {
      window.addEventListener('scroll', () => drawSky(0), { passive: true });
   }

   /* ======================================================================
      Constellation: a day in Git as a branch-and-merge graph
      ====================================================================== */
   //   [stop id, x, y, label position]
   const STAR_CHART = [
      ['po-init', 52, 252, 'below'],
      ['po-add', 136, 244, 'below'],
      ['po-commit', 216, 256, 'below'],
      ['po-branch', 286, 150, 'above'],
      ['po-pull', 346, 248, 'above'],
      ['po-rebase', 420, 126, 'above'],
      ['po-switch', 410, 344, 'below'],
      ['po-merge', 490, 252, 'below'],
      ['po-cherry-pick', 522, 352, 'below'],
      ['po-tag', 580, 240, 'above'],
      ['po-push', 660, 250, 'below'],
   ];
   //   [from, to, is a side branch]
   const EDGES = [
      ['po-init', 'po-add'], ['po-add', 'po-commit'],
      ['po-commit', 'po-branch', true], ['po-commit', 'po-pull'],
      ['po-branch', 'po-rebase', true], ['po-pull', 'po-switch', true],
      ['po-rebase', 'po-merge', true], ['po-pull', 'po-merge'],
      ['po-switch', 'po-cherry-pick', true], ['po-merge', 'po-tag'],
      ['po-cherry-pick', 'po-tag', true], ['po-tag', 'po-push'],
   ];

   const NS = 'http://www.w3.org/2000/svg';
   const svgEl = (tag, attrs = {}) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
   };
   const svg = $('#constellation');
   const fig = $('.constellation');
   const tip = $('#starTip');
   const pos = new Map(STAR_CHART.map(([id, x, y]) => [id, { x, y }]));

   const defs = svgEl('defs');
   NEBULA.forEach((c, i) => {
      const g = svgEl('radialGradient', { id: 'halo' + i });
      g.appendChild(svgEl('stop', { offset: '0%', 'stop-color': c, 'stop-opacity': '0.95' }));
      g.appendChild(svgEl('stop', { offset: '32%', 'stop-color': c, 'stop-opacity': '0.42' }));
      g.appendChild(svgEl('stop', { offset: '100%', 'stop-color': c, 'stop-opacity': '0' }));
      defs.appendChild(g);
   });
   svg.appendChild(defs);

   const edgeEls = EDGES.map(([a, b, side], i) => {
      const p = pos.get(a), q = pos.get(b);
      const line = svgEl('line', { class: 'c-edge' + (side ? ' is-branch' : ''), x1: p.x, y1: p.y, x2: q.x, y2: q.y });
      svg.appendChild(line);
      return { line, len: Math.hypot(q.x - p.x, q.y - p.y), to: b, i };
   });

   const starEls = new Map();
   STAR_CHART.forEach(([id, x, y, place], i) => {
      const s = byId.get(id);
      if (!s) return;
      const color = NEBULA[i % NEBULA.length];
      const a = svgEl('a', {
         class: 'c-star',
         href: `${MAP}#${id}`,
         'data-id': id,
         'data-warp': '',
         'aria-label': `${s.full}: ${s.desc}`,
      });
      a.style.setProperty('--c', color);
      a.style.setProperty('--tw', `${(i * 0.37) % 3.8}s`);
      a.appendChild(svgEl('circle', { class: 'c-halo', cx: x, cy: y, r: 24, fill: `url(#halo${i % NEBULA.length})` }));
      a.appendChild(svgEl('path', { class: 'c-flare', d: `M${x - 13} ${y}H${x + 13}M${x} ${y - 13}V${y + 13}` }));
      a.appendChild(svgEl('circle', { class: 'c-core', cx: x, cy: y, r: 3.8 }));
      a.appendChild(svgEl('circle', { class: 'c-ring', cx: x, cy: y, r: 13 }));
      const label = svgEl('text', { class: 'c-label', x, y: place === 'above' ? y - 22 : y + 32 });
      label.textContent = s.name;
      a.appendChild(label);
      svg.appendChild(a);
      starEls.set(id, a);
   });

   // load sequence: lines draw in story order and stars light up as they're reached
   if (!reduceMotion) {
      fig.classList.add('is-pre');
      const order = STAR_CHART.map(([id]) => id);
      order.forEach((id, k) => starEls.get(id)?.style.setProperty('--d', `${250 + k * 130}ms`));
      edgeEls.forEach(({ line, len, to }) => {
         const k = order.indexOf(to);
         line.style.strokeDasharray = len;
         line.style.strokeDashoffset = len;
         line.style.transition = `stroke-dashoffset .42s ease-out ${120 + k * 130}ms`;
      });
      const play = () => requestAnimationFrame(() => requestAnimationFrame(() => {
         fig.classList.remove('is-pre');
         edgeEls.forEach(({ line }) => { line.style.strokeDashoffset = '0'; });
      }));
      // draw it when it comes into view, so the moment isn't wasted below the fold
      if ('IntersectionObserver' in window) {
         const seen = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) { play(); seen.disconnect(); }
         }, { threshold: 0.2 });
         seen.observe(svg);
      } else {
         play();
      }
   }

   function showTip(a) {
      const s = byId.get(a.dataset.id);
      const core = a.querySelector('.c-core').getBoundingClientRect();
      const box = fig.getBoundingClientRect();
      tip.style.setProperty('--c', a.style.getPropertyValue('--c'));
      tip.innerHTML = `<b>${esc(s.full)}</b><span>${esc(s.desc)}</span><em>Click to open it in the map</em>`;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      const x = Math.min(Math.max(core.left + core.width / 2 - box.left, half), box.width - half);
      tip.style.left = `${x}px`;
      tip.style.top = `${core.top - box.top}px`;
   }
   const hideTip = () => { tip.hidden = true; };
   svg.addEventListener('pointerover', (e) => {
      const a = e.target.closest('.c-star');
      if (a && e.pointerType !== 'touch') showTip(a);
   });
   svg.addEventListener('pointerout', (e) => {
      const a = e.target.closest('.c-star');
      if (a && !a.contains(e.relatedTarget)) hideTip();
   });
   svg.addEventListener('focusin', (e) => {
      const a = e.target.closest('.c-star');
      if (a) showTip(a);
   });
   svg.addEventListener('focusout', hideTip);

   /* ======================================================================
      Planets: one per line, sized by how many commands it holds
      ====================================================================== */
   const planets = $('#planets');
   const maxCount = Math.max(...LINES.map((l) => l.stops.length));
   planets.innerHTML = LINES.map((line) => {
      const n = line.stops.length;
      const size = Math.round(46 + Math.sqrt(n / maxCount) * 58);
      const ring = n >= 17 ? '<span class="ring" aria-hidden="true"></span>' : '';
      return `
         <li>
            <a class="planet" href="${MAP}#line-${line.code.toLowerCase()}" data-warp style="--c:${line.color};--s:${size}px">
               <span class="orbit-box" aria-hidden="true">
                  <span class="moon" style="width:${size + 36}px;height:${size + 36}px;inset:auto"></span>
                  <span class="orb">${ring}<b>${line.code}</b></span>
               </span>
               <span class="p-name">${esc(line.short || line.name)}</span>
               <span class="p-count">${n} commands</span>
            </a>
         </li>`;
   }).join('');

   /* ======================================================================
      Random command
      ====================================================================== */
   const signal = $('#signal');
   const term = $('#sigTerm');
   let shown = null;
   let typingToken = 0;

   function parseExample(lines) {
      const out = [];
      let cont = false;
      lines.forEach((raw) => {
         if (raw.startsWith('$ ')) {
            const body = raw.slice(2);
            const m = body.match(/^(.*?\S)(\s{2,}#\s.*)$/);
            out.push({ cmd: true, text: m ? m[1] : body, comment: m ? m[2] : '' });
            cont = /\\$/.test(m ? m[1] : body);
         } else if (cont) {
            out.push({ cmd: true, cont: true, text: raw, comment: '' });
            cont = /\\$/.test(raw.trimEnd());
         } else {
            out.push({ cmd: false, cls: raw.startsWith('# ') ? 't-cmt' : 't-out', text: raw });
         }
      });
      return out;
   }

   function typeExample(lines) {
      const token = ++typingToken;
      term.textContent = '';
      const parsed = parseExample(lines);
      const nodes = parsed.map((p) => {
         const row = document.createElement('span');
         row.className = 't-line';
         if (p.cmd) {
            row.innerHTML = (p.cont ? '' : '<span class="t-prompt">$ </span>') + '<span class="t-text"></span><span class="t-cmt"></span>';
         } else {
            row.innerHTML = `<span class="${p.cls}">${esc(p.text)}</span>`;
         }
         term.appendChild(row);
         return row;
      });
      const fill = (p, row) => {
         if (!p.cmd) return;
         $('.t-text', row).textContent = p.text;
         $('.t-cmt', row).textContent = p.comment;
      };
      if (reduceMotion) { parsed.forEach((p, i) => fill(p, nodes[i])); return; }

      nodes.forEach((row) => { row.style.visibility = 'hidden'; });
      const caret = document.createElement('span');
      caret.className = 't-caret';
      let i = 0;
      const next = () => {
         if (token !== typingToken) return;
         if (i >= parsed.length) { caret.remove(); return; }
         const p = parsed[i], row = nodes[i];
         row.style.visibility = '';
         if (!p.cmd) { i++; setTimeout(next, 90); return; }
         const textEl = $('.t-text', row);
         textEl.after(caret);
         let c = 0;
         const step = () => {
            if (token !== typingToken) return;
            textEl.textContent = p.text.slice(0, ++c);
            if (c < p.text.length) setTimeout(step, 14 + Math.random() * 20);
            else { $('.t-cmt', row).textContent = p.comment; i++; setTimeout(next, 220); }
         };
         setTimeout(step, 140);
      };
      next();
   }

   function showRandom(animate) {
      const s = randomStop(shown && shown.id);
      shown = s;
      signal.style.setProperty('--c', s.line.color);
      $('#sigLine').textContent = `${s.line.name} line`;
      $('#sigCmd').innerHTML = prefixHTML(s) + esc(s.name);
      $('#sigDesc').textContent = s.desc;
      $('#sigStory').textContent = s.story;
      $('#sigOpen').href = `${MAP}#${s.id}`;
      if (animate && !reduceMotion) {
         signal.classList.remove('is-rolling');
         void signal.offsetWidth;
         signal.classList.add('is-rolling');
      }
      typeExample(s.example);
   }
   $('#sigRoll').addEventListener('click', () => showRandom(true));
   showRandom(false);

   // start typing only when the card scrolls into view
   if ('IntersectionObserver' in window && !reduceMotion) {
      typingToken++;
      term.textContent = '';
      const io = new IntersectionObserver((entries) => {
         if (entries.some((e) => e.isIntersecting)) {
            typeExample(shown.example);
            io.disconnect();
         }
      }, { threshold: 0.4 });
      io.observe(signal);
   }

   /* ======================================================================
      Warp jump into the map
      ====================================================================== */
   const flash = $('#warpFlash');

   document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-warp]');
      if (!a) return;
      if (a.id === 'surprise') a.setAttribute('href', `${MAP}#${randomStop().id}`);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (reduceMotion || warping) return;
      e.preventDefault();
      // (SVG links keep href as an object, so resolve the attribute instead)
      const href = new URL(a.getAttribute('href'), window.location.href).href;
      warping = true;
      warpStart = performance.now();
      hideTip();
      document.body.classList.add('is-warping');
      setTimeout(() => flash.classList.add('is-on'), 520);
      setTimeout(() => { window.location.href = href; }, 820);
   });

   // coming back with the browser's back button: reset the jump
   window.addEventListener('pageshow', () => {
      warping = false;
      document.body.classList.remove('is-warping');
      flash.classList.remove('is-on');
   });
})();
