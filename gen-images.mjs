// Generator ilustrasi pixel-art SVG bertema desa pernikahan.
// Output: public/assets/img/*.svg — dipakai di wedding.ts (ganti .jpg -> .svg)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'public', 'assets', 'img');
mkdirSync(join(ROOT, 'gallery'), { recursive: true });

const OUT = (name, svg) => writeFileSync(join(ROOT, name), svg);

// ---- helper pixel rect ----
const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const G = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

const PX = 8; // ukuran grid pixel

// ============================================================
// POTRET KELUARGA (pixel bust, 96x96)
// ============================================================
function portrait(skin, hair, shirt, bg1, bg2, accent) {
  let s = '';
  // background petak
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++)
    s += R(x * PX, y * PX, PX, PX, (x + y) % 2 ? bg1 : bg2);
  // bahu/baju
  s += R(3 * PX, 8 * PX, 6 * PX, 4 * PX, shirt);
  s += R(3 * PX, 8 * PX, 6 * PX, PX, accent);
  // leher
  s += R(5 * PX, 7 * PX, 2 * PX, PX, skin);
  // kepala
  s += R(4 * PX, 3 * PX, 4 * PX, 4 * PX, skin);
  // rambut
  s += R(4 * PX, 3 * PX, 4 * PX, PX, hair);
  s += R(4 * PX, 4 * PX, PX, 3 * PX, hair);
  s += R(7 * PX, 4 * PX, PX, 3 * PX, hair);
  // mata
  s += R(5 * PX, 5 * PX, PX, PX, '#3a2a20');
  s += R(6 * PX, 5 * PX, PX, PX, '#3a2a20');
  // senyum
  s += R(5 * PX, 6 * PX, 2 * PX, PX, '#b06060');
  // hiasan baju
  s += R(4 * PX, 9 * PX, PX, PX, accent);
  s += R(7 * PX, 9 * PX, PX, PX, accent);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" shape-rendering="crispEdges">${s}</svg>`;
}

OUT('member-1.svg', portrait('#e8b88a', '#3a2a1a', '#7c5a8a', '#f3d9e6', '#e8c4d8', '#f472b6'));
OUT('member-2.svg', portrait('#f0c8a0', '#6b4226', '#4a7c59', '#d8ecd0', '#c4ddb8', '#fbbf24'));
OUT('member-3.svg', portrait('#c98d5e', '#1a1a1a', '#2b3a67', '#dbe4f5', '#c9d6ee', '#7cc4e8'));

// ============================================================
// SCENE 400x300: langit, bukit, rumput, detail pixel
// ============================================================
function scene(bgId, hills, extras) {
  let s = `<defs>${G(bgId, [[0, '#aee3f5'], [1, '#d8f3dc']])}</defs>`;
  s += `<rect width="400" height="300" fill="url(#${bgId})"/>`;
  // matahari pixel
  s += R(340, 26, 24, 24, '#fde68a') + R(346, 20, 12, 12, '#fde68a') + R(352, 14, 24, 24, '#fde68a');
  s += hills;
  s += extras;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" shape-rendering="crispEdges">${s}</svg>`;
}

const grass = (y, c1, c2) => {
  let s = '';
  for (let x = 0; x < 400; x += PX) s += R(x, y, PX, 300 - y, (x / PX) % 2 ? c1 : c2);
  return s;
};
const hill = (y, c) => R(0, y, 400, 300 - y, c);

