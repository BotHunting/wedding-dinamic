// ============================================================
//  World config "Isometric Village" — koordinat PIXEL hasil
//  reverse-engineer dari referensi our-wedding.link (iso-world
//  1920x1071). map.png digambar cover-fit; objek PNG di-anchor
//  translate(-50%,-88%) seperti aslinya.
// ============================================================

export const WORLD_W = 1920;
export const WORLD_H = 1071;

export type ModalKind = 'invitation' | 'profile' | 'gift' | 'rsvp' | 'wishes';

// ---------- POI (5 tempat, label persis referensi) ----------
export interface Poi {
  id: string;
  label: string;
  x: number; // anchor dunia (titik kaki/objek)
  y: number;
  radius: number; // radius interaksi (px dunia)
  modal: ModalKind;
  objH: number; // tinggi gambar objek (untuk posisi pill)
  labelLift?: number; // angkat pill label ke atas (px dunia)
}

export const pois: Poi[] = [
  { id: 'wishes', label: 'Send Wishes', x: 556.91, y: 482.33, radius: 62, modal: 'wishes', objH: 130 },
  { id: 'rsvp', label: 'RSVP', x: 1056.21, y: 300.12, radius: 85, modal: 'rsvp', objH: 185 },
  { id: 'profile', label: 'Profil & Cerita', x: 960.19, y: 535.92, radius: 90, modal: 'profile', objH: 192 },
  { id: 'gift', label: 'Gift', x: 998.6, y: 836.04, radius: 80, modal: 'gift', objH: 156 },
  // labelLift: pill jangan menutupi tirai merah pelaminan di belakangnya
  { id: 'invitation', label: 'Invitation', x: 1363.47, y: 353.71, radius: 88, modal: 'invitation', objH: 176, labelLift: 110 },
];

// ---------- OBJEK PNG (iso-obj) ----------
export interface WorldObj {
  id: string;
  src: string; // key di sprites.props
  x: number;
  y: number;
  w: number; // lebar gambar (px dunia)
  poi?: string; // id POI terkait (untuk efek near)
  solid?: boolean;
  colR?: number; // override radius collider
  colDY?: number; // override offset vertikal collider (relatif ke y kaki)
}

export const objects: WorldObj[] = [
  // mailbox: collider sedikit lebih kecil & rapat ke dasar tiang agar tidak nyangkut
  { id: 'mailbox', src: 'mailbox', x: 556.91, y: 482.33, w: 66.83, poi: 'wishes', solid: true, colR: 34, colDY: -60 },
  { id: 'rsvp-desk', src: 'guestbook', x: 1056.21, y: 300.12, w: 117.72, poi: 'rsvp', solid: true },
  { id: 'info', src: 'board', x: 960.19, y: 535.92, w: 145.95, poi: 'profile', solid: true },
  { id: 'gift', src: 'giftpile', x: 998.6, y: 836.04, w: 121.56, poi: 'gift', solid: true },
  { id: 'couple', src: 'couple', x: 1363.47, y: 353.71, w: 125.98, poi: 'invitation', solid: true },
  // dekor besar tanpa POI
  { id: 'pelaminan', src: 'pelaminan', x: 1478.69, y: 342.99, w: 374.47, solid: true },
];

// tinggi gambar = w * imgH/imgW (aspek PNG asli)
export const OBJ_ASPECT: Record<string, number> = {
  mailbox: 420 / 216,
  guestbook: 460 / 292,
  board: 420 / 319,
  giftpile: 420 / 327,
  couple: 420 / 300,
  pelaminan: 460 / 452,
};
export function objHeight(o: WorldObj): number {
  return o.w * (OBJ_ASPECT[o.src] ?? 1.3);
}

// ---------- HEWAN AMBIENT (iso-decor anim_*) ----------
export interface Ambient {
  id: string;
  animal: 'chicken' | 'duck' | 'goat' | 'bird';
  x: number;
  y: number;
  w: number;
  roam: number; // radius jelajah (px)
  speed: number;
  phase: number;
}

