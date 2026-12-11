/*
 * Command Galaxy: colour-coded command anatomy
 * ----------------------------------------------------------------------
 * Splits any command line into parts, gives every part a role and a colour,
 * and explains what it does using the Terminal and Git data.
 *
 *   Anatomy.analyze(line)          -> [{ text, role, title, meaning }]
 *   Anatomy.render(line, options)  -> element with coloured tokens (+ a matching key)
 *   Anatomy.optionRole(...)        -> the colour role of an option, for map planets and chips
 *
 * Roles (the colour-matching system, same everywhere in the app):
 *   prog orange  the command        sub  yellow  a subcommand / action
 *   flag green   an option          val  teal    a value an option needs
 *   arg  violet  an argument        op   pink    shell operators
 *   cmt  grey    a comment
 */
window.Anatomy = (() => {
   'use strict';

   const ROLES = {
      prog: { label: 'Command', help: 'The program that runs. It always comes first.' },
      sub:  { label: 'Subcommand', help: 'Picks which action a multi-tool performs, like commit in git commit.' },
      flag: { label: 'Option', help: 'Starts with - or --. Changes how the command behaves.' },
      val:  { label: 'Value', help: 'Information an option (or a setting) needs, like a number, a name or a message.' },
      arg:  { label: 'Argument', help: 'What the command works on: files, folders, names, URLs.' },
      op:   { label: 'Operator', help: 'Shell glue: pipes, redirects and chains that connect commands and files.' },
      cmt:  { label: 'Comment', help: 'A note for humans. The shell ignores everything after #.' },
   };

   // programs whose first word is an action
   const SUB_PROGS = new Set(['systemctl', 'ip', 'git']);
   const REDIRECTS = new Set(['>', '>>', '2>', '2>>', '&>', '&>>', '<', '<<<']);
   const CHAINS = new Set(['|', '||', '&&', ';', '&', '|&']);

   const KNOWN = {
      npm: `npm: Node's package manager`, npx: `npx: runs a Node package's command without installing it`, node: `node: runs JavaScript outside the browser`,
      make: `make: builds a project by following its Makefile`, date: `date: prints the date and time (formats with +%F and friends)`,
      seq: `seq: prints a sequence of numbers`, printf: `printf: prints formatted text`, pgrep: `pgrep: lists the IDs of processes matching a name`,
      pidof: `pidof: prints the process ID of a running program`, mysql: `mysql: the MySQL command-line client`, psql: `psql: the PostgreSQL client`,
      pm2: `pm2: keeps Node apps running in the background`, code: `code: opens VS Code`, python3: `python3: runs Python`, python: `python: runs Python`,
      gitk: `gitk: Git's graphical history browser`, scalar: `scalar: Git's tool for huge repositories`, cvs: `cvs: the old CVS version control client`,
      chsh: `chsh: changes a user's login shell`, tldr: `tldr: short, example-first help pages`, nano: `nano: a simple terminal text editor`,
      vim: `vim: a powerful terminal text editor`, docker: `docker: runs containers`, nginx: `nginx: the web server`, tee: `tee: writes input to a file and passes it on`,
      'powershell.exe': `powershell.exe: runs a Windows PowerShell command from WSL`, 'git-shell': `git-shell: a login shell that only allows Git`,
      sleep: `sleep: waits for a number of seconds`, jobs: `jobs: lists this shell's background and paused jobs`, fg: `fg: brings a job back to the foreground`, bg: `bg: resumes a paused job in the background`, exit: `exit: leaves the shell or script`, source: `source: runs a script inside the current shell`,
      '.': `. (dot): runs a script inside the current shell, same as source`, './backup.sh': `runs the script backup.sh from this folder`,
      ncdu: `ncdu: an interactive disk usage explorer`, pnpm: `pnpm: a fast Node package manager`, 'git-lfs': `git-lfs: Git Large File Storage`,
   };

   let IDX = null;
   function index() {
      if (IDX) return IDX;
      const shell = new Map(), shellOpts = new Map(), ops = new Map();
      (window.SHELL_LINES || []).forEach((line) => line.stops.forEach((s) => {
         shell.set(s.name, s);
         const m = new Map();
         s.options.forEach((o) => {
            const entry = { flag: o[0], name: o[1], d: o[2], val: o[3], ex: o[4], use: o[5] };
            m.set(o[0], entry);
            o[0].split(', ').forEach((sp) => m.set(sp, entry));
            if (line.id === 'ops') { const k = o[0].replace(/^\|\s.*/, '|'); if (!ops.has(k)) ops.set(k, entry); }
         });
         shellOpts.set(s.name, m);
      }));
      // a few operators the data mentions only in passing
      [['|&', 'pipe with errors', 'Pipes both normal output and errors into the next command.'],
       ['&>>', 'append everything', 'Appends both output and errors to a file.'],
       ['&>', 'everything to file', 'Sends both output and errors to a file, replacing it.'],
       ['2>>', 'append errors', 'Appends only error messages to a file.'],
       ['<<<', 'here-string', 'Feeds the following text in as the command\'s input.']]
         .forEach(([f, n, d]) => { if (!ops.has(f)) ops.set(f, { flag: f, name: n, d }); });

      const git = new Map();
      (window.GIT_LINES || []).forEach((line) => line.stops.forEach((s) => git.set(s.name, Object.assign({ line }, s))));
      const gitOpts = new Map();
      Object.entries(window.GIT_OPTIONS || {}).forEach(([sub, list]) => {
         const m = new Map();
         list.forEach((o) => {
            const entry = { flag: o[0], name: o[1], d: o[2], val: o[3], use: o[4] };
            o[0].split(', ').forEach((sp) => m.set(sp, entry));
         });
         gitOpts.set(sub, m);
      });
      const gitGlobal = new Map((window.GIT_GLOBAL || []).map((o) => [o[0], { flag: o[0], name: o[1], d: o[2], val: o[3], use: o[4] }]));
      IDX = { shell, shellOpts, ops, git, gitOpts, gitGlobal };
      return IDX;
   }

   /* ---------- Tokenizer ---------- */
   const OP_RE = /^(2>&1|&>>|&>|2>>|2>|>>|>|<<<|<|\|\||\|&|\||&&|;|&)/;
   function tokenize(src) {
      const out = [];
      let i = 0;
      const n = src.length;
      while (i < n) {
         const c = src[i];
         if (c === ' ' || c === '\t') {
            let j = i;
            while (j < n && (src[j] === ' ' || src[j] === '\t')) j++;
            out.push({ k: 'sp', text: src.slice(i, j) });
            i = j;
            continue;
         }
         if (c === '#' && (i === 0 || /\s/.test(src[i - 1]))) { out.push({ k: 'cmt', text: src.slice(i) }); break; }
         const startOfWord = i === 0 || /\s/.test(src[i - 1]);
         // <url>, <archive>/<branch>: placeholders you replace with your own value, not redirects
         const ph = src.slice(i).match(/^(?:<[A-Za-z][\w.-]*>[\/:@.]?)+/);
         if (ph && (startOfWord || /[\/:@=]/.test(src[i - 1]))) { out.push({ k: 'w', text: ph[0] }); i += ph[0].length; continue; }
         const om = src.slice(i).match(OP_RE);
         if (om && (startOfWord || om[1][0] !== '2')) { out.push({ k: 'op', text: om[1] }); i += om[1].length; continue; }
         let j = i, depth = 0, q = null;
         while (j < n) {
            const ch = src[j];
            if (q) {
               if (ch === '\\' && q === '"') { j += 2; continue; }
               if (ch === q) q = null;
               j++;
               continue;
            }
            if (ch === "'" || ch === '"') { q = ch; j++; continue; }
            if (ch === '\\') { j += 2; continue; }
            if (ch === '$' && src[j + 1] === '(') { depth++; j += 2; continue; }
            if (ch === ')' && depth) { depth--; j++; continue; }
            if (!depth && (ch === ' ' || ch === '\t' || ch === '|' || ch === ';' || ch === '<' || ch === '>' || (ch === '&' && j > i))) break;
            j++;
         }
         if (j === i) j = i + 1;
         out.push({ k: 'w', text: src.slice(i, j) });
         i = j;
      }
      return out;
   }

   /* ---------- What an argument probably is ---------- */
   function argMeaning(w, hint) {
      let base;
      if (/^(<[A-Za-z][\w.-]*>[\/:@.]?)+$/.test(w)) base = `A placeholder: swap ${w} for your own value (the angle brackets are not typed)`;
      else if (/^(['"]).*\1$/.test(w)) base = 'Quoted text: the quotes keep spaces and special characters together as one piece';
      else if (/^https?:\/\//.test(w)) base = 'A web address (URL)';
      else if (/^[\w.-]+@[\w.-]+:/.test(w)) base = 'An SSH address in user@host:path form';
      else if (/^[\w.-]+@[\w.-]+$/.test(w)) base = 'user@host: which account on which machine';
      else if (/^[\w.-]+:[~/.]/.test(w) && !/^[a-z]+:\/\//.test(w)) base = 'A remote path in host:path form, meaning a location on another machine';
      else if (/^[0-9a-f]{7,40}$/.test(w)) base = 'A commit hash: the unique ID of a commit (7 characters is usually enough)';
      else if (/^(HEAD|@)([~^]\d*|@\{[^}]*\})*$/.test(w) || /^[\w./-]+[~^]\d*$/.test(w) || /@\{[^}]*\}$/.test(w)) base = 'A revision: a way to point at a commit. ~2 means two commits back';
      else if (/^[\w./@{}-]+\.\.\.?[\w./@{}-]*$/.test(w)) base = 'A range of commits: everything in the right side that is not in the left';
      else if (/^[\w.-]+:[\w./-]+$/.test(w) && !w.includes('//')) base = 'rev:path: a file exactly as it was in that commit or tag';
      else if (/^v\d/.test(w)) base = 'A version tag';
      else if (/^\$\(/.test(w)) base = 'Command substitution: replaced by the output of the command inside $( )';
      else if (w.includes('$(')) base = 'Text that includes $( ), which the shell fills in with a command\'s output';
      else if (/^\$\w+|\$\{/.test(w)) base = 'A variable: the shell swaps in its value before running the command';
      else if (/[*?]|\[.*\]|\{[^}]*,[^}]*\}/.test(w)) base = 'A wildcard pattern: the shell expands it into every matching name';
      else if (/^~/.test(w)) base = 'A path inside your home folder (~ means home)';
      else if (w === '.') base = 'A single dot means "this folder"';
      else if (w === '..') base = 'Two dots mean "the parent folder"';
      else if (/^\.{1,2}\/|^\/|\/|\.\w{1,6}$/.test(w)) base = 'A file or folder path';
      else if (/^\d+$/.test(w)) base = 'A number';
      else if (/^%\d+$/.test(w)) base = 'A job number from the jobs list';
      else if (w === 'origin') base = 'origin: the usual name for the remote you cloned from';
      else if (w === 'upstream') base = 'upstream: the usual name for the original repo of a fork';
      else if (w === 'main' || w === 'master') base = `${w}: the main branch`;
      else if (w === '\\') base = 'A backslash at the end of a line continues the command on the next line';
      else base = 'A name or value';
      return hint ? `${base}. Here: ${hint}.` : `${base}.`;
   }

   function progMeaning(w) {
      const I = index();
      if (w === 'git') return 'git: the version control program. The word after it picks the action.';
      if (I.shell.has(w)) return `${w}: ${I.shell.get(w).desc.toLowerCase()}.`;
      if (KNOWN[w]) return KNOWN[w] + '.';
      if (/^\.\//.test(w)) return `Runs ${w.slice(2)} from this folder (./ means "right here").`;
      return `A program called ${w}.`;
   }

   const optText = (o) => `${o.name}: ${o.d}`;

   /* ---------- Option lookup (exact, --opt=value, -abc, -o<value>, -<n>) ---------- */
   function lookupFlag(w, map, owner) {
      const parts = [];
      if (map && map.has(w)) {
         const o = map.get(w);
         parts.push({ text: w, role: 'flag', title: `${w} · ${o.name}`, meaning: optText(o), takes: o.val });
         return parts;
      }
      if (map && /^-\d+$/.test(w) && map.has('-<n>')) {
         const o = map.get('-<n>');
         parts.push({ text: w, role: 'flag', title: `${w} · ${o.name}`, meaning: optText(o).replace('n commits', `${w.slice(1)} commits`) });
         return parts;
      }
      if (map && /^-\d+$/.test(w) && map.has('-n')) {
         parts.push({ text: w, role: 'flag', title: `${w} · shorthand for -n ${w.slice(1)}`, meaning: `Shorthand for -n ${w.slice(1)}: ${map.get('-n').d}` });
         return parts;
      }
      if (map && /^-[A-Za-z]/.test(w) && w.length > 2 && !/^--/.test(w)) {
         const head = w.slice(0, 2);
         const o = map.get(head);
         if (o && o.val && !map.has(w)) {
            parts.push({ text: head, role: 'flag', title: `${head} · ${o.name}`, meaning: optText(o) });
            parts.push({ text: w.slice(2), role: 'val', title: 'attached value', meaning: `The value for ${head} (${o.val}), written right after it with no space.` });
            return parts;
         }
      }
      const eq = w.indexOf('=');
      if (w.startsWith('--') && eq > 2) {
         const f = w.slice(0, eq);
         const o = map && map.get(f);
         parts.push({ text: f, role: 'flag', title: o ? `${f} · ${o.name}` : f, meaning: o ? optText(o) : `An option for ${owner}.` });
         parts.push({ text: w.slice(eq), role: 'val', title: 'value', meaning: `The value given to ${f}${o && o.val ? ` (${o.val})` : ''}. With long options it can be attached with =.` });
         return parts;
      }
      if (map && /^-[A-Za-z0-9]{2,}$/.test(w)) {
         const letters = w.slice(1).split('');
         const found = [];
         for (let i = 0; i < letters.length; i++) {
            const o = map.get('-' + letters[i]);
            if (!o) { found.length = 0; break; }
            found.push(o);
            if (o.val && i < letters.length - 1) {          // the rest is an attached value, like -rk1
               found.attached = letters.slice(i + 1).join('');
               break;
            }
         }
         if (found.length) {
            const lettersUsed = found.map((o) => o.flag.split(', ').find((s) => /^-\w$/.test(s)) || o.flag);
            const meaning = found.map((o, i) => `-${letters[i]} = ${o.name}`).join(' · ');
            parts.push({
               text: found.attached ? w.slice(0, w.length - found.attached.length) : w,
               role: 'flag',
               title: `${w} · ${found.length} options in one`,
               meaning: `Short options stacked together. ${meaning}. ${found.length === 1 ? optText(found[0]) : 'Each letter is its own option.'}`,
               takes: !found.attached && found[found.length - 1].val,
               letters: lettersUsed,
            });
            if (found.attached) parts.push({ text: found.attached, role: 'val', title: 'attached value', meaning: `The value for -${letters[found.length - 1]}: ${found[found.length - 1].val}. Short options can take their value with no space.` });
            return parts;
         }
         // attached value like -o./patches
         const head = w.slice(0, 2);
         if (map.has(head) && map.get(head).val) {
            const o = map.get(head);
            parts.push({ text: head, role: 'flag', title: `${head} · ${o.name}`, meaning: optText(o) });
            parts.push({ text: w.slice(2), role: 'val', title: 'attached value', meaning: `The value for ${head}: ${o.val}, written with no space.` });
            return parts;
         }
      }
      parts.push({ text: w, role: 'flag', title: w, meaning: `An option for ${owner}. Options start with - (short) or -- (long) and change how the command behaves.` });
      return parts;
   }

   /* ---------- Analyze one command line ---------- */
   function analyze(line) {
      const I = index();
      const src = line.replace(/^\$\s/, '');
      const toks = tokenize(src);
      const out = [];
      let expectProg = true, prog = null, sub = null, positional = 0, pending = null, target = null, sudoMode = false, actionsOpen = false;
      let nested = null;      // 'xargs' or 'find': the next word is a command they run

      const push = (t) => out.push(t);
      const reset = () => { expectProg = true; prog = null; sub = null; positional = 0; pending = null; sudoMode = false; actionsOpen = false; };

      for (const tk of toks) {
         if (tk.k === 'sp') { push({ text: tk.text, role: 'sp' }); continue; }
         if (tk.k === 'cmt') { push({ text: tk.text, role: 'cmt', title: 'comment', meaning: 'A comment: a note for the reader. The shell ignores everything from # to the end of the line.' }); continue; }
         if (tk.k === 'op') {
            const o = I.ops.get(tk.text);
            push({ text: tk.text, role: 'op', title: `${tk.text} · ${o ? o.name : 'operator'}`, meaning: o ? o.d : 'Shell syntax that connects commands or files.' });
            if (REDIRECTS.has(tk.text)) target = tk.text;
            if (CHAINS.has(tk.text)) reset();
            continue;
         }
         const w = tk.text;

         if (target) {
            push({ text: w, role: 'arg', title: w === '/dev/null' ? '/dev/null · the void' : 'target file', meaning: w === '/dev/null' ? '/dev/null is a black hole: whatever goes in disappears.' : (target === '<' ? 'The file whose contents are fed into the command.' : 'The file that receives the output.') });
            target = null;
            continue;
         }
         if (w === '\\') { push({ text: w, role: 'op', title: '\\ · line continues', meaning: 'A backslash at the end of a line means the command continues on the next line.' }); continue; }

         if (nested) {
            const by = nested;
            nested = null;
            prog = w;
            positional = 0;
            push({ text: w, role: 'prog', title: `${w} · command run by ${by}`, meaning: `${progMeaning(w)} ${by === 'xargs' ? 'xargs runs it with the items it reads.' : 'find runs it once for every result.'}` });
            continue;
         }
         if (w === '{}') { push({ text: w, role: 'arg', title: '{} · placeholder', meaning: 'A placeholder that gets replaced by each item (each file find found).' }); continue; }
         if (w === '\\;' || (w === '+' && prog !== 'chmod')) { push({ text: w, role: 'op', title: `${w} · end of -exec`, meaning: w === '+' ? 'Ends the -exec command and passes many files to it at once.' : 'Ends the command started by -exec. The backslash stops the shell from eating the semicolon.' }); continue; }

         if (pending) {
            push({ text: w, role: 'val', title: `value for ${pending.flag}`, meaning: `The value for ${pending.flag}: ${pending.val}.` });
            pending = null;
            continue;
         }

         if (expectProg) {
            if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w)) {
               push({ text: w, role: 'val', title: 'environment variable', meaning: `Sets the variable ${w.split('=')[0]} for this one command only.` });
               continue;
            }
            if (w === 'sudo') {
               push({ text: w, role: 'prog', title: 'sudo · as administrator', meaning: 'sudo: runs the rest of the line with administrator (root) rights after checking your password.' });
               sudoMode = true;
               continue;
            }
            if (sudoMode && w.startsWith('-')) {
               const parts = lookupFlag(w, I.shellOpts.get('sudo'), 'sudo');
               parts.forEach(push);
               const last = parts[parts.length - 1];
               if (last.takes) pending = { flag: last.text, val: last.takes };
               continue;
            }
            prog = w;
            expectProg = false;
            sudoMode = false;
            const ex = I.shell.get(w);
            push({ text: w, role: 'prog', title: `${w} · command`, meaning: progMeaning(w), ref: ex ? 'sh-' + w : (w === 'git' ? null : null) });
            continue;
         }

         /* ----- git ----- */
         if (prog === 'git') {
            if (!sub) {
               if (w.startsWith('-')) {
                  const parts = lookupFlag(w, I.gitGlobal, 'git');
                  parts.forEach(push);
                  const last = parts[parts.length - 1];
                  if (last.takes) pending = { flag: last.text, val: last.takes };
                  continue;
               }
               sub = w;
               actionsOpen = true;
               const s = I.git.get(w);
               push({ text: w, role: 'sub', title: `${w} · subcommand`, meaning: s ? `${w}: ${s.desc}.` : `The Git action "${w}".`, ref: s ? 'git-' + w : null });
               continue;
            }
            if (w.startsWith('-') && w.length > 1 || w === '-') {
               actionsOpen = false;
               const parts = lookupFlag(w, I.gitOpts.get(sub), `git ${sub}`);
               parts.forEach(push);
               const last = parts[parts.length - 1];
               if (last.takes) pending = { flag: last.text, val: last.takes };
               continue;
            }
            const acts = window.GIT_ACTIONS && window.GIT_ACTIONS[sub];
            if (actionsOpen && acts && acts[w]) {
               push({ text: w, role: 'sub', title: `${w} · action`, meaning: `${w}: ${acts[w]}.` });
               continue;
            }
            actionsOpen = false;
            push({ text: w, role: 'arg', title: 'argument', meaning: argMeaning(w, window.GIT_ARGS && window.GIT_ARGS[sub]) });
            positional++;
            continue;
         }

         /* ----- everything else ----- */
         const stop = I.shell.get(prog);
         const map = I.shellOpts.get(prog);
         if ((w.startsWith('-') && w.length > 1) || (w.startsWith('+') && map && map.has(w))) {
            const parts = lookupFlag(w, map, prog);
            parts.forEach(push);
            const last = parts[parts.length - 1];
            if (prog === 'find' && last.text === '-exec') nested = 'find';
            else if (last.takes) pending = { flag: last.text, val: last.takes };
            continue;
         }
         if (prog === 'xargs') { nested = null; prog = w; positional = 0; push({ text: w, role: 'prog', title: `${w} · command run by xargs`, meaning: `${progMeaning(w)} xargs runs it with the items it reads.` }); continue; }
         if (map && map.has(w)) {
            const o = map.get(w);
            let role = 'arg';
            if (SUB_PROGS.has(prog) && positional === 0) role = 'sub';
            else if (prog === 'chmod' && positional === 0) role = 'val';
            else if (prog === 'ps' || w.startsWith('-')) role = 'flag';
            push({ text: w, role, title: `${w} · ${o.name}`, meaning: optText(o) });
            if (role === 'flag' && o.val) pending = { flag: w, val: o.val };
            positional++;
            continue;
         }
         if (SUB_PROGS.has(prog) && positional === 0) {
            push({ text: w, role: 'sub', title: `${w} · action`, meaning: `The action ${prog} should perform.` });
            positional++;
            continue;
         }
         if (prog === 'chmod' && positional === 0) {
            push({ text: w, role: 'val', title: 'permission change', meaning: 'The permission change: who (u, g, o), + or -, and what (r, w, x), or a number like 755.' });
            positional++;
            continue;
         }
         if (prog === 'chown' && positional === 0) {
            push({ text: w, role: 'val', title: 'new owner', meaning: 'The new owner, optionally followed by :group. A trailing colon uses the owner\'s login group.' });
            positional++;
            continue;
         }
         if (prog === 'sed' && positional === 0 && map) {
            const key = /^'?s\//.test(w) ? 's/old/new/g' : /\/d'?$/.test(w) ? '/pattern/d' : null;
            const o = key && map.get(key);
            push({ text: w, role: 'val', title: 'sed script', meaning: o ? `The editing script. ${optText(o)}` : 'The editing script, in quotes so the shell leaves it alone.' });
            positional++;
            continue;
         }
         if (prog === 'awk' && positional === 0 && /^'/.test(w)) {
            push({ text: w, role: 'val', title: 'awk program', meaning: 'The awk program, in single quotes. $1, $2... are the fields of each line; END runs after the last line.' });
            positional++;
            continue;
         }
         if (prog === 'grep' && positional === 0) {
            push({ text: w, role: 'arg', title: 'search pattern', meaning: argMeaning(w, 'the pattern to search for') });
            positional++;
            continue;
         }
         push({ text: w, role: 'arg', title: 'argument', meaning: argMeaning(w, stop ? stop.args : null) });
         positional++;
      }
      return out;
   }

   /* ---------- Rendering ---------- */
   const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
   let tipEl = null;
   function tip() {
      if (!tipEl) {
         tipEl = document.createElement('div');
         tipEl.className = 'tok-tip';
         tipEl.setAttribute('role', 'tooltip');
         tipEl.hidden = true;
         document.body.appendChild(tipEl);
      }
      const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
      if (tipEl.parentNode !== host) host.appendChild(tipEl);
      return tipEl;
   }
   function showTip(span, t) {
      const el = tip();
      el.innerHTML = `<b class="r-${t.role}">${esc(t.title || t.text)}</b><span>${esc(t.meaning || '')}</span><em>${ROLES[t.role] ? ROLES[t.role].label : ''}</em>`;
      el.dataset.role = t.role;
      el.hidden = false;
      const r = span.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      let x = r.left + r.width / 2 - w / 2;
      x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
      let y = r.top - h - 10;
      if (y < 8) y = r.bottom + 10;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
   }
   const hideTip = () => { if (tipEl) tipEl.hidden = true; };

   function render(line, { key = true, prompt = true, mono = false } = {}) {
      const tokens = analyze(line);
      const wrap = document.createElement('div');
      wrap.className = 'anat' + (mono ? ' is-mono' : '');
      const code = document.createElement('div');
      code.className = 'anat-line';
      if (prompt) code.innerHTML = '<span class="anat-prompt" aria-hidden="true">$</span>';
      tokens.forEach((t, i) => {
         if (t.role === 'sp') { code.appendChild(document.createTextNode(t.text)); return; }
         const s = document.createElement('span');
         s.className = `tok r-${t.role}`;
         s.dataset.i = i;
         s.dataset.role = t.role;
         s.tabIndex = 0;
         s.textContent = t.text;
         s.setAttribute('aria-label', `${t.text}: ${ROLES[t.role] ? ROLES[t.role].label : ''}. ${t.meaning || ''}`);
         code.appendChild(s);
      });
      wrap.appendChild(code);

      if (key) {
         const ol = document.createElement('ol');
         ol.className = 'anat-key';
         tokens.forEach((t, i) => {
            if (t.role === 'sp') return;
            const li = document.createElement('li');
            li.dataset.i = i;
            li.className = `r-${t.role}`;
            li.innerHTML = `<span class="key-dot" aria-hidden="true"></span><code class="key-tok">${esc(t.text.length > 46 ? t.text.slice(0, 44) + '…' : t.text)}</code><span class="key-role">${ROLES[t.role] ? ROLES[t.role].label : ''}</span><span class="key-text">${esc(t.meaning || '')}</span>`;
            ol.appendChild(li);
         });
         wrap.appendChild(ol);
      }

      // colour matching: hovering a token lights its explanation, and the other way round
      const light = (i, on) => wrap.querySelectorAll(`[data-i="${i}"]`).forEach((n) => n.classList.toggle('is-lit', on));
      wrap.addEventListener('pointerover', (e) => {
         const n = e.target.closest('[data-i]');
         if (!n || n.contains(e.relatedTarget)) return;
         light(n.dataset.i, true);
         if (!key && n.classList.contains('tok')) showTip(n, tokens[n.dataset.i]);
      });
      wrap.addEventListener('pointerout', (e) => {
         const n = e.target.closest('[data-i]');
         if (!n || n.contains(e.relatedTarget)) return;
         light(n.dataset.i, false);
         hideTip();
      });
      wrap.addEventListener('focusin', (e) => {
         const n = e.target.closest('.tok');
         if (!n) return;
         light(n.dataset.i, true);
         if (!key) showTip(n, tokens[n.dataset.i]);
      });
      wrap.addEventListener('focusout', (e) => {
         const n = e.target.closest('.tok');
         if (n) { light(n.dataset.i, false); hideTip(); }
      });
      wrap._tokens = tokens;
      return wrap;
   }

   // colour role of an option, for planets and chips
   function optionRole(galaxy, owner, flag) {
      if (galaxy === 'sh' && owner && ['pipe', 'redirect', 'chain', 'background', 'substitution', 'globs'].includes(owner)) return 'op';
      const line = galaxy === 'git' ? `git ${owner} ${flag}` : `${owner} ${flag}`;
      const toks = analyze(line).filter((t) => t.role !== 'sp');
      const t = toks[galaxy === 'git' ? 2 : 1];
      return t ? t.role : 'flag';
   }

   window.addEventListener('scroll', hideTip, { passive: true });
   return { ROLES, analyze, render, optionRole, tokenize, index, hideTip };
})();
