export default {
  mount(container) {
    let audioCtx = null;
    let poppedCount = 0;
    const total = 48;

    const playPop = () => {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520 + Math.random() * 140, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.06);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.065);
      } catch {}
    };

    container.innerHTML = `
      <style>
        .bw-top { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }
        .bw-grid {
          display:grid; grid-template-columns:repeat(6, 1fr); gap:10px;
          max-width:420px; margin:0 auto;
        }
        .bw-dot {
          aspect-ratio:1; border-radius:50%; border:2px solid #2563eb;
          background:radial-gradient(circle at 35% 35%, #60a5fa, #1d4ed8);
          cursor:pointer; transition:transform 0.08s ease, opacity 0.15s ease;
          box-shadow:0 4px 10px rgba(0,0,0,0.4);
        }
        .bw-dot.popped {
          background:var(--surface); border-color:var(--border);
          box-shadow:inset 0 2px 6px rgba(0,0,0,0.6);
          transform:scale(0.9); opacity:0.55;
        }
      </style>
      <div class="bw-top">
        <span style="color:var(--muted);font-size:0.9rem;">Pecah: <strong id="bw-count" style="color:var(--text);">0</strong>/${total}</span>
        <button id="bw-reset" class="btn-ghost">Reset</button>
      </div>
      <div id="bw-grid" class="bw-grid"></div>
    `;

    const grid = container.querySelector('#bw-grid');
    const countEl = container.querySelector('#bw-count');
    const resetBtn = container.querySelector('#bw-reset');

    const build = () => {
      poppedCount = 0;
      countEl.textContent = '0';
      grid.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const b = document.createElement('button');
        b.className = 'bw-dot';
        b.setAttribute('aria-label', 'Gelembung');
        b.addEventListener('pointerdown', () => {
          if (b.classList.contains('popped')) return;
          b.classList.add('popped');
          poppedCount++;
          countEl.textContent = poppedCount;
          playPop();
          if (navigator.vibrate) navigator.vibrate(15);
        });
        grid.appendChild(b);
      }
    };

    resetBtn.onclick = build;
    build();
    this._ctx = () => audioCtx;
  },
  unmount() {
    if (this._ctx && this._ctx()) {
      this._ctx().close().catch(() => {});
    }
  }
};