export const ambient: Ambient[] = [
  { id: 'chicken1', animal: 'chicken', x: 691.34, y: 621.67, w: 30.92, roam: 60, speed: 14, phase: 0 },
  { id: 'chicken2', animal: 'chicken', x: 787.36, y: 664.54, w: 28.81, roam: 70, speed: 16, phase: 2.1 },
  { id: 'duck', animal: 'duck', x: 192.04, y: 664.54, w: 31.69, roam: 50, speed: 10, phase: 4.2 },
  { id: 'goat', animal: 'goat', x: 1267.45, y: 557.36, w: 83.15, roam: 90, speed: 12, phase: 1.3 },
  { id: 'bird1', animal: 'bird', x: 576.11, y: 364.43, w: 17.67, roam: 80, speed: 22, phase: 0.7 },
  { id: 'bird2', animal: 'bird', x: 1574.71, y: 407.3, w: 17.67, roam: 70, speed: 20, phase: 3.4 },
];

export const AMBIENT_ASPECT: Record<string, number> = {
  chicken: 300 / 275,
  duck: 300 / 236,
  goat: 260 / 300,
  bird: 260 / 300,
};

// ---------- PAD HIGHLIGHT (iso-pad di bawah tiap POI) ----------
export interface Pad {
  x: number;
  y: number;
  w: number; // ukuran pad persegi -> ellipse rx=w/2, ry=w/4
  poi: string;
}
export const pads: Pad[] = [
  { x: 556.91, y: 482.33, w: 68.52, poi: 'wishes' },
  { x: 1056.21, y: 300.12, w: 120.7, poi: 'rsvp' },
  { x: 960.19, y: 535.92, w: 149.64, poi: 'profile' },
  { x: 998.6, y: 836.04, w: 124.64, poi: 'gift' },
  { x: 1363.47, y: 353.71, w: 129.17, poi: 'invitation' },
];

// ---------- SPAWN & PLAYER ----------
export const SPAWN = { x: 220.84, y: 471.61 };
export const CHAR_H = 158.6; // tinggi karakter di layar (referensi)
export const CHAR_W = 85.66;

// ---------- COLLISION (lingkaran aproksimasi di sekitar objek solid) ----------
export interface Collider {
  x: number;
  y: number;
  r: number;
}
export const colliders: Collider[] = objects
  .filter((o) => o.solid)
  .map((o) => ({
    x: o.x,
    y: o.y + (o.colDY ?? -objHeight(o) * 0.35),
    r: o.colR ?? Math.max(30, o.w * 0.32),
  }));

export const WORLD_MARGIN = 36; // batas jalan dari tepi dunia

// ---------- STEPPING STONES (jalur batu pijakan di atas pasir) ----------
export interface Stone {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
}

// Jalinan waypoint -> sampel batu tiap ~85px dengan jitter deterministik
function buildStones(waypoints: [number, number][]): Stone[] {
  const out: Stone[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let s = 0; s < waypoints.length - 1; s++) {
    const [ax, ay] = waypoints[s];
    const [bx, by] = waypoints[s + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.round(len / 85));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const lat = (rnd() - 0.5) * 36;
      const rx = 13 + rnd() * 5;
      out.push({
        x: ax + (bx - ax) * t + nx * lat,
        y: ay + (by - ay) * t + ny * lat,
        rx,
        ry: rx * (0.42 + rnd() * 0.1),
        rot: (rnd() - 0.5) * 0.5,
      });
    }
  }
  return out;
}

export const stones: Stone[] = [
  // spawn -> Send Wishes -> Profil & Cerita -> Gift
  ...buildStones([[SPAWN.x, SPAWN.y + 30], [420, 505], [512, 516]]),
  ...buildStones([[600, 512], [780, 552], [892, 588]]),
  ...buildStones([[1030, 600], [985, 700], [992, 782]]),
];
