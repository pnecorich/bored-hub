export const meta = {
  id: "cyberdino",
  title: "Cyber Dino",
  category: "Game",
  icon: "🦖",
  desc: "Dino runner berwarna dengan double jump, siklus siang-malam, power-up, dan audio."
};

export default {
  mount(container) {
    const STORAGE_KEY = 'boredhub_cyberdino_best';
    let bestData = { easy: 0, normal: 0, hard: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) bestData = { ...bestData, ...saved };
    } catch {}

    // --- Web Audio API Synthesizer (100% offline) ---
    let audioCtx = null;
    let soundOn = true;

    const ensureAudio = () => {
      if (!soundOn) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    };

    const playTone = (freq, endFreq, dur, type = 'square', vol = 0.08) => {
      const ctxA = ensureAudio();
      if (!ctxA) return;
      const t = ctxA.currentTime;
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      }
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctxA.destination);
      osc.start(t);
      osc.stop(t + dur);
    };

    const sfx = {
      jump: () => playTone(260, 560, 0.11, 'square', 0.06),
      doubleJump: () => {
        playTone(420, 780, 0.09, 'triangle', 0.07);
        setTimeout(() => playTone(560, 960, 0.08, 'sine', 0.06), 45);
      },
      duck: () => playTone(220, 110, 0.08, 'sawtooth', 0.04),
      coin: () => {
        playTone(880, 1320, 0.07, 'sine', 0.07);
        setTimeout(() => playTone(1320, 1760, 0.1, 'sine', 0.06), 55);
      },
      powerup: () => {
        playTone(440, 880, 0.1, 'triangle', 0.08);
        setTimeout(() => playTone(660, 1320, 0.14, 'triangle', 0.08), 80);
      },
      milestone: () => {
        playTone(587, 587, 0.08, 'square', 0.05);
        setTimeout(() => playTone(880, 880, 0.14, 'square', 0.05), 85);
      },
      shieldBreak: () => playTone(320, 90, 0.22, 'sawtooth', 0.09),
      hit: () => {
        playTone(180, 48, 0.28, 'sawtooth', 0.1);
        setTimeout(() => playTone(120, 35, 0.25, 'square', 0.08), 90);
      }
    };

    container.innerHTML = `
      <style>
        .cd-wrap {
          display: flex; flex-direction: column; align-items: center;
          gap: 10px; width: 100%; max-width: 720px; margin: 0 auto;
          user-select: none; touch-action: none;
        }
        .cd-hud {
          width: 100%; display: grid; grid-template-columns: repeat(4, 1fr) auto;
          gap: 6px; background: var(--surface); border: 2px solid var(--border);
          padding: 8px 10px; text-align: center; box-shadow: 3px 3px 0 #000;
          align-items: center;
        }
        .cd-lbl {
          font-family: ui-monospace, monospace; font-size: 0.6rem;
          color: var(--muted); letter-spacing: 0.5px; text-transform: uppercase;
        }
        .cd-val {
          font-family: ui-monospace, monospace; font-size: 1.02rem;
          font-weight: 900; color: var(--text);
        }
        .cd-mute {
          background: var(--card); border: 2px solid var(--border);
          color: var(--text); font-size: 1rem; width: 38px; height: 34px;
          cursor: pointer; display: grid; place-items: center;
        }
        .cd-mute:active { transform: translate(1px, 1px); }

        .cd-stage {
          position: relative; width: 100%; aspect-ratio: 16 / 9;
          max-height: 54dvh; border: 2px solid var(--border-strong);
          box-shadow: 5px 5px 0 #000; overflow: hidden; background: #0f172a;
        }
        #cd-canvas { width: 100%; height: 100%; display: block; touch-action: none; }

        .cd-overlay {
          position: absolute; inset: 0; background: rgba(8, 11, 18, 0.84);
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 10px; padding: 16px; text-align: center;
        }
        .cd-overlay.hidden { display: none; }
        .cd-overlay h3 {
          font-size: clamp(1.3rem, 4vw, 1.9rem); font-weight: 900;
          letter-spacing: 1.2px; color: #38bdf8;
          text-shadow: 3px 3px 0 #000;
        }
        .cd-overlay p {
          font-size: 0.82rem; color: #cbd5e1; max-width: 360px; line-height: 1.4;
        }
        .cd-diff-row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
        .cd-diff-btn {
          padding: 7px 14px; background: var(--card); color: var(--muted);
          border: 2px solid var(--border); font-family: ui-monospace, monospace;
          font-size: 0.74rem; font-weight: 800; cursor: pointer;
        }
        .cd-diff-btn.active {
          background: #22d3ee; color: #080b12; border-color: #f8fafc;
          box-shadow: 3px 3px 0 #000;
        }
        .cd-controls {
          width: 100%; display: grid; grid-template-columns: 1fr 1.35fr; gap: 10px;
        }
        .cd-btn {
          padding: 14px 10px; background: var(--card); color: var(--text);
          border: 2px solid var(--border-strong); box-shadow: 4px 4px 0 #000;
          font-family: ui-monospace, monospace; font-size: 0.9rem; font-weight: 900;
          cursor: pointer; touch-action: none; letter-spacing: 0.5px;
        }
        .cd-btn-jump {
          background: #3b82f6; color: #080b12;
        }
        .cd-btn:active, .cd-btn.pressed {
          transform: translate(2px, 2px); box-shadow: 1px 1px 0 #000;
          background: #22d3ee; color: #080b12;
        }
        .cd-tip {
          font-family: ui-monospace, monospace; font-size: 0.72rem;
          color: var(--muted); text-align: center;
        }
      </style>

      <div class="cd-wrap">
        <div class="cd-hud">
          <div>
            <div class="cd-lbl">Skor</div>
            <div id="cd-score" class="cd-val">0</div>
          </div>
          <div>
            <div class="cd-lbl">Koin</div>
            <div id="cd-coins" class="cd-val" style="color:#facc15;">0</div>
          </div>
          <div>
            <div class="cd-lbl">Speed</div>
            <div id="cd-speed" class="cd-val" style="color:#38bdf8;">1.0x</div>
          </div>
          <div>
            <div class="cd-lbl">Rekor</div>
            <div id="cd-best" class="cd-val" style="color:#4ade80;">${bestData.normal}</div>
          </div>
          <button id="cd-mute" class="cd-mute" type="button" aria-label="Toggle suara">🔊</button>
        </div>

        <div class="cd-stage" id="cd-stage">
          <canvas id="cd-canvas" width="640" height="360"></canvas>
          <div id="cd-overlay" class="cd-overlay">
            <h3 id="cd-ov-title">CYBER DINO</h3>
            <p id="cd-ov-desc">Tap di mana saja untuk Lompat (bisa Double Jump!). Swipe bawah / tahan tombol NUNDUK untuk menghindar dari drone.</p>
            <div class="cd-diff-row" id="cd-diffs">
              <button class="cd-diff-btn" data-diff="easy" type="button">SANTAI</button>
              <button class="cd-diff-btn active" data-diff="normal" type="button">NORMAL</button>
              <button class="cd-diff-btn" data-diff="hard" type="button">EKSTREM</button>
            </div>
            <button id="cd-start" class="btn-accent" style="padding:11px 28px;font-size:0.95rem;">MULAI LARI</button>
          </div>
        </div>

        <div class="cd-controls">
          <button id="cd-duck" class="cd-btn" type="button">▼ NUNDUK</button>
          <button id="cd-jump" class="cd-btn cd-btn-jump" type="button">▲ LOMPAT (2x)</button>
        </div>

        <div class="cd-tip">Ponsel: Tap layar = Lompat · Swipe bawah = Nunduk | PC: Spasi/↑ &amp; ↓</div>
      </div>
    `;

    const canvas = container.querySelector('#cd-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const GROUND_Y = 296;

    const scoreEl = container.querySelector('#cd-score');
    const coinsEl = container.querySelector('#cd-coins');
    const speedEl = container.querySelector('#cd-speed');
    const bestEl = container.querySelector('#cd-best');
    const muteBtn = container.querySelector('#cd-mute');
    const stageEl = container.querySelector('#cd-stage');
    const overlay = container.querySelector('#cd-overlay');
    const ovTitle = container.querySelector('#cd-ov-title');
    const ovDesc = container.querySelector('#cd-ov-desc');
    const btnStart = container.querySelector('#cd-start');
    const diffBtns = container.querySelectorAll('.cd-diff-btn');
    const btnDuck = container.querySelector('#cd-duck');
    const btnJump = container.querySelector('#cd-jump');

    const DIFFS = {
      easy:   { startSpeed: 5.2, maxSpeed: 10.5, accel: 0.0011, spawnMin: 68, spawnMax: 112, droneChance: 0.25 },
      normal: { startSpeed: 6.4, maxSpeed: 13.5, accel: 0.0016, spawnMin: 52, spawnMax: 92,  droneChance: 0.36 },
      hard:   { startSpeed: 7.8, maxSpeed: 16.5, accel: 0.0022, spawnMin: 40, spawnMax: 76,  droneChance: 0.45 }
    };

    let diff = 'normal';
    let state = 'idle';
    let rafId = null;
    let frame = 0;

    let speed = 6.4;
    let score = 0;
    let lastMilestone = 0;
    let coinCount = 0;
    let spawnTimer = 60;
    let shake = 0;
    let groundScroll = 0;
    let hillScroll = 0;

    const dino = {
      x: 92,
      y: GROUND_Y,
      w: 38,
      h: 48,
      duckH: 26,
      vy: 0,
      jumps: 0,
      maxJumps: 2,
      ducking: false,
      shield: 0,
      magnet: 0,
      invuln: 0
    };

    let obstacles = [];
    let coins = [];
    let powerups = [];
    let particles = [];
    let floatTexts = [];
    const stars = Array.from({ length: 34 }, () => ({
      x: Math.random() * W,
      y: 16 + Math.random() * 140,
      r: 1 + Math.random() * 1.8
    }));

    const addFloat = (x, y, text, color) => {
      floatTexts.push({ x, y, text, color, life: 1 });
    };

    const spawnBurst = (x, y, color, count = 10) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 1.5 + Math.random() * 4.5;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1, color, r: 2 + Math.random() * 3 });
      }
    };

    const doJump = () => {
      if (state !== 'playing') return;
      ensureAudio();
      if (dino.jumps < dino.maxJumps) {
        const isFirst = dino.jumps === 0;
        dino.vy = isFirst ? -13.2 : -11.4;
        dino.jumps++;
        dino.ducking = false;
        if (isFirst) {
          sfx.jump();
          spawnBurst(dino.x + 12, GROUND_Y - 2, '#38bdf8', 6);
        } else {
          sfx.doubleJump();
          spawnBurst(dino.x + 16, dino.y - 4, '#f472b6', 10);
        }
      }
    };

    const setDuck = (active) => {
      if (active && !dino.ducking && state === 'playing') {
        sfx.duck();
        if (dino.y < GROUND_Y) dino.vy = Math.max(dino.vy, 11); // Fast-fall
      }
      dino.ducking = active;
    };

    const startGame = () => {
      ensureAudio();
      const cfg = DIFFS[diff];
      state = 'playing';
      frame = 0;
      speed = cfg.startSpeed;
      score = 0;
      lastMilestone = 0;
      coinCount = 0;
      spawnTimer = 55;
      shake = 0;

      dino.y = GROUND_Y;
      dino.vy = 0;
      dino.jumps = 0;
      dino.ducking = false;
      dino.shield = 0;
      dino.magnet = 0;
      dino.invuln = 0;

      obstacles = [];
      coins = [];
      powerups = [];
      particles = [];
      floatTexts = [];

      bestEl.textContent = bestData[diff];
      overlay.classList.add('hidden');
      sfx.milestone();
    };

    const endGame = () => {
      state = 'gameover';
      sfx.hit();
      shake = 12;
      if (navigator.vibrate) navigator.vibrate(90);
      const finalScore = Math.floor(score);
      if (finalScore > bestData[diff]) {
        bestData[diff] = finalScore;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bestData));
      }
      bestEl.textContent = bestData[diff];
      ovTitle.textContent = 'GAME OVER';
      ovDesc.textContent = `Skor: ${finalScore} | Koin: ${coinCount} | Rekor (${diff.toUpperCase()}): ${bestData[diff]}`;
      btnStart.textContent = 'MAIN LAGI';
      overlay.classList.remove('hidden');
    };

    const spawnWave = () => {
      const cfg = DIFFS[diff];
      const roll = Math.random();
      if (roll < cfg.droneChance && score > 40) {
        // Drone / Pterodactyl terbang
        const low = Math.random() > 0.45;
        obstacles.push({
          kind: 'drone',
          x: W + 30,
          y: low ? GROUND_Y - 38 : GROUND_Y - 82,
          w: 44,
          h: 24,
          phase: Math.random() * Math.PI * 2
        });
      } else {
        // Kaktus neon (tunggal, tinggi, atau ganda)
        const variant = Math.random();
        if (variant > 0.72) {
          obstacles.push({ kind: 'cactus', x: W + 24, y: GROUND_Y, w: 46, h: 42, arms: 2 });
        } else if (variant > 0.36) {
          obstacles.push({ kind: 'cactus', x: W + 24, y: GROUND_Y, w: 28, h: 56, arms: 1 });
        } else {
          obstacles.push({ kind: 'cactus', x: W + 24, y: GROUND_Y, w: 24, h: 38, arms: 1 });
        }
      }

      // Bonus koin melengkung di atas rintangan
      if (Math.random() < 0.75) {
        const count = 3 + Math.floor(Math.random() * 2);
        const startX = W + 20 + Math.random() * 40;
        const arcH = 72 + Math.random() * 40;
        for (let i = 0; i < count; i++) {
          coins.push({
            x: startX + i * 32,
            y: GROUND_Y - arcH - Math.sin((i / (count - 1)) * Math.PI) * 34,
            r: 9
          });
        }
      }

      // Power-up langka (Shield / Magnet)
      if (Math.random() < 0.16 && powerups.length === 0) {
        powerups.push({
          kind: Math.random() > 0.5 ? 'shield' : 'magnet',
          x: W + 110,
          y: GROUND_Y - 95,
          r: 13
        });
      }

      spawnTimer = cfg.spawnMin + Math.floor(Math.random() * (cfg.spawnMax - cfg.spawnMin));
    };

    const drawSky = () => {
      // Siklus siang -> senja -> malam neon setiap 350 skor
      const cycle = (score % 900) / 900;
      let topCol = '#0ea5e9', botCol = '#bae6fd', hillCol = '#0284c7', isNight = false;
      if (cycle >= 0.33 && cycle < 0.66) {
        // Senja
        topCol = '#7c3aed'; botCol = '#fb7185'; hillCol = '#4c1d95';
      } else if (cycle >= 0.66) {
        // Malam Neon
        topCol = '#090d1a'; botCol = '#1e1b4b'; hillCol = '#172554'; isNight = true;
      }

      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      grad.addColorStop(0, topCol);
      grad.addColorStop(1, botCol);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Bintang saat malam
      if (isNight || cycle >= 0.45) {
        ctx.fillStyle = '#f8fafc';
        for (const s of stars) {
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(frame * 0.08 + s.x);
          ctx.fillRect(s.x, s.y, s.r, s.r);
        }
        ctx.globalAlpha = 1;
      }

      // Matahari / Bulan
      ctx.beginPath();
      ctx.arc(W - 92, 68, 26, 0, Math.PI * 2);
      ctx.fillStyle = isNight ? '#e2e8f0' : '#fde047';
      ctx.fill();

      // Pegunungan Parallax
      ctx.fillStyle = hillCol;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W + 80; x += 80) {
        const px = x - (hillScroll % 80);
        const h = 44 + Math.sin((x + Math.floor(hillScroll / 80) * 80) * 0.015) * 28;
        ctx.lineTo(px, GROUND_Y - h);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    };

    const drawDino = () => {
      const h = dino.ducking ? dino.duckH : dino.h;
      const w = dino.ducking ? 50 : dino.w;
      const topY = dino.y - h;
      const legSwap = Math.floor(frame / 5) % 2 === 0;

      ctx.save();
      if (dino.invuln > 0 && Math.floor(frame / 3) % 2 === 0) ctx.globalAlpha = 0.45;

      // Shield aura
      if (dino.shield > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dino.x + w / 2, topY + h / 2, Math.max(w, h) * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Magnet aura
      if (dino.magnet > 0) {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(dino.x + w / 2, topY + h / 2, Math.max(w, h) * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Warna bodi dino cerah & kontras
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2.2;

      if (dino.ducking) {
        // Pose nunduk memanjang
        ctx.beginPath();
        ctx.roundRect(dino.x, topY, w, h - 4, 6);
        ctx.fill(); ctx.stroke();
        // Kaki
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(dino.x + 8, dino.y - 6, 8, 6);
        ctx.fillRect(dino.x + 26, dino.y - 6, 8, 6);
        // Mata visor neon
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(dino.x + w - 15, topY + 6, 10, 5);
      } else {
        // Ekor
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.moveTo(dino.x, topY + 26);
        ctx.lineTo(dino.x - 12, topY + 20);
        ctx.lineTo(dino.x, topY + 38);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Badan
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.roundRect(dino.x, topY + 14, 30, 26, 5);
        ctx.fill(); ctx.stroke();

        // Kepala
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.roundRect(dino.x + 12, topY, 28, 20, 5);
        ctx.fill(); ctx.stroke();

        // Visor mata cyber
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(dino.x + 24, topY + 5, 14, 6);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(dino.x + 28, topY + 6, 8, 4);

        // Perut terang
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(dino.x + 18, topY + 22, 10, 14);

        // Kaki animasi lari
        ctx.fillStyle = '#15803d';
        const l1 = dino.y < GROUND_Y ? 6 : (legSwap ? 10 : 4);
        const l2 = dino.y < GROUND_Y ? 6 : (legSwap ? 4 : 10);
        ctx.fillRect(dino.x + 5, dino.y - l1, 8, l1);
        ctx.fillRect(dino.x + 18, dino.y - l2, 8, l2);
      }
      ctx.restore();
    };

    const drawObstacle = (o) => {
      if (o.kind === 'cactus') {
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        const bx = o.x;
        const by = o.y - o.h;
        ctx.beginPath();
        ctx.roundRect(bx, by, o.w, o.h, 5);
        ctx.fill(); ctx.stroke();
        // Garis neon
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(bx + 5, by + 6, 4, o.h - 12);
        if (o.arms === 2) {
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(bx - 8, by + 12, 8, 12);
          ctx.fillRect(bx + o.w, by + 16, 8, 12);
        }
      } else {
        // Drone / Pterodactyl Neon
        const flap = Math.sin(frame * 0.25 + o.phase) * 7;
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        // Sayap
        ctx.beginPath();
        ctx.moveTo(o.x + 10, o.y + 8);
        ctx.lineTo(o.x + 24, o.y - 10 + flap);
        ctx.lineTo(o.x + 34, o.y + 8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Badan
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.w, o.h - 6, 6);
        ctx.fill(); ctx.stroke();
        // Mata merah
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(o.x + 4, o.y + 5, 8, 5);
      }
    };

    const step = () => {
      const cfg = DIFFS[diff];

      if (state === 'playing') {
        frame++;
        if (dino.invuln > 0) dino.invuln--;
        if (dino.magnet > 0) dino.magnet--;

        speed = Math.min(cfg.maxSpeed, speed + cfg.accel);
        score += speed * 0.085;
        groundScroll += speed;
        hillScroll += speed * 0.35;

        const milestone = Math.floor(score / 100);
        if (milestone > lastMilestone) {
          lastMilestone = milestone;
          sfx.milestone();
          addFloat(dino.x + 30, dino.y - 70, `${milestone * 100}m!`, '#fde047');
        }

        // Fisika lompat dino
        const gravity = dino.ducking ? 1.35 : 0.72;
        dino.vy += gravity;
        dino.y += dino.vy;
        if (dino.y >= GROUND_Y) {
          dino.y = GROUND_Y;
          dino.vy = 0;
          dino.jumps = 0;
        }

        // Spawn rintangan
        spawnTimer--;
        if (spawnTimer <= 0) spawnWave();

        // Hitbox dino (sedikit diperkecil agar terasa adil)
        const dh = dino.ducking ? dino.duckH : dino.h;
        const dw = dino.ducking ? 46 : dino.w - 4;
        const dBox = { x: dino.x + 4, y: dino.y - dh + 4, w: dw - 6, h: dh - 6 };

        // Update rintangan
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.x -= speed * (o.kind === 'drone' ? 1.12 : 1);
          const oBox = o.kind === 'cactus'
            ? { x: o.x + 3, y: o.y - o.h + 4, w: o.w - 6, h: o.h - 4 }
            : { x: o.x + 4, y: o.y + 3, w: o.w - 8, h: o.h - 10 };

          const hit = dBox.x < oBox.x + oBox.w &&
                      dBox.x + dBox.w > oBox.x &&
                      dBox.y < oBox.y + oBox.h &&
                      dBox.y + dBox.h > oBox.y;

          if (hit && dino.invuln === 0) {
            if (dino.shield > 0) {
              dino.shield = 0;
              dino.invuln = 45;
              shake = 7;
              sfx.shieldBreak();
              spawnBurst(o.x + o.w / 2, o.y - 16, '#22d3ee', 16);
              addFloat(dino.x + 20, dino.y - 54, 'SHIELD PECAH!', '#22d3ee');
              obstacles.splice(i, 1);
              continue;
            } else {
              spawnBurst(dino.x + 18, dino.y - 24, '#f43f5e', 20);
              endGame();
              break;
            }
          }

          if (o.x + o.w < -40) obstacles.splice(i, 1);
        }

        // Update koin (dengan efek magnet)
        for (let i = coins.length - 1; i >= 0; i--) {
          const c = coins[i];
          c.x -= speed;
          if (dino.magnet > 0) {
            const dx = (dino.x + 20) - c.x;
            const dy = (dino.y - dh / 2) - c.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 190 && dist > 1) {
              c.x += (dx / dist) * 10;
              c.y += (dy / dist) * 10;
            }
          }
          const hitCoin = Math.hypot(c.x - (dino.x + 20), c.y - (dino.y - dh / 2)) < c.r + 24;
          if (hitCoin) {
            coinCount++;
            score += 10;
            sfx.coin();
            spawnBurst(c.x, c.y, '#facc15', 6);
            coins.splice(i, 1);
            continue;
          }
          if (c.x < -30) coins.splice(i, 1);
        }

        // Update power-up
        for (let i = powerups.length - 1; i >= 0; i--) {
          const p = powerups[i];
          p.x -= speed * 0.9;
          p.y += Math.sin(frame * 0.1) * 0.6;
          if (Math.hypot(p.x - (dino.x + 20), p.y - (dino.y - dh / 2)) < p.r + 26) {
            sfx.powerup();
            if (p.kind === 'shield') {
              dino.shield = 1;
              addFloat(p.x, p.y - 12, '+SHIELD', '#22d3ee');
            } else {
              dino.magnet = 420; // ~7 detik
              addFloat(p.x, p.y - 12, '+MAGNET', '#f472b6');
            }
            spawnBurst(p.x, p.y, p.kind === 'shield' ? '#22d3ee' : '#f472b6', 14);
            powerups.splice(i, 1);
            continue;
          }
          if (p.x < -30) powerups.splice(i, 1);
        }

        scoreEl.textContent = Math.floor(score);
        coinsEl.textContent = coinCount;
        speedEl.textContent = `${(speed / cfg.startSpeed).toFixed(1)}x`;
      }

      // Render
      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
        shake *= 0.85;
      }

      drawSky();

      // Tanah bertekstur & garis neon
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, GROUND_Y, W, 3);
      ctx.fillStyle = '#1e293b';
      for (let x = -(groundScroll % 44); x < W; x += 44) {
        ctx.fillRect(x, GROUND_Y + 14, 22, 4);
        ctx.fillRect(x + 14, GROUND_Y + 32, 16, 4);
      }

      // Koin
      for (const c of coins) {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(c.x - 2, c.y - 4, 3, 8);
      }

      // Power-up
      for (const p of powerups) {
        ctx.fillStyle = p.kind === 'shield' ? '#22d3ee' : '#f472b6';
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#080b12';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.kind === 'shield' ? 'S' : 'M', p.x, p.y + 1);
      }

      // Rintangan
      for (const o of obstacles) drawObstacle(o);

      // Dino
      drawDino();

      // Partikel
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.2; pt.life -= 0.04;
        if (pt.life <= 0) particles.splice(i, 1);
        else {
          ctx.globalAlpha = pt.life;
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
        }
      }
      ctx.globalAlpha = 1;

      // Floating text
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y -= 1.2; ft.life -= 0.025;
        if (ft.life <= 0) floatTexts.splice(i, 1);
        else {
          ctx.globalAlpha = ft.life;
          ctx.fillStyle = ft.color;
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(ft.text, ft.x, ft.y);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(step);
    };

    // --- Kontrol Ponsel Super Gampang (Tap layar = Lompat, Swipe bawah = Nunduk) ---
    let touchStartY = null;
    let swipedDown = false;

    const onStageTouchStart = (e) => {
      if (state !== 'playing') return;
      const t = e.touches[0];
      touchStartY = t.clientY;
      swipedDown = false;
      doJump();
    };
    const onStageTouchMove = (e) => {
      if (touchStartY === null || state !== 'playing') return;
      const dy = e.touches[0].clientY - touchStartY;
      if (dy > 28 && !swipedDown) {
        swipedDown = true;
        setDuck(true);
      }
    };
    const onStageTouchEnd = () => {
      touchStartY = null;
      if (swipedDown) {
        swipedDown = false;
        setDuck(false);
      }
    };

    stageEl.addEventListener('touchstart', onStageTouchStart, { passive: true });
    stageEl.addEventListener('touchmove', onStageTouchMove, { passive: true });
    stageEl.addEventListener('touchend', onStageTouchEnd, { passive: true });
    stageEl.addEventListener('touchcancel', onStageTouchEnd, { passive: true });

    // Tombol sentuh besar
    const onJumpDown = (e) => { e.preventDefault(); btnJump.classList.add('pressed'); doJump(); };
    const onJumpUp = () => btnJump.classList.remove('pressed');
    btnJump.addEventListener('pointerdown', onJumpDown);
    btnJump.addEventListener('pointerup', onJumpUp);
    btnJump.addEventListener('pointercancel', onJumpUp);
    btnJump.addEventListener('pointerleave', onJumpUp);

    const onDuckDown = (e) => { e.preventDefault(); btnDuck.classList.add('pressed'); setDuck(true); };
    const onDuckUp = () => { btnDuck.classList.remove('pressed'); setDuck(false); };
    btnDuck.addEventListener('pointerdown', onDuckDown);
    btnDuck.addEventListener('pointerup', onDuckUp);
    btnDuck.addEventListener('pointercancel', onDuckUp);
    btnDuck.addEventListener('pointerleave', onDuckUp);

    // Keyboard PC
    const onKeyDown = (e) => {
      if (['ArrowUp', ' ', 'w', 'W'].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) doJump();
      } else if (['ArrowDown', 's', 'S'].includes(e.key)) {
        e.preventDefault();
        setDuck(true);
      }
    };
    const onKeyUp = (e) => {
      if (['ArrowDown', 's', 'S'].includes(e.key)) setDuck(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        diff = btn.dataset.diff;
        bestEl.textContent = bestData[diff];
      });
    });

    muteBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      muteBtn.textContent = soundOn ? '🔊' : '🔇';
    });

    btnStart.addEventListener('click', startGame);

    rafId = requestAnimationFrame(step);

    this._cleanup = () => {
      cancelAnimationFrame(rafId);
      stageEl.removeEventListener('touchstart', onStageTouchStart);
      stageEl.removeEventListener('touchmove', onStageTouchMove);
      stageEl.removeEventListener('touchend', onStageTouchEnd);
      stageEl.removeEventListener('touchcancel', onStageTouchEnd);
      btnJump.removeEventListener('pointerdown', onJumpDown);
      btnJump.removeEventListener('pointerup', onJumpUp);
      btnJump.removeEventListener('pointercancel', onJumpUp);
      btnJump.removeEventListener('pointerleave', onJumpUp);
      btnDuck.removeEventListener('pointerdown', onDuckDown);
      btnDuck.removeEventListener('pointerup', onDuckUp);
      btnDuck.removeEventListener('pointercancel', onDuckUp);
      btnDuck.removeEventListener('pointerleave', onDuckUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (audioCtx) audioCtx.close().catch(() => {});
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};
