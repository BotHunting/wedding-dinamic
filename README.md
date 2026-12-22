# 💑 Wedding Village — Pria & Wanita

Undangan pernikahan interaktif bertema **mini-game eksplorasi desa isometrik**,
replika visual dari desain *Isometric Village* (`our-wedding.link`).
Tamu menjelajahi desa menggunakan avatar pengantin (pilih Pria/Wanita) untuk
menemukan **5 tempat**: **Invitation, RSVP, Profil & Cerita, Gift, Send Wishes**.

> Mempelai: **Pria** & **Wanita** — data asli dianonimkan di repo publik;
> isi `src/config/wedding.ts` dengan data pernikahan sebenarnya.
> Display: **Pria & Wanita** · Hashtag #PriaWanita

## ✨ Fitur

- **🖼️ Dunia image-based** — `map.png` referensi sebagai latar 1920×1071 + sprite PNG asli untuk 6 objek dan 6 hewan ambient (ayam ×2, bebek, kambing, burung ×2)
- **🚶‍♂️ Karakter walk-sheet** — `walk_male.png` / `walk_female.png` (sheet 3×3: arah × frame jalan), animasi jalan + flip kiri/kanan
- **🗺️ 5 zona POI** — pill label krem melayang di atas tiap objek (anti-terpotong di tepi layar), ring highlight berdenyut, pad emas di tanah
- **👥 Character select** — pilih avatar Pria/Wanita sebelum mulai + welcome dialog
- **🏆 Progress tracker** — `X/5 tempat sudah dikunjungi` → "Semua tempat sudah dikunjungi. Terima kasih!" (tersimpan di `localStorage`)
- **📜 Invitation** — countdown, status acara dinamis, detail Akad Nikah & Walimatul Ursy, Google Calendar + `.ics`, satu peta lazy-load + petunjuk arah
- **💌 RSVP & Ucapan** — pill Hadir/Berhalangan + stepper jumlah tamu, kirim via WhatsApp, auto-fill `?to=Nama+Tamu`, feed ucapan + badge HUD + ticker melayang
- **📮 Send Wishes** — POI mailbox kotak surat dengan feed ucapan tamu
- **🎁 Amplop digital** — rekening Bank BNI + salin + QRIS (perbesar/unduh)
- **🖼️ Profil & Cerita** — biodata + QS. Ar-Rum: 21 + timeline + galeri lightbox + sosmed
- **🔊 Audio** — BGM chiptune & SFX procedural via WebAudio (tanpa file audio), tombol mute; slot file audio opsional
- **📱 Aksesibilitas** — quick menu HUD (5 POI + Buat Link Undangan), tap langsung pada pill/objek POI
- **⚡ Ringan** — Vite + TypeScript + Canvas 2D, bundle ~53 KB JS, tanpa engine berat

## 🛠️ Tech Stack

- **Vite 6 + TypeScript** — build tool & type safety
- **HTML5 Canvas 2D** — renderer image-world dengan y-sorting, DPR scaling, `imageSmoothingEnabled` presisi
- **WebAudio API** — musik & efek suara prosedural + fade-in 0→0.45
- **DOM + CSS** — HUD, modal, cover gate (teks tajam & mudah di-scroll di HP)

## 🚀 Cara Menjalankan

```bash
npm install
npm run dev        # development → http://localhost:5173
npm run build      # production → folder dist/
npm run preview    # preview hasil build → http://localhost:4173
```

### ⚠️ Penting: JANGAN buka `index.html` source langsung via Apache/XAMPP

`index.html` di root adalah **source Vite** — ia me-reference `/src/main.ts`
yang harus dikompilasi dulu. Membukanya langsung akan menampilkan HTML mentah
tanpa CSS/canvas.

**Cara yang benar:**

| Tujuan | Cara |
|---|---|
| Development lokal | `npm run dev` → buka `http://localhost:5173` |
| Deploy (Vercel/Netlify/dll) | `npm run build` → upload isi folder **`dist/`** |
| Apache/XAMPP lokal | `npm run build`, lalu buka `http://localhost/wedding-dinamic/` — `.htaccess` di root me-rewrite request ke `dist/` (syarat: `mod_rewrite` + `AllowOverride`). Alternatif: copy isi `dist/` ke `htdocs/wedding-dinamic/` atau buka `.../dist/` |

`vite.config.ts` memakai `base: './'` sehingga build aman di root domain
**maupun subpath** (mis. `domain.com/wedding-dinamic/`).

## 🗂️ Struktur Proyek

