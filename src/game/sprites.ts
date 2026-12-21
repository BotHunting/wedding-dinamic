// ============================================================
//  Sprite pixel-art prosedural — digambar via kode, tanpa PNG.
//  Semua sprite digambar di resolusi rendah lalu di-scale
//  dengan image-rendering: pixelated.
// ============================================================

export type Dir = 'down' | 'up' | 'side';

interface Palette {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent: string;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// ---------- KARAKTER (16x24) ----------
// dir: 'down' = menghadap layar, 'up' = membelakangi, 'side' = samping (flip utk kanan)

function drawCharacter(p: Palette, dir: Dir, frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 24);
  const legOffset = frame === 0 ? 0 : 1;

  // kaki
  if (dir === 'side') {
    px(ctx, 7, 17 + legOffset, 3, 6 - legOffset, p.pants);
    px(ctx, 7, 17 + (1 - legOffset), 3, 6 - (1 - legOffset), p.pants);
  } else {
    px(ctx, 5, 17 + legOffset, 2, 6 - legOffset, p.pants);
    px(ctx, 9, 17 + (1 - legOffset), 2, 6 - (1 - legOffset), p.pants);
  }
  // sepatu
  px(ctx, 4, 22, 3, 2, '#3a2a20');
  px(ctx, 9, 22, 3, 2, '#3a2a20');
  if (dir === 'side') {
    ctx.clearRect(0, 0, 0, 0);
    px(ctx, 11, 22, 3, 2, '#3a2a20');
    ctx.clearRect(4, 22, 3, 2);
  }

  // badan / baju
  px(ctx, 4, 9, 8, 9, p.shirt);
  px(ctx, 4, 9, 8, 1, p.accent); // kerah
  if (dir !== 'up') {
    px(ctx, 6, 10, 1, 1, p.accent); // kancing
    px(ctx, 9, 10, 1, 1, p.accent);
  }

  // tangan
  if (dir === 'side') {
    px(ctx, 11, 11, 2, 6, p.shirt);
    px(ctx, 11, 17, 2, 1, p.skin);
  } else {
    px(ctx, 3, 11, 1, 6, p.shirt);
    px(ctx, 12, 11, 1, 6, p.shirt);
    px(ctx, 3, 17, 1, 1, p.skin);
    px(ctx, 12, 17, 1, 1, p.skin);
  }

  // kepala
  px(ctx, 5, 2, 6, 7, p.skin);

  if (dir === 'down') {
    // wajah: mata + mulut
    px(ctx, 6, 5, 1, 1, '#222');
    px(ctx, 9, 5, 1, 1, '#222');
    px(ctx, 7, 7, 2, 1, '#b06060');
    // rambut di samping
    px(ctx, 5, 2, 1, 5, p.hair);
    px(ctx, 10, 2, 1, 5, p.hair);
  } else if (dir === 'up') {
    px(ctx, 5, 2, 6, 7, p.hair); // belakang kepala = rambut
  } else {
    // side: lihat ke kanan (akan di-flip untuk kiri)
    px(ctx, 9, 5, 1, 1, '#222'); // satu mata
    px(ctx, 9, 7, 1, 1, '#b06060');
    px(ctx, 10, 2, 1, 5, p.hair);
  }

  // hiasan kepala: songkok/pengantin
  if (p.accent === '#1a1a1a' || p.accent === '#222') {
    // songkok hitam
    px(ctx, 4, 0, 8, 3, '#1c1c1c');
    px(ctx, 4, 2, 8, 1, '#2c2c2c');
  } else {
    // mahkota/pengantin: bunga di rambut
    px(ctx, 5, 0, 2, 1, p.accent);
    px(ctx, 9, 0, 2, 1, p.accent);
  }

  return c;
}

const PALETTES: Record<string, Palette> = {
  player: { skin: '#f0c8a0', hair: '#222', shirt: '#2b3a67', pants: '#1f2937', accent: '#1a1a1a' }, // jas + songkok
  bride: { skin: '#f5d0b0', hair: '#4a2c1a', shirt: '#ffffff', pants: '#f3e8ff', accent: '#e8b4d8' }, // gaun putih
  guest1: { skin: '#c98d5e', hair: '#111', shirt: '#7c3aed', pants: '#334155', accent: '#7c3aed' },
  guest2: { skin: '#e8b88a', hair: '#5b3a1e', shirt: '#059669', pants: '#1e293b', accent: '#059669' },
  guest3: { skin: '#f0c8a0', hair: '#3a2a1a', shirt: '#dc2626', pants: '#1f2937', accent: '#dc2626' },
};

// ---------- HEWAN ----------

