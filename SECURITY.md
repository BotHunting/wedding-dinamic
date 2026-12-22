# 🔒 Kebijakan Keamanan

## Melaporkan Kerentanan

**Jangan** membuat issue publik untuk celah keamanan.

Laporkan melalui salah satu cara:

- 📧 Email maintainer langsung (lihat profil GitHub)
- 🔒 GitHub [Private Vulnerability Reporting](../../security/advisories/new)

 Sertakan:

- Deskripsi kerentanan & potensi dampaknya
- Langkah reproduksi atau proof-of-concept
- Versi/commit yang terdampak

Kami akan merespons dalam **72 jam** dan berupaya memperbaiki
kerentanan kritis secepat mungkin.

## Cakupan

Proyek ini adalah aplikasi **statis sisi-klien** (tidak ada backend atau
database). Area yang relevan untuk ditinjau:

- XSS melalui konten pengguna (ucapan tamu → `localStorage` → render)
- Pembukaan tautan eksternal (`?to=`, tautan WhatsApp/Maps)
- Kebocoran data lewat `localStorage`

**Di luar cakupan:** spam, brute-force (tidak ada endpoint), dan hal
yang memerlukan akses fisik ke perangkat pengguna.
