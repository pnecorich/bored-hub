const viewerIconEl = document.getElementById('viewer-icon');
const viewerTitleEl = document.getElementById('viewer-title');
const viewerCodeEl = document.getElementById('viewer-code');
const containerEl = document.getElementById('module-container');
const toastEl = document.getElementById('toast');

const RECENT_KEY = 'boredhub_recent_ids';
let currentModule = null;
let toastTimer = null;

function showToast(msg, duration = 2400) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), duration);
}

function updateNetworkUI(isInit = false) {
  const online = navigator.onLine;
  document.body.classList.toggle('state-online', online);
  document.body.classList.toggle('state-offline', !online);
  if (!isInit) {
    showToast(online ? '● Koneksi kembali ONLINE' : '▲ MODE OFFLINE aktif');
  }
}

function saveRecent(id) {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(item => item !== id);
    list.unshift(id);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  } catch {}
}

async function init() {
  updateNetworkUI(true);
  window.addEventListener('online', () => updateNetworkUI(false));
  window.addEventListener('offline', () => updateNetworkUI(false));

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const params = new URLSearchParams(window.location.search);
  const modId = params.get('id');

  if (!modId) {
    window.location.replace('./index.html');
    return;
  }

  try {
    const res = await fetch('./registry.json');
    const modules = await res.json();
    const index = modules.findIndex(m => m.id === modId);
    const mod = index >= 0 ? modules[index] : null;

    if (!mod) {
      viewerTitleEl.textContent = 'TIDAK DITEMUKAN';
      containerEl.innerHTML = `
        <div style="padding:20px;font-family:monospace;">
          <p style="color:#f87171;margin-bottom:12px;">ERROR: Modul "${modId}" tidak ada di registry.json.</p>
          <a href="./index.html" class="btn-accent" style="text-decoration:none;display:inline-block;">← Kembali ke Dashboard</a>
        </div>`;
      return;
    }

    const code = `MOD-${String(index + 1).padStart(2, '0')}`;
    document.title = `${mod.title} — BoredHub`;
    viewerIconEl.textContent = mod.icon;
    viewerTitleEl.textContent = mod.title;
    viewerCodeEl.textContent = code;
    saveRecent(mod.id);

    const imported = await import(mod.file);
    currentModule = imported.default;
    containerEl.innerHTML = '';
    currentModule.mount(containerEl);
  } catch {
    viewerTitleEl.textContent = 'GAGAL MEMUAT';
    containerEl.innerHTML = `<p style="color:#f87171;font-family:monospace;">Gagal memuat modul: ${modId}</p>`;
  }
}

// Bersihkan module (RAF, timer, event listener) saat pindah/tutup halaman
window.addEventListener('pagehide', () => {
  if (currentModule && typeof currentModule.unmount === 'function') {
    currentModule.unmount();
  }
});

// Shortcut Escape untuk kembali ke dashboard
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.location.href = './index.html';
  }
});

init();
