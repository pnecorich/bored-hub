export default {
  mount(container) {
    const STORAGE_KEY = 'boredhub_reaction_best';
    let best = localStorage.getItem(STORAGE_KEY) || null;
    let state = 'idle'; // idle | wait | go
    let timer = null;
    let startTime = 0;

    container.innerHTML = `
      <style>
        .rx-wrap { display:flex; flex-direction:column; gap:14px; height:100%; }
        .rx-pad {
          flex:1; min-height:280px; border-radius:16px; border:1px solid var(--border);
          display:flex; flex-direction:column; align-items:center; justify-content:center;
          text-align:center; padding:24px; cursor:pointer; user-select:none;
          background:var(--card); transition:background 0.1s ease;
        }
        .rx-pad.wait { background:#7f1d1d; border-color:#ef4444; }
        .rx-pad.go { background:#14532d; border-color:#22c55e; }
        .rx-main { font-size:1.4rem; font-weight:700; margin-bottom:6px; }
        .rx-sub { font-size:0.9rem; color:var(--muted); }
        .rx-best {
          padding:12px 16px; border-radius:12px; background:var(--surface);
          border:1px solid var(--border); display:flex; justify-content:space-between;
          font-size:0.9rem;
        }
      </style>
      <div class="rx-wrap">
        <div id="rx-pad" class="rx-pad">
          <div id="rx-main" class="rx-main">Ketuk untuk Mulai</div>
          <div id="rx-sub" class="rx-sub">Tunggu layar berubah hijau, lalu ketuk secepat mungkin.</div>
        </div>
        <div class="rx-best">
          <span>Rekor Terbaik</span>
          <strong id="rx-best-val">${best ? best + ' ms' : '-'}</strong>
        </div>
      </div>
    `;

    const pad = container.querySelector('#rx-pad');
    const mainTxt = container.querySelector('#rx-main');
    const subTxt = container.querySelector('#rx-sub');
    const bestVal = container.querySelector('#rx-best-val');

    const startWait = () => {
      state = 'wait';
      pad.className = 'rx-pad wait';
      mainTxt.textContent = 'Tunggu hijau...';
      subTxt.textContent = 'Jangan ketuk dulu.';
      const delay = 1500 + Math.random() * 2500;
      timer = setTimeout(() => {
        state = 'go';
        startTime = performance.now();
        pad.className = 'rx-pad go';
        mainTxt.textContent = 'KETUK SEKARANG!';
        subTxt.textContent = '';
      }, delay);
    };

    pad.addEventListener('pointerdown', () => {
      if (state === 'idle') {
        startWait();
      } else if (state === 'wait') {
        clearTimeout(timer);
        state = 'idle';
        pad.className = 'rx-pad';
        mainTxt.textContent = 'Terlalu cepat!';
        subTxt.textContent = 'Ketuk lagi untuk mengulang.';
      } else if (state === 'go') {
        const diff = Math.round(performance.now() - startTime);
        state = 'idle';
        pad.className = 'rx-pad';
        mainTxt.textContent = `${diff} ms`;
        subTxt.textContent = 'Ketuk untuk main lagi.';
        if (!best || diff < Number(best)) {
          best = diff;
          localStorage.setItem(STORAGE_KEY, best);
          bestVal.textContent = `${best} ms`;
        }
      }
    });

    this._clear = () => clearTimeout(timer);
  },
  unmount() {
    if (this._clear) this._clear();
  }
};