export default {
  mount(container) {
    const phases = [
      { label: 'Tarik Napas', duration: 4, scale: 1.45, color: '#3b82f6' },
      { label: 'Tahan', duration: 4, scale: 1.45, color: '#6366f1' },
      { label: 'Hembuskan', duration: 4, scale: 0.85, color: '#0ea5e9' },
      { label: 'Tahan', duration: 4, scale: 0.85, color: '#1e293b' }
    ];

    let running = false;
    let phaseIdx = 0;
    let secLeft = phases[0].duration;
    let cycles = 0;
    let timer = null;

    container.innerHTML = `
      <style>
        .br-wrap {
          display:flex; flex-direction:column; align-items:center;
          justify-content:space-between; gap:20px; min-height:65dvh; padding:16px 0;
        }
        .br-stage {
          flex:1; display:flex; flex-direction:column; align-items:center;
          justify-content:center; width:100%; gap:28px;
        }
        .br-orb-ring {
          position:relative; width:190px; height:190px; border-radius:50%;
          border:1px solid var(--border); display:flex; align-items:center; justify-content:center;
        }
        .br-orb {
          width:110px; height:110px; border-radius:50%;
          background:radial-gradient(circle at 35% 35%, #60a5fa, #1d4ed8);
          box-shadow:0 0 36px rgba(59, 130, 246, 0.45);
          display:flex; align-items:center; justify-content:center;
          font-size:1.8rem; font-weight:700; color:#fff;
          transition:transform 4s ease-in-out, box-shadow 1.2s ease, background 1.2s ease;
        }
        .br-label { font-size:1.35rem; font-weight:700; text-align:center; }
        .br-sub { font-size:0.88rem; color:var(--muted); margin-top:4px; text-align:center; }
        .br-actions { display:flex; gap:10px; width:100%; max-width:320px; }
      </style>
      <div class="br-wrap">
        <div class="br-stage">
          <div class="br-orb-ring">
            <div id="br-orb" class="br-orb">4</div>
          </div>
          <div>
            <div id="br-label" class="br-label">Siap?</div>
            <div id="br-sub" class="br-sub">Metode Box Breathing (4-4-4-4 detik)</div>
          </div>
        </div>
        <div class="br-actions">
          <button id="br-toggle" class="btn-accent" style="flex:1;">Mulai</button>
          <button id="br-reset" class="btn-ghost">Reset</button>
        </div>
      </div>
    `;

    const orb = container.querySelector('#br-orb');
    const label = container.querySelector('#br-label');
    const sub = container.querySelector('#br-sub');
    const btnToggle = container.querySelector('#br-toggle');
    const btnReset = container.querySelector('#br-reset');

    const applyPhase = () => {
      const p = phases[phaseIdx];
      label.textContent = p.label;
      orb.style.transform = `scale(${p.scale})`;
      orb.style.boxShadow = `0 0 44px ${p.color}`;
      orb.textContent = secLeft;
      sub.textContent = `Siklus selesai: ${cycles}`;
      if (navigator.vibrate) navigator.vibrate(25);
    };

    const tick = () => {
      secLeft--;
      if (secLeft <= 0) {
        phaseIdx = (phaseIdx + 1) % phases.length;
        if (phaseIdx === 0) cycles++;
        secLeft = phases[phaseIdx].duration;
        applyPhase();
      } else {
        orb.textContent = secLeft;
      }
    };

    const stop = () => {
      running = false;
      clearInterval(timer);
      timer = null;
      btnToggle.textContent = 'Mulai';
    };

    btnToggle.addEventListener('click', () => {
      if (running) {
        stop();
      } else {
        running = true;
        btnToggle.textContent = 'Jeda';
        applyPhase();
        timer = setInterval(tick, 1000);
      }
    });

    btnReset.addEventListener('click', () => {
      stop();
      phaseIdx = 0;
      secLeft = phases[0].duration;
      cycles = 0;
      orb.style.transform = 'scale(1)';
      orb.textContent = '4';
      label.textContent = 'Siap?';
      sub.textContent = 'Metode Box Breathing (4-4-4-4 detik)';
    });

    this._stop = stop;
  },
  unmount() {
    if (this._stop) this._stop();
  }
};