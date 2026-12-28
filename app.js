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

const viewerEl = document.getElementById('viewer');
const viewerIconEl = document.getElementById('viewer-icon');
const viewerTitleEl = document.getElementById('viewer-title');
const viewerCodeEl = document.getElementById('viewer-code');
const containerEl = document.getElementById('module-container');
const btnBack = document.getElementById('btn-back');
const btnRandom = document.getElementById('btn-random');

const RECENT_KEY = 'boredhub_recent_ids';

let modules = [];
let activeCategory = 'Semua';
let searchQuery = '';
let currentModule = null;
let toastTimer = null;

// Pemisahan tegas antara view 'dashboard' dan 'module'
let currentView = 'dashboard'; // 'dashboard' | 'module'
let lastDashboardBack = 0;
let lastModuleBack = 0;
let allowExit = false;

function setView(viewName) {
  currentView = viewName;
  document.body.dataset.view = viewName;
  if (viewName === 'dashboard') {
    viewerEl.classList.add('hidden');
    viewerEl.setAttribute('aria-hidden', 'true');
  } else {
    viewerEl.classList.remove('hidden');
    viewerEl.setAttribute('aria-hidden', 'false');
  }
}

function showToast(msg, duration = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), duration);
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

function setupNavigation() {
  // Set view awal selalu ke dashboard
  setView('dashboard');
  history.replaceState({ view: 'dashboard' }, '', '#dashboard');

  window.addEventListener('popstate', (e) => {
    if (allowExit) return;

    const now = Date.now();

    if (currentView === 'module') {
      // Sedang DI DALAM MODUL -> tujuan Back adalah kembali ke DASHBOARD
      if (now - lastModuleBack < 2200) {
        lastModuleBack = 0;
        lastDashboardBack = 0;
        unmountActiveModule();
        setView('dashboard');
        // Pastikan URL berada di #dashboard (bukan mundur keluar app)
        if (!e.state || e.state.view !== 'dashboard') {
          history.replaceState({ view: 'dashboard' }, '', '#dashboard');
        }
      } else {
        lastModuleBack = now;
        history.pushState({ view: 'module' }, '', location.hash || '#module');
        showToast('Tekan sekali lagi untuk kembali ke dashboard', 2200);
      }
      return;
    }

    // Sedang DI DASHBOARD -> tujuan Back adalah keluar app
    if (now - lastDashboardBack < 2200) {
      allowExit = true;
      history.back();
    } else {
      lastDashboardBack = now;
      history.pushState({ view: 'dashboard' }, '', '#dashboard');
      showToast('Tekan sekali lagi untuk keluar', 2200);
    }
  });
}

async function init() {
  updateNetworkUI(true);
  updateClock();
  updateStorageSize();
  setInterval(updateClock, 15000);
  setupNavigation();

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

function saveRecent(id) {
  const list = getRecentIds().filter(item => item !== id);
  list.unshift(id);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  updateStorageSize();
  renderRecent();
}

function renderRecent() {
  const items = getRecentIds().map(id => modules.find(m => m.id === id)).filter(Boolean);
  if (!items.length) {
    recentList.innerHTML = `<span class="muted-sm">Belum ada riwayat.</span>`;
    return;
  }
  recentList.innerHTML = '';
  items.forEach(mod => {
    const btn = document.createElement('button');
    btn.className = 'recent-pill';
    btn.type = 'button';
    btn.innerHTML = `<span>${mod.icon}</span><span>${mod.title}</span>`;
    btn.onclick = () => openModule(mod);
    recentList.appendChild(btn);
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
    const card = document.createElement('article');
    card.className = 'card';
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
    card.onclick = () => openModule(mod, code);
    gridEl.appendChild(card);
  });
}

function unmountActiveModule() {
  if (currentModule && typeof currentModule.unmount === 'function') {
    currentModule.unmount();
  }
  currentModule = null;
  containerEl.innerHTML = '';
}

async function openModule(mod, code = 'MOD') {
  saveRecent(mod.id);
  lastModuleBack = 0;
  lastDashboardBack = 0;

  viewerIconEl.textContent = mod.icon;
  viewerTitleEl.textContent = mod.title;
  viewerCodeEl.textContent = code;
  containerEl.innerHTML = `<p style="color:#94a3b8;font-family:monospace;">MEMUAT ${mod.id.toUpperCase()}...</p>`;

  // Pindah view secara eksplisit ke 'module'
  setView('module');
  history.pushState({ view: 'module', id: mod.id }, '', `#module/${mod.id}`);

  try {
    const imported = await import(mod.file);
    currentModule = imported.default;
    containerEl.innerHTML = '';
    currentModule.mount(containerEl);
  } catch {
    containerEl.innerHTML = `<p style="color:#f87171;font-family:monospace;">Gagal memuat modul: ${mod.file}</p>`;
  }
}

function closeModuleToDashboard() {
  if (currentView !== 'module') return;
  unmountActiveModule();
  lastModuleBack = 0;
  setView('dashboard');
  if (location.hash.startsWith('#module/')) {
    history.back();
  }
}

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderGrid();
});

btnBack.onclick = closeModuleToDashboard;
btnRandom.onclick = () => {
  if (!modules.length) return;
  const pick = modules[Math.floor(Math.random() * modules.length)];
  openModule(pick);
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && currentView === 'module') {
    closeModuleToDashboard();
  } else if (e.key === '/' && currentView === 'dashboard' && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
  } else if ((e.key === 'r' || e.key === 'R') && currentView === 'dashboard' && document.activeElement !== searchInput) {
    btnRandom.click();
  }
});

init();
