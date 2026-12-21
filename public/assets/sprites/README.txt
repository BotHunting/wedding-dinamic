SLOT SPRITE PIXEL-ART (OPSIONAL)
=================================
Taruh file PNG sesuai manifest.json di folder ini, lalu refresh.
Jika file belum ada, game otomatis memakai sprite prosedural
(yang digambar via kode di src/game/sprites.ts) — TANPA error 404,
karena manifest hanya memuat entry untuk file yang benar-benar ada.

Format karakter (sheet):
- Grid: 3 kolom (down, up, side) x 2 baris (walk0, walk1)
- frameW/frameH = ukuran 1 frame dalam pixel (default 16x24)
- scale = pengali ukuran akhir (default 3 -> 48x72 px)
- Arah "side" dipakai untuk kiri & kanan (kiri otomatis di-flip)

Hewan & dekorasi: 1 gambar per file, scale = pengali ukuran.