function drawGoat(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(20, 14);
  px(ctx, 4, 6, 10, 5, '#e8e0d0'); // badan
  px(ctx, 12, 3, 5, 5, '#e8e0d0'); // kepala
  px(ctx, 16, 2, 1, 3, '#8a7a5a'); // tanduk
  px(ctx, 18, 2, 1, 3, '#8a7a5a');
  px(ctx, 16, 5, 1, 1, '#222'); // mata
  px(ctx, 5, 4, 6, 2, '#d8cfbc'); // punggung
  px(ctx, 2, 8, 2, 4, '#c8bfae'); // kaki blkg
  px(ctx, 8, 8, 2, 4, '#e8e0d0');
  px(ctx, 14, 8, 2, 4, '#c8bfae');
  px(ctx, 17, 8, 2, 4, '#e8e0d0');
  return c;
}

function drawCat(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 12);
  px(ctx, 3, 4, 9, 6, '#f59e0b'); // badan
  px(ctx, 10, 2, 5, 5, '#f59e0b'); // kepala
  px(ctx, 10, 1, 2, 1, '#f59e0b'); // telinga
  px(ctx, 14, 1, 2, 1, '#f59e0b');
  px(ctx, 11, 3, 1, 1, '#fda4af'); // telinga dlm
  px(ctx, 14, 3, 1, 1, '#fda4af');
  px(ctx, 13, 4, 1, 1, '#222'); // mata
  px(ctx, 3, 10, 2, 2, '#d97706'); // kaki
  px(ctx, 10, 10, 2, 2, '#d97706');
  px(ctx, 1, 3, 3, 2, '#f59e0b'); // ekor
  return c;
}

function drawChicken(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(14, 12);
  px(ctx, 4, 5, 7, 5, '#f8fafc'); // badan
  px(ctx, 10, 2, 4, 4, '#f8fafc'); // kepala
  px(ctx, 13, 3, 2, 1, '#f97316'); // paruh
  px(ctx, 11, 1, 1, 2, '#ef4444'); // jambul
  px(ctx, 12, 4, 1, 1, '#222'); // mata
  px(ctx, 5, 10, 1, 2, '#f97316');
  px(ctx, 9, 10, 1, 2, '#f97316');
  return c;
}

// ---------- OBJEK DUNIA (digambar per-tile di renderer) ----------

// Pohon (dirender sebagai sprite 32x40 di tile)
export function makeTreeSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 40);
  px(ctx, 13, 26, 6, 12, '#6b4226'); // batang
  px(ctx, 10, 14, 12, 12, '#2f7d3a'); // tajuk bawah
  px(ctx, 13, 8, 6, 8, '#3a9b48'); // tajuk atas
  px(ctx, 8, 18, 4, 4, '#3a9b48');
  px(ctx, 20, 18, 4, 4, '#3a9b48');
  px(ctx, 14, 10, 4, 3, '#57b468'); // highlight
  return c;
}

export function makeFlowerSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(12, 12);
  px(ctx, 5, 6, 1, 5, '#2f7d3a');
  px(ctx, 3, 3, 2, 2, '#f472b6');
  px(ctx, 7, 3, 2, 2, '#f472b6');
  px(ctx, 5, 5, 2, 2, '#fbbf24');
  px(ctx, 5, 1, 2, 2, '#f472b6');
  return c;
}

export function makeLampSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(12, 26);
  px(ctx, 5, 8, 2, 16, '#3f3f46'); // tiang
  px(ctx, 3, 22, 6, 2, '#3f3f46');
  px(ctx, 4, 3, 4, 5, '#fde68a'); // lampu
  px(ctx, 3, 2, 6, 1, '#3f3f46');
  px(ctx, 2, 8, 1, 1, '#fde68a');
  px(ctx, 9, 8, 1, 1, '#fde68a');
  return c;
}

// Rumput hias / batu
export function makeBushSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 10);
  px(ctx, 3, 4, 10, 5, '#2f7d3a');
  px(ctx, 5, 2, 6, 3, '#3a9b48');
  px(ctx, 6, 4, 2, 1, '#57b468');
  return c;
}

// ============================================================
//  Kelas Sprites — cache semua
// ============================================================

export class Sprites {
  private cache = new Map<string, HTMLCanvasElement>();

  character(name: keyof typeof PALETTES, dir: Dir, frame: number): HTMLCanvasElement {
    const key = `char:${name}:${dir}:${frame}`;
    let s = this.cache.get(key);
    if (!s) {
      s = drawCharacter(PALETTES[name], dir, frame);
      this.cache.set(key, s);
    }
    return s;
  }

  animal(name: 'goat' | 'cat' | 'chicken'): HTMLCanvasElement {
    const key = `animal:${name}`;
    let s = this.cache.get(key);
    if (!s) {
      s = name === 'goat' ? drawGoat() : name === 'cat' ? drawCat() : drawChicken();
      this.cache.set(key, s);
    }
    return s;
  }

  deco(name: 'tree' | 'flower' | 'lamp' | 'bush'): HTMLCanvasElement {
    const key = `deco:${name}`;
    let s = this.cache.get(key);
    if (!s) {
      s =
        name === 'tree'
          ? makeTreeSprite()
          : name === 'flower'
            ? makeFlowerSprite()
            : name === 'lamp'
              ? makeLampSprite()
              : makeBushSprite();
      this.cache.set(key, s);
    }
    return s;
  }
}
