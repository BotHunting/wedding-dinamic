# 💑 Wedding Village — Faris & Zain

Undangan pernikahan interaktif bertema **mini-game eksplorasi 2D pixel-art**.
Tamu menjelajahi desa isometrik menggunakan avatar pengantin pria untuk menemukan
4 zona informasi: **Undangan, Profil & Cerita, Amplop Digital, RSVP & Ucapan**.

> Mempelai: **Achmad Faris Zubaidi** (*Zubed*) & **'Arifah Zain, S.Pd.** (*Zain*)

## ✨ Fitur

- **🗺️ Dunia isometrik** — desa pixel-art dengan rumah joglo, pohon, lampu, kolam, dan hewan peliharaan (kambing, kucing, ayam)
- **🚶‍♂️ Kontrol gerak** — `WASD`/Panah di PC, virtual joystick di HP
- **🏆 Progress tracker** — HUD menampilkan jumlah tempat yang sudah dikunjungi (tersimpan di `localStorage`)
- **📜 4 zona POI** — papan bunga (profil), tumpukan kado (gift), pendopo utama (undangan), gerbang tamu (RSVP)
- **📅 Undangan** — countdown, detail acara (Akad Nikah & Walimatul Ursy), tombol unduh `.ics`, dan peta lokasi
- **💌 RSVP & Ucapan** — form konfirmasi hadir + kirim via WhatsApp, feed ucapan tamu
- **🎁 Amplop digital** — rekening Bank BNI + tombol salin + gambar QRIS (perbesar/unduh)
- **🔊 Audio** — BGM chiptune & SFX procedural via WebAudio (tanpa file audio), tombol mute; slot file audio opsional
- **📱 Aksesibilitas** — quick menu HUD untuk membuka semua konten tanpa bermain game
- **⚡ Ringan** — Vite + TypeScript + Canvas 2D, bundle ~42 KB, tanpa engine berat
- **🎨 Sprite opsional** — timpa sprite prosedural dengan PNG sendiri via `public/assets/sprites/manifest.json`

## 🛠️ Tech Stack

- **Vite 6 + TypeScript** — build tool & type safety
- **HTML5 Canvas 2D** — rendering isometrik dengan y-sorting
- **WebAudio API** — musik & efek suara prosedural
- **DOM + CSS** — HUD, modal, dan form (teks tajam & mudah di-scroll di HP)

## 🚀 Cara Menjalankan

```bash
npm install
npm run dev        # development → http://localhost:5173
npm run build      # production → folder dist/
npm run preview    # preview hasil build → http://localhost:4173
```

### ⚠️ Penting: JANGAN buka `index.html` source langsung via Apache/XAMPP

`index.html` di root adalah **source Vite** — ia me-reference `/src/main.ts`
yang harus dikompilasi dulu. Membukanya langsung di `http://localhost/wedding-dinamic/`
akan menampilkan HTML mentah tanpa CSS/canvas.

**Cara yang benar:**

| Tujuan | Cara |
|---|---|
| Development lokal | `npm run dev` → buka `http://localhost:5173` |
| Deploy (Vercel/Netlify/dll) | `npm run build` → upload isi folder **`dist/``** |
| Apache/XAMPP lokal | `npm run build`, lalu buka `http://localhost/wedding-dinamic/` — file `.htaccess` di root otomatis me-rewrite semua request ke `dist/` (syarat: `mod_rewrite` + `AllowOverride` aktif). Alternatif tanpa `.htaccess`: copy isi `dist/` ke `htdocs/wedding-dinamic/` atau buka `http://localhost/wedding-dinamic/dist/` |

`vite.config.ts` sudah memakai `base: './'` sehingga build aman dipakai di
root domain **maupun subpath** (mis. `domain.com/wedding-dinamic/`).

## 🗂️ Struktur Proyek

```
├── index.html               # shell: canvas + HUD + cover gate (source Vite)
├── public/
│   └── assets/
│       ├── img/             # foto couple, galeri, member, qris.png
│       ├── sprites/         # SLOT sprite PNG opsional + manifest.json
│       └── audio/           # SLOT audio opsional (bgm.mp3, sfx) + manifest.json
├── src/
│   ├── config/
│   │   └── wedding.ts       # ★ SATU file pusat: nama, tanggal, acara,
│   │                        #   rekening, cerita, galeri, zona peta
│   ├── game/
│   │   ├── engine.ts        # game loop, pergerakan, collision, NPC wander
│   │   ├── map.ts           # tilemap 16×16, objek dunia, POI, spawn, NPC
│   │   ├── renderer.ts      # proyeksi isometrik, y-sort, gambar objek
│   │   ├── sprites.ts       # sprite pixel-art prosedural + override manifest
│   │   ├── input.ts         # keyboard WASD/Arrow + virtual joystick
│   │   ├── interaction.ts   # deteksi POI + visitedZones (localStorage)
│   │   └── audio.ts         # BGM/SFX prosedural + override file audio
│   ├── ui/
│   │   ├── hud.ts           # nama mempelai, progress, badge ucapan, ikon SVG
│   │   ├── modals.ts        # Invitation, Profil, Gift (QRIS), RSVP & wishes
│   │   └── toast.ts         # notifikasi kecil
│   ├── styles/main.css      # tema pixel/retro-modern
│   └── main.ts              # bootstrap
└── dist/                    # hasil `npm run build` (hasil generate, jangan edit)
```

## ⚙️ Kustomisasi

Semua konten ada di **`src/config/wedding.ts`**:

- Nama mempelai, tanggal & countdown → `couple`, `date`
- Acara, alamat, link peta → `events[]`
- Rekening bank & QRIS → `gift`
- Nomor WhatsApp RSVP → `rsvp.whatsapp`
- Sosmed (`@bot.hunting`) → `social`
- Cerita, keluarga, galeri → `story`, `gallery`

Data yang masih perlu diisi manual ditandai `// TODO:` di file tersebut
(nama orang tua, jam pasti acara, verifikasi nomor WA & handle sosmed,
gambar QRIS resmi).

Layout desa & zona POI → `src/game/map.ts` (`pois`, `objects`).

## 🎮 Cara Bermain

1. Buka undangan → klik **Buka Undangan**
2. Gerakkan avatar dengan **WASD/Arrow** (PC) atau **joystick** (HP)
3. Dekati marker berwarna dan tekan **E** / tap layar untuk membuka konten
4. Kunjungi semua 4 tempat untuk menyelesaikan eksplorasi 🎉

## 📄 License

MIT — lihat [LICENSE.md](LICENSE.md).
