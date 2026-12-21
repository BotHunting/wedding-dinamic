// ============================================================
//  Data tilemap isometrik + objek dunia + zona POI
// ============================================================

export const TILE_W = 64;
export const TILE_H = 32;
export const MAP_W = 16;
export const MAP_H = 16;

export type TileType = 'grass' | 'path' | 'flower' | 'water';

export interface Poi {
  id: string;
  label: string;
  gx: number; // posisi grid (titik interaksi)
  gy: number;
  radius: number; // radius interaksi dalam satuan tile
  modal: 'invitation' | 'profile' | 'gift' | 'rsvp';
}

export interface WorldObject {
  id: string;
  kind:
    | 'joglo' // rumah joglo besar
    | 'house' // rumah kecil
    | 'gate' // gerbang tamu
    | 'board' // papan bingkai bunga
    | 'giftpile' // tumpukan kado
    | 'tree' | 'flower' | 'lamp' | 'bush' | 'animal' | 'pond';
  gx: number;
  gy: number;
  // untuk objek multi-tile: anchor di tile depan-bawah untuk y-sort
  w?: number;
  h?: number;
  animal?: 'goat' | 'cat' | 'chicken';
  blocks?: boolean;
}

// ---------- TILEMAP ----------
// 'g' grass, '.' path, 'f' flower grass, '~' water
const RAW = [
  'gggggggggggggggg',
  'g.........gggggg',
  'g.ggggggg.gggggg',
  'g.ggggggg.gggggg',
  'g.........gggggg',
  'g.gggggggggggggg',
  'g.gggggggggggggg',
  'g.........gggggg',
  'gggggggggggggggg',
  'gggggggggggggggg',
  'gggggggggggggggg',
  'g.........gggggg',
  'g.ggggggg.gggggg',
  'g.ggggggg.gggggg',
  'g.........gggggg',
  'gggggggggggggggg',
];

export function tileAt(gx: number, gy: number): TileType {
  if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return 'grass';
  const ch = RAW[gy][gx];
  if (ch === '.') return 'path';
  if (ch === 'f') return 'flower';
  if (ch === '~') return 'water';
  return 'grass';
}

// ---------- OBJEK DUNIA ----------
export const objects: WorldObject[] = [
  // Rumah joglo utama (area Invitation) — multi tile, anchor di depan
  { id: 'joglo', kind: 'joglo', gx: 7, gy: 3, w: 3, h: 2, blocks: true },
  // Rumah kecil dekoratif
  { id: 'house1', kind: 'house', gx: 2, gy: 2, blocks: true },
  { id: 'house2', kind: 'house', gx: 12, gy: 2, blocks: true },
  { id: 'house3', kind: 'house', gx: 2, gy: 12, blocks: true },
  { id: 'house4', kind: 'house', gx: 12, gy: 12, blocks: true },

  // Gerbang tamu (RSVP) di selatan
  { id: 'gate', kind: 'gate', gx: 8, gy: 13, blocks: true },

  // Pohon di perbatasan & taman
  { id: 't1', kind: 'tree', gx: 0, gy: 0, blocks: true },
  { id: 't2', kind: 'tree', gx: 5, gy: 0, blocks: true },
  { id: 't3', kind: 'tree', gx: 10, gy: 0, blocks: true },
  { id: 't4', kind: 'tree', gx: 15, gy: 0, blocks: true },
  { id: 't5', kind: 'tree', gx: 0, gy: 5, blocks: true },
  { id: 't6', kind: 'tree', gx: 15, gy: 5, blocks: true },
  { id: 't7', kind: 'tree', gx: 0, gy: 10, blocks: true },
  { id: 't8', kind: 'tree', gx: 15, gy: 10, blocks: true },
  { id: 't9', kind: 'tree', gx: 0, gy: 15, blocks: true },
  { id: 't10', kind: 'tree', gx: 5, gy: 15, blocks: true },
  { id: 't11', kind: 'tree', gx: 10, gy: 15, blocks: true },
  { id: 't12', kind: 'tree', gx: 15, gy: 15, blocks: true },
  { id: 't13', kind: 'tree', gx: 3, gy: 6, blocks: true },
  { id: 't14', kind: 'tree', gx: 12, gy: 6, blocks: true },
  { id: 't15', kind: 'tree', gx: 3, gy: 10, blocks: true },
  { id: 't16', kind: 'tree', gx: 12, gy: 10, blocks: true },

  // Lampu jalan di sepanjang path
  { id: 'l1', kind: 'lamp', gx: 4, gy: 7 },
  { id: 'l2', kind: 'lamp', gx: 11, gy: 7 },
  { id: 'l3', kind: 'lamp', gx: 4, gy: 11 },
  { id: 'l4', kind: 'lamp', gx: 11, gy: 11 },

  // Bunga & semak hias
  { id: 'fl1', kind: 'flower', gx: 2, gy: 7 },
  { id: 'fl2', kind: 'flower', gx: 13, gy: 7 },
  { id: 'fl3', kind: 'flower', gx: 2, gy: 9 },
  { id: 'fl4', kind: 'flower', gx: 13, gy: 9 },
  { id: 'b1', kind: 'bush', gx: 6, gy: 8 },
  { id: 'b2', kind: 'bush', gx: 9, gy: 8 },
  { id: 'b3', kind: 'bush', gx: 6, gy: 10 },
  { id: 'b4', kind: 'bush', gx: 9, gy: 10 },

  // Kolam kecil
  { id: 'pond', kind: 'pond', gx: 14, gy: 14, w: 2, h: 1 },

  // Hewan peliharaan
  { id: 'goat', kind: 'animal', animal: 'goat', gx: 1, gy: 9 },
  { id: 'cat', kind: 'animal', animal: 'cat', gx: 6, gy: 5 },
  { id: 'chicken', kind: 'animal', animal: 'chicken', gx: 14, gy: 4 },
];

