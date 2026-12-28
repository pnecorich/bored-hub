const gridEl = document.getElementById('grid');
const filterBarEl = document.getElementById('filter-bar');
const searchInput = document.getElementById('search-input');
const resultCountEl = document.getElementById('result-count');
const statTotal = document.getElementById('stat-total');
const statCat = document.getElementById('stat-cat');
const sysConn = document.getElementById('sys-conn');
const sysCache = document.getElementById('sys-cache');
const sysStorage = document.getElementById('sys-storage');
const recentList = document.getElementById('recent-list');

const netSub = document.getElementById('net-sub');
const netLabel = document.getElementById('net-label');
const heroTag = document.getElementById('hero-tag');
const heroMode = document.getElementById('hero-mode');
const heroClock = document.getElementById('hero-clock');
const toastEl = document.getElementById('toast');
const btnRandom = document.getElementById('btn-random');

const RECENT_KEY = 'boredhub_recent_ids';

let modules = [];
let activeCategory = 'Semua';
let searchQuery = '';
let toastTimer = null;

// Double-back khusus dashboard (1,5 detik)
let lastBackTime = 0;
let allowExit = false;
let guardArmed = false;

function showToast(msg, duration = 1500) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), duration);
}

function armExitGuard() {
  if (guardArmed || allowExit) return;
  guardArmed = true;
  if (location.hash !== '#dashboard') {
    history.pushState({ bh: 'dashboard' }, '', '#dashboard');
  }
}

function setupDashboardBackGuard() {
  // Chrome Android mewajibkan interaksi pertama agar pushState tidak diabaikan
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(evt => {
    window.addEventListener(evt, armExitGuard, { once: true, passive: true });
  });

  window.addEventListener('popstate', () => {
    if (allowExit) return;

    const now = Date.now();
    if (now - lastBackTime < 1500) {
      allowExit = true;
      history.back();
    } else {
      lastBackTime = now;
      history.pushState({ bh: 'dashboard' }, '', '#dashboard');
      showToast('Tekan sekali lagi untuk keluar', 1500);
    }
  });
}

function updateNetworkUI(isInit = false) {
  const online = navigator.onLine;
  document.body.classList.toggle('state-online', online);
  document.body.classList.toggle('state-offline', !online);

  netLabel.textContent = online ? 'ONLINE' : 'OFFLINE';
  netSub.textContent = online ? 'SYS // ONLINE SYNC' : 'SYS // OFFLINE CACHE';
  sysConn.textContent = online ? 'ONLINE' : 'OFFLINE';
  heroTag.textContent = online ? 'READY // ONLINE & CACHED' : 'SIAGA // MODE OFFLINE AKTIF';
  heroMode.textContent = online ? 'LIVE' : 'CACHE';

  if (!isInit) {
    showToast(online ? '● Koneksi kembali ONLINE' : '▲ Koneksi terputus — beralih ke MODE OFFLINE', 3000);
  }
}

function updateClock() {
  const now = new Date();
  heroClock.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function updateStorageSize() {
  let bytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
  }
  sysStorage.textContent = `${(bytes / 1024).toFixed(1)} KB`;
}

function getPlayUrl(id) {
  return `./play.html?id=${encodeURIComponent(id)}`;
}

async function init() {
  updateNetworkUI(true);
  updateClock();
  updateStorageSize();
  setInterval(updateClock, 15000);
  setupDashboardBackGuard();

  window.addEventListener('online', () => updateNetworkUI(false));
  window.addEventListener('offline', () => updateNetworkUI(false));

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => { sysCache.textContent = 'AKTIF'; })
      .catch(() => { sysCache.textContent = 'NONAKTIF'; });
  } else {
    sysCache.textContent = 'TIDAK DIDUKUNG';
  }

  try {
    const res = await fetch('./registry.json');
    modules = await res.json();
    const categories = new Set(modules.map(m => m.category));
    statTotal.textContent = String(modules.length).padStart(2, '0');
    statCat.textContent = String(categories.size).padStart(2, '0');
    renderFilters();
    renderRecent();
    renderGrid();
  } catch {
    gridEl.innerHTML = `<p style="color:#f87171;font-family:monospace;">ERROR: Gagal memuat registry.json.</p>`;
  }
}

function getRecentIds() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }
  catch { return []; }
}

function renderRecent() {
  const items = getRecentIds().map(id => modules.find(m => m.id === id)).filter(Boolean);
  if (!items.length) {
    recentList.innerHTML = `<span class="muted-sm">Belum ada riwayat.</span>`;
    return;
  }
  recentList.innerHTML = '';
  items.forEach(mod => {
    const link = document.createElement('a');
    link.className = 'recent-pill';
    link.href = getPlayUrl(mod.id);
    link.style.textDecoration = 'none';
    link.innerHTML = `<span>${mod.icon}</span><span>${mod.title}</span>`;
    recentList.appendChild(link);
  });
}

function renderFilters() {
  const categories = ['Semua', ...new Set(modules.map(m => m.category))];
  filterBarEl.innerHTML = '';
  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-chip ${cat === activeCategory ? 'active' : ''}`;
    btn.textContent = cat;
    btn.onclick = () => {
      activeCategory = cat;
      renderFilters();
      renderGrid();
    };
    filterBarEl.appendChild(btn);
  });
}

function renderGrid() {
  const q = searchQuery.trim().toLowerCase();
  const list = modules.filter(mod => {
    const matchCat = activeCategory === 'Semua' || mod.category === activeCategory;
    const matchQ = !q ||
      mod.title.toLowerCase().includes(q) ||
      (mod.desc || '').toLowerCase().includes(q) ||
      mod.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  resultCountEl.textContent = `${list.length} MODUL`;
  gridEl.innerHTML = '';
  if (!list.length) {
    gridEl.innerHTML = `<p style="color:#94a3b8;font-family:monospace;grid-column:1/-1;">Tidak ada modul cocok dengan "${searchQuery}".</p>`;
    return;
  }

  list.forEach((mod, idx) => {
    const code = `MOD-${String(idx + 1).padStart(2, '0')}`;
    const card = document.createElement('a');
    card.className = 'card';
    card.href = getPlayUrl(mod.id);
    card.style.textDecoration = 'none';
    card.innerHTML = `
      <div class="card-top">
        <div class="card-icon">${mod.icon}</div>
        <span class="card-code">${code}</span>
      </div>
      <div class="card-title">${mod.title}</div>
      <div class="card-desc">${mod.desc || ''}</div>
      <div class="card-foot">
        <span class="card-tag">${mod.category}</span>
        <span class="card-go">MAIN →</span>
      </div>
    `;
    gridEl.appendChild(card);
  });
}

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderGrid();
});

btnRandom.onclick = () => {
  if (!modules.length) return;
  const pick = modules[Math.floor(Math.random() * modules.length)];
  window.location.href = getPlayUrl(pick.id);
};

window.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
  } else if ((e.key === 'r' || e.key === 'R') && document.activeElement !== searchInput) {
    btnRandom.click();
  }
});

// Segarkan riwayat, storage, dan reset timer saat kembali dari play.html
window.addEventListener('pageshow', () => {
  lastBackTime = 0;
  allowExit = false;
  updateStorageSize();
  if (modules.length) renderRecent();
});

init();
