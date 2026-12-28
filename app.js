const gridEl = document.getElementById('grid');
const filterBarEl = document.getElementById('filter-bar');
const viewerEl = document.getElementById('viewer');
const viewerIconEl = document.getElementById('viewer-icon');
const viewerTitleEl = document.getElementById('viewer-title');
const containerEl = document.getElementById('module-container');
const btnBack = document.getElementById('btn-back');
const btnRandom = document.getElementById('btn-random');

let modules = [];
let activeCategory = 'Semua';
let currentModule = null;

async function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  try {
    const res = await fetch('./registry.json');
    modules = await res.json();
    renderFilters();
    renderGrid();
  } catch (err) {
    gridEl.innerHTML = `<p style="color:#94a3b8;grid-column:1/-1;">Gagal memuat registry.json. Pastikan dibuka lewat HTTP/HTTPS.</p>`;
  }
}

function renderFilters() {
  const categories = ['Semua', ...new Set(modules.map(m => m.category))];
  filterBarEl.innerHTML = '';
  categories.forEach(cat => {
    const btn = document.createElement('button');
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
  const list = activeCategory === 'Semua'
    ? modules
    : modules.filter(m => m.category === activeCategory);

  gridEl.innerHTML = '';
  list.forEach(mod => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-icon">${mod.icon}</div>
      <div class="card-title">${mod.title}</div>
      <div class="card-desc">${mod.desc || ''}</div>
      <div class="card-tag">${mod.category}</div>
    `;
    card.onclick = () => openModule(mod);
    gridEl.appendChild(card);
  });
}

async function openModule(mod) {
  viewerIconEl.textContent = mod.icon;
  viewerTitleEl.textContent = mod.title;
  containerEl.innerHTML = `<p style="color:#94a3b8;">Memuat...</p>`;
  viewerEl.classList.remove('hidden');
  viewerEl.setAttribute('aria-hidden', 'false');

  try {
    const imported = await import(mod.file);
    currentModule = imported.default;
    containerEl.innerHTML = '';
    currentModule.mount(containerEl);
  } catch (err) {
    containerEl.innerHTML = `<p style="color:#f87171;">Gagal memuat modul: ${mod.file}</p>`;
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

btnBack.onclick = closeModule;
btnRandom.onclick = () => {
  if (!modules.length) return;
  const pick = modules[Math.floor(Math.random() * modules.length)];
  openModule(pick);
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !viewerEl.classList.contains('hidden')) {
    closeModule();
  }
});

init();