// POI "papan" & "giftpile" digambar khusus oleh renderer
// (bukan sprite deco biasa), jadi kita definisikan di sini sebagai objek khusus
export const specialObjects: WorldObject[] = [
  { id: 'profile-board', kind: 'board', gx: 1, gy: 8, blocks: true },
  { id: 'gift-pile', kind: 'giftpile', gx: 14, gy: 9, blocks: true },
];

// ---------- ZONA POI ----------
export const pois: Poi[] = [
  {
    id: 'profile',
    label: 'Profil & Cerita',
    gx: 1,
    gy: 7,
    radius: 1.6,
    modal: 'profile',
  },
  {
    id: 'gift',
    label: 'Amplop Digital',
    gx: 14,
    gy: 8,
    radius: 1.6,
    modal: 'gift',
  },
  {
    id: 'invitation',
    label: 'Undangan & Acara',
    gx: 8,
    gy: 6,
    radius: 1.8,
    modal: 'invitation',
  },
  {
    id: 'rsvp',
    label: 'RSVP & Ucapan',
    gx: 8,
    gy: 12,
    radius: 1.6,
    modal: 'rsvp',
  },
];

// ---------- SPAWN ----------
export const SPAWN = { gx: 8, gy: 10 };

// ---------- NPC (warga desa) ----------
export interface Npc {
  id: string;
  palette: 'bride' | 'guest1' | 'guest2' | 'guest3';
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  speed: number;
  wait: number;
}

export const npcs: Npc[] = [
  { id: 'npc-bride', palette: 'bride', gx: 9, gy: 7, tx: 9, ty: 7, speed: 1.2, wait: 2 },
  { id: 'npc-g1', palette: 'guest1', gx: 5, gy: 11, tx: 5, ty: 11, speed: 0.9, wait: 3 },
  { id: 'npc-g2', palette: 'guest2', gx: 11, gy: 5, tx: 11, ty: 5, speed: 1.0, wait: 1.5 },
  { id: 'npc-g3', palette: 'guest3', gx: 3, gy: 12, tx: 3, ty: 12, speed: 0.8, wait: 4 },
];

// ---------- HELPERS ----------

const blockedCache = new Set<string>();
export function isBlocked(gx: number, gy: number): boolean {
  if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return true;
  const key = `${gx},${gy}`;
  if (blockedCache.has(key)) return true;
  if (blockedCache.size === 0) {
    // build cache sekali
    for (const o of [...objects, ...specialObjects]) {
      if (!o.blocks) continue;
      const w = o.w ?? 1;
      const h = o.h ?? 1;
      for (let dx = 0; dx < w; dx++)
        for (let dy = 0; dy < h; dy++) blockedCache.add(`${o.gx + dx},${o.gy + dy}`);
    }
    return blockedCache.has(key);
  }
  return blockedCache.has(key);
}

// Ubah koordinat grid -> posisi dunia (pusat tile)
export function gridToWorld(gx: number, gy: number): { x: number; y: number } {
  return { x: gx + 0.5, y: gy + 0.5 };
}
