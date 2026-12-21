# Aset Opsional — Cara Ganti Sprite Prosedural dengan PNG

Semua slot di folder ini **opsional**. Kalau file tidak ada, game memakai sprite
prosedural (pixel-art yang digambar via kode) — tanpa error 404.

## Aturan Umum

- Format: **PNG transparan**, pixel-art tajam.
- Daftarkan file di `sprites/manifest.json` (lihat `sprites/README.txt`).
- File yang **tidak** terdaftar di manifest tidak akan pernah di-request.

## Karakter (`sprites/characters` di manifest)

Sprite sheet: baris = frame jalan, kolom = arah.

| Nama | Ukuran frame | Kolom (kiri→kanan) | Baris (atas→bawah) | Pivot |
|---|---|---|---|---|
| `player` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |
| `playerF` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |
| `groom` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |
| `bride` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |
| `kebaya` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |
| `guest1`–`guest3` | 32×48 px | down, up, side | idle, walk | kaki di tengah-bawah |

Contoh entry manifest:

```json
"characters": {
  "player": {
    "src": "player.png",
    "frameW": 32, "frameH": 48,
    "columns": ["down", "up", "side"],
    "rows": ["idle", "walk"],
    "scale": 3
  }
}
```

## Hewan & Dekorasi (`animals`, `deco`)

| Key | Ukuran saran | Keterangan |
|---|---|---|
| `animals.goat` | 60×42 | kambing belang, menghadap kanan |
| `animals.cat` | 48×36 | kucing |
| `animals.chicken` | 42×36 | ayam |
| `animals.duck` | 48×36 | bebek |
| `deco.tree` | 96×120 | pohon |
| `deco.flower` | 36×36 | bunga |
| `deco.lamp` | 36×78 | lampu jalan |
| `deco.bush` | 48×30 | semak |

## Audio (`audio/manifest.json`)

- `"bgm": "bgm.mp3"` → loop musik latar (format mp3/ogg/wav).
- `"sfx": { "open": "open.mp3", ... }` → SFX: `open`, `close`, `step`, `success`, `discover`.
- `null` = fallback WebAudio prosedural.

## Gambar konten (`img/`)

- `qris.png` — QRIS resmi (sekarang placeholder).
- `featured-members-*.svg`, `member-*.svg`, `gallery/*.svg` — ilustrasi
  pixel-art yang digenerate `gen-images.mjs`. Ganti dengan foto asli
  (`.jpg`) lalu update path di `src/config/wedding.ts`.
