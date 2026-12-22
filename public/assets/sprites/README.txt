SLOT ASET GAME — "Isometric Village" (hasildownload referensi our-wedding.link)
=============================================================================

Struktur:
  sprites/   karakter walk_* (sheet 3x3) + hewan anim_*.png
  props/     objek dunia obj_* (pelaminan, meja RSVP, papan info,
             kado, kotak surat, pasangan pengantin)
  img/       reference-map.png (latar dunia 1920x1071) + galeri SVG
  audio/     bgm.mp3 opsional (manifest.json -> "bgm": "bgm.mp3")
  sprites/manifest.json = SATU-SATUNYA loader; semua entry di
  manifest dimuat, sisanya tidak pernah di-request (0 error 404).

Detail teknis:
- props/*.png : single sprite transparan, anchor translate(-50%,-88%)
  (titik "kaki" objek). Ganti file dengan ukuran/aspek sama.
- sprites/anim_*.png : single sprite hewan, dianimasikan via CSS-like
  bob/hop di renderer.
- sprites/walk_male.png & walk_female.png : spritesheet 324x600,
  frame 108x200, grid 3 kolom (frame jalan) x 3 baris arah
  (0=muka/depan, 1=samping, 2=belakang). Kolom tengah = idle.
- img/reference-map.png : peta baked 1672x941, dirender stretch ke
  dunia 1920x1071 (sama seperti referensi).
