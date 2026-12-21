// ============================================================
//  Data tilemap isometrik + objek dunia + zona POI
//  Blueprint "Isometric Village": courtyard pasir + pulau rumput,
//  stone path diagonal, 4 zona POI di sudut, foreground joglo.
// ============================================================

export const TILE_W = 64;
export const TILE_H = 32;
export const MAP_W = 16;
export const MAP_H = 16;

export type TileType = 'sand' | 'grass' | 'stone' | 'water';

export interface Poi {
  id: string;
  label: string;
  gx: number;
  gy: number;
  radius: number;
  modal: 'invitation' | 'profile' | 'gift' | 'rsvp';
}

export type WorldKind =
  | 'joglo'
  | 'house'
  | 'javanese-house'
  | 'banana'
  | 'gate'
  | 'board' // papan bingkai bunga (Profil)
  | 'giftpile' // tumpukan kado (Gift)
  | 'guestbook' // meja buku tamu kebaya (RSVP)
  | 'pelaminan' // pendopo pelaminan (Invitation)
  | 'fence' // pagar kayu rustic
  | 'roof' // potongan atap joglo foreground
  | 'tree' | 'flower' | 'lamp' | 'bush' | 'animal' | 'pond';

export interface WorldObject {
  id: string;
  kind: WorldKind;
  gx: number;
  gy: number;
  w?: number;
  h?: number;
  animal?: 'goat' | 'cat' | 'chicken' | 'duck';
  blocks?: boolean;
  anchorDx?: number;
  anchorDy?: number;
}

// ---------- TILEMAP ----------
// 's' sand (courtyard), 'g' grass island, '.' stepping stone, '~' water
// Zona: TL=RSVP, TR=Invitation, ML=Profil, BL=Gift, BR=foreground joglo
const RAW = [
  'gggggg..ssgggggg', // gy0  TL grass | path start | TR grass
  'gggggg..ssgggggg', // gy1
  'ggggggs..sgggggg', // gy2
  'g..ggg..ssggg~~g', // gy3  stones RSVP-front + diagonal + kolam TR
  'ggggggs..sgg..gggg', // gy4  stones invitation-front
  'ssssssssssssssss', // gy5  courtyard penuh
  'ggggg....sssssss', // gy6  ML grass | cabang path ke barat
  'ggggg....sssssss', // gy7
  'ggggg..sssssssss', // gy8
  'gg..gsssssssssss', // gy9  stones di depan papan Profil
  'gggggsssssssssss', // gy10
  'ggggggssssssgggg', // gy11 BL grass | sand | BR grass
  'ggg..gssssssgggg', // gy12 stones di depan Gift
  'ggggggssssssgggg', // gy13
  'ggggggssssssgggg', // gy14
  'ggggggssssssgggg', // gy15
];

export function tileAt(gx: number, gy: number): TileType {
  if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return 'sand';
  const ch = RAW[gy][gx];
  if (ch === 'g') return 'grass';
  if (ch === '.') return 'stone';
  if (ch === '~') return 'water';
  return 'sand';
}

// ---------- OBJEK DUNIA ----------
export const objects: WorldObject[] = [
  // === ZONA RSVP (kiri atas): meja buku tamu + pagar + NPC resepsionis ===
  // (meja = specialObjects 'rsvp-table')
  { id: 'fence-r1', kind: 'fence', gx: 5, gy: 1, blocks: true },
  { id: 'fence-r2', kind: 'fence', gx: 5, gy: 2, blocks: true },
  { id: 'fence-r3', kind: 'fence', gx: 5, gy: 3, blocks: true },
  { id: 'fence-r4', kind: 'fence', gx: 5, gy: 4 },

  // === ZONA INVITATION (kanan atas): pelaminan + pasangan NPC ===
  { id: 'pelaminan', kind: 'pelaminan', gx: 12, gy: 2, blocks: true },
  { id: 'tree-tr1', kind: 'tree', gx: 15, gy: 0, blocks: true },
  { id: 'tree-tr2', kind: 'tree', gx: 10, gy: 0, blocks: true },

  // === ZONA PROFIL (kiri tengah): papan + kambing + pohon ===
  // (papan = specialObjects 'profile-board')
  { id: 'goat', kind: 'animal', animal: 'goat', gx: 3, gy: 10 },
  { id: 'tree-ml1', kind: 'tree', gx: 0, gy: 6, blocks: true },
  { id: 'tree-ml2', kind: 'tree', gx: 4, gy: 10, blocks: true },
  { id: 'banana1', kind: 'banana', gx: 1, gy: 6, blocks: true },
  { id: 'banana2', kind: 'banana', gx: 1, gy: 10, blocks: true },

  // === ZONA GIFT (kiri bawah): kado + ayam + bunga ===
  // (tumpukan kado = specialObjects 'gift-pile')
  { id: 'chicken', kind: 'animal', animal: 'chicken', gx: 5, gy: 12 },
  { id: 'tree-bl1', kind: 'tree', gx: 0, gy: 11, blocks: true },
  { id: 'tree-bl2', kind: 'tree', gx: 5, gy: 15, blocks: true },
  { id: 'fl-g1', kind: 'flower', gx: 4, gy: 14 },
  { id: 'fl-g2', kind: 'flower', gx: 1, gy: 12 },
  { id: 'fl-g3', kind: 'flower', gx: 4, gy: 11 },

  // === TENGAH: lampu & dekorasi courtyard ===
  { id: 'lamp-c1', kind: 'lamp', gx: 9, gy: 6 },
  { id: 'lamp-c2', kind: 'lamp', gx: 9, gy: 8 },
  { id: 'bush-c1', kind: 'bush', gx: 10, gy: 7 },
  { id: 'bush-c2', kind: 'bush', gx: 6, gy: 9 },
  { id: 'fl-c1', kind: 'flower', gx: 11, gy: 9 },
  { id: 'fl-c2', kind: 'flower', gx: 6, gy: 5 },

  // === KANAN BAWAH: foreground framing atap joglo + pagar ===
  { id: 'roof-joglo', kind: 'roof', gx: 13, gy: 14, w: 3, h: 2, blocks: true, anchorDx: 2, anchorDy: 1.5 },
  { id: 'fence-f1', kind: 'fence', gx: 10, gy: 15 },
  { id: 'fence-f2', kind: 'fence', gx: 11, gy: 15 },

  // === hewan & satwa liar ===
  { id: 'cat', kind: 'animal', animal: 'cat', gx: 4, gy: 1 },
  { id: 'duck', kind: 'animal', animal: 'duck', gx: 13, gy: 4 },
];

