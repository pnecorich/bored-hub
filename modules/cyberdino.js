export const meta = {
  id: "cyberdino",
  title: "Cyber Dino",
  category: "Game",
  icon: "🦖",
  desc: "Mecha-Rex brutal: hancurkan gedung rapuh untuk kombo & lompati gedung baja berbahaya."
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

    const playExplosion = (big = true, pitchBoost = 1) => {
      const ctxA = ensureAudio();
      if (!ctxA) return;
      const t = ctxA.currentTime;
      const dur = big ? 0.36 : 0.22;

      const bufferSize = Math.floor(ctxA.sampleRate * dur);
      const buffer = ctxA.createBuffer(1, bufferSize, ctxA.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.35);
      }
      const noise = ctxA.createBufferSource();
      noise.buffer = buffer;

      const filter = ctxA.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime((big ? 1200 : 850) * pitchBoost, t);
      filter.frequency.exponentialRampToValueAtTime(110, t + dur);

      const gain = ctxA.createGain();
      gain.gain.setValueAtTime(big ? 0.2 : 0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctxA.destination);
      noise.start(t);

      playTone((big ? 135 : 105) * pitchBoost, 30, dur * 0.85, 'sawtooth', big ? 0.13 : 0.08);
    };

    const sfx = {
      jump: () => playTone(240, 520, 0.11, 'square', 0.06),
      doubleJump: () => {
        playTone(400, 760, 0.09, 'triangle', 0.07);
        setTimeout(() => playTone(560, 960, 0.08, 'sine', 0.06), 45);
      },
      duck: () => playTone(200, 95, 0.08, 'sawtooth', 0.04),
      coin: () => {
        playTone(880, 1320, 0.07, 'sine', 0.07);
        setTimeout(() => playTone(1320, 1760, 0.1, 'sine', 0.06), 55);
      },
      powerup: () => {
        playTone(440, 880, 0.1, 'triangle', 0.08);
        setTimeout(() => playTone(660, 1320, 0.14, 'triangle', 0.08), 80);
      },
      heal: () => {
        playTone(523, 784, 0.09, 'sine', 0.08);
        setTimeout(() => playTone(784, 1046, 0.14, 'sine', 0.08), 75);
      },
      milestone: () => {
        playTone(587, 587, 0.08, 'square', 0.05);
        setTimeout(() => playTone(880, 880, 0.14, 'square', 0.05), 85);
      },
      crush: (combo) => playExplosion(false, Math.min(1.5, 0.95 + combo * 0.08)),
      hurt: () => playExplosion(true, 0.8),
      shieldBreak: () => playExplosion(true, 1.25),
      gameOver: () => {
        playExplosion(true, 0.7);
        setTimeout(() => playTone(140, 32, 0.42, 'square', 0.09), 180);
      }
    };

    container.innerHTML = `
      <style>
        .cd-wrap {
          display: flex; flex-direction: column;
          gap: 10px; width: 100%; max-width: 780px; margin: 0 auto;
          height: calc(100dvh - 86px);
          min-height: 520px;
          user-select: none; touch-action: none;
        }
        .cd-hud {
          width: 100%; display: grid; grid-template-columns: 1.25fr repeat(3, 1fr) auto;
          gap: 6px; background: var(--surface); border: 2px solid var(--border);
          padding: 8px 10px; text-align: center; box-shadow: 3px 3px 0 #000;
          align-items: center; flex-shrink: 0;
        }
        .cd-lbl {
          font-family: ui-monospace, monospace; font-size: 0.58rem;
          color: var(--muted); letter-spacing: 0.5px; text-transform: uppercase;
        }
        .cd-val {
          font-family: ui-monospace, monospace; font-size: 0.98rem;
          font-weight: 900; color: var(--text);
        }
        .cd-hp {
          font-size: 0.9rem; letter-spacing: 1px; white-space: nowrap;
        }
        .cd-mute {
          background: var(--card); border: 2px solid var(--border);
          color: var(--text); font-size: 1rem; width: 38px; height: 34px;
          cursor: pointer; display: grid; place-items: center;
        }
        .cd-mute:active { transform: translate(1px, 1px); }

        .cd-stage {
          position: relative; width: 100%;
          flex: 1 1 auto;
          min-height: 360px;
          border: 2px solid var(--border-strong);
          box-shadow: 5px 5px 0 #000; overflow: hidden; background: #0f172a;
        }
        #cd-canvas { width: 100%; height: 100%; display: block; touch-action: none; }

        .cd-overlay {
          position: absolute; inset: 0; background: rgba(8, 11, 18, 0.88);
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 14px; padding: 20px 16px; text-align: center;
          overflow-y: auto;
        }
        .cd-overlay.hidden { display: none; }
        .cd-overlay h3 {
          font-size: clamp(1.35rem, 5vw, 2rem); font-weight: 900;
          letter-spacing: 1.2px; color: #f97316;
          text-shadow: 3px 3px 0 #000;
        }
        .cd-overlay p {
          font-size: 0.86rem; color: #cbd5e1; max-width: 380px; line-height: 1.5;
        }
        .cd-legend {
          display: flex; gap: 10px 14px; flex-wrap: wrap; justify-content: center;
          font-family: ui-monospace, monospace; font-size: 0.76rem; font-weight: 800;
          padding: 8px 12px; background: rgba(15, 23, 42, 0.85);
          border: 1.5px solid var(--border);
        }
        .cd-leg-ok { color: #facc15; }
        .cd-leg-bad { color: #f43f5e; }
        .cd-diff-row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
        .cd-diff-btn {
          padding: 9px 14px; background: var(--card); color: var(--muted);
          border: 2px solid var(--border); font-family: ui-monospace, monospace;
          font-size: 0.76rem; font-weight: 800; cursor: pointer;
        }
        .cd-diff-btn.active {
          background: #f97316; color: #080b12; border-color: #f8fafc;
          box-shadow: 3px 3px 0 #000;
        }
        .cd-controls {
          width: 100%; display: grid; grid-template-columns: 1fr 1.35fr; gap: 10px;
          flex-shrink: 0;
        }
        .cd-btn {
          padding: 18px 10px; background: var(--card); color: var(--text);
          border: 2px solid var(--border-strong); box-shadow: 4px 4px 0 #000;
          font-family: ui-monospace, monospace; font-size: 0.96rem; font-weight: 900;
          cursor: pointer; touch-action: none; letter-spacing: 0.5px;
        }
        .cd-btn-jump {
          background: #f97316; color: #080b12;
        }
        .cd-btn:active, .cd-btn.pressed {
          transform: translate(2px, 2px); box-shadow: 1px 1px 0 #000;
          background: #22d3ee; color: #080b12;
        }
        .cd-tip {
          font-family: ui-monospace, monospace; font-size: 0.68rem;
          color: var(--muted); text-align: center; flex-shrink: 0;
          padding-bottom: 2px;
        }
      </style>

      <div class="cd-wrap">
        <div class="cd-hud">
          <div>
            <div class="cd-lbl">HP</div>
            <div id="cd-hp" class="cd-val cd-hp">❤️❤️❤️❤️</div>
          </div>
          <div>
            <div class="cd-lbl">Skor</div>
            <div id="cd-score" class="cd-val">0</div>
          </div>
          <div>
            <div class="cd-lbl">Hancur</div>
            <div id="cd-smashed" class="cd-val" style="color:#fb923c;">0</div>
          </div>
          <div>
            <div class="cd-lbl">Rekor</div>
            <div id="cd-best" class="cd-val" style="color:#4ade80;">${bestData.normal}</div>
          </div>
          <button id="cd-mute" class="cd-mute" type="button" aria-label="Toggle suara">🔊</button>
        </div>

        <div class="cd-stage" id="cd-stage">
          <canvas id="cd-canvas"></canvas>
          <div id="cd-overlay" class="cd-overlay">
            <h3 id="cd-ov-title">CYBER DINO // BRUTAL</h3>
            <p id="cd-ov-desc">Tabrak &amp; hancurkan gedung rapuh kuning untuk kombo skor! Lompati gedung baja merah berduri dan drone.</p>
            <div class="cd-legend">
              <span class="cd-leg-ok">■ KUNING RETAK = TABRAK!</span>
              <span class="cd-leg-bad">▲ MERAH BAJA = LOMPAT!</span>
            </div>
            <div class="cd-diff-row" id="cd-diffs">
              <button class="cd-diff-btn" data-diff="easy" type="button">SANTAI (5 HP)</button>
              <button class="cd-diff-btn active" data-diff="normal" type="button">NORMAL (4 HP)</button>
              <button class="cd-diff-btn" data-diff="hard" type="button">EKSTREM (3 HP)</button>
            </div>
            <button id="cd-start" class="btn-accent" style="padding:13px 32px;font-size:1rem;background:#f97316;">HANCURKAN!</button>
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
    const stageEl = container.querySelector('#cd-stage');

    // Dimensi dinamis agar canvas selalu penuh & tajam di ponsel maupun PC
    let W = 640;
    let H = 400;
    let GROUND_Y = 330;

    const resizeCanvas = () => {
      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.round(rect.width);
      H = Math.round(rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      GROUND_Y = Math.round(H - 68);
      if (dino.y > GROUND_Y || state !== 'playing') {
        dino.y = GROUND_Y;
      }
      stars.forEach(s => {
        if (s.x > W) s.x = Math.random() * W;
        if (s.y > GROUND_Y - 40) s.y = 16 + Math.random() * Math.max(60, GROUND_Y - 90);
      });
    };

    const hpEl = container.querySelector('#cd-hp');
    const scoreEl = container.querySelector('#cd-score');
    const smashedEl = container.querySelector('#cd-smashed');
    const bestEl = container.querySelector('#cd-best');
    const muteBtn = container.querySelector('#cd-mute');
    const overlay = container.querySelector('#cd-overlay');
    const ovTitle = container.querySelector('#cd-ov-title');
    const ovDesc = container.querySelector('#cd-ov-desc');
    const btnStart = container.querySelector('#cd-start');
    const diffBtns = container.querySelectorAll('.cd-diff-btn');
    const btnDuck = container.querySelector('#cd-duck');
    const btnJump = container.querySelector('#cd-jump');

    const DIFFS = {
      easy:   { maxHp: 5, startSpeed: 5.4, maxSpeed: 10.8, accel: 0.0012, spawnMin: 56, spawnMax: 92, droneChance: 0.16 },
      normal: { maxHp: 4, startSpeed: 6.6, maxSpeed: 13.8, accel: 0.0017, spawnMin: 44, spawnMax: 78, droneChance: 0.22 },
      hard:   { maxHp: 3, startSpeed: 8.0, maxSpeed: 16.8, accel: 0.0023, spawnMin: 34, spawnMax: 64, droneChance: 0.28 }
    };

    let diff = 'normal';
    let state = 'idle';
    let rafId = null;
    let frame = 0;

    let maxHp = 4;
    let hp = 4;
    let smashedCount = 0;
    let crushCombo = 0;
    let comboTimer = 0;
    let speed = 6.6;
    let score = 0;
    let lastMilestone = 0;
    let coinCount = 0;
    let spawnTimer = 50;
    let shake = 0;
    let hitstop = 0;
    let flashAlpha = 0;
    let groundScroll = 0;
    let hillScroll = 0;

    const dino = {
      x: 56,
      y: GROUND_Y,
      w: 44,
      h: 52,
      duckH: 28,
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
    let debris = [];
    let shockwaves = [];
    let floatTexts = [];
    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * 640,
      y: 16 + Math.random() * 180,
      r: 1 + Math.random() * 1.8
    }));

    resizeCanvas();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeCanvas) : null;
    if (ro) ro.observe(stageEl);

    const updateHpUI = () => {
      hpEl.textContent = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, maxHp - hp));
    };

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

    const spawnDestruction = (o) => {
      const cx = o.x + o.w / 2;
      const cy = o.kind === 'drone' ? o.y + o.h / 2 : o.y - o.h / 2;
      const isBreakable = o.kind === 'breakable';

      flashAlpha = isBreakable ? 0.35 : 0.65;
      shockwaves.push({
        x: cx, y: cy, r: 10, maxR: isBreakable ? 70 : 95, life: 1,
        color: isBreakable ? '#facc15' : '#f43f5e'
      });

      const fireColors = isBreakable
        ? ['#fef08a', '#fb923c', '#f59e0b', '#cbd5e1']
        : ['#fef08a', '#ef4444', '#f43f5e', '#94a3b8'];

      for (let i = 0; i < (isBreakable ? 22 : 30); i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 2 + Math.random() * 8;
        particles.push({
          x: cx + (Math.random() - 0.5) * o.w * 0.6,
          y: cy + (Math.random() - 0.5) * o.h * 0.6,
          vx: Math.cos(a) * s + speed * 0.3,
          vy: Math.sin(a) * s - 2.5,
          life: 1,
          color: fireColors[Math.floor(Math.random() * fireColors.length)],
          r: 4 + Math.random() * 6
        });
      }

      const chunkColors = isBreakable
        ? ['#475569', '#64748b', '#facc15', '#fb923c']
        : ['#1e293b', '#9f1239', '#f43f5e', '#fda4af'];

      const count = isBreakable ? 16 : 20;
      for (let i = 0; i < count; i++) {
        debris.push({
          x: o.x + Math.random() * o.w,
          y: (o.kind === 'drone' ? o.y : o.y - o.h) + Math.random() * o.h,
          w: 6 + Math.random() * 11,
          h: 6 + Math.random() * 10,
          vx: 2 + Math.random() * 8 + speed * 0.45,
          vy: -4.5 - Math.random() * 9,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.5,
          color: chunkColors[Math.floor(Math.random() * chunkColors.length)],
          life: 1
        });
      }
    };

    const doJump = () => {
      if (state !== 'playing') return;
      ensureAudio();
      if (dino.jumps < dino.maxJumps) {
        const isFirst = dino.jumps === 0;
        dino.vy = isFirst ? -13.6 : -11.6;
        dino.jumps++;
        dino.ducking = false;
        if (isFirst) {
          sfx.jump();
          spawnBurst(dino.x + 14, GROUND_Y - 2, '#f97316', 6);
        } else {
          sfx.doubleJump();
          spawnBurst(dino.x + 18, dino.y - 4, '#ef4444', 10);
        }
      }
    };

    const setDuck = (active) => {
      if (active && !dino.ducking && state === 'playing') {
        sfx.duck();
        if (dino.y < GROUND_Y) dino.vy = Math.max(dino.vy, 11.8);
      }
      dino.ducking = active;
    };

    const startGame = () => {
      ensureAudio();
      resizeCanvas();
      const cfg = DIFFS[diff];
      state = 'playing';
      frame = 0;
      maxHp = cfg.maxHp;
      hp = cfg.maxHp;
      smashedCount = 0;
      crushCombo = 0;
      comboTimer = 0;
      speed = cfg.startSpeed;
      score = 0;
      lastMilestone = 0;
      coinCount = 0;
      spawnTimer = 46;
      shake = 0;
      hitstop = 0;
      flashAlpha = 0;

      dino.x = W < 420 ? 48 : 88;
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
      debris = [];
      shockwaves = [];
      floatTexts = [];

      updateHpUI();
      smashedEl.textContent = '0';
      bestEl.textContent = bestData[diff];
      overlay.classList.add('hidden');
      sfx.milestone();
    };

    const endGame = () => {
      state = 'gameover';
      sfx.gameOver();
      shake = 16;
      if (navigator.vibrate) navigator.vibrate([80, 40, 120]);
      const finalScore = Math.floor(score);
      if (finalScore > bestData[diff]) {
        bestData[diff] = finalScore;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bestData));
      }
      bestEl.textContent = bestData[diff];
      ovTitle.textContent = 'HANCUR TOTAL';
      ovDesc.textContent = `Skor: ${finalScore} | Gedung Hancur: ${smashedCount}x | Koin: ${coinCount} | Rekor (${diff.toUpperCase()}): ${bestData[diff]}`;
      btnStart.textContent = 'AMUK LAGI';
      overlay.classList.remove('hidden');
    };

    const spawnWave = () => {
      const cfg = DIFFS[diff];
      const roll = Math.random();

      if (roll < 0.48) {
        const bw = 34 + Math.floor(Math.random() * 18);
        const bh = 42 + Math.floor(Math.random() * 34);
        obstacles.push({ kind: 'breakable', x: W + 24, y: GROUND_Y, w: bw, h: bh });
        if (Math.random() < 0.5) {
          obstacles.push({
            kind: 'breakable',
            x: W + 24 + bw + 14 + Math.random() * 20,
            y: GROUND_Y,
            w: 32 + Math.floor(Math.random() * 16),
            h: 38 + Math.floor(Math.random() * 30)
          });
        }
      } else if (roll < 0.48 + cfg.droneChance && score > 30) {
        const low = Math.random() > 0.45;
        obstacles.push({
          kind: 'drone',
          x: W + 30,
          y: low ? GROUND_Y - 38 : GROUND_Y - 84,
          w: 44,
          h: 24,
          phase: Math.random() * Math.PI * 2
        });
      } else {
        const bw = 36 + Math.floor(Math.random() * 14);
        const bh = 48 + Math.floor(Math.random() * 24);
        obstacles.push({ kind: 'hazard', x: W + 24, y: GROUND_Y, w: bw, h: bh });
      }

      if (Math.random() < 0.65) {
        const count = 3;
        const startX = W + 20 + Math.random() * 40;
        const arcH = 82 + Math.random() * 30;
        for (let i = 0; i < count; i++) {
          coins.push({
            x: startX + i * 32,
            y: GROUND_Y - arcH - Math.sin((i / (count - 1)) * Math.PI) * 28,
            r: 9
          });
        }
      }

      if (Math.random() < 0.22 && powerups.length === 0) {
        let pKind = Math.random() > 0.5 ? 'shield' : 'magnet';
        if (hp < maxHp && Math.random() < 0.55) pKind = 'heal';
        powerups.push({ kind: pKind, x: W + 120, y: GROUND_Y - 96, r: 13 });
      }

      spawnTimer = cfg.spawnMin + Math.floor(Math.random() * (cfg.spawnMax - cfg.spawnMin));
    };

    const drawSky = () => {
      const cycle = (score % 900) / 900;
      let topCol = '#0ea5e9', botCol = '#bae6fd', hillCol = '#0284c7', isNight = false;
      if (cycle >= 0.33 && cycle < 0.66) {
        topCol = '#7c2d12'; botCol = '#fb7185'; hillCol = '#450a0a';
      } else if (cycle >= 0.66) {
        topCol = '#090d1a'; botCol = '#1e1b4b'; hillCol = '#172554'; isNight = true;
      }

      const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      grad.addColorStop(0, topCol);
      grad.addColorStop(1, botCol);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, GROUND_Y);

      if (isNight || cycle >= 0.45) {
        ctx.fillStyle = '#f8fafc';
        for (const s of stars) {
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(frame * 0.08 + s.x);
          ctx.fillRect(s.x, s.y, s.r, s.r);
        }
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(W - 64, 62, 26, 0, Math.PI * 2);
      ctx.fillStyle = isNight ? '#e2e8f0' : (cycle >= 0.33 ? '#fb923c' : '#fde047');
      ctx.fill();

      ctx.fillStyle = hillCol;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W + 80; x += 80) {
        const px = x - (hillScroll % 80);
        const h = 44 + Math.sin((x + Math.floor(hillScroll / 80) * 80) * 0.015) * 32;
        ctx.lineTo(px, GROUND_Y - h);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    };

    const drawDino = () => {
      const h = dino.ducking ? dino.duckH : dino.h;
      const w = dino.ducking ? 56 : dino.w;
      const topY = dino.y - h;
      const legSwap = Math.floor(frame / 4) % 2 === 0;

      ctx.save();
      if (dino.invuln > 0 && Math.floor(frame / 3) % 2 === 0) ctx.globalAlpha = 0.45;

      if (dino.shield > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dino.x + w / 2, topY + h / 2, Math.max(w, h) * 0.7, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (dino.magnet > 0) {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(dino.x + w / 2, topY + h / 2, Math.max(w, h) * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = '#05070d';
      ctx.lineWidth = 2.2;

      if (dino.ducking) {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.roundRect(dino.x, topY, w, h - 4, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ef4444';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(dino.x + 6 + i * 11, topY);
          ctx.lineTo(dino.x + 11 + i * 11, topY - 7);
          ctx.lineTo(dino.x + 16 + i * 11, topY);
          ctx.fill();
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(dino.x + w - 18, topY + 5, 14, 6);
        ctx.fillStyle = '#ff2e2e';
        ctx.fillRect(dino.x + w - 13, topY + 6, 8, 4);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(dino.x + w - 8, topY + h - 8, 4, 5);
        ctx.fillStyle = '#166534';
        ctx.fillRect(dino.x + 10, dino.y - 6, 10, 6);
        ctx.fillRect(dino.x + 30, dino.y - 6, 10, 6);
      } else {
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.moveTo(dino.x + 2, topY + 26);
        ctx.lineTo(dino.x - 16, topY + 18);
        ctx.lineTo(dino.x - 10, topY + 32);
        ctx.lineTo(dino.x + 2, topY + 40);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ef4444';
        const spikes = [
          [dino.x - 10, topY + 20],
          [dino.x - 2, topY + 16],
          [dino.x + 6, topY + 12],
          [dino.x + 14, topY + 4]
        ];
        for (const [sx, sy] of spikes) {
          ctx.beginPath();
          ctx.moveTo(sx, sy + 6);
          ctx.lineTo(sx - 3, sy - 6);
          ctx.lineTo(sx + 6, sy + 2);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.roundRect(dino.x, topY + 15, 34, 27, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.fillRect(dino.x + 18, topY + 22, 13, 16);

        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(dino.x + 32, topY + 25, 7, 3);
        ctx.fillRect(dino.x + 32, topY + 30, 6, 3);

        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.moveTo(dino.x + 12, topY + 2);
        ctx.lineTo(dino.x + 44, topY);
        ctx.lineTo(dino.x + 46, topY + 12);
        ctx.lineTo(dino.x + 26, topY + 15);
        ctx.lineTo(dino.x + 42, topY + 20);
        ctx.lineTo(dino.x + 14, topY + 22);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(dino.x + 32, topY + 13); ctx.lineTo(dino.x + 34, topY + 18); ctx.lineTo(dino.x + 36, topY + 13);
        ctx.moveTo(dino.x + 38, topY + 12); ctx.lineTo(dino.x + 40, topY + 18); ctx.lineTo(dino.x + 42, topY + 12);
        ctx.fill();

        ctx.fillStyle = '#090d16';
        ctx.fillRect(dino.x + 24, topY + 4, 15, 6);
        ctx.fillStyle = '#ff2e2e';
        ctx.shadowColor = '#ff2e2e';
        ctx.shadowBlur = 8;
        ctx.fillRect(dino.x + 27, topY + 5, 10, 4);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#14532d';
        const l1 = dino.y < GROUND_Y ? 7 : (legSwap ? 11 : 4);
        const l2 = dino.y < GROUND_Y ? 7 : (legSwap ? 4 : 11);
        ctx.fillRect(dino.x + 5, dino.y - l1, 10, l1);
        ctx.fillRect(dino.x + 20, dino.y - l2, 10, l2);
      }
      ctx.restore();
    };

    const drawObstacle = (o) => {
      if (o.kind === 'breakable') {
        const bx = o.x;
        const by = o.y - o.h;
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, o.w, o.h);
        ctx.strokeRect(bx, by, o.w, o.h);

        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx, by, o.w, 6);
        ctx.fillStyle = '#080b12';
        for (let sx = 0; sx < o.w; sx += 10) {
          ctx.fillRect(bx + sx, by, 5, 6);
        }

        const cols = Math.max(2, Math.floor((o.w - 8) / 10));
        const rows = Math.max(2, Math.floor((o.h - 14) / 12));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#fbbf24' : '#1e293b';
            ctx.fillRect(bx + 5 + c * 10, by + 11 + r * 12, 6, 7);
          }
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx + 4, by + 12);
        ctx.lineTo(bx + o.w * 0.55, by + o.h * 0.52);
        ctx.lineTo(bx + o.w - 4, by + o.h * 0.85);
        ctx.stroke();
      } else if (o.kind === 'hazard') {
        const bx = o.x;
        const by = o.y - o.h;
        ctx.fillStyle = '#1e1b24';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.5;
        ctx.fillRect(bx, by, o.w, o.h);
        ctx.strokeRect(bx, by, o.w, o.h);

        ctx.fillStyle = '#f43f5e';
        for (let sx = 2; sx < o.w - 4; sx += 9) {
          ctx.beginPath();
          ctx.moveTo(bx + sx, by);
          ctx.lineTo(bx + sx + 4, by - 10);
          ctx.lineTo(bx + sx + 8, by);
          ctx.fill();
        }
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(bx + 4, by + 8, o.w - 8, 5);
        ctx.fillRect(bx + 4, by + 22, o.w - 8, 5);

        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('▲', bx + o.w / 2, by - 14);
      } else {
        const flap = Math.sin(frame * 0.25 + o.phase) * 7;
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 10, o.y + 8);
        ctx.lineTo(o.x + 24, o.y - 10 + flap);
        ctx.lineTo(o.x + 34, o.y + 8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.w, o.h - 6, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(o.x + 4, o.y + 5, 8, 5);
      }
    };

    const step = () => {
      const cfg = DIFFS[diff];

      if (hitstop > 0) {
        hitstop--;
        rafId = requestAnimationFrame(step);
        return;
      }

      if (state === 'playing') {
        frame++;
        if (dino.invuln > 0) dino.invuln--;
        if (dino.magnet > 0) dino.magnet--;
        if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - 0.08);
        if (comboTimer > 0) {
          comboTimer--;
          if (comboTimer === 0) crushCombo = 0;
        }

        speed = Math.min(cfg.maxSpeed, speed + cfg.accel);
        score += speed * 0.085;
        groundScroll += speed;
        hillScroll += speed * 0.35;

        const milestone = Math.floor(score / 100);
        if (milestone > lastMilestone) {
          lastMilestone = milestone;
          sfx.milestone();
          addFloat(dino.x + 30, dino.y - 74, `${milestone * 100}m!`, '#fde047');
        }

        const gravity = dino.ducking ? 1.4 : 0.72;
        dino.vy += gravity;
        dino.y += dino.vy;
        if (dino.y >= GROUND_Y) {
          dino.y = GROUND_Y;
          dino.vy = 0;
          dino.jumps = 0;
        }

        spawnTimer--;
        if (spawnTimer <= 0) spawnWave();

        const dh = dino.ducking ? dino.duckH : dino.h;
        const dw = dino.ducking ? 52 : dino.w - 4;
        const dBox = { x: dino.x + 4, y: dino.y - dh + 4, w: dw - 6, h: dh - 6 };

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.x -= speed * (o.kind === 'drone' ? 1.12 : 1);
          const oBox = o.kind === 'drone'
            ? { x: o.x + 4, y: o.y + 3, w: o.w - 8, h: o.h - 10 }
            : { x: o.x + 2, y: o.y - o.h + 4, w: o.w - 4, h: o.h - 4 };

          const hit = dBox.x < oBox.x + oBox.w &&
                      dBox.x + dBox.w > oBox.x &&
                      dBox.y < oBox.y + oBox.h &&
                      dBox.y + dBox.h > oBox.y;

          if (hit) {
            spawnDestruction(o);
            obstacles.splice(i, 1);

            if (o.kind === 'breakable') {
              smashedCount++;
              crushCombo++;
              comboTimer = 130;
              const bonus = 25 * Math.min(5, crushCombo);
              score += bonus;
              smashedEl.textContent = smashedCount;
              shake = Math.min(12, 6 + crushCombo);
              sfx.crush(crushCombo);
              addFloat(
                dino.x + 30, dino.y - 68,
                crushCombo > 1 ? `BRUTAL x${crushCombo}! +${bonus}` : `CRUSH! +${bonus}`,
                '#facc15'
              );
              if (navigator.vibrate) navigator.vibrate(25);
              continue;
            }

            if (dino.shield > 0) {
              dino.shield = 0;
              dino.invuln = 36;
              shake = 10;
              hitstop = 2;
              sfx.shieldBreak();
              addFloat(dino.x + 28, dino.y - 64, 'SHIELD PECAH!', '#22d3ee');
              if (navigator.vibrate) navigator.vibrate(45);
              continue;
            }

            if (dino.invuln === 0) {
              hp = Math.max(0, hp - 1);
              crushCombo = 0;
              updateHpUI();
              shake = 15;
              hitstop = 3;
              dino.invuln = 58;
              addFloat(dino.x + 28, dino.y - 66, 'BAHAYA! -1 HP', '#f43f5e');
              if (navigator.vibrate) navigator.vibrate(75);
              if (hp <= 0) {
                endGame();
                break;
              } else {
                sfx.hurt();
              }
            }
            continue;
          }

          if (o.x + o.w < -40) obstacles.splice(i, 1);
        }

        for (let i = coins.length - 1; i >= 0; i--) {
          const c = coins[i];
          c.x -= speed;
          if (dino.magnet > 0) {
            const dx = (dino.x + 22) - c.x;
            const dy = (dino.y - dh / 2) - c.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 190 && dist > 1) {
              c.x += (dx / dist) * 10;
              c.y += (dy / dist) * 10;
            }
          }
          if (Math.hypot(c.x - (dino.x + 22), c.y - (dino.y - dh / 2)) < c.r + 24) {
            coinCount++;
            score += 10;
            sfx.coin();
            spawnBurst(c.x, c.y, '#facc15', 6);
            coins.splice(i, 1);
            continue;
          }
          if (c.x < -30) coins.splice(i, 1);
        }

        for (let i = powerups.length - 1; i >= 0; i--) {
          const p = powerups[i];
          p.x -= speed * 0.9;
          p.y += Math.sin(frame * 0.1) * 0.6;
          if (Math.hypot(p.x - (dino.x + 22), p.y - (dino.y - dh / 2)) < p.r + 26) {
            if (p.kind === 'heal') {
              hp = Math.min(maxHp, hp + 1);
              updateHpUI();
              sfx.heal();
              addFloat(p.x, p.y - 12, '+1 HP', '#4ade80');
              spawnBurst(p.x, p.y, '#4ade80', 12);
            } else if (p.kind === 'shield') {
              dino.shield = 1;
              sfx.powerup();
              addFloat(p.x, p.y - 12, '+SHIELD', '#22d3ee');
              spawnBurst(p.x, p.y, '#22d3ee', 14);
            } else {
              dino.magnet = 420;
              sfx.powerup();
              addFloat(p.x, p.y - 12, '+MAGNET', '#f472b6');
              spawnBurst(p.x, p.y, '#f472b6', 14);
            }
            powerups.splice(i, 1);
            continue;
          }
          if (p.x < -30) powerups.splice(i, 1);
        }

        scoreEl.textContent = Math.floor(score);
      }

      // Render
      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
        shake *= 0.84;
      }

      drawSky();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, GROUND_Y, W, 3);
      ctx.fillStyle = '#1e293b';
      for (let x = -(groundScroll % 44); x < W; x += 44) {
        ctx.fillRect(x, GROUND_Y + 14, 22, 4);
        ctx.fillRect(x + 14, GROUND_Y + 34, 16, 4);
      }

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

      for (const p of powerups) {
        let bg = '#22d3ee', lbl = 'S';
        if (p.kind === 'magnet') { bg = '#f472b6'; lbl = 'M'; }
        else if (p.kind === 'heal') { bg = '#4ade80'; lbl = '+'; }
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#080b12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#080b12';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, p.x, p.y + 1);
      }

      for (const o of obstacles) drawObstacle(o);
      drawDino();

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.22;
        sw.life -= 0.06;
        if (sw.life <= 0) shockwaves.splice(i, 1);
        else {
          ctx.globalAlpha = sw.life;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 4 * sw.life;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.x += d.vx; d.y += d.vy; d.vy += 0.55; d.rot += d.vrot;
        if (d.y + d.h / 2 >= GROUND_Y) {
          d.y = GROUND_Y - d.h / 2;
          d.vy *= -0.45;
          d.vx *= 0.8;
        }
        d.life -= 0.018;
        if (d.life <= 0) debris.splice(i, 1);
        else {
          ctx.save();
          ctx.globalAlpha = d.life;
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot);
          ctx.fillStyle = d.color;
          ctx.strokeStyle = '#080b12';
          ctx.lineWidth = 1;
          ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
          ctx.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h);
          ctx.restore();
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.16; pt.life -= 0.035;
        if (pt.life <= 0) particles.splice(i, 1);
        else {
          ctx.globalAlpha = pt.life;
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
        }
      }
      ctx.globalAlpha = 1;

      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y -= 1.3; ft.life -= 0.025;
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

      if (flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(254, 240, 138, ${flashAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(step);
    };

    // Kontrol Ponsel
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
    window.addEventListener('resize', resizeCanvas);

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
      if (ro) ro.disconnect();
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
      window.removeEventListener('resize', resizeCanvas);
      if (audioCtx) audioCtx.close().catch(() => {});
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};
