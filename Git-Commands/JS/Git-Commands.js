/*
 * Git Commands: the transit map
 * Renders the map, the lines of stops, the stop drawer and the quiz
 * from the data in Git-Commands-Data.js.
 */
(() => {
   'use strict';

   const LINES = window.GIT_LINES || [];
   const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const LEVEL_LABEL = { everyday: 'Everyday', handy: 'Handy', deep: 'Under the hood' };

   const $ = (sel, root = document) => root.querySelector(sel);
   const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
   const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
   const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
         const j = Math.floor(Math.random() * (i + 1));
         [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
   };
   const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

   /* ---------- Storage (wrapped: it can be unavailable) ---------- */
   const store = {
      get(key, fallback) {
         try {
            const v = window.localStorage.getItem('git-map:' + key);
            return v === null ? fallback : JSON.parse(v);
         } catch (e) { return fallback; }
      },
      set(key, value) {
         try { window.localStorage.setItem('git-map:' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
      },
   };

   /* ---------- Flatten the data ---------- */
   const STOPS = [];
   LINES.forEach((line, li) => {
      line.stops.forEach((s, si) => {
         const prefix = s.prefix !== undefined ? s.prefix : line.prefix;
         const stop = Object.assign({}, s, {
            id: line.code.toLowerCase() + '-' + s.name,
            line, li, si, prefix,
            full: (prefix ? prefix + ' ' : '') + s.name,
            docs: s.docs || (line.docsPrefix ? line.docsPrefix + s.name : 'https://git-scm.com/docs/git-' + s.name),
            index: STOPS.length,
         });
         stop.hay = [stop.full, s.desc, s.story, s.tip, s.example.join(' ')].join(' ').toLowerCase();
         STOPS.push(stop);
      });
   });
   const byId = new Map(STOPS.map((s) => [s.id, s]));
   const learned = new Set(store.get('learned', []).filter((id) => byId.has(id)));

   const prefixHTML = (s) => (s.prefix ? `<span class="pre">${esc(s.prefix)}</span>` : '');

   /* ---------- Stats ---------- */
   $('#statStops').textContent = STOPS.length;
   $('#statLines').textContent = LINES.length;
   $('#totalCount').textContent = STOPS.length;

   /* ======================================================================
      The lines of stops
      ====================================================================== */
   const main = $('#lines');
   const chipsNav = $('#chips');
   const sections = [];
   const stopButtons = new Map();

   LINES.forEach((line) => {
      const code = line.code.toLowerCase();

      const chip = document.createElement('a');
      chip.className = 'chip';
      chip.href = '#line-' + code;
      chip.style.setProperty('--c', line.color);
      chip.innerHTML = `<span class="roundel" aria-hidden="true">${line.code}</span>${esc(line.short || line.name)}`;
      chipsNav.appendChild(chip);

      const sec = document.createElement('section');
      sec.className = 'line';
      sec.id = 'line-' + code;
      sec.style.setProperty('--c', line.color);
      sec.setAttribute('aria-labelledby', sec.id + '-title');
      sec.innerHTML = `
         <header class="line-head">
            <span class="roundel" aria-hidden="true">${line.code}</span>
            <div class="line-titles">
               <h2 id="${sec.id}-title">${esc(line.name)}</h2>
               <p>${esc(line.blurb)}</p>
            </div>
            <span class="line-count"></span>
         </header>
         <ol class="stops"></ol>`;
      const list = $('.stops', sec);
      const items = [];

      STOPS.filter((s) => s.line === line).forEach((s) => {
         const li = document.createElement('li');
         li.innerHTML = `
            <button type="button" class="stop lv-${s.level}" data-id="${s.id}">
               <span class="mark mark-${s.level}" aria-hidden="true"></span>
               <span class="stop-name">${prefixHTML(s)}<span class="nm" data-text="${esc(s.name)}">${esc(s.name)}</span></span>
               <span class="stop-desc">${esc(s.desc)}<span class="visually-hidden learned-note"></span></span>
            </button>`;
         list.appendChild(li);
         items.push({ li, stop: s });
         stopButtons.set(s.id, $('.stop', li));
      });

      main.appendChild(sec);
      sections.push({ sec, line, items, chip, countEl: $('.line-count', sec) });
   });

   /* ---------- Search and level filter ---------- */
   const searchInput = $('#search');
   const levelButtons = [...document.querySelectorAll('.levels button')];
   const emptyEl = $('#empty');
   let query = '';
   let level = 'all';

   function applyFilter() {
      const q = query.trim().toLowerCase();
      let shown = 0;
      sections.forEach(({ sec, line, items, chip, countEl }) => {
         let n = 0;
         items.forEach(({ li, stop }) => {
            const ok = (level === 'all' || stop.level === level) && (!q || stop.hay.includes(q));
            li.hidden = !ok;
            mapStops.get(stop.id)?.classList.toggle('is-out', !ok);
            if (ok) n++;
         });
         sec.hidden = n === 0;
         chip.classList.toggle('is-empty', n === 0);
         countEl.textContent = n === line.stops.length ? `${n} stops` : `${n} of ${line.stops.length} stops`;
         shown += n;
      });
      emptyEl.hidden = shown > 0;
      $('#emptyQuery').textContent = q ? `“${query.trim()}”` : 'these filters';
   }

   searchInput.addEventListener('input', () => { query = searchInput.value; applyFilter(); });
   levelButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
         level = btn.dataset.level;
         levelButtons.forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
         applyFilter();
      });
   });
   $('#clearFilters').addEventListener('click', () => {
      searchInput.value = '';
      query = '';
      levelButtons[0].click();
      searchInput.focus();
   });

   /* ---------- "You are here" chip while scrolling ---------- */
   if ('IntersectionObserver' in window) {
      const visible = new Set();
      const io = new IntersectionObserver((entries) => {
         entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
         const firstVisible = sections.find(({ sec }) => visible.has(sec));
         sections.forEach(({ sec, chip }) => {
            const on = firstVisible && firstVisible.sec === sec;
            chip.setAttribute('aria-current', String(Boolean(on)));
            if (on && chipsNav.scrollWidth > chipsNav.clientWidth) {
               const left = chip.offsetLeft - chipsNav.clientWidth / 2 + chip.clientWidth / 2;
               chipsNav.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
            }
         });
      }, { rootMargin: '-140px 0px -55% 0px' });
      sections.forEach(({ sec }) => io.observe(sec));
   }

   /* ---------- Split-flap effect on hover ---------- */
   const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789';
   function flap(el) {
      if (reduceMotion || !el || el.dataset.flapping) return;
      const target = el.dataset.text;
      const frames = Math.round(4 + target.length * 1.3);
      let frame = 0;
      el.dataset.flapping = '1';
      const timer = setInterval(() => {
         let out = '';
         for (let i = 0; i < target.length; i++) {
            const ch = target[i];
            out += (ch === '-' || frame >= 2 + i * 1.3) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
         }
         el.textContent = out;
         if (++frame > frames) {
            clearInterval(timer);
            el.textContent = target;
            delete el.dataset.flapping;
         }
      }, 30);
   }
   main.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('.stop');
      if (btn && !btn.contains(e.relatedTarget)) flap($('.nm', btn));
   });
   main.addEventListener('focusin', (e) => {
      if (e.target.classList.contains('stop')) flap($('.nm', e.target));
   });
   main.addEventListener('click', (e) => {
      const btn = e.target.closest('.stop');
      if (btn) openStop(btn.dataset.id, btn);
   });

   /* ======================================================================
      The hero map
      ====================================================================== */
   const NS = 'http://www.w3.org/2000/svg';
   const svg = $('#map');
   const mapFig = $('.map');
   const mapTip = $('#mapTip');
   const mapStops = new Map();
   const svgEl = (tag, attrs = {}) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
   };

   const TRUNK_Y = 220;
   const LANE_GAP = 35;
   const END_X = 1166;          // terminus roundel
   const DOT_END = 1132;
   // inner lane first; up lanes go above main, down lanes below
   const LANES = { up: ['AM', 'AI', 'IO', 'UI', 'EX'], down: ['LM', 'LI', 'SY', 'IH', 'DF'] };

   function roundedPath(points, r = 16) {
      let d = `M${points[0][0]},${points[0][1]}`;
      for (let i = 1; i < points.length - 1; i++) {
         const [px, py] = points[i - 1];
         const [cx, cy] = points[i];
         const [nx, ny] = points[i + 1];
         const l1 = Math.hypot(cx - px, cy - py);
         const l2 = Math.hypot(nx - cx, ny - cy);
         const a = Math.min(r, l1 / 2), b = Math.min(r, l2 / 2);
         d += ` L${cx - ((cx - px) / l1) * a},${cy - ((cy - py) / l1) * a}`;
         d += ` Q${cx},${cy} ${cx + ((nx - cx) / l2) * b},${cy + ((ny - cy) / l2) * b}`;
      }
      const last = points[points.length - 1];
      return d + ` L${last[0]},${last[1]}`;
   }

   function geometryFor(line) {
      if (line.code === 'PO') {
         return { points: [[40, TRUNK_Y], [END_X, TRUNK_Y]], y: TRUNK_Y, startX: 432, order: 0 };
      }
      const dir = LANES.up.includes(line.code) ? -1 : 1;
      const j = (dir < 0 ? LANES.up : LANES.down).indexOf(line.code);   // 0 = inner
      const offset = LANE_GAP * (j + 1);
      const forkX = 60 + (4 - j) * 75;          // outer lanes fork first
      const bendX = forkX + offset;
      const y = TRUNK_Y + dir * offset;
      return { points: [[forkX, TRUNK_Y], [bendX, y], [END_X, y]], y, startX: bendX + 28, order: 5 - j };
   }

   const groups = [];
   LINES.forEach((line) => {
      const geo = geometryFor(line);
      const g = svgEl('g', { class: 'm-group', 'data-code': line.code });
      g.style.setProperty('--c', line.color);

      const path = svgEl('path', { class: 'm-line', d: roundedPath(geo.points) });
      g.appendChild(path);

      // stops along the horizontal part of the line
      const stopsG = svgEl('g', { class: 'm-stops' });
      const lineStops = STOPS.filter((s) => s.line === line);
      const n = lineStops.length;
      const step = n > 1 ? (DOT_END - geo.startX) / (n - 1) : 0;
      lineStops.forEach((s, i) => {
         const x = +(geo.startX + step * i).toFixed(1);
         const sg = svgEl('g', { class: `m-stop lv-${s.level}`, 'data-id': s.id });
         sg.appendChild(svgEl('circle', { class: 'hit', cx: x, cy: geo.y, r: Math.max(7, step / 2) }));
         if (s.level === 'deep') {
            sg.appendChild(svgEl('rect', { class: 'dot', x: x - 1.6, y: geo.y - 9, width: 3.2, height: 9, rx: 1.6 }));
         } else {
            sg.appendChild(svgEl('circle', { class: 'dot', cx: x, cy: geo.y, r: s.level === 'everyday' ? 6.4 : 3.3 }));
         }
         stopsG.appendChild(sg);
         mapStops.set(s.id, sg);
      });
      g.appendChild(stopsG);

      // label and terminus
      const label = svgEl('text', { class: 'm-label', x: geo.startX - 4, y: geo.y - 15 });
      label.textContent = (line.short || line.name) + '  ';
      const count = svgEl('tspan', { class: 'm-count' });
      count.textContent = String(n);
      label.appendChild(count);
      g.appendChild(label);

      const term = svgEl('g', { class: 'm-term' });
      term.appendChild(svgEl('circle', { cx: END_X, cy: geo.y, r: 15 }));
      const termText = svgEl('text', { x: END_X, y: geo.y + 1 });
      termText.textContent = line.code;
      term.appendChild(termText);
      g.appendChild(term);

      groups.push({ g, path, stopsG, order: geo.order, line });
   });

   // draw branches under the trunk so the forks look clean
   groups.slice().sort((a, b) => b.order - a.order).forEach(({ g }) => svg.appendChild(g));

   // Draw-on animation: one orchestrated moment on page load
   if (!reduceMotion) {
      svg.classList.add('is-pre');
      const ordered = groups.slice().sort((a, b) => a.order - b.order);
      ordered.forEach(({ path, stopsG }, i) => {
         const len = path.getTotalLength();
         path.style.strokeDasharray = len;
         path.style.strokeDashoffset = len;
         path.style.transition = `stroke-dashoffset 1.15s cubic-bezier(.65,.05,.25,1) ${i * 95}ms`;
         stopsG.style.transitionDelay = `${650 + i * 95}ms`;
      });
      requestAnimationFrame(() => requestAnimationFrame(() => {
         svg.classList.remove('is-pre');
         ordered.forEach(({ path }) => { path.style.strokeDashoffset = '0'; });
      }));
   }

   // Map interaction: trace a line, preview a stop, click to open
   function focusLine(code) {
      mapFig.classList.toggle('has-focus', Boolean(code));
      groups.forEach(({ g, line }) => g.classList.toggle('is-focus', line.code === code));
   }
   function showTip(stopG) {
      const s = byId.get(stopG.dataset.id);
      const dot = stopG.querySelector('.dot').getBoundingClientRect();
      const fig = mapFig.getBoundingClientRect();
      mapTip.style.setProperty('--c', s.line.color);
      mapTip.innerHTML = `<b>${esc(s.full)}</b><span>${esc(s.desc)}</span>`;
      mapTip.hidden = false;
      const half = mapTip.offsetWidth / 2;
      const x = Math.min(Math.max(dot.left + dot.width / 2 - fig.left, half), fig.width - half);
      mapTip.style.left = x + 'px';
      mapTip.style.top = (dot.top - fig.top) + 'px';
   }
   svg.addEventListener('pointerover', (e) => {
      const g = e.target.closest('.m-group');
      focusLine(g ? g.dataset.code : null);
      const st = e.target.closest('.m-stop');
      if (st) showTip(st); else mapTip.hidden = true;
   });
   svg.addEventListener('pointerleave', () => { focusLine(null); mapTip.hidden = true; });
   svg.addEventListener('click', (e) => {
      const st = e.target.closest('.m-stop');
      if (st) { openStop(st.dataset.id); return; }
      const g = e.target.closest('.m-group');
      if (g) document.getElementById('line-' + g.dataset.code.toLowerCase()).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
   });

   /* ======================================================================
      Progress and learned stops
      ====================================================================== */
   const track = $('#progressTrack');
   const segFills = new Map();
   LINES.forEach((line) => {
      const seg = document.createElement('span');
      seg.className = 'progress-seg';
      seg.style.flexGrow = line.stops.length;
      seg.style.setProperty('--c', line.color);
      const fill = document.createElement('span');
      seg.appendChild(fill);
      track.appendChild(seg);
      segFills.set(line, fill);
   });

   function lineLearned(line) {
      return line.stops.filter((s) => learned.has(line.code.toLowerCase() + '-' + s.name)).length;
   }
   function updateProgress() {
      $('#learnedCount').textContent = learned.size;
      LINES.forEach((line) => {
         segFills.get(line).style.width = (lineLearned(line) / line.stops.length) * 100 + '%';
      });
      sections.forEach(({ sec, line }) => sec.classList.toggle('is-complete', lineLearned(line) === line.stops.length));
   }
   function paintLearned(id) {
      const on = learned.has(id);
      const btn = stopButtons.get(id);
      btn.classList.toggle('is-learned', on);
      $('.learned-note', btn).textContent = on ? ' (learned)' : '';
      mapStops.get(id).classList.toggle('is-learned', on);
   }
   STOPS.forEach((s) => paintLearned(s.id));
   updateProgress();

   /* ======================================================================
      Example terminal (with typing)
      ====================================================================== */
   function parseExample(lines) {
      const hasCmd = lines.some((l) => l.startsWith('$ '));
      const isFile = !hasCmd && /^# \./.test(lines[0] || '');
      const out = [];
      let cont = false;
      lines.forEach((raw) => {
         if (raw.startsWith('$ ')) {
            const body = raw.slice(2);
            const m = body.match(/^(.*?\S)(\s{2,}#\s.*)$/);
            const text = m ? m[1] : body;
            out.push({ type: 'cmd', text, comment: m ? m[2] : '' });
            cont = /\\$/.test(text);
         } else if (cont) {
            out.push({ type: 'cont', text: raw, comment: '' });
            cont = /\\$/.test(raw.trimEnd());
         } else if (raw.startsWith('# ')) {
            out.push({ type: 'cmt', text: raw });
         } else {
            out.push({ type: isFile ? 'file' : 'out', text: raw });
         }
      });
      return out;
   }
   function copyText(parsed) {
      const cmds = parsed.filter((p) => p.type === 'cmd' || p.type === 'cont').map((p) => p.text);
      if (cmds.length) return cmds.join('\n');
      const file = parsed.filter((p) => p.type === 'file').map((p) => p.text);
      return file.length ? file.join('\n') : '';
   }
   function lineNode(p) {
      const span = document.createElement('span');
      span.className = 't-line';
      if (p.type === 'cmd' || p.type === 'cont') {
         if (p.type === 'cmd') span.innerHTML = '<span class="t-prompt">$ </span>';
         const t = document.createElement('span');
         t.className = 't-text';
         span.appendChild(t);
         const c = document.createElement('span');
         c.className = 't-cmt';
         span.appendChild(c);
         span._text = t; span._cmt = c;
      } else {
         span.innerHTML = `<span class="t-${p.type}">${esc(p.text)}</span>`;
      }
      return span;
   }

   let typingToken = 0;
   function renderExample(pre, lines, animate) {
      const token = ++typingToken;
      pre.textContent = '';
      const parsed = parseExample(lines);
      const nodes = parsed.map((p) => {
         const n = lineNode(p);
         pre.appendChild(n);
         return n;
      });
      const fill = (p, n) => { if (n._text) { n._text.textContent = p.text; n._cmt.textContent = p.comment; } };

      if (!animate || reduceMotion) {
         parsed.forEach((p, i) => fill(p, nodes[i]));
         return parsed;
      }
      nodes.forEach((n) => { n.style.visibility = 'hidden'; });
      const caret = document.createElement('span');
      caret.className = 't-caret';
      let i = 0;
      const nextLine = () => {
         if (token !== typingToken) return;
         if (i >= parsed.length) { caret.remove(); return; }
         const p = parsed[i], n = nodes[i];
         n.style.visibility = '';
         if (!n._text) { i++; setTimeout(nextLine, 90); return; }
         n._text.after(caret);
         let c = 0;
         const typeChar = () => {
            if (token !== typingToken) return;
            n._text.textContent = p.text.slice(0, ++c);
            if (c < p.text.length) setTimeout(typeChar, 14 + Math.random() * 18);
            else { n._cmt.textContent = p.comment; i++; setTimeout(nextLine, 220); }
         };
         setTimeout(typeChar, 120);
      };
      nextLine();
      return parsed;
   }

   async function copyToClipboard(text) {
      try {
         await navigator.clipboard.writeText(text);
         return true;
      } catch (e) {
         const ta = document.createElement('textarea');
         ta.value = text;
         ta.setAttribute('readonly', '');
         ta.style.cssText = 'position:fixed;opacity:0;';
         (document.querySelector('dialog[open]') || document.body).appendChild(ta);
         ta.select();
         let ok = false;
         try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
         ta.remove();
         return ok;
      }
   }

   /* ======================================================================
      Stop drawer
      ====================================================================== */
   const drawer = $('#drawer');
   const dBody = $('.drawer-body', drawer);
   const dLearn = $('#dLearn');
   const dCopy = $('#dCopy');
   let current = null;
   let currentParsed = [];
   let returnFocus = null;

   function setHash(id) {
      try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) { /* ignore */ }
   }

   function openStop(id, trigger) {
      const s = byId.get(id);
      if (!s) return;
      const swapping = drawer.open;
      current = s;
      if (!drawer.open) returnFocus = trigger || document.activeElement;

      drawer.style.setProperty('--c', s.line.color);
      $('#dRoundel').textContent = s.line.code;
      $('#dLine').textContent = s.line.name;
      $('#dPos').textContent = `Stop ${s.si + 1} of ${s.line.stops.length}`;
      $('#dLevel').innerHTML = `<span class="mark mark-${s.level}" aria-hidden="true"></span>${LEVEL_LABEL[s.level]}`;
      $('#dName').innerHTML = (s.prefix ? prefixHTML(s) + ' ' : '') + esc(s.name);
      $('#dDesc').textContent = s.desc;
      $('#dStory').textContent = s.story;
      $('#dTip').textContent = s.tip;
      $('#dDocs').href = s.docs;
      dCopy.hidden = false;
      dCopy.textContent = 'Copy';
      dCopy.classList.remove('is-done');
      paintLearnButton();

      if (!drawer.open) drawer.showModal();
      if (swapping) {
         dBody.classList.remove('is-swapping');
         void dBody.offsetWidth;
         dBody.classList.add('is-swapping');
      }
      dBody.scrollTop = 0;
      currentParsed = renderExample($('#dExample'), s.example, true);
      dCopy.hidden = !copyText(currentParsed);
      setHash(s.id);
   }

   function paintLearnButton() {
      const on = learned.has(current.id);
      dLearn.setAttribute('aria-pressed', String(on));
      dLearn.textContent = on ? 'Learned' : 'Mark as learned';
   }

   function step(dir) {
      if (!current) return;
      const next = STOPS[(current.index + dir + STOPS.length) % STOPS.length];
      openStop(next.id);
   }

   dLearn.addEventListener('click', () => {
      const id = current.id;
      if (learned.has(id)) {
         learned.delete(id);
      } else {
         learned.add(id);
         const done = lineLearned(current.line) === current.line.stops.length;
         burst(dLearn, [current.line.color, '#EEF1FA', current.line.color], done ? 170 : 60);
      }
      store.set('learned', [...learned]);
      paintLearned(id);
      paintLearnButton();
      updateProgress();
   });
   dCopy.addEventListener('click', async () => {
      const ok = await copyToClipboard(copyText(currentParsed));
      dCopy.textContent = ok ? 'Copied' : 'Select and copy';
      dCopy.classList.toggle('is-done', ok);
      setTimeout(() => { dCopy.textContent = 'Copy'; dCopy.classList.remove('is-done'); }, 1600);
   });
   $('#dPrev').addEventListener('click', () => step(-1));
   $('#dNext').addEventListener('click', () => step(1));
   $('#dClose').addEventListener('click', () => drawer.close());
   drawer.addEventListener('click', (e) => { if (e.target === drawer) drawer.close(); });
   drawer.addEventListener('close', () => {
      typingToken++;
      setHash(null);
      const back = current && stopButtons.get(current.id);
      const target = (returnFocus && returnFocus.isConnected && returnFocus !== document.body) ? returnFocus : back;
      if (target && target.offsetParent !== null) target.focus({ preventScroll: true });
      returnFocus = null;
   });

   /* ======================================================================
      Quiz
      ====================================================================== */
   const quiz = $('#quiz');
   const qOptions = $('#qOptions');
   const qResult = $('#qResult');
   const qScope = $('#qScope');
   const quizState = {
      streak: 0,
      best: store.get('best', 0),
      scope: store.get('scope', 'everyday'),
      answer: null,
      recent: [],
      locked: false,
   };
   qScope.value = quizState.scope;

   function quizPool() {
      return STOPS.filter((s) => quizState.scope === 'all'
         || s.level === 'everyday'
         || (quizState.scope === 'handy' && s.level === 'handy'));
   }
   function maskStory(s) {
      // hide "git stash", "stash" and file names like ".gitignore" so the story doesn't give it away
      const n = escRe(s.name);
      const re = new RegExp(`\\bgit\\s+${n}\\b|\\.?\\bgit${n}\\b|\\b${n}s?\\b`, 'gi');
      return esc(s.story).replace(re, '<span class="blank"><span class="visually-hidden">blank</span></span>');
   }
   function paintScore(hot) {
      const streak = $('#qStreak');
      streak.textContent = (quizState.streak >= 3 ? '🔥 ' : '') + 'Streak ' + quizState.streak;
      streak.classList.toggle('is-hot', Boolean(hot) && quizState.streak >= 3);
      $('#qBest').textContent = 'Best ' + quizState.best;
   }
   function nextQuestion() {
      const pool = quizPool();
      let answer;
      let tries = 0;
      do { answer = pick(pool); } while (quizState.recent.includes(answer.id) && ++tries < 40);
      quizState.recent.push(answer.id);
      if (quizState.recent.length > Math.min(12, pool.length - 4)) quizState.recent.shift();
      quizState.answer = answer;
      quizState.locked = false;

      const others = shuffle(pool.filter((s) => s.name !== answer.name)).slice(0, 3);
      const options = shuffle([answer, ...others]);
      $('#qStory').innerHTML = maskStory(answer);
      qOptions.innerHTML = '';
      options.forEach((s) => {
         const b = document.createElement('button');
         b.type = 'button';
         b.className = 'q-opt';
         b.dataset.id = s.id;
         b.style.setProperty('--c', s.line.color);
         b.innerHTML = prefixHTML(s) + esc(s.name);
         qOptions.appendChild(b);
      });
      qResult.hidden = true;
      qOptions.firstElementChild.focus();
   }
   function answerQuestion(btn) {
      if (quizState.locked) return;
      quizState.locked = true;
      const a = quizState.answer;
      const right = btn.dataset.id === a.id;
      [...qOptions.children].forEach((b) => {
         b.setAttribute('aria-disabled', 'true');
         if (b.dataset.id === a.id) b.classList.add('is-correct');
      });
      if (right) {
         quizState.streak++;
         if (quizState.streak > quizState.best) {
            quizState.best = quizState.streak;
            store.set('best', quizState.best);
         }
         burst(btn, [a.line.color, '#EEF1FA', '#F05033', '#F2E14C', '#3CC8F0'], quizState.streak % 5 === 0 ? 180 : 80);
         $('#qVerdict').textContent = pick(['Nailed it.', 'Correct.', 'Right on track.', 'Exactly right.']) + ` It's ${a.full}.`;
      } else {
         btn.classList.add('is-wrong');
         quizState.streak = 0;
         $('#qVerdict').textContent = `Not this time. The answer is ${a.full}.`;
      }
      paintScore(right);
      quiz.style.setProperty('--c', a.line.color);
      renderExample($('#qExample'), a.example, false);
      qResult.hidden = false;
      $('#qNext').focus();
   }

   qOptions.addEventListener('click', (e) => {
      const b = e.target.closest('.q-opt');
      if (b) answerQuestion(b);
   });
   qScope.addEventListener('change', () => {
      quizState.scope = qScope.value;
      quizState.recent = [];
      store.set('scope', quizState.scope);
      nextQuestion();
   });
   $('#qNext').addEventListener('click', nextQuestion);
   $('#qOpen').addEventListener('click', () => {
      const id = quizState.answer.id;
      quiz.close();
      openStop(id, $('#quizBtn'));
   });
   $('#qClose').addEventListener('click', () => quiz.close());
   quiz.addEventListener('click', (e) => { if (e.target === quiz) quiz.close(); });

   $('#quizBtn').addEventListener('click', () => {
      paintScore(false);
      quiz.showModal();
      nextQuestion();
   });
   $('#surpriseBtn').addEventListener('click', (e) => openStop(pick(STOPS).id, e.currentTarget));

   /* ======================================================================
      Confetti
      ====================================================================== */
   const canvas = $('#confetti');
   const ctx = canvas.getContext('2d');
   let particles = [];
   let rafId = 0;

   function burst(origin, colors, count = 70) {
      if (reduceMotion || !ctx) return;
      const open = [...document.querySelectorAll('dialog[open]')].pop();
      const host = open || document.body;
      if (canvas.parentNode !== host) host.appendChild(canvas);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const r = origin.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      for (let i = 0; i < count; i++) {
         const angle = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.1;
         const speed = 5 + Math.random() * 9;
         particles.push({
            x: cx + (Math.random() - .5) * r.width * .6,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 5 + Math.random() * 6,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - .5) * .35,
            color: colors[i % colors.length],
            round: Math.random() < .35,
            life: 0,
            max: 70 + Math.random() * 50,
         });
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
   }
   function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles = particles.filter((p) => p.life < p.max);
      particles.forEach((p) => {
         p.life++;
         p.vy += .28;
         p.vx *= .985;
         p.vy *= .985;
         p.x += p.vx;
         p.y += p.vy;
         p.rot += p.vr;
         ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
         ctx.fillStyle = p.color;
         ctx.save();
         ctx.translate(p.x, p.y);
         ctx.rotate(p.rot);
         if (p.round) {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
            ctx.fill();
         } else {
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
         }
         ctx.restore();
      });
      ctx.globalAlpha = 1;
      rafId = particles.length ? requestAnimationFrame(tick) : 0;
      if (!rafId) ctx.clearRect(0, 0, innerWidth, innerHeight);
   }

   /* ======================================================================
      Keyboard
      ====================================================================== */
   document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing && !drawer.open && !quiz.open) {
         e.preventDefault();
         searchInput.focus();
         return;
      }
      if (drawer.open && !typing && !e.altKey && !e.metaKey && !e.ctrlKey) {
         if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
         if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      }
   });

   /* ---------- Start ---------- */
   applyFilter();
   const openFromHash = () => {
      const id = decodeURIComponent((location.hash || '').slice(1));
      if (id === 'quiz') {                     // linked from the home page
         if (!quiz.open) { paintScore(false); quiz.showModal(); nextQuestion(); }
         return;
      }
      if (id.startsWith('line-')) {
         const sec = document.getElementById(id);
         // wait for the fonts so the page above doesn't change height mid-scroll
         if (sec) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => sec.scrollIntoView());
         return;
      }
      if (byId.has(id) && !(drawer.open && current && current.id === id)) openStop(id);
   };
   quiz.addEventListener('close', () => { if (location.hash === '#quiz') setHash(null); });
   openFromHash();
   window.addEventListener('hashchange', openFromHash);
})();