// chapter 1: dua karakter bertemu di taman
function sceneMeet() {
  let e = grass(150, '#82cc6a', '#7cc765');
  // bukit belakang
  e += R(0, 120, 400, 30, '#93d67f');
  // pohon
  e += R(48, 90, 8, 40, '#6b4226') + R(30, 70, 44, 24, '#2f7d3a') + R(38, 60, 28, 16, '#3a9b48');
  // karakter pria (batik cokelat + peci)
  e += R(170, 190, 16, 16, '#8a5a3b') + R(166, 186, 24, 8, '#6b4226') + R(172, 174, 12, 14, '#f0c8a0') + R(170, 168, 16, 8, '#1c1c1c') + R(176, 178, 2, 2, '#222') + R(182, 178, 2, 2, '#222');
  // karakter wanita (gaun putih + veil)
  e += R(210, 196, 14, 10, '#ffffff') + R(206, 200, 22, 8, '#f3e8ff') + R(212, 182, 10, 16, '#f5d0b0') + R(210, 172, 14, 12, '#4a2c1a') + R(210, 166, 14, 6, '#ffffff') + R(215, 186, 2, 2, '#222') + R(221, 186, 2, 2, '#222');
  // bunga
  for (const [fx, fy] of [[90, 210], [250, 220], [300, 200], [140, 240]]) {
    e += R(fx, fy, 4, 4, '#f472b6') + R(fx + 1, fy - 4, 2, 4, '#2f7d3a') + R(fx - 2, fy + 4, 8, 2, '#57b468');
  }
  // hati melayang
  e += R(195, 150, 8, 6, '#dc2626') + R(187, 156, 24, 6, '#dc2626') + R(191, 162, 16, 4, '#dc2626') + R(195, 166, 8, 4, '#dc2626');
  return scene('sky1', '', e);
}

// chapter 2: berjalan beriringan di jalan setapak
function sceneWalk() {
  let e = grass(170, '#7cc765', '#74bd64');
  e += R(0, 140, 400, 30, '#93d67f');
  // jalan berliku krem
  e += R(120, 190, 160, 110, '#d9b98c');
  for (let i = 0; i < 6; i++) e += R(140 + i * 22, 205 + (i % 3) * 22, 12, 8, '#c9a86a');
  // dua karakter berjalan
  e += R(180, 215, 14, 14, '#8a5a3b') + R(176, 210, 22, 8, '#6b4226') + R(182, 196, 10, 14, '#f0c8a0') + R(180, 190, 14, 8, '#1c1c1c');
  e += R(214, 218, 12, 12, '#ffffff') + R(211, 213, 18, 8, '#f3e8ff') + R(216, 200, 8, 14, '#f5d0b0') + R(214, 192, 12, 10, '#4a2c1a') + R(212, 188, 16, 6, '#e8b4d8');
  // lampu jalan
  e += R(300, 160, 4, 60, '#3f3f46') + R(296, 150, 12, 12, '#fde68a') + R(292, 146, 20, 4, '#3f3f46');
  // pohon pisang
  e += R(60, 130, 6, 60, '#7a8a3a') + R(30, 90, 70, 20, '#4a9e3f') + R(40, 110, 50, 16, '#3d8a35') + R(52, 96, 16, 14, '#f4d03f');
  return scene('sky2', '', e);
}

// chapter 3: hari bahagia / altar bunga
function sceneAltar() {
  let e = grass(160, '#86d16f', '#82cc6a');
  e += R(0, 130, 400, 30, '#93d67f');
  // tenda/pelaminan
  e += R(120, 120, 160, 10, '#c9a227');
  for (let i = 0; i < 8; i++) e += R(120 + i * 20, 96 + (i % 2) * 8, 20, 26, i % 2 ? '#f472b6' : '#fdf6e3');
  e += R(120, 118, 160, 6, '#a0527a');
  // kursi pengantin
  e += R(170, 190, 24, 30, '#8a5a3b') + R(206, 190, 24, 30, '#8a5a3b') + R(164, 182, 36, 10, '#c9a227') + R(200, 182, 36, 10, '#c9a227');
  // karangan bunga
  for (const fx of [130, 170, 230, 270]) {
    e += R(fx, 160, 8, 8, '#f472b6') + R(fx - 4, 164, 16, 6, '#f9a8d4') + R(fx + 2, 156, 4, 4, '#fde68a');
  }
  // cincin melayang
  e += R(188, 140, 24, 24, 'none') + `<circle cx="200" cy="152" r="10" fill="none" stroke="#fbbf24" stroke-width="6"/>`;
  return scene('sky3', '', e);
}

