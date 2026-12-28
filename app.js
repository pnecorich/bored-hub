const gridEl = document.getElementById('grid');
const filterBarEl = document.getElementById('filter-bar');
const searchInput = document.getElementById('search-input');
const statTotal = document.getElementById('stat-total');
const statCat = document.getElementById('stat-cat');
const recentWrap = document.getElementById('recent-wrap');
const recentList = document.getElementById('recent-list');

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

async function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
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
  } catch (err) {
    gridEl.innerHTML = `<p style="color:#f87171;font-family:monospace;">ERROR: Gagal memuat registry.json.</p>`;
  }
}

function getRecentIds() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRecent(id) {
  const list = getRecentIds().filter(item => item !== id);
  list.unshift(id);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  renderRecent();
}

function renderRecent() {
  const ids = getRecentIds();
  const items = ids.map(id => modules.find(m => m.id === id)).filter(Boolean);
  if (!items.length) {
    recentWrap.classList.add('hidden');
    return;
  }
  recentWrap.classList.remove('hidden');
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

  gridEl.innerHTML = '';
  if (!list.length) {
    gridEl.innerHTML = `<p style="color:#94a3b8;font-family:monospace;grid-column:1/-1;">Tidak ada modul yang cocok dengan "${searchQuery}".</p>`;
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

async function openModule(mod, code = 'MOD') {
  saveRecent(mod.id);
  viewerIconEl.textContent = mod.icon;
  viewerTitleEl.textContent = mod.title;
  viewerCodeEl.textContent = code;
  containerEl.innerHTML = `<p style="color:#94a3b8;font-family:monospace;">MEMUAT ${mod.id.toUpperCase()}...</p>`;
  viewerEl.classList.remove('hidden');
  viewerEl.setAttribute('aria-hidden', 'false');

  try {
    const imported = await import(mod.file);
    currentModule = imported.default;
    containerEl.innerHTML = '';
    currentModule.mount(containerEl);
  } catch (err) {
    containerEl.innerHTML = `<p style="color:#f87171;font-family:monospace;">Gagal memuat modul: ${mod.file}</p>`;
  }
}

function closeModule() {
  if (currentModule && typeof currentModule.unmount === 'function') {
    currentModule.unmount();
  }
  currentModule = null;
  viewerEl.classList.add('hidden');
  viewerEl.setAttribute('aria-hidden', 'true');
  containerEl.innerHTML = '';
}

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderGrid();
});

btnBack.onclick = closeModule;
btnRandom.onclick = () => {
  if (!modules.length) return;
  const pick = modules[Math.floor(Math.random() * modules.length)];
  openModule(pick);
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !viewerEl.classList.contains('hidden')) {
    closeModule();
  } else if (e.key === '/' && viewerEl.classList.contains('hidden') && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
  } else if ((e.key === 'r' || e.key === 'R') && viewerEl.classList.contains('hidden') && document.activeElement !== searchInput) {
    btnRandom.click();
  }
});

init();
