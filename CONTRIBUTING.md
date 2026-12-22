# 🤝 Berkontribusi pada Wedding Village

Terima kasih sudah berminat berkontribusi! Proyek ini adalah undangan
pernikahan interaktif **pria & wanita** — sebuah mini-game eksplorasi desa
isometrik (Vite + TypeScript + Canvas 2D).

## 📋 Daftar Isi

- [Menjalankan proyek](#menjalankan-proyek)
- [Struktur kode](#struktur-kode)
- [Konvensi](#konvensi)
- [Bekerja dengan aset](#bekerja-dengan-aset)
- [Mendefinisikan bug / fitur](#mendefinisikan-bug--fitur)
- [Membuat Pull Request](#membuat-pull-request)

## ▶️ Menjalankan proyek

```bash
git clone https://github.com/BotHunting/wedding-dinamic.git
cd wedding-dinamic
npm install
npm run dev        # → http://localhost:5173
```

Verifikasi sebelum PR:

```bash
npx tsc --noEmit   # typecheck — wajib 0 error
npm run build      # build produksi → dist/
npm run preview    # uji hasil build di :4173
```

## 🗂️ Struktur kode

| Path | Isi |
|---|---|
| `src/config/wedding.ts` | **Satu-satunya sumber data undangan** — nama, acara, rekening, cerita, galeri. Field belum final ditandai `// TODO:` |
| `src/game/map.ts` | World config: koordinat 5 POI, objek, hewan ambient, collider, spawn (dunia 1920×1071 px) |
| `src/game/renderer.ts` | Canvas renderer: map.png + y-sorting + spritesheet + pill labels |
| `src/game/sprites.ts` | Loader `manifest.json` + sheet slicer + fallback sprite prosedural |
| `src/game/engine.ts` | Game loop, movement, collision, ambient wander |
| `src/game/interaction.ts` | Deteksi POI + visited zones (`localStorage`) |
| `src/ui/` | HUD, modals (DOM), toast |
| `public/assets/` | Semua aset gambar/audio — termuat via `sprites/manifest.json` |

## 📐 Konvensi

- **TypeScript strict** — jangan pakai `any`; tipe didefinisikan di file terkait.
- **Gaya kode** — ikuti gaya file sekitar: komentar section `// ===`,
  fungsi private method, 2-space indent.
- **Data vs kode** — jangan hardcode konten undangan di komponen UI;
  selalu lewat `src/config/wedding.ts`.
- **Aset baru** → taruh di `public/assets/` subfolder yang sesuai
  (`props/`, `sprites/`, `img/`, `audio/`) dan daftarkan di manifest terkait.
- **Tanpa dependensi baru** untuk fitur kecil — bundle harus tetap ringan.
  Jika menambah package, pin versi exact dan jelaskan alasannya di PR.
- **Jangan** menambah emoji OS di HUD/cover — gunakan SVG inline
  (emoji pecah antar-platform).
- **Komentar** — hanya untuk "kenapa", bukan "apa". Jangan menambah
  komentar yang tidak diminta.

## 🖼️ Bekerja dengan aset

- Sprite/objek game dimuat **hanya** lewat `public/assets/sprites/manifest.json`.
  File yang tidak terdaftar tidak akan di-request (0 error 404).
- `props/*.png`: anchor kaki `translate(-50%,-88%)` — gambar harus
  punya padding transparan ke arah kaki.
- `walk_*.png`: sheet 324×600, frame 108×200 — baris arah
  (0=muka, 1=samping, 2=belakang), kolom frame jalan; kolom tengah = idle.
- Jika PNG gagal load, game otomatis fallback ke sprite prosedural —
  selalu uji dengan manifest dikosongkan.

## 🐛 Mendefinisikan bug / fitur

Gunakan template issue:

- **Bug** → sertakan device/browser, langkah reproduksi, screenshot.
- **Fitur** → jelaskan masalah + usulan solusi + area terkait.

## ✅ Membuat Pull Request

1. Fork → branch dengan nama deskriptif (`fix/...`, `feat/...`, `docs/...`).
2. Buat commit dengan pesan jelas (lihat `git log` untuk gaya yang dipakai).
3. Isi **Pull Request template** — centang checklist verifikasi
   (typecheck, build, 0 console error, 0 404, uji desktop **dan** mobile).
4. Untuk perubahan visual, lampirkan screenshot sebelum/sesudah.
5. Jangan commit `dist/`, `node_modules/`, atau file `.env`.

## 🆘 Butuh bantuan?

Buka [issue](../../issues) dengan label `question`, atau diskusikan
di tab **Discussions**.
