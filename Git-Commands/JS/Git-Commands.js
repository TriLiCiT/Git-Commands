/*
 * Git Commands: the tree page
 * Grows the tree, wires up zoom, search, the branch list, the command drawer,
 * the quiz and learned progress. Data comes from Git-Commands-Data.js,
 * the drawing from Tree.js and the weather from Rain.js.
 */
(() => {
   'use strict';

   const LINES = window.GIT_LINES || [];
   const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const LEVEL_LABEL = { everyday: 'Everyday seed', handy: 'Handy leaf', deep: 'Under-the-hood bud' };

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

   /* ---------- Storage (same keys as before, so progress carries over) ---------- */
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

   $('#statEveryday').textContent = STOPS.filter((s) => s.level === 'everyday').length;
   $('#statLines').textContent = LINES.length;
   $('#totalCount').textContent = STOPS.length;

   if (window.GitRain) window.GitRain.start();

   /* ======================================================================
      The tree
      ====================================================================== */
   const stage = $('#stage');
   const svg = $('#tree');
   const tip = $('#treeTip');
   const hint = $('#stageHint');
   const tree = window.GitTree.build(svg, { stops: STOPS, lines: LINES, labels: true });
   const G = tree.geometry;

   let hintTimer = 0;
   const zoom = window.GitTree.zoomable(svg, {
      minScale: 0.18,
      maxScale: 3.4,
      onChange: (s) => { svg.dataset.lod = s < 0.6 ? 'far' : s < 0.9 ? 'mid' : 'near'; },
      onWheelHint: () => {
         hint.classList.add('is-loud');
         clearTimeout(hintTimer);
         hintTimer = setTimeout(() => hint.classList.remove('is-loud'), 1400);
      },
   });

   stage.addEventListener('pointerdown', () => hint.classList.add('is-gone'), { once: true });

   const heartView = (animate) => {
      const small = stage.clientWidth < 700;
      zoom.fitCircle(0, 0, small ? 330 : 560, animate);
   };
   const wholeView = (animate) => zoom.fitCircle(0, 0, tree.extent, animate);
   heartView(false);

   function branchBox(code) {
      const b = tree.branches.get(code);
      const xs = [], ys = [];
      for (let i = 0; i <= 12; i++) {
         const a = b.start + ((b.end - b.start) * i) / 12;
         [G.R1 - 30, tree.extent - 40].forEach((r) => { xs.push(r * Math.cos(a)); ys.push(r * Math.sin(a)); });
      }
      const pad = 40;
      return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
   }
   function zoomToBranch(code, scrollIntoView) {
      if (!tree.branches.has(code)) return;
      if (scrollIntoView) stage.parentElement.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      const box = branchBox(code);
      zoom.fitBox(box[0], box[1], box[2], box[3], true);
      focusBranch(code);
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.code === code)));
   }

   $('#zoomIn').addEventListener('click', () => zoom.zoomBy(1.5));
   $('#zoomOut').addEventListener('click', () => zoom.zoomBy(1 / 1.5));
   $('#zoomHeart').addEventListener('click', () => { focusBranch(null); heartView(true); });
   $('#zoomFit').addEventListener('click', () => { focusBranch(null); wholeView(true); });

   // lighting up: the sap runs from the heart out to the hovered leaf
   let litId = null;
   function lightNode(id) {
      if (litId === id) return;
      if (litId) {
         const prev = tree.nodes.get(litId);
         prev.g.classList.remove('is-hot');
         if (prev.twig) prev.twig.classList.remove('is-lit');
         if (prev.limb && !svg.classList.contains('has-focus')) prev.limb.classList.remove('is-lit');
      }
      litId = id;
      if (!id) return;
      const n = tree.nodes.get(id);
      n.g.classList.add('is-hot');
      if (n.twig) n.twig.classList.add('is-lit');
      if (n.limb) n.limb.classList.add('is-lit');
   }
   let focusCode = null;
   function focusBranch(code) {
      focusCode = code;
      svg.classList.toggle('has-focus', Boolean(code));
      tree.nodes.forEach((n) => n.g.classList.toggle('is-in-focus', n.code === code));
      tree.branches.forEach((b) => {
         b.limb.classList.toggle('is-lit', b.code === code);
         b.twigs.forEach((t) => t.classList.toggle('is-in-focus', b.code === code));
      });
      svg.querySelectorAll('.t-spine').forEach((t) => t.classList.toggle('is-in-focus', t.dataset.code === code));
      if (!code) chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
   }

   function showTip(id) {
      const s = byId.get(id);
      const n = tree.nodes.get(id);
      const shape = n.g.querySelector('.t-shape').getBoundingClientRect();
      const box = stage.getBoundingClientRect();
      tip.style.setProperty('--c', s.line.color);
      tip.innerHTML = `<b>${esc(s.full)}</b><span>${esc(s.desc)}</span><em>Click for the real-life use case</em>`;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      const x = Math.min(Math.max(shape.left + shape.width / 2 - box.left, half + 8), box.width - half - 8);
      tip.style.left = `${x}px`;
      tip.style.top = `${Math.max(shape.top - box.top, tip.offsetHeight + 26)}px`;
   }

   svg.addEventListener('pointerover', (e) => {
      const node = e.target.closest('.t-node');
      if (node) {
         lightNode(node.dataset.id);
         if (e.pointerType !== 'touch') showTip(node.dataset.id);
         return;
      }
      lightNode(null);
      tip.hidden = true;
      const branchEl = e.target.closest('.t-spine, .t-limb');
      if (branchEl && e.pointerType !== 'touch') focusBranch(branchEl.dataset.code);
   });
   svg.addEventListener('pointerleave', () => {
      lightNode(null);
      tip.hidden = true;
      if (focusCode && !chips.some((c) => c.getAttribute('aria-pressed') === 'true')) focusBranch(null);
   });
   svg.addEventListener('click', (e) => {
      if (zoom.wasDrag()) return;
      const node = e.target.closest('.t-node');
      if (node) { openStop(node.dataset.id, null); return; }
      const branchEl = e.target.closest('.t-spine, .t-limb');
      if (branchEl) zoomToBranch(branchEl.dataset.code, false);
   });

   /* ======================================================================
      Branch list and chips
      ====================================================================== */
   const linesBox = $('#lines');
   const chipsNav = $('#chips');
   const sections = [];
   const stopButtons = new Map();
   const chips = [];

   const lettered = (name) => name.split('').map((ch, i) => `<span class="ch" style="--i:${i}">${esc(ch)}</span>`).join('');

   LINES.forEach((line) => {
      const code = line.code.toLowerCase();

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.dataset.code = line.code;
      chip.setAttribute('aria-pressed', 'false');
      chip.style.setProperty('--c', line.color);
      chip.innerHTML = `<span class="leaf-badge" aria-hidden="true">${line.code}</span>${esc(line.short || line.name)}`;
      chip.addEventListener('click', () => {
         if (chip.getAttribute('aria-pressed') === 'true') { focusBranch(null); heartView(true); return; }
         zoomToBranch(line.code, true);
      });
      chipsNav.appendChild(chip);
      chips.push(chip);

      const sec = document.createElement('section');
      sec.className = 'line';
      sec.id = 'branch-' + code;
      sec.style.setProperty('--c', line.color);
      sec.setAttribute('aria-labelledby', sec.id + '-title');
      sec.innerHTML = `
         <header class="line-head">
            <span class="leaf-badge" aria-hidden="true">${line.code}</span>
            <div class="line-titles">
               <h3 id="${sec.id}-title">${esc(line.name)}</h3>
               <p>${esc(line.blurb)}</p>
            </div>
            <div class="line-side">
               <span class="line-count"></span>
               <button type="button" class="show-on-tree" data-code="${line.code}">Show on the tree</button>
            </div>
         </header>
         <ol class="stops"></ol>`;
      const list = $('.stops', sec);
      const items = [];
      STOPS.filter((s) => s.line === line).forEach((s) => {
         const li = document.createElement('li');
         li.innerHTML = `
            <button type="button" class="stop lv-${s.level}" data-id="${s.id}">
               <span class="mark mark-${s.level}" aria-hidden="true"></span>
               <span class="stop-name">${prefixHTML(s)}<span class="nm" aria-hidden="true">${lettered(s.name)}</span><span class="visually-hidden">${esc(s.name)}</span></span>
               <span class="stop-desc">${esc(s.desc)}<span class="visually-hidden learned-note"></span></span>
            </button>`;
         list.appendChild(li);
         items.push({ li, stop: s });
         stopButtons.set(s.id, $('.stop', li));
      });
      $('.show-on-tree', sec).addEventListener('click', () => zoomToBranch(line.code, true));
      linesBox.appendChild(sec);
      sections.push({ sec, line, items, chip, countEl: $('.line-count', sec) });
   });

   // ripple the letters when you hover a command
   function wave(btn) {
      if (reduceMotion) return;
      const nm = $('.nm', btn);
      if (nm.classList.contains('is-waving')) return;
      nm.classList.add('is-waving');
      setTimeout(() => nm.classList.remove('is-waving'), 650 + nm.children.length * 30);
   }
   linesBox.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('.stop');
      if (btn && !btn.contains(e.relatedTarget)) {
         wave(btn);
         lightNode(btn.dataset.id);
      }
   });
   linesBox.addEventListener('pointerout', (e) => {
      const btn = e.target.closest('.stop');
      if (btn && !btn.contains(e.relatedTarget)) lightNode(null);
   });
   linesBox.addEventListener('focusin', (e) => { if (e.target.classList.contains('stop')) wave(e.target); });
   linesBox.addEventListener('click', (e) => {
      const btn = e.target.closest('.stop');
      if (btn) openStop(btn.dataset.id, btn);
   });

   /* ---------- Search and level filter ---------- */
   const searchInput = $('#search');
   const levelButtons = [...document.querySelectorAll('.levels button')];
   const emptyEl = $('#empty');
   let query = '';
   let level = 'all';
   let matches = [];

   function applyFilter() {
      const q = query.trim().toLowerCase();
      let shown = 0;
      matches = [];
      sections.forEach(({ sec, line, items, chip, countEl }) => {
         let n = 0;
         items.forEach(({ li, stop }) => {
            const ok = (level === 'all' || stop.level === level) && (!q || stop.hay.includes(q));
            li.hidden = !ok;
            const node = tree.nodes.get(stop.id);
            node.g.classList.toggle('is-out', !ok);
            node.g.classList.toggle('is-match', ok && Boolean(q));
            if (node.twig) node.twig.classList.toggle('is-out', !ok);
            if (ok) { n++; if (q) matches.push(stop.id); }
         });
         sec.hidden = n === 0;
         chip.classList.toggle('is-empty', n === 0);
         countEl.textContent = n === line.stops.length ? `${n} commands` : `${n} of ${line.stops.length} commands`;
         shown += n;
      });
      emptyEl.hidden = shown > 0;
      $('#emptyQuery').textContent = q ? `“${query.trim()}”` : 'these filters';
   }
   function zoomToMatches() {
      if (!matches.length) return;
      const pts = matches.map((id) => tree.nodes.get(id));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const pad = 140;
      stage.parentElement.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      zoom.fitBox(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, true);
   }

   searchInput.addEventListener('input', () => { query = searchInput.value; applyFilter(); });
   searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); zoomToMatches(); } });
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

   /* ======================================================================
      Progress and learned commands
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
   const lineLearned = (line) => line.stops.filter((s) => learned.has(line.code.toLowerCase() + '-' + s.name)).length;
   function updateProgress() {
      $('#learnedCount').textContent = learned.size;
      LINES.forEach((line) => { segFills.get(line).style.width = (lineLearned(line) / line.stops.length) * 100 + '%'; });
      sections.forEach(({ sec, line }) => sec.classList.toggle('is-complete', lineLearned(line) === line.stops.length));
   }
   function paintLearned(id) {
      const on = learned.has(id);
      const btn = stopButtons.get(id);
      btn.classList.toggle('is-learned', on);
      $('.learned-note', btn).textContent = on ? ' (learned)' : '';
      tree.nodes.get(id).g.classList.toggle('is-learned', on);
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
      Command drawer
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
      if (current) tree.nodes.get(current.id).g.classList.remove('is-current');
      current = s;
      tree.nodes.get(s.id).g.classList.add('is-current');
      if (!drawer.open) returnFocus = trigger || document.activeElement;
      tip.hidden = true;

      drawer.style.setProperty('--c', s.line.color);
      $('#dBadge').textContent = s.line.code;
      $('#dLine').textContent = `${s.line.short || s.line.name} branch`;
      $('#dPos').textContent = `${s.si + 1} of ${s.line.stops.length}`;
      $('#dLevel').innerHTML = `<span class="mark mark-${s.level}" aria-hidden="true"></span>${LEVEL_LABEL[s.level]}`;
      $('#dName').innerHTML = (s.prefix ? prefixHTML(s) + ' ' : '') + esc(s.name);
      $('#dDesc').textContent = s.desc;
      $('#dStory').textContent = s.story;
      $('#dTip').textContent = s.tip;
      $('#dDocs').href = s.docs;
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
      openStop(STOPS[(current.index + dir + STOPS.length) % STOPS.length].id);
   }

   dLearn.addEventListener('click', () => {
      const id = current.id;
      if (learned.has(id)) {
         learned.delete(id);
      } else {
         learned.add(id);
         const done = lineLearned(current.line) === current.line.stops.length;
         burst(dLearn, [current.line.color, '#3DDC97', '#B5E853', '#BFE3F2'], done ? 170 : 60);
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
   const quizState = { streak: 0, best: store.get('best', 0), scope: store.get('scope', 'everyday'), answer: null, recent: [], locked: false };
   qScope.value = quizState.scope;

   const quizPool = () => STOPS.filter((s) => quizState.scope === 'all'
      || s.level === 'everyday'
      || (quizState.scope === 'handy' && s.level === 'handy'));
   function maskStory(s) {
      // hide "git stash", "stash" and file names like ".gitignore" so the story doesn't give it away
      const n = escRe(s.name);
      const re = new RegExp(`\\bgit\\s+${n}\\b|\\.?\\bgit${n}\\b|\\b${n}s?\\b`, 'gi');
      return esc(s.story).replace(re, '<span class="blank"><span class="visually-hidden">blank</span></span>');
   }
   function paintScore(hot) {
      const streak = $('#qStreak');
      streak.textContent = (quizState.streak >= 3 ? '🌻 ' : '') + 'Streak ' + quizState.streak;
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
      const options = shuffle([answer, ...shuffle(pool.filter((s) => s.name !== answer.name)).slice(0, 3)]);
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
         burst(btn, [a.line.color, '#FFC93C', '#3DDC97', '#F15BB5', '#BFE3F2'], quizState.streak % 5 === 0 ? 180 : 80);
         $('#qVerdict').textContent = pick(['Nailed it.', 'Correct.', 'In full bloom.', 'Exactly right.']) + ` It's ${a.full}.`;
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
   function openQuiz() {
      paintScore(false);
      if (!quiz.open) quiz.showModal();
      nextQuestion();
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
   quiz.addEventListener('close', () => { if (location.hash === '#quiz') setHash(null); });
   $('#quizBtn').addEventListener('click', openQuiz);
   $('#surpriseBtn').addEventListener('click', (e) => openStop(pick(STOPS).id, e.currentTarget));

   /* ======================================================================
      Petal burst: leaves, petals and raindrops
      ====================================================================== */
   const canvas = $('#confetti');
   const ctx = canvas.getContext('2d');
   let particles = [];
   let rafId = 0;

   function burst(origin, colors, count = 70) {
      if (reduceMotion || !ctx) return;
      const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
      if (canvas.parentNode !== host) host.appendChild(canvas);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = origin.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let i = 0; i < count; i++) {
         const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
         const speed = 4 + Math.random() * 8;
         const kind = Math.random();
         particles.push({
            x: cx + (Math.random() - 0.5) * r.width * 0.6,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 7 + Math.random() * 7,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.25,
            sway: Math.random() * Math.PI * 2,
            color: kind < 0.2 ? '#BFE3F2' : colors[i % colors.length],
            shape: kind < 0.2 ? 'drop' : kind < 0.6 ? 'leaf' : 'petal',
            life: 0,
            max: 80 + Math.random() * 50,
         });
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
   }
   function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles = particles.filter((p) => p.life < p.max);
      particles.forEach((p) => {
         p.life++;
         p.vy += 0.2;
         p.vx *= 0.975;
         p.vy *= 0.975;
         p.sway += 0.12;
         p.x += p.vx + Math.sin(p.sway) * (p.shape === 'drop' ? 0 : 0.9);   // leaves flutter as they fall
         p.y += p.vy;
         p.rot += p.vr;
         ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
         ctx.fillStyle = p.color;
         ctx.save();
         ctx.translate(p.x, p.y);
         ctx.rotate(p.shape === 'drop' ? 0 : p.rot);
         ctx.beginPath();
         if (p.shape === 'drop') {
            ctx.arc(0, 0, p.size / 4, 0, Math.PI * 2);
         } else if (p.shape === 'leaf') {
            ctx.ellipse(0, 0, p.size / 2, p.size / 4.5, 0, 0, Math.PI * 2);
         } else {
            ctx.ellipse(0, 0, p.size / 2.6, p.size / 3.4, 0, 0, Math.PI * 2);
         }
         ctx.fill();
         ctx.restore();
      });
      ctx.globalAlpha = 1;
      rafId = particles.length ? requestAnimationFrame(tick) : 0;
      if (!rafId) ctx.clearRect(0, 0, innerWidth, innerHeight);
   }

   /* ---------- Ripple out to other pages ---------- */
   document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-ripple]');
      if (!a || !window.GitRain || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      window.GitRain.rippleTo(a.href, e.clientX, e.clientY, '#3DDC97');
   });

   /* ---------- Keyboard ---------- */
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

   /* ---------- Links from the home page: #quiz, #line-po, #po-rebase ---------- */
   applyFilter();
   const openFromHash = () => {
      const id = decodeURIComponent((location.hash || '').slice(1));
      if (id === 'quiz') { openQuiz(); return; }
      if (id.startsWith('line-')) {
         const code = id.slice(5).toUpperCase();
         (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => zoomToBranch(code, true));
         return;
      }
      if (byId.has(id) && !(drawer.open && current && current.id === id)) openStop(id);
   };
   openFromHash();
   window.addEventListener('hashchange', openFromHash);
})();
