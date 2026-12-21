SLOT AUDIO (OPSIONAL)
=====================
Taruh file audio lalu isi manifest.json:

- "bgm": "bgm.mp3"  -> musik latar loop (menggantikan chiptune prosedural)
- "sfx": { "open": "open.mp3", "close": "close.mp3", "step": "step.mp3",
           "success": "success.mp3", "discover": "discover.mp3" }

Jika null / file tidak ada -> fallback WebAudio prosedural tetap jalan.
