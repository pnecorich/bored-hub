export const meta = {
  id: "gravitylab",
  title: "Gravity Sandbox",
  category: "Iseng",
  icon: "🪐",
  desc: "Mainkan simulasi gravitasi, black hole, dan orbit planet dengan ketapel."
};

export default {
  mount(container) {
    container.innerHTML = `
      <style>
        .gl-wrap {
          display: flex; flex-direction: column; gap: 10px;
          width: 100%; max-width: 680px; margin: 0 auto;
          user-select: none; touch-action: none;
        }
        .gl-toolbar {
          display: flex; flex-wrap: wrap; gap: 6px;
          justify-content: space-between; align-items: center;
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 12px; padding: 8px;
        }
        .gl-group { display: flex; flex-wrap: wrap; gap: 6px; }
        .gl-btn {
          border: 1px solid var(--border); background: var(--card);
          color: var(--muted); border-radius: 8px; padding: 6px 10px;
          font-size: 0.78rem; font-weight: 600; cursor: pointer;
          transition: all 0.15s ease;
        }
        .gl-btn.active {
          background: var(--accent); color: #fff; border-color: var(--accent);
          box-shadow: 0 0 10px var(--accent-glow);
        }
        .gl-btn:active { transform: scale(0.95); }
        .gl-stage {
          position: relative; width: 100%; aspect-ratio: 4 / 5;
          max-height: 62dvh; background: #040711;
          border: 1px solid var(--border); border-radius: 14px;
          overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.45);
        }
        #gl-canvas { width: 100%; height: 100%; display: block; cursor: crosshair; }
        .gl-stats {
          position: absolute; top: 10px; left: 12px;
          font-size: 0.72rem; color: rgba(148, 163, 184, 0.85);
          pointer-events: none; font-family: ui-monospace, monospace;
        }
        .gl-hint {
          position: absolute; bottom: 10px; left: 12px; right: 12px;
          font-size: 0.74rem; color: rgba(148, 163, 184, 0.75);
          pointer-events: none; text-align: center;
        }
        @media (min-width: 640px) {
          .gl-stage { aspect-ratio: 16 / 10; }
        }
      </style>

      <div class="gl-wrap">
        <div class="gl-toolbar">
          <div class="gl-group" id="gl-tools">
            <button class="gl-btn active" data-tool="planet">🪐 Planet</button>
            <button class="gl-btn" data-tool="blackhole">🕳️ Black Hole</button>
            <button class="gl-btn" data-tool="cluster">✨ Galaksi</button>
            <button class="gl-btn" data-tool="magnet">🧲 Magnet</button>
          </div>
          <div class="gl-group">
            <button class="gl-btn" id="gl-preset-solar">Tata Surya</button>
            <button class="gl-btn" id="gl-preset-binary">Biner</button>
            <button class="gl-btn" id="gl-trails">Jejak: ON</button>
            <button class="gl-btn" id="gl-clear">Bersih</button>
          </div>
        </div>

        <div class="gl-stage">
          <canvas id="gl-canvas"></canvas>
          <div class="gl-stats" id="gl-stats">Objek: 0</div>
          <div class="gl-hint" id="gl-hint">Tarik & lepas untuk melempar planet ke orbit.</div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#gl-canvas');
    const ctx = canvas.getContext('2d');
    const statsEl = container.querySelector('#gl-stats');
    const hintEl = container.querySelector('#gl-hint');
    const toolBtns = container.querySelectorAll('#gl-tools .gl-btn');
    const btnSolar = container.querySelector('#gl-preset-solar');
    const btnBinary = container.querySelector('#gl-preset-binary');
    const btnTrails = container.querySelector('#gl-trails');
    const btnClear = container.querySelector('#gl-clear');

    const palette = ['#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24'];
    const G = 0.28;
    const MAX_BODIES = 120;

    let W = 600;
    let H = 400;
    let rafId = null;
    let tool = 'planet';
    let showTrails = true;
    let bodies = [];
    let sparks = [];

    // State drag/ketapel
    let dragging = false;
    let startX = 0, startY = 0;
    let currX = 0, currY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(300, Math.floor(rect.width));
      H = Math.max(260, Math.floor(rect.height));
      canvas.width = W;
      canvas.height = H;
    };

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height)
      };
    };

    const addBody = (x, y, vx, vy, mass, color, isHole = false) => {
      if (bodies.length >= MAX_BODIES) bodies.shift();
      const radius = isHole ? 14 : Math.max(2.5, Math.min(20, Math.cbrt(mass) * 1.9));
      bodies.push({
        x, y, vx, vy, mass, radius, color, isHole,
        trail: []
      });
    };

    const spawnSparks = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 0.8 + Math.random() * 2.5;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
      }
    };

    const loadSolarPreset = () => {
      bodies = [];
      sparks = [];
      const cx = W / 2;
      const cy = H / 2;
      // Bintang pusat
      addBody(cx, cy, 0, 0, 420, '#fbbf24', false);
      const rings = [
        { r: 58, m: 6, c: '#38bdf8' },
        { r: 95, m: 12, c: '#34d399' },
        { r: 138, m: 18, c: '#818cf8' },
        { r: 175, m: 9, c: '#fb7185' }
      ];
      rings.forEach((ring, i) => {
        if (ring.r > Math.min(W, H) * 0.46) return;
        const angle = i * 1.6;
        const speed = Math.sqrt((G * 420) / ring.r);
        addBody(
          cx + Math.cos(angle) * ring.r,
          cy + Math.sin(angle) * ring.r,
          -Math.sin(angle) * speed,
          Math.cos(angle) * speed,
          ring.m,
          ring.c
        );
      });
    };

    const loadBinaryPreset = () => {
      bodies = [];
      sparks = [];
      const cx = W / 2;
      const cy = H / 2;
      const d = 48;
      const m = 260;
      const v = Math.sqrt((G * m) / (4 * d));
      addBody(cx - d, cy, 0, -v, m, '#3b82f6', false);
      addBody(cx + d, cy, 0, v, m, '#a855f7', false);
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14;
        const r = Math.min(W, H) * 0.36 + (Math.random() * 20 - 10);
        const speed = Math.sqrt((G * m * 2) / r);
        addBody(
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r,
          -Math.sin(angle) * speed,
          Math.cos(angle) * speed,
          4,
          '#38bdf8'
        );
      }
    };

    const step = () => {
      // Interaksi magnet saat ditahan
      if (dragging && tool === 'magnet') {
        for (const b of bodies) {
          if (b.isHole) continue;
          const dx = currX - b.x;
          const dy = currY - b.y;
          const dist = Math.hypot(dx, dy) + 12;
          const pull = 180 / (dist * dist);
          b.vx += (dx / dist) * pull * 8;
          b.vy += (dy / dist) * pull * 8;
        }
      }

      // Hitung gravitasi antar benda
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          const dist = Math.sqrt(distSq);

          // Tabrakan & merger
          if (dist < a.radius + b.radius) {
            if (a.isHole || b.isHole) {
              const hole = a.isHole ? a : b;
              const preyIdx = a.isHole ? j : i;
              const prey = bodies[preyIdx];
              if (!prey.isHole) {
                hole.mass = Math.min(2000, hole.mass + prey.mass * 0.5);
                spawnSparks(prey.x, prey.y, prey.color, 10);
                bodies.splice(preyIdx, 1);
                if (preyIdx <= i) i--;
                break;
              }
            } else {
              const totalMass = a.mass + b.mass;
              const big = a.mass >= b.mass ? a : b;
              const smallIdx = a.mass >= b.mass ? j : i;
              const small = bodies[smallIdx];
              big.vx = (a.vx * a.mass + b.vx * b.mass) / totalMass;
              big.vy = (a.vy * a.mass + b.vy * b.mass) / totalMass;
              big.x = (a.x * a.mass + b.x * b.mass) / totalMass;
              big.y = (a.y * a.mass + b.y * b.mass) / totalMass;
              big.mass = totalMass;
              big.radius = Math.max(2.5, Math.min(22, Math.cbrt(totalMass) * 1.9));
              spawnSparks(small.x, small.y, small.color, 7);
              bodies.splice(smallIdx, 1);
              if (smallIdx <= i) i--;
              break;
            }
          }

          const softDistSq = Math.max(distSq, 60);
          const force = (G * a.mass * b.mass) / softDistSq;
          const fx = (force * dx) / (dist || 1);
          const fy = (force * dy) / (dist || 1);

          if (!a.isHole) {
            a.vx += fx / a.mass;
            a.vy += fy / a.mass;
          }
          if (!b.isHole) {
            b.vx -= fx / b.mass;
            b.vy -= fy / b.mass;
          }
        }
      }

      // Update posisi & pantul lembut di tepi jauh
      for (const b of bodies) {
        if (!b.isHole) {
          b.x += b.vx;
          b.y += b.vy;
        }
        if (showTrails && !b.isHole) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 26) b.trail.shift();
        } else {
          b.trail.length = 0;
        }
      }

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.04;
        if (s.life <= 0) sparks.splice(i, 1);
      }

      // Render
      ctx.fillStyle = showTrails ? 'rgba(4, 7, 17, 0.35)' : '#040711';
      ctx.fillRect(0, 0, W, H);

      // Jejak orbit
      if (showTrails) {
        for (const b of bodies) {
          if (b.trail.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(b.trail[0].x, b.trail[0].y);
          for (let i = 1; i < b.trail.length; i++) {
            ctx.lineTo(b.trail[i].x, b.trail[i].y);
          }
          ctx.strokeStyle = b.color;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = Math.max(1, b.radius * 0.3);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Gambar benda
      for (const b of bodies) {
        if (b.isHole) {
          const grad = ctx.createRadialGradient(b.x, b.y, b.radius * 0.4, b.x, b.y, b.radius * 2.2);
          grad.addColorStop(0, '#000000');
          grad.addColorStop(0.55, '#3b82f6');
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius * 2.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#000000';
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = b.color;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = b.radius * 1.4;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      // Sparks
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;

      // Garis ketapel saat menarik planet
      if (dragging && tool === 'planet') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(currX, currY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(startX, startY, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Efek cincin magnet
      if (dragging && tool === 'magnet') {
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(currX, currY, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      statsEl.textContent = `Objek: ${bodies.length}/${MAX_BODIES}`;
      rafId = requestAnimationFrame(step);
    };

    const onDown = (e) => {
      const p = getPos(e);
      dragging = true;
      startX = currX = p.x;
      startY = currY = p.y;

      if (tool === 'blackhole') {
        addBody(p.x, p.y, 0, 0, 900, '#3b82f6', true);
        dragging = false;
      } else if (tool === 'cluster') {
        for (let i = 0; i < 15; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = 12 + Math.random() * 44;
          const speed = 1.2 + Math.random() * 1.4;
          addBody(
            p.x + Math.cos(angle) * r,
            p.y + Math.sin(angle) * r,
            -Math.sin(angle) * speed,
            Math.cos(angle) * speed,
            3 + Math.random() * 4,
            palette[i % palette.length]
          );
        }
        dragging = false;
      }
    };

    const onMove = (e) => {
      if (!dragging) return;
      const p = getPos(e);
      currX = p.x;
      currY = p.y;
    };

    const onUp = () => {
      if (!dragging) return;
      if (tool === 'planet') {
        const vx = (startX - currX) * 0.045;
        const vy = (startY - currY) * 0.045;
        const color = palette[Math.floor(Math.random() * palette.length)];
        const mass = 8 + Math.random() * 14;
        addBody(startX, startY, vx, vy, mass, color, false);
      }
      dragging = false;
    };

    const hints = {
      planet: 'Tarik & lepas untuk melempar planet ke orbit.',
      blackhole: 'Ketuk layar untuk menaruh Black Hole penyedot.',
      cluster: 'Ketuk layar untuk meledakkan 15 partikel galaksi.',
      magnet: 'Tahan & geser jari untuk menarik partikel di sekitar.'
    };

    toolBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        toolBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tool = btn.dataset.tool;
        hintEl.textContent = hints[tool];
      });
    });

    btnSolar.addEventListener('click', loadSolarPreset);
    btnBinary.addEventListener('click', loadBinaryPreset);
    btnTrails.addEventListener('click', () => {
      showTrails = !showTrails;
      btnTrails.textContent = `Jejak: ${showTrails ? 'ON' : 'OFF'}`;
    });
    btnClear.addEventListener('click', () => {
      bodies = [];
      sparks = [];
    });

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', resize);

    resize();
    loadSolarPreset();
    rafId = requestAnimationFrame(step);

    this._cleanup = () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', resize);
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};
