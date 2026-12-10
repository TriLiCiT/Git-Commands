/*
 * Git Commands: rain
 * Draws the rain on a full-screen canvas, adds the odd soft flash of lightning,
 * and provides the ripple transition used when jumping between pages.
 *   GitRain.start()                 start the weather (needs <canvas class="rain">)
 *   GitRain.rippleTo(href, x, y, c) ripple out from a point, then navigate
 */
(() => {
   'use strict';

   const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

   function start() {
      const canvas = document.querySelector('canvas.rain');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0;
      let drops = [];
      let splashes = [];
      let wind = -1.2;              // drifts toward the pointer side
      let targetWind = -1.2;

      const makeDrop = (anywhere) => {
         const z = 0.25 + Math.random() * 0.75;            // depth
         return {
            x: Math.random() * (W + 200) - 100,
            y: anywhere ? Math.random() * H : -40 - Math.random() * H * 0.3,
            z,
            len: 10 + z * 22,
            speed: 9 + z * 15,
            // near drops "land" on the glass somewhere on screen; far ones fall through
            land: z > 0.78 ? H * (0.35 + Math.random() * 0.65) : H + 60,
         };
      };

      function resize() {
         const dpr = Math.min(window.devicePixelRatio || 1, 2);
         W = window.innerWidth;
         H = window.innerHeight;
         canvas.width = Math.round(W * dpr);
         canvas.height = Math.round(H * dpr);
         ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
         const count = Math.min(420, Math.round((W * H) / 5200));
         drops = Array.from({ length: count }, () => makeDrop(true));
         if (reduceMotion) drawStill();
      }

      function drawStill() {
         ctx.clearRect(0, 0, W, H);
         ctx.lineCap = 'round';
         for (const d of drops) {
            ctx.strokeStyle = `rgba(191,227,242,${0.06 + d.z * 0.14})`;
            ctx.lineWidth = 0.6 + d.z * 0.8;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + wind * 1.2, d.y + d.len);
            ctx.stroke();
         }
      }

      function frame() {
         wind += (targetWind - wind) * 0.03;
         ctx.clearRect(0, 0, W, H);
         ctx.lineCap = 'round';
         for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            const dx = wind * (0.4 + d.z);
            d.x += dx;
            d.y += d.speed;
            if (d.y >= d.land) {
               if (d.z > 0.78) splashes.push({ x: d.x, y: d.land, r: 1, life: 0, max: 22 + Math.random() * 10 });
               drops[i] = makeDrop(false);
               continue;
            }
            const a = 0.07 + d.z * 0.2;
            ctx.strokeStyle = `rgba(191,227,242,${a})`;
            ctx.lineWidth = 0.6 + d.z * 0.9;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - dx * (d.len / d.speed), d.y - d.len);
            ctx.stroke();
         }
         // little ripples where drops hit
         for (const s of splashes) {
            s.life++;
            const t = s.life / s.max;
            ctx.strokeStyle = `rgba(191,227,242,${0.32 * (1 - t)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(s.x, s.y, 2 + t * 13, 0.8 + t * 4, 0, 0, Math.PI * 2);
            ctx.stroke();
         }
         splashes = splashes.filter((s) => s.life < s.max);
         requestAnimationFrame(frame);
      }

      resize();
      window.addEventListener('resize', resize);
      if (reduceMotion) return;

      window.addEventListener('pointermove', (e) => {
         targetWind = (e.clientX / W - 0.5) * 7;
      }, { passive: true });
      requestAnimationFrame(frame);

      // a rare, soft flash of lightning (never strobing)
      const flash = document.querySelector('.lightning');
      if (flash) {
         const strike = () => {
            if (!document.hidden) {
               flash.classList.remove('is-on');
               void flash.offsetWidth;
               flash.classList.add('is-on');
            }
            setTimeout(strike, 28000 + Math.random() * 30000);
         };
         setTimeout(strike, 9000 + Math.random() * 8000);
      }
   }

   function rippleTo(href, x, y, color) {
      if (reduceMotion) { window.location.href = href; return; }
      const veil = document.createElement('div');
      veil.className = 'ripple-veil';
      veil.style.setProperty('--x', x + 'px');
      veil.style.setProperty('--y', y + 'px');
      document.body.appendChild(veil);
      for (let i = 0; i < 2; i++) {
         const ring = document.createElement('div');
         ring.className = 'ripple-ring';
         ring.style.setProperty('--x', x + 'px');
         ring.style.setProperty('--y', y + 'px');
         if (color) ring.style.setProperty('--c', color);
         document.body.appendChild(ring);
      }
      requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add('is-go')));
      setTimeout(() => { window.location.href = href; }, 640);
   }

   // coming back with the back button: clear any leftover veil
   window.addEventListener('pageshow', () => {
      document.querySelectorAll('.ripple-veil, .ripple-ring').forEach((el) => el.remove());
   });

   window.GitRain = { start, rippleTo };
})();
