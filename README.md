# BoredHub — Modular Offline-First Arcade & Fidget PWA

BoredHub adalah web app statis (GitHub Pages) bergaya dark mode untuk mengatasi kebosanan. Dirancang dengan arsitektur **Plug-and-Play Registry** agar modul baru bisa ditambahkan **tanpa mengubah kode inti** (`index.html`, `style.css`, `app.js`, atau `sw.js`).

## Struktur Proyek
- `index.html` — Shell SPA utama (jangan diubah).
- `style.css` — Styling global, variabel warna dark mode, layout bento grid, dan modal (jangan diubah).
- `app.js` — Engine yang membaca `registry.json`, merender grid, filter kategori, tombol acak, dan memuat modul secara dinamis via ES Module `import()` (jangan diubah).
- `sw.js` — Service Worker dengan strategi cache otomatis untuk semua file di `registry.json` dan `modules/` agar bisa berjalan 100% offline (jangan diubah).
- `manifest.json` — Konfigurasi PWA untuk pemasangan di layar utama ponsel.
- `registry.json` — **Satu-satunya file konfigurasi** yang berisi daftar modul.
- `modules/*.js` — Berisi modul-modul independen.

## Panduan untuk AI Agent (Menambah Modul Baru)
Saat diminta menambahkan game, simulator, atau alat baru ke proyek ini, ikuti aturan ketat berikut:
1. **JANGAN** memodifikasi `index.html`, `style.css`, `app.js`, `sw.js`, atau `manifest.json`.
2. Buat **satu file ES Module baru** di dalam folder `modules/`, misalnya `modules/nama-modul.js`.
3. Modul harus sepenuhnya mandiri (self-contained):
   - Jika butuh CSS khusus, sisipkan `<style>` di dalam `mount(container)` dengan prefix ID/class unik agar tidak bentrok dengan modul lain.
   - Jangan bergantung pada library eksternal (CDN) agar tetap berjalan **100% offline**.
   - Untuk efek suara, gunakan Web Audio API (bukan file MP3).
   - Untuk menyimpan skor/pengaturan, gunakan `localStorage` dengan key berprefix `boredhub_<id>_`.
   - Wajib responsif untuk layar ponsel (mobile-first) dan gunakan variabel warna global (`--bg`, `--card`, `--accent`, `--text`, `--muted`, `--border`).
4. Ekspor fungsi standar berikut:
```js
export default {
  mount(container) {
    // Render HTML, CSS scoped, dan pasang event listener di sini
  },
  unmount() {
    // Opsional: bersihkan setInterval, requestAnimationFrame, AudioContext, atau global event listener
  }
};
```
5. Tambahkan 1 objek entri baru ke dalam array di `registry.json`:
```json
{
  "id": "nama-unik",
  "title": "Judul Modul",
  "category": "Game",
  "icon": "🎮",
  "desc": "Deskripsi singkat 1 kalimat",
  "file": "./modules/nama-modul.js"
}
```
*Kategori yang disarankan: `Game`, `Santai`, `Acak`, `Alat`.*