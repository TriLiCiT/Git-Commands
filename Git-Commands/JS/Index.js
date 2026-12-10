/*
 * Git Commands: the home page
 * Rain, the slowly turning canopy, the branch leaves and a random command.
 * Reads the same data as the tree (Git-Commands-Data.js) and draws with Tree.js.
 */
(() => {
   'use strict';

   const LINES = window.GIT_LINES || [];
   const TREE = 'Git-Commands/HTML/Git-Commands.html';
   const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

   const counts = { stops: STOPS.length, lines: LINES.length };
   ['everyday', 'handy', 'deep'].forEach((lv) => { counts[lv] = STOPS.filter((s) => s.level === lv).length; });
   document.querySelectorAll('[data-stat]').forEach((el) => {
      if (counts[el.dataset.stat] !== undefined) el.textContent = counts[el.dataset.stat];
   });

   // everyday commands come up most in "random", plumbing least
   const WEIGHT = { everyday: 3, handy: 2, deep: 1 };
   const weighted = STOPS.flatMap((s) => Array(WEIGHT[s.level] || 1).fill(s));
   const randomStop = (not) => {
      let s;
      do { s = weighted[Math.floor(Math.random() * weighted.length)]; } while (not && s.id === not && STOPS.length > 1);
      return s;
   };

   if (window.GitRain) window.GitRain.start();

   /* ======================================================================
      The canopy: the real tree, without labels, turning slowly
      ====================================================================== */
   const svg = $('#canopy');
   const fig = $('.canopy');
   const tip = $('#canopyTip');
   const tree = window.GitTree.build(svg, { stops: STOPS, lines: LINES, labels: false });

   function focusBranch(code) {
      svg.classList.toggle('has-focus', Boolean(code));
      tree.nodes.forEach((n) => n.g.classList.toggle('is-in-focus', n.code === code));
      tree.branches.forEach((b) => {
         b.limb.classList.toggle('is-lit', b.code === code);
         b.twigs.forEach((t) => t.classList.toggle('is-in-focus', b.code === code));
      });
   }
   function showTip(id) {
      const s = byId.get(id);
      const shape = tree.nodes.get(id).g.querySelector('.t-shape').getBoundingClientRect();
      const box = fig.getBoundingClientRect();
      tip.style.setProperty('--c', s.line.color);
      tip.innerHTML = `<b>${esc(s.full)}</b><span>${esc(s.desc)}</span>`;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(Math.max(shape.left + shape.width / 2 - box.left, half), box.width - half)}px`;
      tip.style.top = `${shape.top - box.top}px`;
   }
   svg.addEventListener('pointerover', (e) => {
      const node = e.target.closest('.t-node');
      const limb = e.target.closest('.t-limb');
      const code = node ? node.dataset.code : limb ? limb.dataset.code : null;
      if (e.pointerType !== 'touch') focusBranch(code);
      if (node && e.pointerType !== 'touch') showTip(node.dataset.id); else tip.hidden = true;
   });
   svg.addEventListener('pointerleave', () => { focusBranch(null); tip.hidden = true; });
   svg.addEventListener('click', (e) => {
      const node = e.target.closest('.t-node');
      const limb = e.target.closest('.t-limb');
      if (node) ripple(`${TREE}#${node.dataset.id}`, e, byId.get(node.dataset.id).line.color);
      else if (limb) ripple(`${TREE}#line-${limb.dataset.code.toLowerCase()}`, e, tree.branches.get(limb.dataset.code).line.color);
   });

   /* ======================================================================
      Pick a branch
      ====================================================================== */
   $('#leaves').innerHTML = LINES.map((line) => `
      <li>
         <a class="leaf-link" href="${TREE}#line-${line.code.toLowerCase()}" data-ripple style="--c:${line.color}">
            <span class="big-leaf" aria-hidden="true">${line.code}</span>
            <span><b>${esc(line.short || line.name)}</b><small>${line.stops.length} commands</small></span>
         </a>
      </li>`).join('');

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
         row.innerHTML = p.cmd
            ? (p.cont ? '' : '<span class="t-prompt">$ </span>') + '<span class="t-text"></span><span class="t-cmt"></span>'
            : `<span class="${p.cls}">${esc(p.text)}</span>`;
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
      $('#sigBadge').textContent = s.line.code;
      $('#sigBadge').style.setProperty('--c', s.line.color);
      $('#sigLine').textContent = `${s.line.short || s.line.name} branch`;
      $('#sigCmd').innerHTML = prefixHTML(s) + esc(s.name);
      $('#sigDesc').textContent = s.desc;
      $('#sigStory').textContent = s.story;
      $('#sigOpen').href = `${TREE}#${s.id}`;
      if (animate && !reduceMotion) {
         signal.classList.remove('is-rolling');
         void signal.offsetWidth;
         signal.classList.add('is-rolling');
      }
      typeExample(s.example);
   }
   $('#sigRoll').addEventListener('click', () => showRandom(true));
   showRandom(false);

   // start typing when the card scrolls into view
   if ('IntersectionObserver' in window && !reduceMotion) {
      typingToken++;
      term.textContent = '';
      const io = new IntersectionObserver((entries) => {
         if (entries.some((e) => e.isIntersecting)) { typeExample(shown.example); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(signal);
   }

   /* ======================================================================
      Ripple into the tree
      ====================================================================== */
   function ripple(href, e, color) {
      let x = e.clientX, y = e.clientY;
      if (!e.detail && e.target.getBoundingClientRect) {     // keyboard: start from the element itself
         const r = e.target.getBoundingClientRect();
         x = r.left + r.width / 2; y = r.top + r.height / 2;
      }
      if (window.GitRain) window.GitRain.rippleTo(new URL(href, window.location.href).href, x, y, color);
      else window.location.href = href;
   }
   document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-ripple]');
      if (!a) return;
      if (a.id === 'surprise') a.setAttribute('href', `${TREE}#${randomStop().id}`);
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const color = getComputedStyle(a).getPropertyValue('--c').trim() || '#3DDC97';
      ripple(a.getAttribute('href'), e, color);
   });
})();
