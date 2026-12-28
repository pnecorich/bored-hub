# BoredHub — Modular Offline-First Arcade & Fidget PWA

BoredHub adalah web app statis (GitHub Pages) bergaya dark mode untuk mengatasi kebosanan. Dirancang sebagai **PWA offline-first** dengan sistem **Auto-Registry via GitHub Actions**, sehingga modul baru cukup ditambahkan ke folder `modules/` **tanpa mengedit file inti maupun `registry.json`**.

## Struktur Proyek
```text
bored-hub/
├── .github/workflows/
│   └── build-registry.yml  # Otomatis memperbarui registry.json saat modules/*.js berubah
├── modules/                # Folder seluruh game, simulator, dan mainan interaktif
│   ├── gravitylab.js       # Gravity Sandbox (simulasi orbit, black hole & ketapel)
│   └── neonbreaker.js      # Neon Breaker (arcade brick breaker dengan power-up)
├── README.md               # Dokumentasi & panduan AI Agent
├── app.js                  # Engine pembaca registry.json, filter, tombol acak & PWA (JANGAN diubah)
├── index.html              # Shell SPA utama (JANGAN diubah)
├── manifest.json           # Konfigurasi install PWA di ponsel (JANGAN diubah)
├── registry.json           # Dihasilkan OTOMATIS oleh GitHub Actions (JANGAN diedit manual)
├── style.css               # Tema dark mode, variabel CSS, bento grid & viewer (JANGAN diubah)
└── sw.js                   # Service Worker offline-first caching (JANGAN diubah)
```

## Modul Tersedia Saat Ini
- **Gravity Sandbox** (`modules/gravitylab.js`) — Simulasi gravitasi 2D, black hole, cluster galaksi, magnet, dan ketapel orbit.
- **Neon Breaker** (`modules/neonbreaker.js`) — Game brick breaker neon dengan power-up, level tanpa batas, dan penyimpanan rekor lokal.

## Panduan untuk AI Agent (Menambah Modul Baru)
Saat diminta menambahkan game, simulator, atau alat interaktif baru ke proyek ini, ikuti aturan ketat berikut:

1. **JANGAN** memodifikasi `index.html`, `style.css`, `app.js`, `sw.js`, `manifest.json`, `.github/workflows/build-registry.yml`, atau `registry.json`.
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
   - Jika membutuhkan efek suara, gunakan **Web Audio API** (opsional).
   - Untuk menyimpan skor/pengaturan, gunakan `localStorage` dengan prefix `boredhub_<id>_`.
   - Wajib responsif untuk layar ponsel (mobile-first, mendukung `pointer` / sentuhan) dan gunakan variabel warna global (`--bg`, `--surface`, `--card`, `--accent`, `--accent-glow`, `--text`, `--muted`, `--border`).
5. Ekspor objek standar berikut di bawah `meta`:
```js
export default {
  mount(container) {
    // Render HTML, CSS scoped, dan pasang event listener di sini
  },
  unmount() {
    // Bersihkan requestAnimationFrame, setInterval, AudioContext, dan global event listener
  }
};
```
6. Setelah file baru di-commit/push ke `modules/`, **GitHub Actions akan otomatis memperbarui `registry.json`**. Tidak perlu edit manual.
