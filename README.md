# BoredHub — Modular Offline-First Arcade & Fidget PWA

BoredHub adalah web app statis (GitHub Pages) bergaya **Neo-Brutalism Dark** untuk mengatasi kebosanan. Dirancang sebagai **PWA offline-first** dengan arsitektur **Multi-Page** (dashboard dan halaman main terpisah) serta sistem **Auto-Registry via GitHub Actions**, sehingga modul baru cukup ditambahkan ke folder `modules/` **tanpa mengedit file inti maupun `registry.json`**.

## Struktur Proyek
```text
bored-hub/
├── .github/workflows/
│   └── build-registry.yml  # Otomatis memperbarui registry.json saat modules/*.js berubah
├── assets/
│   ├── icon.svg            # Ikon PWA & favicon
│   └── og-banner.svg       # Banner preview Open Graph / SEO
├── modules/                # Folder seluruh game, simulator, dan mainan interaktif
│   ├── gravitylab.js       # Gravity Sandbox (simulasi orbit, black hole & ketapel)
│   ├── neonapex.js         # Neon Apex (balapan arcade ala Porsche GT, HP benturan & repair)
│   └── neonbreaker.js      # Neon Breaker (arcade brick breaker dengan power-up)
├── README.md               # Dokumentasi & panduan AI Agent
├── app.js                  # Logika halaman dashboard (filter, pencarian, riwayat & status koneksi)
├── index.html              # Halaman utama dashboard
├── manifest.json           # Konfigurasi install PWA di ponsel
├── play.html               # Halaman terpisah khusus menjalankan modul
├── play.js                 # Loader modul berdasarkan parameter URL ?id=<id>
├── registry.json           # Dihasilkan OTOMATIS oleh GitHub Actions (JANGAN diedit manual)
├── style.css               # Tema Neo-Brutalism Dark, grid responsif & indikator online/offline
└── sw.js                   # Service Worker offline-first caching
```

## Modul Tersedia Saat Ini
- **Gravity Sandbox** (`modules/gravitylab.js`) — Simulasi gravitasi 2D, black hole, cluster galaksi, magnet, dan ketapel orbit.
- **Neon Apex** (`modules/neonapex.js`) — Balapan top-down jalan berkelok ala Porsche GT dengan HP benturan, item repair, bensin, shield, dan nitro.
- **Neon Breaker** (`modules/neonbreaker.js`) — Game brick breaker neon dengan power-up, level tanpa batas, dan penyimpanan rekor lokal.

## Fitur Utama
- **Arsitektur Multi-Page:** Dashboard (`index.html`) dan halaman main (`play.html?id=...`) terpisah sehingga lebih ringan di ponsel dan tombol **Back** bekerja alami tanpa menutup aplikasi secara tidak sengaja.
- **100% Offline-First:** Seluruh aset inti dan modul disimpan di cache oleh Service Worker (`sw.js`).
- **Indikator Online / Offline Otomatis:** Tema aksen dan animasi berubah otomatis antara mode **ONLINE (biru)** dan **OFFLINE (amber)** secara *real-time*.
- **Shortcut Keyboard (PC):** `/` untuk cari modul, `R` untuk buka modul acak, `ESC` untuk kembali dari game ke dashboard.

## Panduan untuk AI Agent (Menambah Modul Baru)
Saat diminta menambahkan game, simulator, atau alat interaktif baru ke proyek ini, ikuti aturan ketat berikut:

1. **JANGAN** memodifikasi `index.html`, `play.html`, `play.js`, `style.css`, `app.js`, `sw.js`, `manifest.json`, `.github/workflows/build-registry.yml`, atau `registry.json`.
2. Buat **satu file ES Module baru** di dalam folder `modules/`, misalnya `modules/nama-modul.js`.
3. Wajib tambahkan blok `export const meta = { ... };` di **bagian paling atas file** agar GitHub Actions dapat membacanya otomatis:
```js
export const meta = {
  id: "nama-unik",
  title: "Judul Modul",
  category: "Game", // Disarankan: Game, Santai, Acak, Iseng, Alat
  icon: "🎮",
  desc: "Deskripsi singkat 1 kalimat."
};
```
4. Modul harus sepenuhnya **mandiri (self-contained)** dan **100% offline**:
   - Jika butuh CSS khusus, sisipkan tag `<style>` di dalam `mount(container)` dengan prefix class/ID unik agar tidak bentrok dengan modul lain.
   - Jangan bergantung pada library eksternal (CDN) atau aset media eksternal.
   - Untuk menyimpan skor/pengaturan, gunakan `localStorage` dengan prefix `boredhub_<id>_`.
   - Wajib responsif untuk layar ponsel (mobile-first, mendukung `pointer` / sentuhan) dan gunakan variabel warna global (`--bg`, `--surface`, `--card`, `--accent`, `--accent-2`, `--text`, `--muted`, `--border`, `--border-strong`).
5. Ekspor objek standar berikut di bawah `meta`:
```js
export default {
  mount(container) {
    // Render HTML, CSS scoped, dan pasang event listener di sini
  },
  unmount() {
    // Bersihkan requestAnimationFrame, setInterval, dan global event listener
  }
};
```
6. Setelah file baru di-commit/push ke `modules/`, **GitHub Actions akan otomatis memperbarui `registry.json`**. Tidak perlu edit manual.
