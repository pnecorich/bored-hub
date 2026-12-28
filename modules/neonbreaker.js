export const meta = {
  id: "neonbreaker",
  title: "Neon Breaker",
  category: "Game",
  icon: "🧱",
  desc: "Hancurkan semua balok neon dengan bola, power-up, dan level tanpa batas."
};

export default {
  mount(container) {
    const STORAGE_KEY = 'boredhub_neonbreaker_best';
    let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);

    container.innerHTML = `
      <style>
        .nb-wrap {
          display: flex; flex-direction: column; align-items: center;
          gap: 10px; width: 100%; max-width: 480px; margin: 0 auto;
          user-select: none; touch-action: none;
        }
        .nb-hud {
          width: 100%; display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 8px; background: var(--surface); border: 1px solid var(--border);
          border-radius: 12px; padding: 8px 10px; text-align: center;
        }
        .nb-stat-lbl { font-size: 0.68rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; }
        .nb-stat-val { font-size: 1rem; font-weight: 700; color: var(--text); }
        .nb-stage {
          position: relative; width: 100%; aspect-ratio: 3 / 4;
          max-height: 64dvh; background: #060913; border: 1px solid var(--border);
          border-radius: 14px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.45);
        }
        #nb-canvas { width: 100%; height: 100%; display: block; cursor: crosshair; }
        .nb-overlay {
          position: absolute; inset: 0; background: rgba(6, 9, 19, 0.82);
          backdrop-filter: blur(4px); display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 10px; padding: 20px;
          text-align: center;
        }
        .nb-overlay.hidden { display: none; }
        .nb-overlay h3 { font-size: 1.5rem; color: #fff; margin: 0; }
        .nb-overlay p { font-size: 0.88rem; color: var(--muted); max-width: 260px; line-height: 1.4; }
        .nb-controls { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .nb-hint { font-size: 0.78rem; color: var(--muted); }
      </style>

      <div class="nb-wrap">
        <div class="nb-hud">
          <div>
            <div class="nb-stat-lbl">Skor</div>
            <div id="nb-score" class="nb-stat-val">0</div>
          </div>
          <div>
            <div class="nb-stat-lbl">Level</div>
            <div id="nb-level" class="nb-stat-val">1</div>
          </div>
          <div>
            <div class="nb-stat-lbl">Nyawa</div>
            <div id="nb-lives" class="nb-stat-val">3</div>
          </div>
          <div>
            <div class="nb-stat-lbl">Rekor</div>
            <div id="nb-best" class="nb-stat-val">${bestScore}</div>
          </div>
        </div>

        <div class="nb-stage">
          <canvas id="nb-canvas" width="360" height="480"></canvas>
          <div id="nb-overlay" class="nb-overlay">
            <h3 id="nb-ov-title">Neon Breaker</h3>
            <p id="nb-ov-desc">Geser jari / mouse (atau tombol ← →) untuk memantulkan bola dan hancurkan semua balok.</p>
            <button id="nb-start" class="btn-accent" style="padding: 10px 24px;">Mulai Main</button>
          </div>
        </div>

        <div class="nb-controls">
          <span class="nb-hint">💡 Tangkap kapsul power-up biru/hijau/kuning!</span>
          <button id="nb-sound" class="btn-ghost" style="padding: 6px 10px; font-size: 0.8rem;">🔊 Suara</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#nb-canvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = container.querySelector('#nb-score');
    const levelEl = container.querySelector('#nb-level');
    const livesEl = container.querySelector('#nb-lives');
    const bestEl = container.querySelector('#nb-best');
    const overlay = container.querySelector('#nb-overlay');
    const ovTitle = container.querySelector('#nb-ov-title');
    const ovDesc = container.querySelector('#nb-ov-desc');
    const btnStart = container.querySelector('#nb-start');
    const btnSound = container.querySelector('#nb-sound');

    const W = canvas.width;
    const H = canvas.height;

    let audioCtx = null;
    let soundOn = true;
    let rafId = null;
    let state = 'idle'; // idle | playing | paused | gameover
    let score = 0;
    let level = 1;
    let lives = 3;

    let paddle = { w: 78, h: 12, x: (W - 78) / 2, y: H - 28, speed: 6.5, wideTimer: 0 };
    let balls = [];
    let bricks = [];
    let particles = [];
    let powerups = [];
    let keys = { left: false, right: false };

    const colors = ['#38bdf8', '#3b82f6', '#818cf8', '#a855f7', '#22d3ee', '#34d399'];

    const playTone = (freq, type = 'sine', dur = 0.06, vol = 0.14) => {
      if (!soundOn) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur);
      } catch {}
    };

    const spawnBall = (x = W / 2, y = H - 46, speedBoost = 0) => {
      const baseSpeed = Math.min(4.2 + (level - 1) * 0.28 + speedBoost, 6.8);
      const angle = (-Math.PI / 3) - Math.random() * (Math.PI / 3);
      balls.push({
        x, y, r: 6.5,
        dx: Math.cos(angle) * baseSpeed * (Math.random() > 0.5 ? 1 : -1),
        dy: -Math.abs(Math.sin(angle) * baseSpeed)
      });
    };

    const buildLevel = () => {
      bricks = [];
      powerups = [];
      const cols = 7;
      const rows = Math.min(4 + Math.floor((level + 1) / 2), 7);
      const pad = 6;
      const topOffset = 46;
      const sideOffset = 14;
      const bw = (W - sideOffset * 2 - pad * (cols - 1)) / cols;
      const bh = 18;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Pola lubang ringan di level genap agar lebih variatif
          if (level % 2 === 0 && (r + c) % 4 === 0 && r > 0) continue;
          const hp = (level >= 2 && r === 0) ? 2 : 1;
          bricks.push({
            x: sideOffset + c * (bw + pad),
            y: topOffset + r * (bh + pad),
            w: bw,
            h: bh,
            hp,
            maxHp: hp,
            color: colors[(r + level) % colors.length]
          });
        }
      }
    };

    const spawnParticles = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 2.8;
        particles.push({
          x, y,
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
          life: 1,
          color
        });
      }
    };

    const maybeSpawnPowerup = (x, y) => {
      if (Math.random() > 0.2) return;
      const types = [
        { type: 'wide', color: '#3b82f6', label: 'W' },
        { type: 'multi', color: '#22c55e', label: '+' },
        { type: 'slow', color: '#f59e0b', label: 'S' }
      ];
      const pick = types[Math.floor(Math.random() * types.length)];
      powerups.push({ x, y, r: 9, dy: 2.1, ...pick });
    };

    const updateHUD = () => {
      scoreEl.textContent = score;
      levelEl.textContent = level;
      livesEl.textContent = lives;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(STORAGE_KEY, String(bestScore));
        bestEl.textContent = bestScore;
      }
    };

    const startGame = () => {
      score = 0;
      level = 1;
      lives = 3;
      paddle.w = 78;
      paddle.x = (W - paddle.w) / 2;
      paddle.wideTimer = 0;
      balls = [];
      particles = [];
      buildLevel();
      spawnBall();
      updateHUD();
      state = 'playing';
      overlay.classList.add('hidden');
      playTone(440, 'triangle', 0.12, 0.16);
    };

    const gameOver = () => {
      state = 'gameover';
      ovTitle.textContent = 'Game Over';
      ovDesc.textContent = `Skor akhir kamu: ${score} (Level ${level}). Rekor terbaik: ${bestScore}.`;
      btnStart.textContent = 'Main Lagi';
      overlay.classList.remove('hidden');
      playTone(150, 'sawtooth', 0.28, 0.18);
    };

    const step = () => {
      if (state === 'playing') {
        // Gerakan keyboard
        if (keys.left) paddle.x -= paddle.speed;
        if (keys.right) paddle.x += paddle.speed;
        paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

        // Timer paddle lebar
        if (paddle.wideTimer > 0) {
          paddle.wideTimer--;
          if (paddle.wideTimer === 0) paddle.w = 78;
        }

        // Update power-up
        for (let i = powerups.length - 1; i >= 0; i--) {
          const p = powerups[i];
          p.y += p.dy;
          if (p.y + p.r >= paddle.y && p.y - p.r <= paddle.y + paddle.h && p.x >= paddle.x && p.x <= paddle.x + paddle.w) {
            if (p.type === 'wide') {
              paddle.w = 112;
              paddle.wideTimer = 420;
            } else if (p.type === 'multi' && balls.length < 5) {
              spawnBall(paddle.x + paddle.w / 2, paddle.y - 12);
            } else if (p.type === 'slow') {
              balls.forEach(b => { b.dx *= 0.82; b.dy *= 0.82; });
            }
            score += 25;
            updateHUD();
            playTone(680, 'sine', 0.12, 0.16);
            powerups.splice(i, 1);
            continue;
          }
          if (p.y > H + 20) powerups.splice(i, 1);
        }

        // Update bola
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          b.x += b.dx;
          b.y += b.dy;

          if (b.x - b.r < 0) { b.x = b.r; b.dx = Math.abs(b.dx); playTone(280, 'sine', 0.04, 0.08); }
          if (b.x + b.r > W) { b.x = W - b.r; b.dx = -Math.abs(b.dx); playTone(280, 'sine', 0.04, 0.08); }
          if (b.y - b.r < 0) { b.y = b.r; b.dy = Math.abs(b.dy); playTone(300, 'sine', 0.04, 0.08); }

          // Tabrakan dengan paddle
          if (
            b.dy > 0 &&
            b.y + b.r >= paddle.y &&
            b.y - b.r <= paddle.y + paddle.h &&
            b.x >= paddle.x - 4 &&
            b.x <= paddle.x + paddle.w + 4
          ) {
            const hitPos = (b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
            const speed = Math.hypot(b.dx, b.dy);
            const angle = hitPos * (Math.PI / 2.8);
            b.dx = Math.sin(angle) * speed;
            b.dy = -Math.abs(Math.cos(angle) * speed);
            b.y = paddle.y - b.r;
            playTone(360, 'triangle', 0.05, 0.12);
          }

          // Tabrakan dengan balok
          for (let j = bricks.length - 1; j >= 0; j--) {
            const br = bricks[j];
            if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
              b.dy *= -1;
              br.hp--;
              if (br.hp <= 0) {
                score += br.maxHp > 1 ? 20 : 10;
                spawnParticles(br.x + br.w / 2, br.y + br.h / 2, br.color, 9);
                maybeSpawnPowerup(br.x + br.w / 2, br.y + br.h / 2);
                bricks.splice(j, 1);
                playTone(520 + Math.random() * 140, 'sine', 0.06, 0.12);
                if (navigator.vibrate) navigator.vibrate(10);
              } else {
                playTone(220, 'square', 0.05, 0.08);
              }
              updateHUD();
              break;
            }
          }

          // Bola jatuh ke bawah
          if (b.y - b.r > H) {
            balls.splice(i, 1);
          }
        }

        if (balls.length === 0) {
          lives--;
          updateHUD();
          if (lives <= 0) {
            gameOver();
          } else {
            paddle.w = 78;
            paddle.wideTimer = 0;
            spawnBall(paddle.x + paddle.w / 2, paddle.y - 16);
            playTone(190, 'sawtooth', 0.15, 0.12);
          }
        }

        // Level selesai
        if (bricks.length === 0 && state === 'playing') {
          level++;
          score += 50;
          updateHUD();
          balls = [];
          buildLevel();
          spawnBall();
          playTone(760, 'triangle', 0.18, 0.18);
        }
      }

      // Update partikel
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.dx;
        pt.y += pt.dy;
        pt.life -= 0.035;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      // Render
      ctx.clearRect(0, 0, W, H);

      // Balok
      bricks.forEach(br => {
        ctx.fillStyle = br.color;
        ctx.globalAlpha = br.hp > 1 ? 1 : 0.85;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 4);
        ctx.fill();
        if (br.hp > 1) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;

      // Power-up
      powerups.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#060913';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, p.x, p.y + 0.5);
      });

      // Paddle
      ctx.fillStyle = '#3b82f6';
      ctx.shadowColor = '#3b82f6';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Bola
      balls.forEach(b => {
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;

      // Partikel
      particles.forEach(pt => {
        ctx.globalAlpha = Math.max(pt.life, 0);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3.5, 3.5);
      });
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(step);
    };

    const movePaddleToClientX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const x = (clientX - rect.left) * scaleX;
      paddle.x = Math.max(0, Math.min(W - paddle.w, x - paddle.w / 2));
    };

    const onPointerMove = (e) => {
      if (state !== 'playing') return;
      movePaddleToClientX(e.clientX);
    };

    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    };

    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    btnStart.addEventListener('click', startGame);
    btnSound.addEventListener('click', () => {
      soundOn = !soundOn;
      btnSound.textContent = soundOn ? '🔊 Suara' : '🔇 Bisu';
    });

    buildLevel();
    rafId = requestAnimationFrame(step);

    this._cleanup = () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (audioCtx) audioCtx.close().catch(() => {});
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};