```
├── index.html               # shell: canvas + HUD + cover + char select + welcome
├── public/
│   └── assets/
│       ├── img/             # reference-map.png (latar dunia) + galeri SVG + qris.png
│       ├── props/           # 6 objek dunia: pelaminan, guestbook, board,
│       │                    #   giftpile, mailbox, couple (anchor kaki -50%,-88%)
│       ├── sprites/         # walk_male/female.png (sheet 324×600) + anim_*.png
│       │   └── manifest.json# SATU loader semua aset (version 2)
│       └── audio/           # SLOT bgm.mp3 + sfx opsional + manifest.json
├── src/
│   ├── config/
│   │   └── wedding.ts       # ★ SATU file pusat: nama, tanggal, acara,
│   │                        #   rekening, cerita, galeri, sosmed (+ // TODO:)
│   ├── game/
│   │   ├── engine.ts        # game loop, movement px, collision, ambient wander
│   │   ├── map.ts           # WORLD CONFIG: koordinat 5 POI, objek, hewan,
│   │   │                    #   pad, collider, spawn (dunia 1920×1071)
│   │   ├── renderer.ts      # map.png + y-sort + walk-sheet + pill labels
│   │   ├── sprites.ts       # loader manifest + sheet slicer + fallback prosedural
│   │   ├── input.ts         # keyboard WASD/Arrow/E + virtual joystick + tap
│   │   ├── interaction.ts   # deteksi POI radius + visitedZones (localStorage)
│   │   └── audio.ts         # BGM/SFX prosedural + override file audio
│   ├── ui/
│   │   ├── hud.ts           # nama mempelai, progress, badge ucapan, tombol SVG
│   │   ├── modals.ts        # 5 modal POI + galeri lightbox + share link + QRIS
│   │   └── toast.ts         # notifikasi kecil
│   ├── styles/main.css      # tema hangat pixel-art, HUD, overlay
│   └── main.ts              # bootstrap: cover → char select → welcome → game
└── dist/                    # hasil `npm run build` (hasil generate, jangan edit)
```

## ⚙️ Kustomisasi

Semua konten di **`src/config/wedding.ts`**:

- Nama mempelai, tanggal & countdown → `couple`, `date`
- Acara, alamat, link peta → `events[]`
- Rekening bank & QRIS → `gift`
- Nomor WhatsApp RSVP → `rsvp.whatsapp`
- Sosmed → `social`
- Cerita, keluarga, galeri → `story`, `gallery`

Data yang masih perlu dicek/diisi ditandai `// TODO:` di file tersebut
(nama orang tua, jam pasti acara, verifikasi nomor WA & handle sosmed,
gambar QRIS resmi).

Layout dunia & POI → `src/game/map.ts` (koordinat px dunia 1920×1071).

## 🎮 Cara Bermain

1. Buka undangan (`?to=Nama+Tamu` untuk sapaan personal) → **Buka Undangan**
2. Pilih karaktermu (Pria/Wanita) → **Start Exploring**
3. Gerakkan avatar dengan **WASD/Arrow** (PC) atau **joystick** (HP)
4. Dekati objek bercincin & tekan **E** / tap pill label untuk membuka konten
5. Kunjungi kelima tempat untuk menyelesaikan eksplorasi 🎉

## 🖼️ Mengganti Aset

Semua gambar game dimuat via **`public/assets/sprites/manifest.json`**:

| Bagian | Isi | Format |
|---|---|---|
| `props` | 6 objek dunia | PNG transparan, anchor kaki `translate(-50%,-88%)` |
| `walk` | sheet karakter Pria/Wanita | 324×600, frame 108×200; baris arah (0=muka,1=samping,2=belakang), kolom frame jalan; kolom tengah = idle |
| `animals` | 4 hewan ambient | PNG transparan single-frame |
| `img/reference-map.png` | latar dunia | fixed path (bukan manifest) |

Sprite prosedural tetap ada sebagai **fallback otomatis** bila file PNG
gagal dimuat — tidak ada error 404. Detail slot: `public/assets/sprites/README.txt`
dan `public/assets/README.md`.

## 🤝 Kontribusi & Komunitas

- Ingin berkontribusi? Baca [CONTRIBUTING.md](CONTRIBUTING.md)
- Lapor bug → [issue template](../../issues/new/choose)
- Lapor celah keamanan → [SECURITY.md](SECURITY.md)
- Kode etik → [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

## 📄 License

MIT — lihat [LICENSE.md](LICENSE.md).