OUT('featured-members-1.svg', sceneMeet());
OUT('featured-members-2.svg', sceneWalk());
OUT('featured-members-3.svg', sceneAltar());

// ============================================================
// GALERI 400x300 — 8 variasi
// ============================================================
function base() {
  return grass(150, '#82cc6a', '#7cc765') + R(0, 120, 400, 30, '#93d67f');
}
const flowerRow = (y) => {
  let s = '';
  for (let x = 20; x < 380; x += 30) {
    const c = ['#f472b6', '#fbbf24', '#a78bfa', '#f9a8d4'][(x / 30) % 4 | 0];
    s += R(x, y, 6, 6, c) + R(x + 2, y - 6, 2, 6, '#2f7d3a');
  }
  return s;
};

OUT('gallery/gallery-1.svg', scene('g1', base(), flowerRow(200) + R(180, 190, 40, 30, '#a0527a') + R(184, 194, 32, 22, '#fdf6e3') + R(196, 200, 8, 10, '#c9a227')));
OUT('gallery/gallery-2.svg', scene('g2', base(), R(150, 160, 100, 70, '#d9b98c') + R(170, 170, 60, 10, '#c9a86a') + flowerRow(240)));
OUT('gallery/gallery-3.svg', scene('g3', base(), R(60, 80, 8, 50, '#6b4226') + R(40, 60, 48, 24, '#2f7d3a') + R(50, 46, 28, 16, '#3a9b48') + R(200, 170, 60, 50, '#8a5a3b') + R(196, 160, 68, 12, '#b0483a') + R(210, 180, 16, 40, '#5a3a22')));
OUT('gallery/gallery-4.svg', scene('g4', base(), R(180, 120, 40, 40, '#fde68a') + R(176, 112, 48, 10, '#3f3f46') + R(160, 150, 80, 8, '#3f3f46') + R(60, 90, 8, 40, '#6b4226') + R(45, 75, 40, 18, '#2f7d3a')));
OUT('gallery/gallery-5.svg', scene('g5', base(), R(170, 170, 60, 10, '#8a5a3b') + R(176, 150, 48, 22, '#fdf6e3') + R(180, 154, 40, 4, '#c9a227') + R(196, 140, 8, 12, '#4a2c1a') + flowerRow(230)));
OUT('gallery/gallery-6.svg', scene('g6', base(), R(120, 140, 20, 20, '#a0527a') + R(116, 136, 28, 8, '#f9a8d4') + R(126, 130, 8, 8, '#fde68a') + R(200, 140, 20, 20, '#4a7c59') + R(196, 136, 28, 8, '#a8d8b0') + R(206, 130, 8, 8, '#fbbf24') + R(260, 150, 20, 20, '#7c5a8a') + R(256, 146, 28, 8, '#c9b8e0') + R(266, 140, 8, 8, '#f472b6')));
OUT('gallery/gallery-7.svg', scene('g7', base(), `<circle cx="200" cy="160" r="30" fill="none" stroke="#fbbf24" stroke-width="8"/>` + `<circle cx="200" cy="160" r="14" fill="none" stroke="#fde68a" stroke-width="4"/>` + flowerRow(230)));
OUT('gallery/gallery-8.svg', scene('g8', base(), R(160, 140, 80, 60, '#f0e6d2') + R(150, 130, 100, 14, '#b0483a') + R(180, 120, 40, 14, '#8f352a') + R(190, 160, 20, 40, '#5a3a22') + R(170, 150, 12, 12, '#7cc4e8') + R(218, 150, 12, 12, '#7cc4e8')));

// hapus referensi .jpg lama -> .svg di wedding.ts dilakukan terpisah
console.log('Generated', 3 + 3 + 8, 'SVG images ->', ROOT);
