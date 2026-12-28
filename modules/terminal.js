export default {
  mount(container) {
    const snippets = [
      "import { bypassFirewall } from '@core/net-sec';",
      "const targetNode = '192.168.43.108:8080';",
      "await handshake(targetNode, { mode: 'stealth', retry: 3 });",
      "console.log('[OK] Tunnel established -> encrypted RSA-4096');",
      "const packets = scanPorts(targetNode, [22, 80, 443, 8080]);",
      "for (const p of packets) {\n  if (p.open) injectPayload(p.id, '0x7F4A2C');\n}",
      "[WARN] Latency spike detected: 142ms... rerouting via proxy #4",
      "const dump = decryptBuffer(rawStream, getKernelKey());",
      "writeFileSync('/var/tmp/sys_override.bin', dump);",
      "[SUCCESS] Root privilege escalated. Access granted.\n"
    ];

    let fullText = '';
    let snippetIdx = 0;
    let charIdx = 0;
    let active = true;

    container.innerHTML = `
      <style>
        .term-wrap {
          display:flex; flex-direction:column; height:100%; min-height:65dvh;
          background:#05080f; border:1px solid #1e293b; border-radius:14px;
          overflow:hidden; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;
        }
        .term-head {
          display:flex; justify-content:space-between; align-items:center;
          padding:8px 14px; background:#0f172a; border-bottom:1px solid #1e293b;
          font-size:0.78rem; color:#64748b;
        }
        .term-body {
          flex:1; padding:14px; color:#38bdf8; font-size:0.88rem;
          line-height:1.5; white-space:pre-wrap; word-break:break-word;
          overflow-y:auto; cursor:pointer; user-select:none;
          text-shadow:0 0 6px rgba(56, 189, 248, 0.35);
        }
        .term-cursor {
          display:inline-block; width:8px; height:15px; background:#38bdf8;
          vertical-align:middle; animation:termBlink 0.9s steps(2) infinite;
        }
        .term-foot {
          display:flex; gap:8px; padding:10px 14px; background:#0b1120;
          border-top:1px solid #1e293b;
        }
        @keyframes termBlink { 0%, 100% { opacity:1; } 50% { opacity:0; } }
      </style>
      <div class="term-wrap">
        <div class="term-head">
          <span>root@node:~# ./override.sh</span>
          <span id="term-status" style="color:#22c55e;">● ONLINE</span>
        </div>
        <div id="term-body" class="term-body">Ketuk layar ini atau tekan tombol keyboard apa saja untuk mengetik...<br><br><span id="term-out"></span><span class="term-cursor"></span></div>
        <div class="term-foot">
          <button id="term-burst" class="btn-accent" style="flex:1;">⚡ Ketik Cepat</button>
          <button id="term-clear" class="btn-ghost">Bersihkan</button>
        </div>
      </div>
    `;

    const bodyEl = container.querySelector('#term-body');
    const outEl = container.querySelector('#term-out');
    const btnBurst = container.querySelector('#term-burst');
    const btnClear = container.querySelector('#term-clear');

    const typeChunk = (amount = 4) => {
      if (!active) return;
      for (let i = 0; i < amount; i++) {
        const current = snippets[snippetIdx];
        if (charIdx < current.length) {
          fullText += current[charIdx++];
        } else {
          fullText += '\n';
          charIdx = 0;
          snippetIdx = (snippetIdx + 1) % snippets.length;
        }
      }
      outEl.textContent = fullText;
      bodyEl.scrollTop = bodyEl.scrollHeight;
      if (navigator.vibrate) navigator.vibrate(5);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') return;
      typeChunk(5);
    };

    bodyEl.addEventListener('pointerdown', () => typeChunk(6));
    btnBurst.addEventListener('click', () => typeChunk(28));
    btnClear.addEventListener('click', () => {
      fullText = '';
      outEl.textContent = '';
    });
    window.addEventListener('keydown', onKey);

    this._cleanup = () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  },
  unmount() {
    if (this._cleanup) this._cleanup();
  }
};