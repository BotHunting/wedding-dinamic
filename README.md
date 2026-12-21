# 💑 Wedding Village — Pria & Wanita

Undangan pernikahan interaktif bertema **mini-game eksplorasi 2D pixel-art**.
Tamu menjelajahi desa isometrik menggunakan avatar pengantin pria untuk menemukan
4 zona informasi: **Undangan, Profil & Cerita, Amplop Digital, RSVP & Ucapan**.

## ✨ Fitur

- **🗺️ Dunia isometrik** — desa pixel-art dengan rumah joglo, pohon, lampu, kolam, dan hewan peliharaan (kambing, kucing, ayam)
- **🚶‍♂️ Kontrol gerak** — `WASD`/Panah di PC, virtual joystick di HP
- **🏆 Progress tracker** — HUD menampilkan jumlah tempat yang sudah dikunjungi (tersimpan di `localStorage`)
- **📜 4 zona POI** — papan bunga (profil), tumpukan kado (gift), pendopo utama (undangan), gerbang tamu (RSVP)
- **📅 Undangan** — countdown, detail acara, tombol unduh `.ics`, dan peta Google Maps
- **💌 RSVP & Ucapan** — form konfirmasi hadir + kirim via WhatsApp, feed ucapan tamu
- **🎁 Amplop digital** — rekening bank + tombol salin + slot QRIS + link Trakteer
- **🔊 Audio** — BGM chiptune & SFX procedural via WebAudio (tanpa file audio), dengan tombol mute
- **📱 Aksesibilitas** — quick menu HUD untuk membuka semua konten tanpa bermain game
- **⚡ Ringan** — Vite + TypeScript + Canvas 2D, bundle ~42 KB, tanpa engine berat

## 🛠️ Tech Stack

- **Vite 6 + TypeScript** — build tool & type safety
- **HTML5 Canvas 2D** — rendering isometrik dengan y-sorting
- **WebAudio API** — musik & efek suara prosedural
- **DOM + CSS** — HUD, modal, dan form (teks tajam & mudah di-scroll di HP)

## 🚀 Quick Start

```bash
npm install
npm run dev      # development → http://localhost:5173
npm run build    # production → dist/
npm run preview  # preview hasil build
```

Deploy ke Vercel/Netlify/GitHub Pages cukup dengan `npm run build` — `dist/` adalah static site penuh.

## 🗂️ Struktur Proyek

```
├── index.html               # shell: canvas + HUD + cover gate
├── src/
│   ├── config/
│   │   └── wedding.ts       # ★ SATU file pusat: nama, tanggal, acara,
│   │                        #   rekening, cerita, galeri, zona peta
│   ├── game/
│   │   ├── engine.ts        # game loop, pergerakan, collision, NPC wander
│   │   ├── map.ts           # tilemap 16×16, objek dunia, POI, spawn, NPC
│   │   ├── renderer.ts      # proyeksi isometrik, y-sort, gambar objek
│   │   ├── sprites.ts       # sprite pixel-art prosedural (tanpa PNG)
│   │   ├── input.ts         # keyboard WASD/Arrow + virtual joystick
│   │   ├── interaction.ts   # deteksi POI + visitedZones (localStorage)
│   │   └── audio.ts         # BGM chiptune + SFX via WebAudio
│   ├── ui/
│   │   ├── hud.ts           # nama mempelai, progress, badge ucapan
│   │   ├── modals.ts        # Invitation, Profil, Gift, RSVP & wishes
│   │   └── toast.ts         # notifikasi kecil
│   ├── styles/main.css      # tema pixel/retro-modern
│   └── main.ts              # bootstrap
└── assets/img/              # foto couple, galeri, member (dari undangan lama)
```

## ⚙️ Kustomisasi

Semua konten ada di **`src/config/wedding.ts`**:

- Nama mempelai, tanggal & countdown → `couple`, `date`
- Acara, alamat, link peta → `events[]`
- Rekening bank & QRIS → `gift`
- Nomor WhatsApp RSVP → `rsvp.whatsapp`
- Cerita, keluarga, galeri → `story`, `gallery`

Layout desa & zona POI → `src/game/map.ts` (`pois`, `objects`).

## 🎮 Cara Bermain

1. Buka undangan → klik **Buka Undangan**
2. Gerakkan avatar dengan **WASD/Arrow** (PC) atau **joystick** (HP)
3. Dekati marker berwarna dan tekan **E** / tap layar untuk membuka konten
4. Kunjungi semua 4 tempat untuk menyelesaikan eksplorasi 🎉

## 📄 License

MIT — lihat [LICENSE.md](LICENSE.md).
