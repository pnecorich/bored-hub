export const meta = {
  id: "neonapex",
  title: "Neon Apex",
  category: "Game",
  icon: "🏎️",
  desc: "Balapan arcade jalan berkelok ala Porsche GT dengan HP benturan, repair, dan nitro."
};

export default {
  mount(container) {
    const STORAGE_KEY = 'boredhub_neonapex_best';
    let bestData = { easy: 0, normal: 0, hard: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) bestData = { ...bestData, ...saved };
    } catch {}

    container.innerHTML = `
      <style>
        .na-wrap {
          display: flex; flex-direction: column; align-items: center;
          gap: 8px; width: 100%; max-width: 480px; margin: 0 auto;
          user-select: none; touch-action: none;
        }
        .na-hud {
          width: 100%; display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 6px; background: var(--surface); border: 2px solid var(--border);
          padding: 7px 8px; text-align: center; box-shadow: 3px 3px 0 #000;
        }
        .na-lbl {
          font-family: ui-monospace, monospace; font-size: 0.6rem;
          color: var(--muted); letter-spacing: 0.5px; text-transform: uppercase;
        }
        .na-val {
          font-family: ui-monospace, monospace; font-size: 0.98rem;
          font-weight: 900; color: var(--text);
        }
        .na-bars {
          width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
        }
        .na-bar-box {
          background: var(--surface); border: 2px solid var(--border);
          padding: 4px 6px;
        }
        .na-bar-head {
          display: flex; justify-content: space-between;
          font-family: ui-monospace, monospace; font-size: 0.58rem;
          font-weight: 800; margin-bottom: 3px;
        }
        .na-bar-track {
          width: 100%; height: 8px; background: #080b12; border: 1px solid var(--border);
          overflow: hidden;
        }
        .na-bar-fill {
          height: 100%; width: 100%; transform-origin: left center;
          will-change: transform;
        }
        .na-hp-fill { background: #22c55e; }
        .na-fuel-fill { background: #f59e0b; }
        .na-nitro-fill { background: #3b82f6; }

        .na-stage {
          position: relative; width: 100%; aspect-ratio: 3 / 4;
          max-height: 55dvh; background: #060913;
          border: 2px solid var(--border-strong);
          box-shadow: 4px 4px 0 #000; overflow: hidden;
        }
        #na-canvas { width: 100%; height: 100%; display: block; }

        .na-overlay {
          position: absolute; inset: 0; background: rgba(8, 11, 18, 0.88);
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 10px; padding: 18px; text-align: center;
        }
        .na-overlay.hidden { display: none; }
        .na-overlay h3 {
          font-size: 1.5rem; font-weight: 900; letter-spacing: 1px;
          text-transform: uppercase; color: var(--text);
        }
        .na-overlay p {
          font-size: 0.8rem; color: var(--muted); max-width: 280px; line-height: 1.4;
        }
        .na-diff-row {
          display: flex; gap: 6px; margin: 4px 0;
        }
        .na-diff-btn {
          padding: 6px 10px; background: var(--card); color: var(--muted);
          border: 2px solid var(--border); font-family: ui-monospace, monospace;
          font-size: 0.72rem; font-weight: 800; cursor: pointer;
        }
        .na-diff-btn.active {
          background: var(--accent); color: #080b12; border-color: var(--border-strong);
        }
        .na-touch {
          width: 100%; display: grid; grid-template-columns: 1fr 1.1fr 1fr;
          gap: 8px;
        }
        .na-tbtn {
          padding: 12px 6px; background: var(--card); color: var(--text);
          border: 2px solid var(--border-strong); box-shadow: 3px 3px 0 #000;
          font-family: ui-monospace, monospace; font-size: 0.82rem; font-weight: 900;
          cursor: pointer; touch-action: none;
        }
        .na-tbtn:active, .na-tbtn.pressed {
          background: var(--accent); color: #080b12;
          transform: translate(2px, 2px); box-shadow: 1px 1px 0 #000;
        }
        .na-tbtn-nitro {
          background: #0f172a; border-color: #22d3ee; color: #22d3ee;
        }
        .na-tbtn-nitro:active, .na-tbtn-nitro.pressed {
          background: #22d3ee; color: #080b12;
        }
      </style>

      <div class="na-wrap">
        <div class="na-hud">
          <div>
            <div class="na-lbl">Skor</div>
            <div id="na-score" class="na-val">0</div>
          </div>
          <div>
            <div class="na-lbl">Speed</div>
            <div id="na-speed" class="na-val">0</div>
          </div>
          <div>
            <div class="na-lbl">Jarak</div>
            <div id="na-dist" class="na-val">0.0</div>
          </div>
          <div>
            <div class="na-lbl">Rekor</div>
            <div id="na-best" class="na-val">${bestData.normal}</div>
          </div>
        </div>

        <div class="na-bars">
          <div class="na-bar-box">
            <div class="na-bar-head"><span>HP</span><span id="na-hp-txt">100%</span></div>
            <div class="na-bar-track"><div id="na-hp-bar" class="na-bar-fill na-hp-fill"></div></div>
          </div>
          <div class="na-bar-box">
            <div class="na-bar-head"><span>BENSIN</span><span id="na-fuel-txt">100%</span></div>
            <div class="na-bar-track"><div id="na-fuel-bar" class="na-bar-fill na-fuel-fill"></div></div>
          </div>
          <div class="na-bar-box">
            <div class="na-bar-head"><span>NITRO</span><span id="na-nitro-txt">45%</span></div>
            <div class="na-bar-track"><div id="na-nitro-bar" class="na-bar-fill na-nitro-fill"></div></div>
          </div>
        </div>

        <div class="na-stage">
          <canvas id="na-canvas" width="360" height="480"></canvas>
          <div id="na-overlay" class="na-overlay">
            <h3 id="na-ov-title">NEON APEX</h3>
            <p id="na-ov-desc">Bisa bertahan dari beberapa benturan! Ambil [R] Repair untuk memperbaiki mobil, [F] Bensin, dan [S] Shield.</p>
            <div class="na-diff-row" id="na-diffs">
              <button class="na-diff-btn" data-diff="easy" type="button">SANTAI</button>
              <button class="na-diff-btn active" data-diff="normal" type="button">NORMAL</button>
              <button class="na-diff-btn" data-diff="hard" type="button">EKSTREM</button>
            </div>
            <button id="na-start" class="btn-accent" style="padding:10px 26px;font-size:0.9rem;">MULAI BALAPAN</button>
          </div>
        </div>

        <div class="na-touch">
          <button id="na-left" class="na-tbtn" type="button">◀ KIRI</button>
          <button id="na-nitro" class="na-tbtn na-tbtn-nitro" type="button">⚡ NITRO</button>
          <button id="na-right" class="na-tbtn" type="button">KANAN ▶</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#na-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const scoreEl = container.querySelector('#na-score');
    const speedEl = container.querySelector('#na-speed');
    const distEl = container.querySelector('#na-dist');
    const bestEl = container.querySelector('#na-best');
    const hpBar = container.querySelector('#na-hp-bar');
    const hpTxt = container.querySelector('#na-hp-txt');
    const fuelBar = container.querySelector('#na-fuel-bar');
    const fuelTxt = container.querySelector('#na-fuel-txt');
    const nitroBar = container.querySelector('#na-nitro-bar');
    const nitroTxt = container.querySelector('#na-nitro-txt');
    const overlay = container.querySelector('#na-overlay');
    const ovTitle = container.querySelector('#na-ov-title');
    const ovDesc = container.querySelector('#na-ov-desc');
    const btnStart = container.querySelector('#na-start');
    const diffBtns = container.querySelectorAll('.na-diff-btn');
    const btnLeft = container.querySelector('#na-left');
    const btnRight = container.querySelector('#na-right');
    const btnNitro = container.querySelector('#na-nitro');

    const DIFFS = {
      easy:   { baseSpeed: 4.4, maxSpeed: 8.2, spawnRate: 68, fuelDrain: 0.04, dmgScale: 0.75 },
      normal: { baseSpeed: 5.4, maxSpeed: 10.2, spawnRate: 52, fuelDrain: 0.052, dmgScale: 1.0 },
      hard:   { baseSpeed: 6.5, maxSpeed: 12.4, spawnRate: 39, fuelDrain: 0.065, dmgScale: 1.25 }
    };

    let diff = 'normal';
    let state = 'idle';
    let rafId = null;
    let frame = 0;

    let roadWidth = 236;
    let roadCurve = 0;
    let targetCurve = 0;
    let curveTimer = 0;
    let scrollY = 0;

    let player = { x: W / 2, y: H - 86, w: 32, h: 58, vx: 0, shield: 0, tilt: 0, invuln: 0 };
    let speed = 0;
    let score = 0;
    let distance = 0;
    let hp = 100;
    let fuel = 100;
    let nitro = 45;
    let combo = 0;
    let comboTimer = 0;
    let shake = 0;

    let enemies = [];
    let pickups = [];
    let floatTexts = [];
    let sparks = [];
    let smokes = [];

    const input = { left: false, right: false, nitro: false };

    const getRoadCenterAt = (y) => {
      const t = (H - y) / H;
      return W / 2 + roadCurve * (t * t) * 75;
    };

    const addFloat = (x, y, text, color) => {
      floatTexts.push({ x, y, text, color, life: 1 });
    };

    const spawnSparks = (x, y, color, count = 12) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 1.5 + Math.random() * 4;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
      }
    };

    const spawnEnemy = () => {
      const lanes = [-0.66, -0.22, 0.22, 0.66];
      const laneOffset = lanes[Math.floor(Math.random() * lanes.length)] * (roadWidth / 2);
      const roll = Math.random();
      let type = 'sedan';
      let color = '#3b82f6';
      let relSpeed = 0.48;
      let w = 28, h = 48;

      if (roll > 0.78) {
        type = 'interceptor';
        color = '#ef4444';
        relSpeed = 0.72;
        w = 28; h = 52;
      } else if (roll > 0.42) {
        type = 'suv';
        color = '#a855f7';
        relSpeed = 0.56;
        w = 32; h = 56;
      }

      enemies.push({
        laneOffset,
        y: -70,
        w, h, color, type, relSpeed,
        passed: false,
        vxPush: 0,
        hitCooldown: 0,
        shiftTimer: 80 + Math.floor(Math.random() * 120),
        shiftDir: Math.random() > 0.5 ? 1 : -1
      });
    };

    const spawnPickup = () => {
      const roll = Math.random();
      let kind = 'fuel';
      if (hp < 85 && roll < 0.38) {
        kind = 'repair';
      } else if (roll > 0.78 && player.shield === 0) {
        kind = 'shield';
      }
      const laneOffset = (Math.random() * 1.4 - 0.7) * (roadWidth / 2);
      pickups.push({
        laneOffset,
        y: -40,
        r: 12,
        kind
      });
    };

    const startGame = () => {
      const cfg = DIFFS[diff];
      state = 'playing';
      frame = 0;
      score = 0;
      distance = 0;
      speed = cfg.baseSpeed;
      hp = 100;
      fuel = 100;
      nitro = 45;
      combo = 0;
      comboTimer = 0;
      shake = 0;
      roadCurve = 0;
      targetCurve = 0;
      curveTimer = 160;

      player.x = W / 2;
      player.vx = 0;
      player.shield = 0;
      player.tilt = 0;
      player.invuln = 0;

      enemies = [];
      pickups = [];
      floatTexts = [];
      sparks = [];
      smokes = [];

      bestEl.textContent = bestData[diff];
      overlay.classList.add('hidden');
    };

    const endGame = (reason) => {
      state = 'gameover';
      const finalScore = Math.floor(score);
      if (finalScore > bestData[diff]) {
        bestData[diff] = finalScore;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bestData));
      }
      bestEl.textContent = bestData[diff];
      ovTitle.textContent = 'RACE OVER';
      ovDesc.textContent = `${reason} | Skor: ${finalScore} | Jarak: ${distance.toFixed(1)} km | Rekor (${diff.toUpperCase()}): ${bestData[diff]}`;
      btnStart.textContent = 'BALAP LAGI';
      overlay.classList.remove('hidden');
    };

    // Desain khusus Porsche 911 GT Top-Down
    const drawPorsche = (x, y, w, h, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(player.tilt);
      if (player.invuln > 0 && Math.floor(frame / 4) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      const hw = w / 2;
      const hh = h / 2;

      // Bayangan
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(3, 5, hw * 0.96, hh * 0.98, 0, 0, Math.PI * 2);
      ctx.fill();

      // Roda (sedikit terlihat di pinggir fender)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-hw - 1, -hh + 8, 3, 10);
      ctx.fillRect(hw - 2, -hh + 8, 3, 10);
      ctx.fillRect(-hw - 1, hh - 19, 3, 11);
      ctx.fillRect(hw - 2, hh - 19, 3, 11);

      // Siluet bodi widebody Porsche 911 (belakang lebar, depan meruncing bulat)
      ctx.fillStyle = color;
      ctx.strokeStyle = '#080b12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -hh); // ujung hidung tengah
      ctx.bezierCurveTo(hw * 0.68, -hh, hw * 0.92, -hh * 0.65, hw * 0.88, -hh * 0.25); // fender depan kanan
      ctx.bezierCurveTo(hw * 0.86, 0, hw * 1.06, hh * 0.28, hw * 1.02, hh * 0.68); // pinggul widebody kanan
      ctx.bezierCurveTo(hw * 0.98, hh * 0.94, hw * 0.72, hh, 0, hh); // bumper belakang kanan
      ctx.bezierCurveTo(-hw * 0.72, hh, -hw * 0.98, hh * 0.94, -hw * 1.02, hh * 0.68); // bumper belakang kiri
      ctx.bezierCurveTo(-hw * 1.06, hh * 0.28, -hw * 0.86, 0, -hw * 0.88, -hh * 0.25); // pinggul widebody kiri
      ctx.bezierCurveTo(-hw * 0.92, -hh * 0.65, -hw * 0.68, -hh, 0, -hh); // fender depan kiri
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Garis kontur kap depan (frunk) & ventilasi GT
      ctx.strokeStyle = 'rgba(8, 11, 18, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.48, -hh * 0.72);
      ctx.quadraticCurveTo(0, -hh * 0.86, hw * 0.48, -hh * 0.72);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-hw * 0.28, -hh * 0.68, hw * 0.56, 3);

      // Spion samping aerodinamis
      ctx.fillStyle = color;
      ctx.strokeStyle = '#080b12';
      ctx.lineWidth = 1;
      ctx.fillRect(-hw * 1.04, -hh * 0.22, 4.5, 4);
      ctx.fillRect(hw * 1.04 - 4.5, -hh * 0.22, 4.5, 4);

      // Greenhouse / kaca & atap teardrop khas 911
      ctx.fillStyle = '#0b1120';
      ctx.beginPath();
      ctx.moveTo(0, -hh * 0.38);
      ctx.quadraticCurveTo(hw * 0.66, -hh * 0.36, hw * 0.62, hh * 0.04);
      ctx.quadraticCurveTo(hw * 0.58, hh * 0.56, 0, hh * 0.62);
      ctx.quadraticCurveTo(-hw * 0.58, hh * 0.56, -hw * 0.62, hh * 0.04);
      ctx.quadraticCurveTo(-hw * 0.66, -hh * 0.36, 0, -hh * 0.38);
      ctx.closePath();
      ctx.fill();

      // Panel atap sewarna bodi dengan garis kaca
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-hw * 0.42, -hh * 0.14, hw * 0.84, hh * 0.44, 5);
      ctx.fill();

      // Kaca sunroof gelap
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-hw * 0.3, -hh * 0.07, hw * 0.6, hh * 0.24, 3);
      ctx.fill();

      // Kisi-kisi udara mesin belakang (engine deck lid)
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 2.4, hh * 0.65);
        ctx.lineTo(i * 2.4, hh * 0.78);
        ctx.stroke();
      }

      // Lampu depan bulat/oval ikonik Porsche
      ctx.fillStyle = '#fef9c3';
      ctx.save();
      ctx.translate(-hw * 0.62, -hh * 0.72);
      ctx.rotate(-0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(hw * 0.62, -hh * 0.72);
      ctx.rotate(0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Light bar belakang merah menyambung penuh khas Porsche modern
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 6;
      ctx.fillRect(-hw * 0.78, hh * 0.88, hw * 1.56, 3);
      ctx.shadowBlur = 0;

      // Spoiler / Rear Wing GT3 di bagian belakang
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-hw * 1.05, hh * 0.74, w * 1.05, 5.5, 2);
      ctx.fill();
      ctx.stroke();

      // Endplate wing kiri & kanan
      ctx.fillStyle = color;
      ctx.fillRect(-hw * 1.08, hh * 0.71, 2.8, 10);
      ctx.fillRect(hw * 1.08 - 2.8, hh * 0.71, 2.8, 10);

      // Knalpot ganda tengah + api nitro kembar
      if (input.nitro && nitro > 1) {
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        const fLen = 9 + Math.random() * 14;
        ctx.fillRect(-4.5, hh, 3.5, fLen);
        ctx.fillRect(1, hh, 3.5, fLen);
        ctx.shadowBlur = 0;
      }

      // Perisai shield
      if (player.shield > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(w, h) * 0.64, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawEnemyCar = (x, y, w, h, color) => {
      ctx.save();
      ctx.translate(x, y);

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);

      ctx.fillStyle = color;
      ctx.strokeStyle = '#080b12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 4, -h / 2 + 12, w - 8, h - 26, 3);
      ctx.fill();

      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-w / 2 + 4, h / 2 - 4, 6, 3);
      ctx.fillRect(w / 2 - 10, h / 2 - 4, 6, 3);

      ctx.restore();
    };

    const step = () => {
      const cfg = DIFFS[diff];

      if (state === 'playing') {
        frame++;
        if (player.invuln > 0) player.invuln--;

        curveTimer--;
        if (curveTimer <= 0) {
          targetCurve = (Math.random() * 2 - 1) * 1.1;
          curveTimer = 180 + Math.floor(Math.random() * 180);
        }
        roadCurve += (targetCurve - roadCurve) * 0.012;

        const usingNitro = input.nitro && nitro > 1;
        if (usingNitro) {
          nitro = Math.max(0, nitro - 0.55);
          speed = Math.min(cfg.maxSpeed + 4.2, speed + 0.18);
          if (frame % 3 === 0) shake = Math.max(shake, 1.5);
        } else {
          const targetSpd = Math.min(cfg.maxSpeed, cfg.baseSpeed + distance * 0.18);
          speed += (targetSpd - speed) * 0.03;
          nitro = Math.min(100, nitro + 0.04);
        }

        scrollY = (scrollY + speed * 1.8) % 48;
        distance += speed * 0.0022;
        score += speed * (usingNitro ? 0.32 : 0.16);
        fuel -= cfg.fuelDrain * (usingNitro ? 1.25 : 1);

        if (comboTimer > 0) {
          comboTimer--;
          if (comboTimer === 0) combo = 0;
        }

        if (fuel <= 0) {
          fuel = 0;
          endGame('Kehabisan bensin!');
        }

        if (hp < 40 && frame % 5 === 0) {
          smokes.push({
            x: player.x + (Math.random() - 0.5) * 12,
            y: player.y - 18,
            r: 4 + Math.random() * 4,
            life: 1
          });
        }

        const steerForce = 0.95;
        if (input.left) player.vx -= steerForce;
        if (input.right) player.vx += steerForce;
        player.vx *= 0.82;
        player.vx -= roadCurve * (speed * 0.035);
        player.x += player.vx;
        player.tilt = player.vx * 0.038;

        const centerPlayer = getRoadCenterAt(player.y);
        const minX = centerPlayer - roadWidth / 2 + player.w / 2 + 4;
        const maxX = centerPlayer + roadWidth / 2 - player.w / 2 - 4;
        if (player.x < minX) { player.x = minX; player.vx = Math.abs(player.vx) * 0.4; }
        if (player.x > maxX) { player.x = maxX; player.vx = -Math.abs(player.vx) * 0.4; }

        const spawnEvery = Math.max(26, Math.floor(cfg.spawnRate - distance * 0.8));
        if (frame % spawnEvery === 0) spawnEnemy();
        if (frame % 150 === 0) spawnPickup();

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.y += speed * (1 - e.relSpeed) + 1.4;
          if (e.hitCooldown > 0) e.hitCooldown--;

          if (Math.abs(e.vxPush) > 0.1) {
            e.laneOffset += e.vxPush;
            e.vxPush *= 0.86;
          }

          if (e.type === 'interceptor') {
            e.shiftTimer--;
            if (e.shiftTimer <= 0) {
              e.laneOffset += e.shiftDir * 0.85;
              const limit = roadWidth / 2 - e.w / 2 - 10;
              if (e.laneOffset > limit || e.laneOffset < -limit) e.shiftDir *= -1;
            }
          }

          const ex = getRoadCenterAt(e.y) + e.laneOffset;
          const dx = player.x - ex;
          const dy = player.y - e.y;
          const adx = Math.abs(dx);
          const ady = Math.abs(dy);

          if (adx < (player.w + e.w) * 0.46 && ady < (player.h + e.h) * 0.46) {
            if (e.hitCooldown === 0 && player.invuln === 0) {
              const pushDir = dx >= 0 ? 1 : -1;

              if (player.shield > 0) {
                player.shield = 0;
                player.invuln = 36;
                e.hitCooldown = 30;
                e.vxPush = -pushDir * 6;
                spawnSparks(ex, e.y, '#22d3ee', 16);
                addFloat(player.x, player.y - 30, 'SHIELD BREAK', '#22d3ee');
                shake = 6;
                if (navigator.vibrate) navigator.vibrate(40);
              } else {
                const isSideScrape = adx > ady * 0.72;
                const rawDmg = isSideScrape ? 16 : 32;
                const dmg = Math.round(rawDmg * cfg.dmgScale);

                hp = Math.max(0, hp - dmg);
                player.vx = pushDir * (isSideScrape ? 5.5 : 4.2);
                e.vxPush = -pushDir * (isSideScrape ? 4.5 : 3.2);
                speed = Math.max(cfg.baseSpeed * 0.65, speed * (isSideScrape ? 0.85 : 0.62));
                player.invuln = 48;
                e.hitCooldown = 36;
                combo = 0;
                shake = isSideScrape ? 6 : 11;

                spawnSparks((player.x + ex) / 2, (player.y + e.y) / 2, '#f97316', isSideScrape ? 12 : 20);
                addFloat(player.x, player.y - 34, `${isSideScrape ? 'SENGGOL' : 'TABRAK'} -${dmg}%`, '#ef4444');
                if (navigator.vibrate) navigator.vibrate(isSideScrape ? 35 : 75);

                if (hp <= 0) {
                  endGame('Mobil hancur!');
                  break;
                }
              }
            }
          }

          if (!e.passed && e.y > player.y + 12) {
            e.passed = true;
            if (adx < (player.w + e.w) * 0.92 && player.invuln === 0) {
              combo++;
              comboTimer = 110;
              const bonus = 40 * combo;
              score += bonus;
              nitro = Math.min(100, nitro + 18);
              addFloat(player.x, player.y - 34, `NEAR MISS +${bonus}`, '#fbbf24');
            }
          }

          if (e.y > H + 70) enemies.splice(i, 1);
        }

        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.y += speed * 0.85;
          const px = getRoadCenterAt(p.y) + p.laneOffset;
          const dist = Math.hypot(player.x - px, player.y - p.y);
          if (dist < p.r + 22) {
            if (p.kind === 'repair') {
              hp = Math.min(100, hp + 35);
              score += 30;
              addFloat(px, p.y, '+35% REPAIR', '#4ade80');
              spawnSparks(px, p.y, '#4ade80', 10);
            } else if (p.kind === 'fuel') {
              fuel = Math.min(100, fuel + 32);
              score += 25;
              addFloat(px, p.y, '+BENSIN', '#f59e0b');
            } else {
              player.shield = 1;
              score += 35;
              addFloat(px, p.y, '+SHIELD', '#22d3ee');
            }
            pickups.splice(i, 1);
            continue;
          }
          if (p.y > H + 30) pickups.splice(i, 1);
        }

        scoreEl.textContent = Math.floor(score);
        speedEl.textContent = Math.round(speed * 26);
        distEl.textContent = distance.toFixed(1);

        hpBar.style.transform = `scaleX(${Math.max(0, hp / 100)})`;
        hpBar.style.background = hp < 30 ? '#ef4444' : hp < 60 ? '#f59e0b' : '#22c55e';
        hpTxt.textContent = `${Math.round(hp)}%`;

        fuelBar.style.transform = `scaleX(${Math.max(0, fuel / 100)})`;
        fuelBar.style.background = fuel < 25 ? '#ef4444' : '#f59e0b';
        fuelTxt.textContent = `${Math.round(fuel)}%`;

        nitroBar.style.transform = `scaleX(${Math.max(0, nitro / 100)})`;
        nitroTxt.textContent = `${Math.round(nitro)}%`;
      }

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
        shake *= 0.85;
      }

      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);

      const stripH = 16;
      for (let y = -stripH; y < H + stripH; y += stripH) {
        const cx1 = getRoadCenterAt(y);
        const cx2 = getRoadCenterAt(y + stripH);
        const hw = roadWidth / 2;

        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.moveTo(cx1 - hw, y);
        ctx.lineTo(cx1 + hw, y);
        ctx.lineTo(cx2 + hw, y + stripH);
        ctx.lineTo(cx2 - hw, y + stripH);
        ctx.closePath();
        ctx.fill();

        const stripe = Math.floor((y - scrollY) / 24) % 2 === 0;
        ctx.fillStyle = stripe ? '#3b82f6' : '#f8fafc';
        ctx.fillRect(cx1 - hw - 8, y, 8, stripH);
        ctx.fillRect(cx1 + hw, y, 8, stripH);

        if (stripe) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
          ctx.fillRect(cx1 - 2, y, 4, stripH);
        }
      }

      for (const p of pickups) {
        const px = getRoadCenterAt(p.y) + p.laneOffset;
        let bg = '#f59e0b';
        let label = 'F';
        if (p.kind === 'repair') { bg = '#4ade80'; label = 'R'; }
        else if (p.kind === 'shield') { bg = '#22d3ee'; label = 'S'; }

        ctx.fillStyle = bg;
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        ctx.fillRect(px - p.r, p.y - p.r, p.r * 2, p.r * 2);
        ctx.strokeRect(px - p.r, p.y - p.r, p.r * 2, p.r * 2);
        ctx.fillStyle = '#080b12';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px, p.y + 1);
      }

      for (let i = smokes.length - 1; i >= 0; i--) {
        const sm = smokes[i];
        sm.y += 1.2;
        sm.r += 0.25;
        sm.life -= 0.03;
        if (sm.life <= 0) {
          smokes.splice(i, 1);
        } else {
          ctx.globalAlpha = sm.life * 0.45;
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      for (const e of enemies) {
        const ex = getRoadCenterAt(e.y) + e.laneOffset;
        drawEnemyCar(ex, e.y, e.w, e.h, e.color);
      }

      drawPorsche(player.x, player.y, player.w, player.h, '#f8fafc');

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.04;
        if (s.life <= 0) {
          sparks.splice(i, 1);
        } else {
          ctx.globalAlpha = s.life;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x, s.y, 4, 4);
        }
      }
      ctx.globalAlpha = 1;

      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y -= 1.2;
        ft.life -= 0.025;
        if (ft.life <= 0) {
          floatTexts.splice(i, 1);
        } else {
          ctx.globalAlpha = ft.life;
          ctx.fillStyle = ft.color;
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(ft.text, ft.x, ft.y);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(step);
    };

    const bindHold = (el, key) => {
      const down = (e) => { e.preventDefault(); input[key] = true; el.classList.add('pressed'); };
      const up = () => { input[key] = false; el.classList.remove('pressed'); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
      return () => {
        el.removeEventListener('pointerdown', down);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        el.removeEventListener('pointerleave', up);
      };
    };

    const unbindL = bindHold(btnLeft, 'left');
    const unbindR = bindHold(btnRight, 'right');
    const unbindN = bindHold(btnNitro, 'nitro');

    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = true;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') input.nitro = true;
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') input.nitro = false;
    };

    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        diff = btn.dataset.diff;
        bestEl.textContent = bestData[diff];
      });
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    btnStart.addEventListener('click', startGame);

    rafId = requestAnimationFrame(step);

    this._cleanup = () => {
      cancelAnimationFrame(rafId);
      unbindL();
      unbindR();
      unbindN();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};