// POI visual khusus (bukan sprite deco)
export const specialObjects: WorldObject[] = [
  { id: 'rsvp-table', kind: 'guestbook', gx: 2, gy: 2, blocks: true },
  { id: 'profile-board', kind: 'board', gx: 1, gy: 8, blocks: true },
  { id: 'gift-pile', kind: 'giftpile', gx: 2, gy: 13, blocks: true },
];

// ---------- ZONA POI ----------
export const pois: Poi[] = [
  {
    id: 'rsvp',
    label: 'RSVP & Ucapan',
    gx: 2,
    gy: 3,
    radius: 1.6,
    modal: 'rsvp',
  },
  {
    id: 'profile',
    label: 'Profil & Cerita',
    gx: 2,
    gy: 8,
    radius: 1.6,
    modal: 'profile',
  },
  {
    id: 'gift',
    label: 'Amplop Digital',
    gx: 2,
    gy: 12,
    radius: 1.6,
    modal: 'gift',
  },
  {
    id: 'invitation',
    label: 'Undangan & Acara',
    gx: 11,
    gy: 4,
    radius: 1.7,
    modal: 'invitation',
  },
];

// ---------- SPAWN ----------
export const SPAWN = { gx: 8, gy: 8 };

// ---------- NPC (warga desa) ----------
export interface Npc {
  id: string;
  palette: 'groom' | 'bride' | 'kebaya' | 'guest1' | 'guest2' | 'guest3';
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  speed: number;
  wait: number;
}

export const npcs: Npc[] = [
  // pasangan pengantin di zona Invitation (idle, berpegangan tangan)
  { id: 'npc-groom', palette: 'groom', gx: 11, gy: 3, tx: 11, ty: 3, speed: 0, wait: 9999 },
  { id: 'npc-bride', palette: 'bride', gx: 12, gy: 3, tx: 12, ty: 3, speed: 0, wait: 9999 },
  // resepsionis kebaya di belakang meja RSVP
  { id: 'npc-kebaya', palette: 'kebaya', gx: 2, gy: 1, tx: 2, ty: 1, speed: 0, wait: 9999 },
  // warga yang berjalan-jalan di courtyard
  { id: 'npc-g1', palette: 'guest1', gx: 7, gy: 6, tx: 7, ty: 6, speed: 0.9, wait: 2 },
  { id: 'npc-g2', palette: 'guest2', gx: 10, gy: 8, tx: 10, ty: 8, speed: 1.0, wait: 3.5 },
];

// ---------- HELPERS ----------

const blockedCache = new Set<string>();
export function isBlocked(gx: number, gy: number): boolean {
  if (gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return true;
  const key = `${gx},${gy}`;
  if (blockedCache.size === 0) {
    for (const o of [...objects, ...specialObjects]) {
      if (!o.blocks) continue;
      const w = o.w ?? 1;
      const h = o.h ?? 1;
      for (let dx = 0; dx < w; dx++)
        for (let dy = 0; dy < h; dy++) blockedCache.add(`${o.gx + dx},${o.gy + dy}`);
    }
  }
  return blockedCache.has(key);
}

export function gridToWorld(gx: number, gy: number): { x: number; y: number } {
  return { x: gx + 0.5, y: gy + 0.5 };
}
