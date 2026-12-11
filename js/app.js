/*
 * Command Galaxy: the app
 * ----------------------------------------------------------------------
 * Wires everything together: the decoder, the star map, the guide, the command drawer
 * and the games. No inline scripts or handlers anywhere, so it runs under a strict
 * Content-Security-Policy (script-src 'self'), like the one trilicit.live sends.
 */
(() => {
   'use strict';

   const A = window.Anatomy, G = window.Galaxy, FX = window.FX;
   const $ = (s, r = document) => r.querySelector(s);
   const $$ = (s, r = document) => [...r.querySelectorAll(s)];
   const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
   const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
   const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const pick = (arr) => arr[(Math.random() * arr.length) | 0];
   const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
   const ROLE_COLOR = FX.ROLE;
   const LEVEL = { everyday: 'Everyday', handy: 'Handy', deep: 'Deep jungle' };

   /* ---------------- storage (one viewer's browser only, may be missing) ---------------- */
   const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep it in memory */ } },
   };
   const learned = new Set(store.get('cg-learned', []));

   /* ---------------- data: one list of stops for both galaxies ---------------- */
   const OPS = new Set(['pipe', 'redirect', 'chain', 'background', 'substitution', 'globs']);
   const BUILTINS = new Set(['cd', 'pwd', 'alias', 'export', 'history', 'jobs', 'source']);
   const STOPS = [], BY_ID = new Map(), BY_REF = new Map(), LINES = { sh: [], git: [] };

   function shellDocs(s, line) {
      if (line.id === 'ops') return ['https://www.gnu.org/software/bash/manual/bash.html', 'Bash reference manual'];
      if (line.id === 'wsl') return [s.name === 'wsl.exe' ? 'https://learn.microsoft.com/windows/wsl/basic-commands' : 'https://learn.microsoft.com/windows/wsl/filesystems', 'Microsoft WSL docs'];
      if (s.name === 'yay') return ['https://github.com/Jguer/yay', 'yay on GitHub'];
      if (BUILTINS.has(s.name)) return ['https://www.gnu.org/software/bash/manual/bash.html#Shell-Builtin-Commands', 'Bash builtins manual'];
      return [`https://man.archlinux.org/man/${encodeURIComponent(s.name)}`, `man ${s.name} on the Arch manual pages`];
   }
   const firstFlag = (f) => f.split(', ')[0];

   // a Git example line that uses this option, if the command's examples have one
   function gitExampleFor(stop, flags) {
      const spell = flags.split(', ');
      for (const raw of stop.example || []) {
         if (!raw.startsWith('$ ')) continue;
         const words = raw.slice(2).split(/\s+/);
         if (words.some((w) => spell.includes(w) || spell.some((f) => f.startsWith('--') && w.startsWith(f + '=')))) return raw.slice(2);
      }
      return null;
   }

   (window.SHELL_LINES || []).forEach((line) => {
      const L = { id: line.id, code: line.code, name: line.name, short: line.short, nebula: line.nebula, blurb: line.blurb, galaxy: 'sh', stops: [] };
      LINES.sh.push(L);
      line.stops.forEach((s) => {
         const st = {
            id: 'sh-' + slug(s.name), galaxy: 'sh', line: L, lineId: line.id,
            name: s.name, label: s.label, typed: s.label || s.name,
            desc: s.desc, level: s.level, about: (window.SHELL_ABOUT || {})[s.name] || s.about, story: s.story, args: s.args, example: s.example || [], tip: s.tip,
            role: line.id === 'ops' ? 'op' : 'prog', docs: shellDocs(s, line),
            options: s.options.map((o) => ({
               flag: o[0], name: o[1], d: o[2], val: o[3], ex: o[4] ? String(o[4]).replace(/^\$\s+/, '') : null, use: o[5],
               deep: ((window.SHELL_OPTIONS_DEEP || {})[s.name] || {})[o[0]] || null,   // the in-depth version for the guide
            })),
         };
         st.options.forEach((o) => { o.role = A.optionRole('sh', s.name, firstFlag(o.flag)); });
         L.stops.push(st); STOPS.push(st); BY_ID.set(st.id, st); BY_REF.set('sh-' + s.name, st);
      });
   });
   (window.GIT_LINES || []).forEach((line) => {
      const L = { id: line.id, code: line.code, name: line.name, short: line.short, nebula: line.color, blurb: line.blurb, galaxy: 'git', stops: [] };
      LINES.git.push(L);
      line.stops.forEach((s) => {
         const prefix = s.prefix !== undefined ? s.prefix : line.prefix;
         const role = prefix === '' ? 'prog' : prefix === 'git help' ? 'arg' : 'sub';
         const docs = s.docs || (prefix === 'git help' ? `https://git-scm.com/docs/${s.name}` : `https://git-scm.com/docs/git-${s.name}`);
         const st = {
            id: 'git-' + slug(s.name), galaxy: 'git', line: L, lineId: line.id,
            name: s.name, typed: prefix ? `${prefix} ${s.name}` : s.name, prefix,
            desc: s.desc, level: s.level, story: s.story, example: s.example || [], tip: s.tip,
            about: (window.GIT_ABOUT || {})[s.name] || null, role, docs: [docs, s.docs ? 'Project documentation' : 'Official Git documentation'],
            options: ((window.GIT_OPTIONS || {})[s.name] || []).map((o) => ({
               flag: o[0], name: o[1], d: o[2], val: o[3], use: o[4], ex: null,
               deep: ((window.GIT_OPTIONS_DEEP || {})[s.name] || {})[o[0]] || null,
            })),
            actions: (window.GIT_ACTIONS || {})[s.name] || null,
            args: (window.GIT_ARGS || {})[s.name] || null,
         };
         st.options.forEach((o) => { o.role = A.optionRole('git', s.name, firstFlag(o.flag)); o.ex = gitExampleFor(st, o.flag); });
         L.stops.push(st); STOPS.push(st); BY_ID.set(st.id, st); BY_REF.set('git-' + s.name, st);
      });
   });
   const byRef = (ref) => BY_REF.get(ref) || BY_ID.get(ref) || null;
   const optionTotal = STOPS.reduce((n, s) => n + s.options.length, 0);

   /* ---------------- learned progress ---------------- */
   function paintLearned() {
      const n = [...learned].filter((id) => BY_ID.has(id)).length;
      $('#lmCount').textContent = n;
      $('#lmFill').style.strokeDasharray = `${(n / STOPS.length) * 100} 100`;
      paintTabCounts();
   }
   // tab badges: learned/total normally, number of matches while searching
   function paintTabCounts(hits) {
      ['sh', 'git'].forEach((g) => {
         const all = STOPS.filter((s) => s.galaxy === g);
         $(g === 'sh' ? '#countSh' : '#countGit').textContent = hits
            ? `${all.filter((s) => hits.has(s.id)).length} found`
            : `${all.filter((s) => learned.has(s.id)).length}/${all.length}`;
      });
   }
   function toggleLearned(id, from) {
      const on = !learned.has(id);
      if (on) learned.add(id); else learned.delete(id);
      store.set('cg-learned', [...learned]);
      paintLearned();
      $$(`[data-card="${id}"]`).forEach((c) => c.classList.toggle('is-learned', on));
      const n = map && map.nodes.get(id);
      if (n) n.g.classList.toggle('is-learned', on);
      if (on && from) { const r = from.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#2FD27A', 1.8); }
      return on;
   }

   /* ---------------- shared renderers ---------------- */
   // the name of a command, coloured by its parts (git = orange, commit = yellow)
   function nameHTML(st) {
      if (st.galaxy === 'git' && st.prefix) {
         const parts = st.prefix.split(' ');
         return parts.map((p, i) => `<span class="r-${i === 0 ? 'prog' : 'sub'}">${esc(p)}</span>`).join(' ') + ` <span class="r-${st.role}">${esc(st.name)}</span>`;
      }
      return `<span class="r-${st.role}">${esc(st.typed)}</span>`;
   }
   function flagsHTML(o) {
      return o.flag.split(', ').map((f) => `<code class="flag r-${o.role}">${esc(f)}</code>`).join('');
   }

   // a terminal block for example lines: commands are decoded, comments and output stay plain
   function exampleBlock(lines, { key = true } = {}) {
      const box = document.createElement('div');
      box.className = 'term';
      let cmds = 0;
      lines.forEach((raw) => {
         if (raw.startsWith('$ ')) {
            const el = anat(raw.slice(2), { key: key && cmds < 4, prompt: true });
            el.classList.add('term-cmd');
            box.appendChild(el);
            cmds++;
         } else {
            const p = document.createElement('div');
            p.className = raw.startsWith('# ') ? 'term-cmt' : 'term-out';
            p.textContent = raw;
            box.appendChild(p);
         }
      });
      return box;
   }

   // when a token is clicked, open the command (or the option) it belongs to
   function tokenTarget(wrap, i) {
      const toks = wrap._tokens;
      if (!toks) return null;
      const t = toks[i];
      if (t.ref && byRef(t.ref)) return { st: byRef(t.ref) };
      if (t.role === 'prog' && byRef('sh-' + t.text)) return { st: byRef('sh-' + t.text) };   // sudo and friends
      if (t.role === 'op') {
         // operators live on their own pages in the Pipes and redirects constellation
         for (const st of STOPS) {
            if (st.lineId !== 'ops') continue;
            const opt = st.options.findIndex((o) => o.flag.split(', ').includes(t.text));
            if (opt >= 0 || st.label === t.text) return { st, opt: opt >= 0 ? opt : null };
         }
         return null;
      }
      if (t.role === 'flag' || t.role === 'sub' || t.role === 'val') {
         for (let j = i - 1; j >= 0; j--) {
            const o = toks[j];
            if (o.ref && byRef(o.ref)) {
               const st = byRef(o.ref);
               const words = t.letters || [t.text.split('=')[0]];
               const opt = st.options.findIndex((op) => op.flag.split(', ').some((f) => words.includes(f)));
               return { st, opt: opt >= 0 ? opt : null };
            }
            if (o.role === 'op') break;
         }
      }
      return null;
   }
   // the full explanation behind a part of a command line, for the colour key's "Deep dive"
   function deepFor(wrap, i) {
      const t = wrap._tokens && wrap._tokens[i];
      if (!t || !['prog', 'sub', 'flag', 'op'].includes(t.role)) return null;
      const hit = tokenTarget(wrap, i);
      if (!hit) return null;
      const { st } = hit;
      const optText = (o) => o.deep || null;
      if (t.letters) {   // -czvf: one deep dive per letter
         const parts = t.letters.map((l) => {
            const o = st.options.find((op) => op.flag.split(', ').includes(l));
            return o && optText(o) ? { label: l, o } : null;
         }).filter(Boolean);
         return parts.length ? { st, parts } : null;
      }
      if (hit.opt != null) {
         const o = st.options[hit.opt];
         return o && optText(o) ? { st, opt: hit.opt, parts: [{ label: t.text.split('=')[0], o }] } : null;
      }
      // a command, a Git subcommand or an operator: its full "What it does"
      if ((t.role === 'prog' || t.role === 'op' || (t.role === 'sub' && t.ref)) && st.about) return { st, about: st.about };
      return null;
   }
   function enrichKey(wrap) {
      $$('.anat-key li', wrap).forEach((li) => {
         const d = deepFor(wrap, +li.dataset.i);
         if (!d) return;
         const body = d.parts
            ? d.parts.map((p) => `<p>${d.parts.length > 1 ? `<code class="r-${p.o.role}">${esc(p.label)}</code> ` : ''}${esc(p.o.deep)}</p>`).join('')
            : `<p>${esc(d.about)}</p>`;
         li.insertAdjacentHTML('beforeend', `<button type="button" class="key-more" aria-expanded="false"><span>Deep dive</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
            <div class="key-deep" hidden>${body}<button type="button" class="link key-open" data-open="${d.st.id}"${d.opt != null ? ` data-opt="${d.opt}"` : ''}>Open the ${esc(d.st.typed)} page</button></div>`);
      });
      return wrap;
   }
   // render a command line with its colour key and deep dives
   const anat = (line, opts) => { const el = A.render(line, opts); if (opts.key !== false) enrichKey(el); return el; };
   document.addEventListener('click', (e) => {
      const more = e.target.closest('.key-more');
      if (more) {
         const box = more.nextElementSibling;
         const open = box.hidden;
         box.hidden = !open;
         more.setAttribute('aria-expanded', String(open));
         more.querySelector('span').textContent = open ? 'Close' : 'Deep dive';
         more.closest('li').classList.toggle('is-deep', open);
         return;
      }
      const ko = e.target.closest('.key-open');
      if (ko) {
         if (ko.closest('#play')) play.close();
         openStop(ko.dataset.open, { opt: ko.dataset.opt != null ? +ko.dataset.opt : null });
      }
   });
   document.addEventListener('click', (e) => {
      const tok = e.target.closest('.anat .tok');
      if (!tok || tok.closest('.play')) return;
      const wrap = tok.closest('.anat');
      const hit = tokenTarget(wrap, +tok.dataset.i);
      if (hit && !(drawer.open && current === hit.st && hit.opt == null)) openStop(hit.st.id, { opt: hit.opt });
   });
   document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const tok = e.target.closest && e.target.closest('.anat .tok');
      if (tok) tok.click();
   });

   /* ================= 1. decoder ================= */
   // [what it does, the command]: shown in the Examples menu
   const PRESETS = [
      ['Install the build tools on Arch', 'sudo pacman -S --needed git base-devel'],
      ['Commit every tracked change', 'git commit -am "Fix the login redirect"'],
      ['Back up a folder as a .tar.gz', 'tar -czvf site-backup.tar.gz ~/site'],
      ['Count the TODOs in a project', 'grep -rn "TODO" src | wc -l'],
      ['Delete logs older than a week', 'find . -name "*.log" -mtime +7 -delete'],
      ['Show recent history as a graph', 'git log --oneline --graph -10'],
      ['Log in to a server with a key', 'ssh -i ~/.ssh/linode -p 2222 root@203.0.113.7'],
      ['Start a service now and at boot', 'sudo systemctl enable --now nginx'],
      ['Mirror a website to a server', 'rsync -avz --delete site/ deploy@trilicit.live:/var/www/site/'],
      ['Push a new branch to GitHub', 'git push -u origin feature/login'],
      ['Folder sizes, smallest first', 'du -h --max-depth=1 | sort -h > sizes.txt'],
   ];
   const decoder = $('#decoder'), dIn = $('#decoderInput'), dOut = $('#decoderOut');
   function decode() {
      const line = dIn.value.trim();
      dOut.textContent = '';
      if (!line) {
         dOut.innerHTML = '<p class="decoder-empty">Type a command above, for example <code>ls -la ~</code>, and watch it split into colours.</p>';
         $('#decoderNote').textContent = 'Parts found: 0';
         return;
      }
      const el = anat(line, { key: true, prompt: false });
      dOut.appendChild(el);
      const n = el._tokens.filter((t) => t.role !== 'sp').length;
      $('#decoderNote').textContent = `Parts found: ${n}`;
      $$('#exMenu [data-line]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.line === line)));
      if (!reduce()) $$('.tok', el).forEach((t, i) => { t.style.animationDelay = `${i * 45}ms`; t.classList.add('pop'); });
   }
   let decodeTimer = 0;
   dIn.addEventListener('input', () => { clearTimeout(decodeTimer); decodeTimer = setTimeout(decode, 140); });
   $('#decoderClear').addEventListener('click', () => { dIn.value = ''; decode(); dIn.focus(); });
   // each example is shown already split into colours
   const tint = (line) => A.analyze(line).map((t) => (t.role === 'sp' ? esc(t.text) : `<span class="r-${t.role}">${esc(t.text)}</span>`)).join('');
   $('#exMenu').innerHTML = PRESETS.map(([what, line], i) => `<button type="button" role="menuitem" class="drop-item ex-item" data-line="${esc(line)}" style="--i:${i}"><span class="ex-what">${esc(what)}</span><code class="ex-line">${tint(line)}</code></button>`).join('');
   $('#exMenu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-line]');
      if (!b) return;
      dIn.value = b.dataset.line;
      decode();
      dropOpen($('#exPop'), false);
      dIn.focus({ preventScroll: true });
   });

   /* ---------- drop-down menus: Examples, Show and Families ---------- */
   const drops = $$('.drop');
   function dropOpen(drop, open) {
      const btn = $('.drop-btn', drop), menu = $('.drop-menu', drop);
      if (open === !menu.hidden) return;
      if (open) drops.forEach((d) => d !== drop && dropOpen(d, false));
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      drop.classList.toggle('is-open', open);
      if (!open) return;
      // keep the menu on screen: open it leftwards when there's no room, then nudge it inside the edges
      // (measured from the button and the menu's layout size, because the opening animation scales the menu)
      const box = drop.getBoundingClientRect(), w = menu.offsetWidth, vw = document.documentElement.clientWidth;
      const end = box.left + w > vw - 10;
      drop.classList.toggle('to-end', end);
      const left = end ? box.right - w : box.left;
      const dx = left < 10 ? 10 - left : left + w > vw - 10 ? vw - 10 - (left + w) : 0;
      menu.style.setProperty('--dx', `${Math.round(dx)}px`);
      const bottom = box.bottom + 10 + menu.offsetHeight;
      if (bottom > innerHeight) scrollBy({ top: Math.max(0, Math.min(bottom - innerHeight + 16, box.top - 70)), behavior: reduce() ? 'auto' : 'smooth' });
      const first = $('.drop-item[aria-checked="true"], .drop-item[aria-current="true"]', menu) || $('.drop-item', menu);
      if (first) first.focus({ preventScroll: true });
   }
   document.addEventListener('click', (e) => {
      const btn = e.target.closest('.drop-btn');
      if (btn) { const d = btn.closest('.drop'); dropOpen(d, $('.drop-menu', d).hidden); return; }
      if (!e.target.closest('.drop-menu')) drops.forEach((d) => dropOpen(d, false));
   });
   drops.forEach((d) => {
      // arrow keys move through the items; tabbing out closes the menu
      $('.drop-menu', d).addEventListener('keydown', (e) => {
         const items = $$('.drop-item', d), i = items.indexOf(document.activeElement);
         const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
         if (to == null || !items.length) return;
         e.preventDefault();
         items[(to + items.length) % items.length].focus();
      });
      d.addEventListener('focusout', (e) => { if (e.relatedTarget && !d.contains(e.relatedTarget)) dropOpen(d, false); });
   });
   function closeDrops() {
      const d = drops.find((x) => x.classList.contains('is-open'));
      if (!d) return false;
      dropOpen(d, false);
      $('.drop-btn', d).focus({ preventScroll: true });
      return true;
   }

   // the colour key: hover or click a role to light up every part with that colour
   const ROLE_ORDER = ['prog', 'sub', 'flag', 'val', 'arg', 'op', 'cmt'];
   const SAMPLE = { prog: 'ls, git, sudo', sub: 'commit, start', flag: '-l, --all', val: '644, "msg"', arg: 'file.txt, origin', op: '| > &&', cmt: '# note' };
   $('#roles').innerHTML = ROLE_ORDER.map((r, i) => `<li style="--i:${i}"><button type="button" class="role-chip r-${r}" data-role="${r}" aria-pressed="false"><i class="key-dot"></i><b>${A.ROLES[r].label}</b><code>${esc(SAMPLE[r])}</code><span>${esc(A.ROLES[r].help)}</span></button></li>`).join('');
   let stickyRole = null;
   // the flower's centre reads out whichever petal you're on
   const kfRead = $('#kfRead');
   let kfShown;
   function readRole(r) {
      if (r === kfShown) return;
      kfShown = r;
      kfRead.className = 'kf-read' + (r ? ' r-' + r : '');
      const pick = kf.classList.contains('is-strip') ? 'Pick a colour' : 'Pick a petal';
      kfRead.innerHTML = r ? `<b>${esc(A.ROLES[r].label)}</b><code>${esc(SAMPLE[r])}</code><span>${esc(A.ROLES[r].help)}</span>` : `<b>${pick}</b><span>Each colour is one job a part of a command can do.</span>`;
      kfRead.classList.remove('is-swap'); void kfRead.offsetWidth; kfRead.classList.add('is-swap');
   }
   // stacked under the decoder (narrow screens, or with a command page docked beside it)
   // the flower folds into a slim strip of seven glowing pills and a read-out line
   const kf = $('.keyflower'), kfNarrow = matchMedia('(max-width: 1099px)');
   function kfMode() {
      const strip = kfNarrow.matches || document.body.classList.contains('has-drawer');
      if (strip === kf.classList.contains('is-strip')) return;
      kf.classList.toggle('is-strip', strip);
      kfShown = undefined;
      readRole(stickyRole);
   }
   kfNarrow.addEventListener('change', kfMode);
   kfMode();
   readRole(null);
   $('#roles').addEventListener('pointerover', (e) => { const b = e.target.closest('.role-chip'); if (b) readRole(b.dataset.role); });
   $('#roles').addEventListener('focusin', (e) => { const b = e.target.closest('.role-chip'); if (b) { readRole(b.dataset.role); lightRole(b.dataset.role); } });
   $('#roles').addEventListener('pointerleave', () => readRole(stickyRole));
   $('#roles').addEventListener('focusout', () => { readRole(stickyRole); lightRole(stickyRole); });
   const lightRole = (r) => { if (r) decoder.dataset.hl = r; else delete decoder.dataset.hl; };
   $('#roles').addEventListener('pointerover', (e) => { const b = e.target.closest('.role-chip'); if (b) lightRole(b.dataset.role); });
   $('#roles').addEventListener('pointerleave', () => lightRole(stickyRole));
   $('#roles').addEventListener('click', (e) => {
      const b = e.target.closest('.role-chip');
      if (!b) return;
      stickyRole = stickyRole === b.dataset.role ? null : b.dataset.role;
      $$('.role-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.role === stickyRole)));
      lightRole(stickyRole);
      readRole(stickyRole || b.dataset.role);
   });
   decode();

   /* ================= 2. star map ================= */
   const svg = $('#galaxy');
   // shorter constellation names for the map (the guide keeps the full official names)
   const MAP_SHORT = { 'anc-manip': 'Manipulators', 'anc-interrog': 'Interrogators', others: 'Working with others', 'll-manip': 'Low-level manipulators', 'll-interrog': 'Low-level interrogators',
      syncing: 'Syncing', helpers: 'Internal helpers', interfaces: 'Interfaces', formats: 'File formats', external: 'Extras', porcelain: 'Main porcelain' };
   const mapLines = (list) => list.map((L) => Object.assign({}, L, { short: MAP_SHORT[L.id] || L.short || L.name }));
   const GALAXIES = [
      { key: 'sh', title: 'Terminal jungle', coreLabel: '$ shell', lines: mapLines(LINES.sh), palette: ['#FF7A1A', '#FACC15', '#19E3D0'], coreColor: '#FF7A1A', coreGlow: 'gl-prog', coreFill: 'co-prog' },
      { key: 'git', title: 'Git jungle', coreLabel: 'git', lines: mapLines(LINES.git), palette: ['#FACC15', '#2FD27A', '#19E3D0'], coreColor: '#FACC15', coreGlow: 'gl-sub', coreFill: 'co-sub' },
   ];
   const map = G.build(svg, STOPS, GALAXIES);
   map.nodes.forEach((n, id) => { if (learned.has(id)) n.g.classList.add('is-learned'); });
   let hintTimer = 0;
   const Z = G.zoomable(svg, {
      minScale: 0.03, maxScale: 6,
      onChange: (s) => {
         svg.style.setProperty('--k', (1 / s).toFixed(4));
         svg.dataset.z = s < 0.1 ? '0' : s < 0.3 ? '1' : s < 0.7 ? '2' : '3';
         if (pcardAt) placeSoon();   // the option pop-out follows its planet
      },
      onWheelHint: () => {
         const h = $('#mapHint');
         h.hidden = false;
         clearTimeout(hintTimer);
         hintTimer = setTimeout(() => { h.hidden = true; }, 1800);
      },
   });
   const narrow = () => $('#mapWrap').clientWidth < 700;
   const drawerPx = () => (drawer.open && window.innerWidth > 700 && window.innerWidth < 1100 ? drawer.offsetWidth : 0);
   const flyAll = (animate) => { const [x0, y0, x1, y1] = map.bounds; Z.fitBox(x0, y0, x1, y1, animate, drawerPx()); };
   const flyGalaxy = (key, animate = true) => {
      const [x0, y0, x1, y1] = map.galaxies[key].box;
      if (narrow()) Z.fitBox(x0 + 520, y0 + 60, x0 + 1700, y1, animate, drawerPx());   // phones: the heart and the first vines, readable
      else Z.fitBox(x0, y0, x1, y1, animate, drawerPx());
   };
   requestAnimationFrame(() => { if (narrow()) flyGalaxy('sh', false); else flyAll(false); });

   let selected = null;
   const hud = $('#hud');
   function selectStar(id, { fly = true } = {}) {
      const n = map.nodes.get(id);
      const st = BY_ID.get(id);
      if (!n || !st) return;
      if (selected && map.nodes.get(selected)) map.nodes.get(selected).g.classList.remove('is-selected');
      selected = id;
      n.g.classList.add('is-selected');
      svg.classList.add('has-sel');
      $$('.c-line.is-on, .const-label.is-on', svg).forEach((x) => x.classList.remove('is-on'));
      $$(`[data-key="${n.key}"]`, svg).forEach((x) => { if (!x.classList.contains('star')) x.classList.add('is-on'); });
      hidePcard();
      const RO = G.showSystem(map, id, {
         onPlanet: (sid, i) => showPcard(sid, i),
         onHover: (g, o) => hudPlanet(st, o),
      });
      showHud(st);
      // keep the system clear of the info card: beside it on wide maps, above it on phones
      const pad = narrow() ? { bottom: hud.offsetHeight + 16 } : { left: hud.offsetWidth + 28, right: drawerPx() };
      if (fly) Z.fitCircle(n.x, n.y, (RO || n.R + 40) * 1.6 + 80, true, pad);
   }
   function clearStar() {
      if (selected && map.nodes.get(selected)) map.nodes.get(selected).g.classList.remove('is-selected');
      selected = null;
      svg.classList.remove('has-sel');
      $$('.is-on', svg).forEach((x) => x.classList.remove('is-on'));
      G.clearSystem(map);
      hidePcard();
      hud.hidden = true;
   }
   function showHud(st) {
      const cmds = st.example.filter((l) => l.startsWith('$ '));
      const ex = cmds.find((l) => (' ' + l + ' ').includes(' ' + (st.label || st.name) + ' ')) || cmds[0];
      hud.innerHTML = `
         <div class="hud-top"><span class="const-chip" style="--c:${st.line.nebula}">${esc(st.line.code)} ${esc(st.line.short || st.line.name)}</span><span class="lvl lv-${st.level}">${LEVEL[st.level]}</span>
         <button type="button" class="icon-btn hud-close" aria-label="Close this command"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
         <h3 class="hud-name">${nameHTML(st)}</h3>
         <p class="hud-desc">${esc(st.desc)}</p>
         <div class="hud-ex"></div>
         <p class="hud-planet" id="hudPlanet">${st.options.length ? `${st.options.length} option${st.options.length === 1 ? '' : 's'} sprouting around it. Point at one to preview it, tap it for the full explanation.` : 'No options to orbit: this one is all about its arguments.'}</p>
         <div class="hud-actions"><button type="button" class="btn primary fx-big" data-open="${st.id}">Open the full guide</button>
         <button type="button" class="btn ghost" data-learn="${st.id}">${learned.has(st.id) ? 'Learned' : 'Mark learned'}</button></div>`;
      if (ex) hud.querySelector('.hud-ex').appendChild(A.render(ex.slice(2), { key: false, prompt: true }));
      hud.hidden = false;
   }
   function hudPlanet(st, o) {
      const p = $('#hudPlanet');
      if (!p) return;
      if (!o) { p.textContent = `${st.options.length} options sprouting around it. Point at one to preview it, tap it for the full explanation.`; return; }
      p.innerHTML = `${flagsHTML(o)} <b>${esc(o.name)}</b>: ${esc(o.d)}`;
   }
   hud.addEventListener('click', (e) => {
      if (e.target.closest('.hud-close')) { clearStar(); return; }
      const open = e.target.closest('[data-open]');
      if (open) { openStop(open.dataset.open); return; }
      const l = e.target.closest('[data-learn]');
      if (l) { const on = toggleLearned(l.dataset.learn, l); l.textContent = on ? 'Learned' : 'Mark learned'; }
   });

   /* ---------- the option pop-out: click a planet to read its full explanation right on the map ---------- */
   const pcard = document.createElement('aside');
   pcard.className = 'pcard';
   pcard.hidden = true;
   pcard.setAttribute('role', 'dialog');
   pcard.setAttribute('aria-label', 'Option details');
   $('#mapWrap').appendChild(pcard);
   let pcardAt = null;
   function showPcard(id, i) {
      const st = BY_ID.get(id);
      const o = st && st.options[i];
      if (!o) return;
      const n = st.options.length;
      pcardAt = { id, i };
      pcard.style.setProperty('--c', ROLE_COLOR[o.role] || ROLE_COLOR.flag);
      pcard.innerHTML = `
         <div class="pcard-top">
            <span class="pcard-of"><b>${nameHTML(st)}</b> option ${i + 1} of ${n}</span>
            <button type="button" class="icon-btn pcard-close" aria-label="Close this option"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
         </div>
         <div class="pcard-head">${flagsHTML(o)}<span class="opt-name">${esc(o.name)}</span><span class="opt-role r-${o.role}">${roleLabel(o.role)}</span></div>
         <div class="pcard-body">
            <p class="pcard-deep">${esc(o.deep || o.d)}</p>
            ${o.val ? `<p class="opt-val"><span class="r-val">Takes a value:</span> ${esc(o.val)}</p>` : ''}
            <div class="pcard-ex"></div>
            ${o.use ? `<p class="opt-use"><b>Real use</b> ${esc(o.use)}</p>` : ''}
         </div>
         <div class="pcard-actions">
            ${n > 1 ? `<button type="button" class="icon-btn" data-pstep="-1" aria-label="Previous option"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
            <button type="button" class="icon-btn" data-pstep="1" aria-label="Next option"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : ''}
            <button type="button" class="btn primary fx-big" data-popen>Open in the guide</button>
         </div>`;
      pcard.querySelector('.pcard-ex').appendChild(optionExample(st, o, { key: false }));
      pcard.hidden = false;
      $$('.planet', svg).forEach((p) => p.classList.toggle('is-active', +p.dataset.opt === i));
      placePcard();
   }
   function hidePcard() {
      if (pcard.hidden) return;
      pcard.hidden = true;
      pcardAt = null;
      $('#mapWrap').classList.remove('has-sheet');
      A.hideTip();
      $$('.planet.is-active', svg).forEach((p) => p.classList.remove('is-active'));
   }
   // beside the planet, on the side facing away from its star; a bottom sheet on phones
   function placePcard() {
      if (pcard.hidden || !pcardAt) return;
      const sheet = narrow();
      pcard.classList.toggle('is-sheet', sheet);
      $('#mapWrap').classList.toggle('has-sheet', sheet);
      if (sheet) { pcard.style.left = pcard.style.top = ''; return; }
      const planet = svg.querySelector(`.planet[data-opt="${pcardAt.i}"]`);
      const star = map.nodes.get(pcardAt.id);
      if (!planet || !star) { hidePcard(); return; }
      const W = $('#mapWrap').getBoundingClientRect();
      const r = planet.querySelector('.planet-body').getBoundingClientRect();
      const lab = planet.querySelector('.planet-label').getBoundingClientRect();
      const sr = star.g.querySelector('.body').getBoundingClientRect();
      const w = pcard.offsetWidth, h = pcard.offsetHeight;
      const py = r.top + r.height / 2 - W.top;
      const rightEdge = Math.max(r.right, lab.right) - W.left, leftEdge = Math.min(r.left, lab.left) - W.left;
      const right = r.left + r.width / 2 >= sr.left + sr.width / 2;
      let x = right ? rightEdge + 16 : leftEdge - w - 16;
      if (x + w > W.width - 12 || x < 12) x = right ? leftEdge - w - 16 : rightEdge + 16;   // flip when it doesn't fit
      x = Math.max(12, Math.min(W.width - w - 12, x));
      const y = Math.max(70, Math.min(W.height - h - 12, py - h / 2));
      pcard.style.left = `${x}px`;
      pcard.style.top = `${y}px`;
   }
   let placeRaf = 0;
   const placeSoon = () => { cancelAnimationFrame(placeRaf); placeRaf = requestAnimationFrame(placePcard); };
   window.addEventListener('resize', placeSoon);
   pcard.addEventListener('click', (e) => {
      if (!pcardAt) return;
      if (e.target.closest('.pcard-close')) { hidePcard(); return; }
      const step = e.target.closest('[data-pstep]');
      if (step) {
         const st = BY_ID.get(pcardAt.id);
         showPcard(pcardAt.id, (pcardAt.i + +step.dataset.pstep + st.options.length) % st.options.length);
         return;
      }
      if (e.target.closest('[data-popen]')) { const { id, i } = pcardAt; openStop(id, { opt: i }); }
   });
   pcard.addEventListener('keydown', (e) => {
      if (!pcardAt || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.target.closest('input')) return;
      const st = BY_ID.get(pcardAt.id);
      showPcard(pcardAt.id, (pcardAt.i + (e.key === 'ArrowRight' ? 1 : -1) + st.options.length) % st.options.length);
      pcard.querySelector(`[data-pstep="${e.key === 'ArrowRight' ? 1 : -1}"]`)?.focus();
   });

   svg.addEventListener('click', (e) => {
      if (Z.wasDrag()) return;
      if (e.target.closest('.planet')) return;
      const star = e.target.closest('.star');
      if (star) {
         if (star.dataset.id === selected) openStop(selected);
         else selectStar(star.dataset.id);
         return;
      }
      const cl = e.target.closest('.const-label');
      if (cl) { const c = map.clusters.get(cl.dataset.key); if (c) { clearStar(); Z.fitCircle(c.cx, c.cy, c.cr + 60, true, drawerPx()); } return; }
      const core = e.target.closest('.core, .galaxy-title');
      if (core) { clearStar(); flyGalaxy(core.dataset.galaxy); return; }
      clearStar();
   });
   // hover a star: its name floats up even when zoomed out
   const starTip = document.createElement('div');
   starTip.className = 'star-tip';
   starTip.hidden = true;
   $('#mapWrap').appendChild(starTip);
   svg.addEventListener('pointerover', (e) => {
      const star = e.target.closest('.star');
      if (!star) return;
      const st = BY_ID.get(star.dataset.id);
      starTip.innerHTML = `<b>${nameHTML(st)}</b><span>${esc(st.desc)}</span>`;
      starTip.hidden = false;
      const r = star.querySelector('.body').getBoundingClientRect();
      const w = $('#mapWrap').getBoundingClientRect();
      starTip.style.left = `${Math.min(w.width - 250, Math.max(8, r.left - w.left + r.width / 2 - 110))}px`;
      starTip.style.top = `${Math.max(8, r.top - w.top - 64)}px`;
   });
   svg.addEventListener('pointerout', (e) => { if (e.target.closest('.star') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.star'))) starTip.hidden = true; });
   svg.addEventListener('pointerdown', () => { starTip.hidden = true; });

   $('.map-btns').addEventListener('click', (e) => {
      const b = e.target.closest('[data-fly]');
      if (!b) return;
      clearStar();
      if (b.dataset.fly === 'all') flyAll(true); else flyGalaxy(b.dataset.fly);
   });
   $('.map-zoom').addEventListener('click', (e) => {
      const b = e.target.closest('[data-zoom]');
      if (b) Z.zoomBy(b.dataset.zoom === 'in' ? 1.6 : 1 / 1.6);
   });

   // search on the map: matching stars glow, Enter flies to the best one
   const matchStops = (q) => {
      q = q.trim().toLowerCase();
      if (!q) return [];
      const score = (s) => {
         const n = s.name.toLowerCase(), t = s.typed.toLowerCase();
         if (n === q || t === q || (s.label && s.label === q)) return 100;
         if (n.startsWith(q)) return 80;
         if (s.options.some((o) => o.flag.toLowerCase().split(', ').includes(q))) return 60;
         if (n.includes(q)) return 50;
         if (s.desc.toLowerCase().includes(q)) return 30;
         if (s.options.some((o) => (o.flag + ' ' + o.name).toLowerCase().includes(q))) return 20;
         if ((s.story || '').toLowerCase().includes(q) || (s.about || '').toLowerCase().includes(q)) return 10;
         return 0;
      };
      const words = q.split(/\s+/).filter(Boolean);
      if (words.length > 1) {
         // several words: every word has to show up somewhere on the command's page
         const hay = (s) => s._hay || (s._hay = [s.typed, s.desc, s.story, s.about, s.tip, ...s.options.map((o) => `${o.flag} ${o.name} ${o.deep || o.d} ${o.use || ''}`)].join(' ').toLowerCase());
         return STOPS.filter((s) => words.every((w) => hay(s).includes(w)))
            .map((s) => [s, (s.desc.toLowerCase().includes(q) ? 50 : 0) + words.filter((w) => s.desc.toLowerCase().includes(w) || s.name.toLowerCase().includes(w)).length * 10])
            .sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      }
      return STOPS.map((s) => [s, score(s)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
   };
   const mapFind = $('#mapFind');
   mapFind.addEventListener('input', () => {
      const hits = new Set(matchStops(mapFind.value).map((s) => s.id));
      svg.classList.toggle('is-searching', !!mapFind.value.trim());
      map.nodes.forEach((n, id) => n.g.classList.toggle('is-hit', hits.has(id)));
   });
   mapFind.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const best = matchStops(mapFind.value)[0];
      if (best) selectStar(best.id);
   });

   /* ================= 3. guide ================= */
   let tab = store.get('cg-tab', 'sh'), level = 'all', query = '';
   if (tab !== 'sh' && tab !== 'git') tab = 'sh';
   const guideList = $('#guideList');
   function card(st) {
      const lit = learned.has(st.id) ? ' is-learned' : '';
      return `<button type="button" class="card${lit}" data-card="${st.id}" style="--c:${ROLE_COLOR[st.role]}">
         <span class="card-name">${nameHTML(st)}</span>
         <span class="card-desc">${esc(st.desc)}</span>
         <span class="card-meta"><i class="dot lv-${st.level}" title="${LEVEL[st.level]}"></i>${LEVEL[st.level]}${st.options.length ? `<span class="card-opts">${st.options.length} option${st.options.length === 1 ? '' : 's'}</span>` : ''}</span>
         <span class="card-check" aria-label="${lit ? 'Learned' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      </button>`;
   }
   function renderGuide() {
      $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
      guideList.setAttribute('aria-labelledby', 'tab-' + tab);
      $$('#showMenu [data-level]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.level === level)));
      const pick = $(`#showMenu [data-level="${level}"]`);
      $('#showLabel').textContent = pick.dataset.short || pick.querySelector('b').textContent;
      $('#showPop').classList.toggle('is-set', level !== 'all');
      const hits = query.trim() ? new Set(matchStops(query).map((s) => s.id)) : null;
      paintTabCounts(hits);
      const ok = (s) => (!hits || hits.has(s.id)) && (level === 'all' || (level === 'todo' ? !learned.has(s.id) : s.level === level));
      let shown = 0;
      const html = LINES[tab].map((L) => {
         const list = L.stops.filter(ok);
         if (!list.length) return '';
         shown += list.length;
         return `<section class="group" id="c-${tab}-${slug(L.id)}" style="--c:${L.nebula}">
            <header class="group-head"><span class="group-code">${esc(L.code)}</span><h3>${esc(L.name)}</h3><p>${esc(L.blurb || '')}</p></header>
            <div class="cards">${list.map(card).join('')}</div></section>`;
      }).join('');
      guideList.innerHTML = html;
      $('#guideEmpty').hidden = shown > 0;
      // the Families menu lists only the families that have something to show, with how many
      $('#famMenu').innerHTML = LINES[tab].map((L) => [L, L.stops.filter(ok).length]).filter(([, n]) => n).map(([L, n], i) =>
         `<a class="drop-item fam-item" href="#c-${tab}-${slug(L.id)}" style="--c:${L.nebula};--i:${i}"><span class="fam-code">${esc(L.code)}</span><b>${esc(L.short || L.name)}</b><em>${n}</em></a>`).join('')
         || '<p class="fam-none">Nothing matches right now.</p>';
   }
   $('.tabs[aria-label="Galaxy"]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      tab = b.dataset.tab;
      store.set('cg-tab', tab);
      renderGuide();
   });
   $('.tabs[aria-label="Galaxy"]').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      tab = tab === 'sh' ? 'git' : 'sh';
      renderGuide();
      $(`#tab-${tab}`).focus();
   });
   $('#showMenu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-level]');
      if (!b) return;
      level = b.dataset.level;
      renderGuide();
      dropOpen($('#showPop'), false);
      $('#showPop .drop-btn').focus({ preventScroll: true });
   });
   const guideFind = $('#guideFind');
   let findTimer = 0;
   guideFind.addEventListener('input', () => {
      clearTimeout(findTimer);
      findTimer = setTimeout(() => {
         query = guideFind.value;
         // jump to the galaxy that has the best match
         const best = matchStops(query)[0];
         if (best && !LINES[tab].some((L) => L.stops.includes(best))) tab = best.galaxy;
         renderGuide();
      }, 120);
   });
   $('#famMenu').addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      dropOpen($('#famPop'), false);
      const t = document.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      t.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
      // the family you jumped to flashes once so you can see where you landed
      t.classList.remove('is-landed'); void t.offsetWidth; t.classList.add('is-landed');
      t.setAttribute('tabindex', '-1');   // so the next Tab carries on from this family
      t.focus({ preventScroll: true });
   });
   guideList.addEventListener('click', (e) => {
      const c = e.target.closest('[data-card]');
      if (c) openStop(c.dataset.card);
   });
   $('#topSearch').addEventListener('click', () => openPalette());

   /* ================= 4. the command drawer ================= */
   const drawer = $('#drawer');
   let current = null;
   function order(st) { return STOPS.filter((s) => s.galaxy === st.galaxy); }

   // an option's example: a real line from the data, or the shape of the command, with the option itself lit up
   function optionExample(st, o, { key = false } = {}) {
      if (o.ex) {
         const r = anat(o.ex, { key, prompt: true });
         const spell = o.flag.split(', ');
         $$('.tok', r).forEach((t) => {
            const tk = r._tokens[t.dataset.i];
            const w = tk.text.split('=')[0];
            if (spell.includes(w) || (tk.letters && tk.letters.some((x) => spell.includes(x)))) {
               t.classList.add('is-focus');
               // the card already explains this option in full, so its own key line skips the deep dive
               $$(`.anat-key li[data-i="${t.dataset.i}"] :is(.key-more, .key-deep)`, r).forEach((n) => n.remove());
            }
         });
         return r;
      }
      // no example in the data: show the shape of it, coloured the same way
      const pre = st.galaxy === 'git' ? `${st.prefix ? '<span class="tok r-prog">git</span> ' : ''}<span class="tok r-${st.role}">${esc(st.name)}</span>` : `<span class="tok r-${st.role}">${esc(st.typed)}</span>`;
      const box = document.createElement('div');
      box.className = 'anat syntax';
      box.innerHTML = `<div class="anat-line"><span class="anat-prompt" aria-hidden="true">$</span>${pre} <span class="tok r-${o.role} is-focus">${esc(firstFlag(o.flag))}</span>${o.val ? ` <span class="tok r-val">‹${esc(o.val)}›</span>` : ''}</div><span class="syntax-note">Shape of the command</span>`;
      return box;
   }
   const roleLabel = (r) => (A.ROLES[r] ? A.ROLES[r].label : 'Option');

   // option cards fold open: the one-line summary always shows, the deep dive on demand
   let optsOpen = store.get('cg-opts-open', false) === true;
   function optionCard(st, o, i, open) {
      const el = document.createElement('article');
      el.className = 'opt' + (open ? ' is-open' : '');
      el.dataset.opt = i;
      el.style.setProperty('--c', ROLE_COLOR[o.role] || ROLE_COLOR.flag);
      const bodyId = `ob-${st.id}-${i}`;
      el.innerHTML = `
         <button type="button" class="opt-toggle" aria-expanded="${open}" aria-controls="${bodyId}">
            <span class="opt-head">${flagsHTML(o)}<span class="opt-name">${esc(o.name)}</span><span class="opt-role r-${o.role}">${roleLabel(o.role)}</span></span>
            <span class="opt-sum">${esc(o.d)}</span>
            <span class="opt-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>
         </button>
         <div class="opt-body" id="${bodyId}"${open ? '' : ' hidden'}>
            ${o.deep && o.deep !== o.d ? `<p class="opt-deep">${esc(o.deep)}</p>` : ''}
            ${o.val ? `<p class="opt-val"><span class="r-val">Takes a value:</span> ${esc(o.val)}</p>` : ''}
            <div class="opt-ex"></div>
            ${o.use ? `<p class="opt-use"><b>Real use</b> ${esc(o.use)}</p>` : ''}
         </div>`;
      el.querySelector('.opt-ex').appendChild(optionExample(st, o, { key: true }));
      return el;
   }
   function setOptOpen(card, open) {
      card.classList.toggle('is-open', open);
      card.querySelector('.opt-toggle').setAttribute('aria-expanded', String(open));
      card.querySelector('.opt-body').hidden = !open;
   }
   function paintOptAll() {
      const b = drawer.querySelector('.opt-all');
      if (!b) return;
      b.setAttribute('aria-pressed', String(optsOpen));
      b.querySelector('span').textContent = optsOpen ? 'Collapse all' : 'Expand all';
   }

   function renderDrawer(st) {
      const list = order(st);
      const idx = list.indexOf(st);
      const prev = list[(idx - 1 + list.length) % list.length], next = list[(idx + 1) % list.length];
      const isL = learned.has(st.id);
      const about = st.about || (st.role === 'arg'
         ? `${st.desc}. This is a guide page rather than a command: open it in your terminal with git help ${st.name}, or read it online with the link at the bottom.`
         : `${st.desc}. It lives in the ${st.line.name} constellation: ${(st.line.blurb || '').replace(/^./, (c) => c.toLowerCase())}`);
      drawer.style.setProperty('--c', st.line.nebula);
      drawer.innerHTML = `
         <div class="d-head">
            <div class="d-crumbs"><span class="const-chip" style="--c:${st.line.nebula}">${esc(st.line.code)} ${esc(st.line.short || st.line.name)}</span><span class="lvl lv-${st.level}">${LEVEL[st.level]}</span><span class="d-gal">${st.galaxy === 'git' ? 'Git jungle' : 'Terminal jungle'}</span></div>
            <button type="button" class="icon-btn d-close" aria-label="Close the guide panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
            <h2 id="dTitle" class="d-name" tabindex="-1">${nameHTML(st)}</h2>
            <p class="d-desc">${esc(st.desc)}</p>
            <div class="d-actions">
               <button type="button" class="btn ${isL ? 'is-on' : ''}" data-learn="${st.id}" aria-pressed="${isL}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${isL ? 'Learned' : 'Mark learned'}</span></button>
               <button type="button" class="btn ghost" data-show="${st.id}">Show on map</button>
               <span class="d-nav"><button type="button" class="icon-btn" data-go="${prev.id}" aria-label="Previous: ${esc(prev.typed)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="icon-btn" data-go="${next.id}" aria-label="Next: ${esc(next.typed)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></span>
            </div>
         </div>
         <nav class="d-jump" aria-label="On this page">
            <a href="#ds-about" data-jump="ds-about">Overview</a><a href="#ds-story" data-jump="ds-story">Real-life use</a><a href="#ds-ex" data-jump="ds-ex">Example</a>${st.options.length ? `<a href="#ds-opts" data-jump="ds-opts">Options <span class="count">${st.options.length}</span></a>` : ''}${st.tip ? '<a href="#ds-tip" data-jump="ds-tip">Pro tip</a>' : ''}
         </nav>
         <div class="d-body" id="dBody">
            <section class="d-sec" id="ds-about"><h3>What it does</h3><p>${esc(about)}</p>
               ${st.args ? `<p class="d-args"><span class="r-arg">Arguments:</span> ${esc(st.args)}</p>` : ''}
               ${st.actions ? `<div class="d-actions-list"><h4>Its own actions</h4><p>${Object.keys(st.actions).map((a) => `<code class="r-sub" title="${esc(st.actions[a])}">${esc(a)}</code>`).join(' ')}</p></div>` : ''}
            </section>
            <section class="d-sec d-story" id="ds-story"><h3>Real-life use</h3><p>${esc(st.story)}</p></section>
            <section class="d-sec" id="ds-ex"><h3>Read the example</h3><p class="d-help">Hover or tap any coloured part. Its explanation lights up in the same colour. Click a command or option to jump to its page.</p><div class="d-ex"></div></section>
            ${st.options.length ? `<section class="d-sec" id="ds-opts"><div class="opt-top"><h3>Options <span class="count">${st.options.length}</span></h3>
               <button type="button" class="btn ghost small opt-all" aria-pressed="${optsOpen}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8l5 5 5-5M7 14l5 5 5-5"/></svg><span>${optsOpen ? 'Collapse all' : 'Expand all'}</span></button>
               ${st.options.length > 6 ? '<input type="search" class="opt-find" placeholder="Filter options" aria-label="Filter this command\'s options" spellcheck="false">' : ''}</div>
               <p class="d-help">Open any option for its deep dive: what it really does, when to use it, a decoded example and a real use.</p><div class="opts"></div></section>` : ''}
            ${st.tip ? `<section class="d-sec d-tip" id="ds-tip"><h3>Pro tip</h3><p>${esc(st.tip)}</p></section>` : ''}
            <p class="d-docs"><a href="${esc(st.docs[0])}" target="_blank" rel="noopener">${esc(st.docs[1])}</a></p>
         </div>`;
      if (st.actions) {
         const box = drawer.querySelector('.d-actions-list');
         box.insertAdjacentHTML('beforeend', `<ul>${Object.entries(st.actions).map(([a, d]) => `<li><code class="r-sub">${esc(a)}</code> ${esc(d)}</li>`).join('')}</ul>`);
         box.querySelector('p').remove();
      }
      drawer.querySelector('.d-ex').appendChild(exampleBlock(st.example));
      requestAnimationFrame(paintJump);
      const opts = drawer.querySelector('.opts');
      if (opts) st.options.forEach((o, i) => opts.appendChild(optionCard(st, o, i, optsOpen)));
      const of = drawer.querySelector('.opt-find');
      if (of) of.addEventListener('input', () => {
         const q = of.value.trim().toLowerCase();
         $$('.opt', opts).forEach((c, i) => {
            const o = st.options[i];
            const hit = !q || `${o.flag} ${o.name} ${o.d} ${o.deep || ''} ${o.use || ''}`.toLowerCase().includes(q);
            c.hidden = !hit;
            // while filtering, open the matches so the words you searched for are visible
            setOptOpen(c, q ? hit : optsOpen);
         });
      });
   }

   function openStop(id, { opt = null, focus = true } = {}) {
      const st = BY_ID.get(id);
      if (!st) return;
      current = st;
      remember(st.id);
      renderDrawer(st);
      if (!drawer.open) keepPlace(() => { drawer.show(); document.body.classList.add('has-drawer'); kfMode(); });
      try { history.replaceState(null, '', '#' + st.id); } catch (e) { /* sandboxed */ }
      const body = $('#dBody');
      if (opt != null) {
         const c = drawer.querySelector(`.opt[data-opt="${opt}"]`);
         if (c) {
            setOptOpen(c, true);
            requestAnimationFrame(() => {
               c.scrollIntoView({ block: 'start', behavior: reduce() ? 'auto' : 'smooth' });
               c.classList.add('is-flash');
               setTimeout(() => c.classList.remove('is-flash'), 1600);
               setTimeout(() => { const r = c.getBoundingClientRect(); FX.burst(r.left + 40, r.top + 24, ROLE_COLOR[st.options[opt].role]); }, reduce() ? 0 : 380);
            });
         }
      } else body.scrollTop = 0;
      if (focus) $('#dTitle').focus({ preventScroll: true });
      if (map.nodes.has(id) && selected !== id) selectStar(id, { fly: isMapVisible() });
   }
   // the page narrows when the drawer docks: keep whatever you were looking at in place
   function keepPlace(change) {
      const wrap = $('#mapWrap');
      const anchor = isMapVisible() ? wrap : ($$('.card:focus, .card:hover')[0] || [...document.querySelectorAll('.group, .hero, .sec-head')].find((x) => x.getBoundingClientRect().bottom > 80));
      const before = anchor ? anchor.getBoundingClientRect().top : 0;
      change();
      if (anchor) {
         const diff = anchor.getBoundingClientRect().top - before;
         if (Math.abs(diff) > 1) window.scrollTo({ top: window.scrollY + diff, behavior: 'instant' });
      }
   }
   function closeDrawer() {
      if (!drawer.open) return;
      keepPlace(() => { drawer.close(); document.body.classList.remove('has-drawer'); kfMode(); });
      A.hideTip();
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sandboxed */ }
   }
   const isMapVisible = () => { const r = $('#mapWrap').getBoundingClientRect(); return r.bottom > 80 && r.top < window.innerHeight - 80; };

   drawer.addEventListener('click', (e) => {
      if (e.target.closest('.d-close')) { closeDrawer(); return; }
      const tog = e.target.closest('.opt-toggle');
      if (tog) { const card = tog.closest('.opt'); setOptOpen(card, !card.classList.contains('is-open')); return; }
      const all = e.target.closest('.opt-all');
      if (all) {
         optsOpen = !optsOpen;
         store.set('cg-opts-open', optsOpen);
         $$('.opt', drawer).forEach((c) => { if (!c.hidden) setOptOpen(c, optsOpen); });
         paintOptAll();
         return;
      }
      const go = e.target.closest('[data-go]');
      if (go) { openStop(go.dataset.go); return; }
      const l = e.target.closest('[data-learn]');
      if (l) {
         const on = toggleLearned(l.dataset.learn, l);
         l.classList.toggle('is-on', on);
         l.setAttribute('aria-pressed', String(on));
         l.querySelector('span').textContent = on ? 'Learned' : 'Mark learned';
         return;
      }
      const jump = e.target.closest('[data-jump]');
      if (jump) {
         e.preventDefault();
         const sec = document.getElementById(jump.dataset.jump), body = $('#dBody');
         if (sec) body.scrollTo({ top: sec.offsetTop - body.offsetTop - 8, behavior: reduce() ? 'auto' : 'smooth' });
         return;
      }
      const show = e.target.closest('[data-show]');
      if (show) {
         $('#map').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
         setTimeout(() => selectStar(show.dataset.show), reduce() ? 0 : 420);
      }
   });
   drawer.addEventListener('cancel', (e) => { e.preventDefault(); closeDrawer(); });
   function paintJump() {
      const body = $('#dBody');
      if (!body) return;
      const top = body.scrollTop + 40;
      let at = null;
      $$('.d-sec[id]', body).forEach((sec) => { if (sec.offsetTop - body.offsetTop <= top) at = sec.id; });
      if (body.scrollTop > 0 && body.scrollTop + body.clientHeight >= body.scrollHeight - 4) { const all = $$('.d-sec[id]', body); if (all.length) at = all[all.length - 1].id; }
      $$('.d-jump a', drawer).forEach((a) => a.classList.toggle('is-on', a.dataset.jump === (at || 'ds-about')));
   }
   drawer.addEventListener('scroll', (e) => { if (e.target.id === 'dBody') paintJump(); }, true);

   /* ================= 5. games ================= */
   const play = $('#play'), pBody = $('#playBody');
   const score = { n: 0, streak: 0, best: +store.get('cg-best', 0) || 0 };
   let game = 'decode';
   function paintScore() {
      $('#pScore').textContent = score.n;
      $('#pStreak').textContent = score.streak;
      $('#pBest').textContent = score.best;
   }
   function scored(ok, el) {
      if (ok) { score.n++; score.streak++; if (score.streak > score.best) { score.best = score.streak; store.set('cg-best', score.best); } }
      else score.streak = 0;
      paintScore();
      if (el) {
         const r = el.getBoundingClientRect();
         FX.burst(r.left + r.width / 2, r.top + r.height / 2, ok ? '#2FD27A' : '#FF4D8D', ok ? 1.7 : 0.8);
      }
   }
   const EXAMPLES = [];
   STOPS.forEach((st) => st.example.forEach((l) => { if (l.startsWith('$ ')) EXAMPLES.push({ st, line: l.slice(2) }); }));

   // Decode it: the colours are hidden; find the part that does X
   function decodeRound() {
      let q = null;
      for (let tries = 0; tries < 60 && !q; tries++) {
         const { st, line } = pick(EXAMPLES);
         const toks = A.analyze(line);
         const parts = toks.map((t, i) => ({ t, i })).filter((x) => x.t.role !== 'sp' && x.t.role !== 'cmt');
         if (parts.length < 3 || parts.length > 11) continue;
         const count = {};
         parts.forEach((x) => { count[x.t.role] = (count[x.t.role] || 0) + 1; });
         const asks = [];
         parts.forEach((x) => {
            const { t } = x;
            const name = (t.title || '').split(' · ')[1];
            if (t.role === 'flag' && name && !/options in one|^option$/.test(name)) asks.push({ ...x, text: `Find the option that means “${name}”.` });
            else if (t.role === 'val' && /^value for /.test(t.title || '')) asks.push({ ...x, text: `Find the ${t.title}.` });
            else if (t.role === 'op' && name && name !== t.text) asks.push({ ...x, text: `Find the operator that means “${name}”.` });
            else if (count[t.role] === 1 && t.role !== 'prog') asks.push({ ...x, text: `Find the ${A.ROLES[t.role].label.toLowerCase()}.`, hint: A.ROLES[t.role].help });
         });
         if (asks.length) q = { st, line, ask: pick(asks) };
      }
      if (!q) return;
      pBody.innerHTML = `<div class="game">
         <p class="game-q">${esc(q.ask.text)}</p>
         ${q.ask.hint ? `<p class="game-hint">${esc(q.ask.hint)}</p>` : '<p class="game-hint">Every part is grey until you answer. Click the one you think it is.</p>'}
         <div class="game-line"></div>
         <div class="game-after" hidden></div>
      </div>`;
      const r = A.render(q.line, { key: false, prompt: true, mono: true });
      r.classList.add('is-quiz');
      $('.game-line', pBody).appendChild(r);
      let done = false;
      r.addEventListener('click', (e) => {
         const tok = e.target.closest('.tok');
         if (!tok || done) return;
         done = true;
         A.hideTip();
         const ok = +tok.dataset.i === q.ask.i;
         scored(ok, tok);
         const target = r._tokens[q.ask.i];
         const after = $('.game-after', pBody);
         after.hidden = false;
         after.innerHTML = `<p class="game-res ${ok ? 'is-ok' : 'is-no'}">${ok ? 'Yes!' : 'Not quite.'} <code class="r-${target.role}">${esc(target.text)}</code> is the ${esc((A.ROLES[target.role] || {}).label || 'part').toLowerCase()}: ${esc(target.meaning || '')}</p>
            <p class="game-from">From the <button type="button" class="link" data-open="${q.st.id}">${esc(q.st.typed)}</button> page. Here's the whole line, decoded:</p>`;
         after.appendChild(anat(q.line, { key: true, prompt: true }));
         after.insertAdjacentHTML('beforeend', '<button type="button" class="btn primary fx-big game-next">Next line</button>');
         $('.game-next', after).focus({ preventScroll: true });
      });
      r.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.tok')) { e.preventDefault(); e.target.click(); } });
   }

   // Which command? A real-life story with the name hidden; pick the command
   function maskStory(st) {
      let s = st.story || st.desc;
      const words = [st.name, st.label, st.typed].filter(Boolean).sort((a, b) => b.length - a.length);
      const reEsc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      words.forEach((w) => {
         const re = new RegExp('(?<![\\w.-])' + reEsc(w) + '(?:e?s)?(?![\\w-])', 'gi');
         s = s.replace(re, '▒▒▒');
      });
      return s;
   }
   function whichRound() {
      const pool = STOPS.filter((s) => s.story && s.level !== 'deep' && s.role !== 'arg');
      let st = pick(pool);
      // skip stories that would give the answer away even with the name hidden
      for (let i = 0; i < 20 && maskStory(st).toLowerCase().includes((st.label || st.name).toLowerCase()); i++) st = pick(pool);
      const others = shuffle(pool.filter((s) => s !== st && s.galaxy === st.galaxy)).slice(0, 3);
      const choices = shuffle([st, ...others]);
      pBody.innerHTML = `<div class="game">
         <p class="game-q">Which command saves the day?</p>
         <blockquote class="game-story">${esc(maskStory(st))}</blockquote>
         <div class="choices">${choices.map((c) => `<button type="button" class="choice" data-pick="${c.id}" style="--c:${ROLE_COLOR[c.role]}"><code>${nameHTML(c)}</code></button>`).join('')}</div>
         <div class="game-after" hidden></div>
      </div>`;
      let done = false;
      $('.choices', pBody).addEventListener('click', (e) => {
         const b = e.target.closest('[data-pick]');
         if (!b || done) return;
         done = true;
         const ok = b.dataset.pick === st.id;
         scored(ok, b);
         $$('.choice', pBody).forEach((c) => { c.disabled = true; c.classList.toggle('is-right', c.dataset.pick === st.id); });
         if (!ok) b.classList.add('is-wrong');
         const after = $('.game-after', pBody);
         after.hidden = false;
         after.innerHTML = `<p class="game-res ${ok ? 'is-ok' : 'is-no'}">${ok ? 'Nailed it.' : 'So close.'} It's <code>${nameHTML(st)}</code>: ${esc(st.desc)}.</p>`;
         const ex = st.example.filter((l) => l.startsWith('$ ')).slice(0, 1);
         if (ex.length) after.appendChild(exampleBlock(ex, { key: false }));
         after.insertAdjacentHTML('beforeend', `<p class="game-from"><button type="button" class="link" data-open="${st.id}">Open the ${esc(st.typed)} page</button></p><button type="button" class="btn primary fx-big game-next">Next story</button>`);
         $('.game-next', after).focus({ preventScroll: true });
      });
   }
   function newRound() { if (game === 'decode') decodeRound(); else whichRound(); }
   function openPlay(which) {
      game = which || game;
      $$('[data-game]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.game === game)));
      paintScore();
      newRound();
      if (!play.open) play.showModal();
   }
   document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-play]');
      if (b) openPlay(b.dataset.play);
   });
   $('.play-head .tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-game]');
      if (!b) return;
      game = b.dataset.game;
      $$('[data-game]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      newRound();
   });
   pBody.addEventListener('click', (e) => {
      if (e.target.closest('.game-next')) { newRound(); return; }
      const o = e.target.closest('[data-open]');
      if (o) { play.close(); openStop(o.dataset.open); }
   });
   $('#playClose').addEventListener('click', () => play.close());
   play.addEventListener('click', (e) => { if (e.target === play) play.close(); });
   play.addEventListener('close', () => A.hideTip());

   /* ================= search everything: the command palette ================= */
   const palette = $('#palette'), palInput = $('#palInput'), palList = $('#palList');
   let palItems = [], palAt = 0;
   const recent = String(store.get('cg-recent', '') || '').split(',').filter((id) => BY_ID.has(id));
   function remember(id) {
      const i = recent.indexOf(id);
      if (i >= 0) recent.splice(i, 1);
      recent.unshift(id);
      recent.length = Math.min(recent.length, 6);
      store.set('cg-recent', recent.join(','));
   }
   // options: "-r", "--force", "recursive", or a command with an option: "tar -x"
   function matchOptions(q) {
      let ql = q.toLowerCase().trim(), only = null;
      const m = ql.match(/^(\S+)\s+(-\S*)$/);
      if (m) { only = m[1]; ql = m[2]; }
      const out = [];
      STOPS.forEach((st) => {
         if (only && st.name.toLowerCase() !== only && String(st.typed).toLowerCase() !== only && !String(st.typed).toLowerCase().endsWith(' ' + only)) return;
         st.options.forEach((o, i) => {
            const flags = String(o.flag).toLowerCase().split(/,\s*/);
            let sc = 0;
            if (flags.includes(ql)) sc = 100;
            else if (ql.startsWith('-') && flags.some((f) => f.startsWith(ql))) sc = 60;
            else if (ql.length > 2 && String(o.name || '').toLowerCase().includes(ql)) sc = 30;
            else if (ql.length > 3 && String(o.d || '').toLowerCase().includes(ql)) sc = 12;
            if (sc) out.push({ st, opt: i, sc: sc + (st.level === 'everyday' ? 4 : st.level === 'handy' ? 2 : 0) });
         });
      });
      return out.sort((a, b) => b.sc - a.sc);
   }
   function palRow({ st, opt }, i) {
      const o = opt != null ? st.options[opt] : null;
      const c = o ? (ROLE_COLOR[o.role] || ROLE_COLOR.flag) : ROLE_COLOR[st.role];
      return `<li role="option" id="pal-${i}" data-i="${i}" aria-selected="false" style="--c:${c}">
         <span class="pal-ico" aria-hidden="true">${o ? '-' : (st.galaxy === 'git' ? 'git' : '$')}</span>
         <span class="pal-name">${o ? `${esc(firstFlag(o.flag))} <span class="pal-in">${esc(st.typed)}</span>` : nameHTML(st)}</span>
         <span class="pal-kind">${o ? 'Option' : (st.galaxy === 'git' ? 'Git' : 'Terminal')}</span>
         <span class="pal-desc">${esc(o ? (o.name || o.d) : st.desc)}</span></li>`;
   }
   function palRender() {
      const q = palInput.value.trim();
      const groups = [];
      if (!q) {
         if (recent.length) groups.push(['Recently opened', recent.map((id) => ({ st: BY_ID.get(id) }))]);
         groups.push(['Everyday commands', STOPS.filter((st) => st.level === 'everyday' && !recent.includes(st.id)).slice(0, 8).map((st) => ({ st }))]);
      } else {
         const cmds = q.includes(' -') ? [] : matchStops(q).slice(0, 8).map((st) => ({ st }));
         const opts = matchOptions(q).slice(0, 8);
         if (cmds.length) groups.push(['Commands', cmds]);
         if (opts.length) groups.push(['Options', opts]);
      }
      palItems = groups.flatMap(([, list]) => list);
      palAt = 0;
      let n = 0;
      palList.innerHTML = groups.length
         ? groups.map(([h, list]) => `<li class="pal-head" role="presentation">${esc(h)}</li>${list.map((it) => palRow(it, n++)).join('')}`).join('')
         : `<li class="pal-none" role="presentation">Nothing matches "${esc(q)}". Try a shorter word, an option like -r, or the job you want to do, like "undo".</li>`;
      palMark();
   }
   function palMark(scroll = true) {
      $$('[role=option]', palList).forEach((li) => li.setAttribute('aria-selected', String(+li.dataset.i === palAt)));
      const cur = document.getElementById('pal-' + palAt);
      if (cur) { palInput.setAttribute('aria-activedescendant', cur.id); if (scroll) cur.scrollIntoView({ block: 'nearest' }); }
      else palInput.removeAttribute('aria-activedescendant');
   }
   function palGo(i) {
      const it = palItems[i];
      if (!it) return;
      palette.close();
      openStop(it.st.id, { opt: it.opt != null ? it.opt : null });
   }
   function openPalette() {
      seedMenu(false);
      if (play.open) return;
      if (palette.open) { palInput.select(); return; }
      palInput.value = '';
      palRender();
      palette.showModal();
      palInput.focus();
   }
   palInput.addEventListener('input', palRender);
   palInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
         e.preventDefault();
         if (!palItems.length) return;
         palAt = (palAt + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % palItems.length;
         palMark();
      } else if (e.key === 'Enter') { e.preventDefault(); palGo(palAt); }
      else if (e.key === 'Escape') { e.preventDefault(); palette.close(); }   // a search box would only clear itself
   });
   palList.addEventListener('click', (e) => { const li = e.target.closest('[role=option]'); if (li) palGo(+li.dataset.i); });
   palList.addEventListener('pointermove', (e) => { const li = e.target.closest('[role=option]'); if (li && +li.dataset.i !== palAt) { palAt = +li.dataset.i; palMark(false); } });
   palette.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });

   /* ================= the seed: a radial quick menu ================= */
   const seed = $('#seed'), seedBtn = $('#seedBtn');
   const shade = document.createElement('div');
   shade.className = 'seed-shade';
   document.body.insertBefore(shade, seed);
   function seedMenu(open) {
      if (open === seed.classList.contains('is-open')) return;
      seed.classList.toggle('is-open', open);
      shade.classList.toggle('is-on', open);
      seedBtn.setAttribute('aria-expanded', String(open));
      if (open) setTimeout(() => $('#seedMenu button').focus({ preventScroll: true }), reduce() ? 0 : 160);
   }
   seedBtn.addEventListener('click', () => seedMenu(!seed.classList.contains('is-open')));
   shade.addEventListener('click', () => seedMenu(false));
   $('#seedMenu').addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const items = $$('#seedMenu button'), i = items.indexOf(document.activeElement);
      const step = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1;
      items[(i + step + items.length) % items.length].focus();
   });
   $('#seedMenu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.act !== 'weather') seedMenu(false); });
   function paintWeather() {
      const b = $('[data-act=weather]');
      const on = FX.weather();
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Spores: on' : 'Spores: off';
   }
   // quick actions, used by the seed and by the "Surprise me" buttons
   document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'random') openStop(pick(STOPS.filter((x) => x !== current)).id);
      else if (act === 'search') openPalette();
      else if (act === 'tree-sh' || act === 'tree-git') {
         // fly the jungle map to that row
         const k = act.slice(5);
         $('#map').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
         clearStar();
         setTimeout(() => flyGalaxy(k), reduce() ? 0 : 420);
      } else if (act === 'weather') {
         FX.weather(!FX.weather());
         store.set('cg-rain', FX.weather() ? '1' : '0');
         paintWeather();
      }
   });

   /* ================= the top bar follows the section you're reading ================= */
   const navLinks = $$('.top-nav a[href^="#"]');
   const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
         if (!en.isIntersecting) return;
         navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id));
      });
   }, { rootMargin: '-45% 0px -50% 0px' });
   ['decode', 'map', 'guide'].forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

   /* ================= keyboard and links ================= */
   document.addEventListener('keydown', (e) => {
      const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
      if (e.key === 'Escape' && closeDrops()) return;
      if (e.key === 'Escape' && seed.classList.contains('is-open')) { seedMenu(false); seedBtn.focus(); return; }
      if (e.key === 'Escape' && !pcard.hidden && !play.open) { hidePcard(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && !play.open) { e.preventDefault(); openPalette(); return; }
      if (e.key === 'Escape' && drawer.open && !play.open) { closeDrawer(); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); openPalette(); }
      else if (drawer.open && !play.open && (e.key === ']' || e.key === '[')) {
         const list = order(current);
         const i = list.indexOf(current);
         openStop(list[(i + (e.key === ']' ? 1 : -1) + list.length) % list.length].id);
      }
   });
   function route() {
      const h = decodeURIComponent(location.hash.slice(1));
      if (BY_ID.has(h)) { openStop(h, { focus: false }); return; }
      if (h === 'play') openPlay('decode');
   }
   window.addEventListener('hashchange', route);

   paintLearned();
   renderGuide();
   route();
   FX.init();
   FX.weather(store.get('cg-rain', '1') !== '0');
   paintWeather();
   // small stat line for the hero
   const stat = document.createElement('p');
   stat.className = 'hero-stat';
   stat.textContent = `${STOPS.filter((s) => s.galaxy === 'sh').length} terminal commands and ${STOPS.filter((s) => s.galaxy === 'git').length} Git commands, with ${optionTotal} options explained.`;
   const getApp = $('.hero-head .get-app');   // web only; the Android app has no download button
   if (getApp) getApp.before(stat); else $('.hero-head').appendChild(stat);
})();
