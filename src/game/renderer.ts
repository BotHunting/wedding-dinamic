// ============================================================
//  Renderer "Isometric Village" — dunia IMAGE-BASED:
//  map.png cover-fit + sprite PNG objek/hewan + spritesheet
//  walk_male/walk_female. Y-sorting by kaki, pill label POI.
// ============================================================

import { Sprites, Dir } from './sprites';
import {
  WORLD_W,
  WORLD_H,
  objects,
  objHeight,
  ambient,
  AMBIENT_ASPECT,
  pads,
  pois,
  Poi,
  SPAWN,
  CHAR_H,
  CHAR_W,
  stones,
} from './map';

export interface EntityState {
  x: number;
  y: number;
  dir: Dir;
  frame: number;
  moving: boolean;
  flip?: boolean;
}

export interface PlayerState extends EntityState {
  gender: 'male' | 'female';
}

export interface AmbientState extends EntityState {
  id: string;
  animal: 'chicken' | 'duck' | 'goat' | 'bird';
  w: number;
  phase: number;
}

export interface RenderState {
  player: PlayerState;
  ambient: AmbientState[];
  time: number;
  nearestPoi: Poi | null;
  visited: Set<string>;
}

interface Drawable {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

// Skala adaptif: cover viewport (max rasio), di-clamp agar tetap nyaman.
// Landscape desktop cenderung lebih lega, portrait HP zoom pas tanpa letterbox.
const MIN_SCALE = 0.5;
const MAX_SCALE = 0.72;
const CHAR_FRAME_W = 108;
const CHAR_FRAME_H = 200;
const CHAR_SCALE = CHAR_H / CHAR_FRAME_H;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites = new Sprites();
  camX = SPAWN.x;
  camY = SPAWN.y;
  viewW = 0;
  viewH = 0;
  cssW = 0;
  cssH = 0;
  private scale = MIN_SCALE;
  get zoom() {
    return this.scale;
  }
  private mapImg: HTMLImageElement | null = null;
  private meadowTufts: { x: number; y: number; s: number; c: string }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.buildMeadowTufts();
    void this.initAssets();
  }

  // Rumput liar di sekitar tepi dunia (full-bleed, anti potongan keras)
  private buildMeadowTufts() {
    let seed = 42;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const EXT = 700;
    for (let i = 0; i < 240; i++) {
      // 75% di band bawah, 25% di band samping (kiri/kanan)
      const side = rnd() >= 0.75;
      const x = side
        ? rnd() < 0.5
          ? -340 + rnd() * 340
          : WORLD_W + rnd() * 340
        : -340 + rnd() * (WORLD_W + 680);
      const y = side
        ? WORLD_H * 0.35 + rnd() * (WORLD_H * 0.65 + EXT)
        : WORLD_H + 6 + rnd() * (EXT - 12);
      this.meadowTufts.push({
        x,
        y,
        s: 0.6 + rnd() * 0.9,
        c: rnd() < 0.16 ? '#fdf6d8' : rnd() < 0.5 ? '#79a83f' : '#5c8a2e',
      });
    }
  }

  private async initAssets() {
    await this.sprites.init();
    // map.png latar dunia (bukan lewat manifest — fixed asset)
    const img = new Image();
    img.onload = () => (this.mapImg = img);
    img.src = 'assets/img/reference-map.png';
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    // cover: dunia selalu memenuhi viewport; clamp min/max untuk kenyamanan
    const cover = Math.max(cw / WORLD_W, ch / WORLD_H);
    this.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, cover));
    this.cssW = cw;
    this.cssH = ch;
    this.viewW = cw / this.scale;
    this.viewH = ch / this.scale;
    this.canvas.width = cw * dpr;
    this.canvas.height = ch * dpr;
    this.canvas.style.width = `${cw}px`;
    this.canvas.style.height = `${ch}px`;
    this.ctx.setTransform(dpr * this.scale, 0, 0, dpr * this.scale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // koordinat dunia (px) -> layar logis
  worldToScreen(wx: number, wy: number) {
    return { x: wx - this.camX + this.viewW / 2, y: wy - this.camY + this.viewH / 2 };
  }

  viewRect() {
    return this.canvas.getBoundingClientRect();
  }

  updateCamera(tx: number, ty: number) {
    // izinkan kamera menjelajah sedikit ke padang liar di tepi dunia
    const MX = 120;
    const MY = 160;
    const loX = Math.min(this.viewW / 2 - MX, WORLD_W / 2);
    const hiX = Math.max(WORLD_W - this.viewW / 2 + MX, WORLD_W / 2);
    const loY = Math.min(this.viewH / 2 - MY, WORLD_H / 2);
    const hiY = Math.max(WORLD_H - this.viewH / 2 + MY, WORLD_H / 2);
    const cx = Math.min(Math.max(tx, loX), hiX);
    const cy = Math.min(Math.max(ty, loY), hiY);
    this.camX += (cx - this.camX) * 0.1;
    this.camY += (cy - this.camY) * 0.1;
  }

  render(state: RenderState) {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    const ox = this.viewW / 2 - this.camX;
    const oy = this.viewH / 2 - this.camY;

    // latar: langit + padang rumput di sekitar dunia (full-bleed)
    const sky = ctx.createLinearGradient(0, 0, 0, this.viewH);
    sky.addColorStop(0, '#bfe6f5');
    sky.addColorStop(0.55, '#dff0d0');
    sky.addColorStop(1, '#a8cf62');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    this.drawMeadow(ox, oy);

    if (this.mapImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = true; // ilustrasi detail — smoothing lebih halus
      ctx.drawImage(this.mapImg, ox, oy, WORLD_W, WORLD_H);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    } else {
      // fallback sebelum map load: blok warna meadow
      ctx.fillStyle = '#a4ce4a';
      ctx.fillRect(ox, oy, WORLD_W, WORLD_H);
    }

    this.drawStones(ox, oy);
    this.drawPads(state, ox, oy);
    this.drawWorld(state, ox, oy);
    this.drawEntities(state, ox, oy);
    this.drawPoiLabels(state, ox, oy);
    this.drawFrame(ox, oy);
  }

  // Padang rumput liar di luar batas map.png (bawah + samping)
  private drawMeadow(ox: number, oy: number) {
    const { ctx } = this;
    const EXT = 700;
    const bands: [number, number, number, number, number, number][] = [
      // x0,y0,x1,y1 (world) + arah gradasi
      [-400, WORLD_H, WORLD_W + 400, WORLD_H + EXT, 0, 1],
      [-400, WORLD_H * 0.4, 0, WORLD_H + EXT, 0, 1],
      [WORLD_W, WORLD_H * 0.4, WORLD_W + 400, WORLD_H + EXT, 0, 1],
    ];
    for (const [x0, y0, x1, y1] of bands) {
      const sx = x0 + ox;
      const sy = y0 + oy;
      const sw = x1 - x0;
      const sh = y1 - y0;
      const g = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      g.addColorStop(0, '#8fbf4e');
      g.addColorStop(0.5, '#7cab45');
      g.addColorStop(1, '#679a38');
      ctx.fillStyle = g;
      ctx.fillRect(sx, sy, sw, sh);
    }
    // helai rumput + bunga liar
    for (const t of this.meadowTufts) {
      const tx = t.x + ox;
      const ty = t.y + oy;
      if (tx < -20 || tx > this.viewW + 20 || ty < -20 || ty > this.viewH + 20) continue;
      ctx.strokeStyle = t.c;
      ctx.lineWidth = 1.6 * t.s;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 3 * t.s, ty - 7 * t.s);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 1 * t.s, ty - 9 * t.s);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 4 * t.s, ty - 6 * t.s);
      ctx.stroke();
      if (t.c === '#fdf6d8') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(tx, ty - 10 * t.s, 2.2 * t.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Batu pijakan di atas pasir
  private drawStones(ox: number, oy: number) {
    const { ctx } = this;
    for (const s of stones) {
      const sx = s.x + ox;
      const sy = s.y + oy;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(s.rot);
      // celah/bayangan bawah
      ctx.fillStyle = '#7e5c3e';
      ctx.beginPath();
      ctx.ellipse(1, 2.5, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // badan batu
      ctx.fillStyle = '#b3986a';
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // highlight atas
      ctx.fillStyle = '#d9c49a';
      ctx.beginPath();
      ctx.ellipse(-s.rx * 0.12, -s.ry * 0.3, s.rx * 0.72, s.ry * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      // retakan tipis
      ctx.strokeStyle = 'rgba(126,92,62,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-s.rx * 0.4, -s.ry * 0.1);
      ctx.lineTo(s.rx * 0.15, s.ry * 0.15);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Vignette + fade tepi map (transisi ke padang liar)
  private drawFrame(ox: number, oy: number) {
    const { ctx } = this;
    const mx = ox;
    const my = oy;
    const mw = WORLD_W;
    const mh = WORLD_H;
    const FADE = 110;
    // fade di keempat sisi map
    const edges: [number, number, number, number, number, number, number][] = [
      // x,y,w,h,gradX0,gradY0,gradX1,gradY1 -> dibuat manual di bawah
    ];
    void edges;
    const mk = (x: number, y: number, w: number, h: number, x0: number, y0: number, x1: number, y1: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(52, 74, 34, 0.20)');
      g.addColorStop(1, 'rgba(52, 74, 34, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    };
    if (mx > -FADE) mk(mx - FADE, my, FADE, mh, mx, 0, mx - FADE, 0); // kiri
    if (mx + mw < this.viewW + FADE) mk(mx + mw, my, FADE, mh, mx + mw, 0, mx + mw + FADE, 0); // kanan
    mk(mx, my, mw, FADE, 0, my, 0, my - FADE); // atas
    mk(mx, my + mh - FADE, mw, FADE, 0, my + mh, 0, my + mh + FADE); // bawah (di dalam map)
    // vignette sudut
    const vg = ctx.createRadialGradient(
      this.viewW / 2, this.viewH * 0.45, Math.min(this.viewW, this.viewH) * 0.45,
      this.viewW / 2, this.viewH * 0.5, Math.max(this.viewW, this.viewH) * 0.75,
    );
    vg.addColorStop(0, 'rgba(46,34,20,0)');
    vg.addColorStop(1, 'rgba(46,34,20,0.18)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
  }

  // ---------- PAD highlight di tanah ----------
  private drawPads(state: RenderState, ox: number, oy: number) {
    const { ctx } = this;
    for (const pad of pads) {
      const poi = pois.find((p) => p.id === pad.poi);
      const near = state.nearestPoi?.id === pad.poi && !state.visited.has(pad.poi);
      const unvisited = !state.visited.has(pad.poi);
      // glow halus konstan untuk POI belum dikunjungi, lebih kuat saat player dekat
      const base = unvisited ? (near ? 0.5 : 0.16) : 0;
      const pulse = near ? (Math.sin(state.time * 5) + 1) / 2 : (Math.sin(state.time * 1.8 + pad.x) + 1) / 2;
      const sx = pad.x + ox;
      const sy = pad.y + 8 + oy;
      const rx = pad.w / 2;
      const ry = pad.w / 4.4;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rx);
      g.addColorStop(0, `rgba(255, 224, 130, ${base * (0.7 + pulse * 0.5)})`);
      g.addColorStop(0.7, `rgba(255, 205, 90, ${base * 0.4})`);
      g.addColorStop(1, 'rgba(255, 205, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      void poi;
    }
  }

  // ---------- OBJEK + HEWAN (y-sorted) ----------
  private drawWorld(state: RenderState, ox: number, oy: number) {
    const drawables: Drawable[] = [];

    for (const o of objects) {
      const img = this.sprites.image(`prop:${o.src}`);
      if (!img) continue;
      const h = objHeight(o);
      const poiId = o.poi;
      const isNear = poiId ? state.nearestPoi?.id === poiId && !state.visited.has(poiId) : false;
      const depth = o.y + h * 0.12;
      drawables.push({
        depth,
        draw: (c) => {
          const lift = isNear ? -5 : 0;
          const s = isNear ? 1.04 : 1;
          const dw = o.w * s;
          const dh = h * s;
          const dx = o.x + ox - dw / 2;
          const dy = o.y + oy - dh * 0.88 + lift;
          // contact shadow oval tepat di dasar objek (bukan blur yang melayang)
          c.fillStyle = 'rgba(40, 30, 15, 0.22)';
          c.beginPath();
          c.ellipse(o.x + ox, o.y + oy + 4, o.w * 0.44, o.w * 0.15, 0, 0, Math.PI * 2);
          c.fill();
          c.save();
          if (isNear) {
            c.shadowColor = 'rgba(255, 220, 120, 0.85)';
            c.shadowBlur = 14;
          }
          c.imageSmoothingEnabled = true;
          c.drawImage(img, dx, dy, dw, dh);
          c.restore();
          c.imageSmoothingEnabled = false;
        },
      });
    }

    for (const a of ambient) {
      const st = state.ambient.find((s) => s.id === a.id);
      const x = st?.x ?? a.x;
      const y = st?.y ?? a.y;
      const dir = st?.dir ?? 'down';
      const flip = st?.flip;
      const moving = st?.moving ?? false;
      const img = this.sprites.image(`animal:${a.animal}`);
      const h = a.w * (AMBIENT_ASPECT[a.animal] ?? 1);
      const depth = y + h * 0.12;
      drawables.push({
        depth,
        draw: (c) => {
          // contact shadow
          c.fillStyle = 'rgba(40, 30, 15, 0.25)';
          c.beginPath();
          c.ellipse(x + ox, y + oy + 3, a.w * 0.4, a.w * 0.16, 0, 0, Math.PI * 2);
          c.fill();
          if (!img) return;
          // animasi ambient: hop ringan / float
          const ph = a.phase + state.time;
          const hop = a.animal === 'duck'
            ? Math.sin(ph * 1.6) * 2.5
            : -Math.abs(Math.sin(ph * (moving ? 6 : 2.4))) * (moving ? 5 : 2.5);
          const dw = a.w;
          const dh = h;
          const dx = x + ox - dw / 2;
          const dy = y + oy - dh * 0.88 + hop;
          c.save();
          c.translate(dx + dw / 2, dy);
          if (flip) c.scale(-1, 1);
          c.imageSmoothingEnabled = true;
          c.drawImage(img, -dw / 2, 0, dw, dh);
          c.restore();
          c.imageSmoothingEnabled = false;
          void dir;
        },
      });
    }

    drawables.sort((a, b) => a.depth - b.depth);
    for (const d of drawables) d.draw(this.ctx);
  }

  // ---------- PLAYER (spritesheet walk_*) ----------
  private drawEntities(state: RenderState, ox: number, oy: number) {
    const { ctx } = this;
    const p = state.player;
    const px = p.x + ox;
    const py = p.y + oy;

    // contact shadow oval
    ctx.fillStyle = 'rgba(40, 30, 15, 0.28)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, CHAR_W * 0.42, CHAR_H * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    // cincin penanda karakter aktif (pulsasi halus)
    const ringA = p.moving ? 0.55 : 0.75 + Math.sin(state.time * 3) * 0.2;
    ctx.strokeStyle = `rgba(255, 246, 214, ${ringA})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py + 5, CHAR_W * 0.46, CHAR_H * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(160, 82, 122, ${ringA * 0.8})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, py + 5, CHAR_W * 0.52, CHAR_H * 0.145, 0, 0, Math.PI * 2);
    ctx.stroke();

    // idle bob halus saat tidak bergerak
    const bob = p.moving ? 0 : Math.sin(state.time * 3.2) * 2.2;

    const frame = p.moving ? p.frame % 3 : 1; // idle = frame tengah
    const sheet = this.sprites.walkFrame(p.gender, p.dir, frame);
    const dw = CHAR_FRAME_W * CHAR_SCALE;
    const dh = CHAR_FRAME_H * CHAR_SCALE;
    const dx = px - dw / 2;
    const dy = py - dh + 6 + bob;

    if (sheet && p.flip) {
      ctx.save();
      ctx.translate(px, 0);
      ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, -dw / 2, dy, dw, dh);
      ctx.restore();
    } else if (sheet) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, dx, dy, dw, dh);
    } else {
      this.drawFallbackChar(ctx, p, px, py);
    }
    ctx.imageSmoothingEnabled = false;
  }

  private fallbackChar(p: PlayerState): HTMLCanvasElement | null {
    return this.sprites.character(p.gender === 'female' ? 'playerF' : 'player', p.dir, p.moving ? p.frame % 2 : 0);
  }

  private drawFallbackChar(ctx: CanvasRenderingContext2D, p: PlayerState, px: number, py: number) {
    const spr = this.fallbackChar(p);
    if (!spr) return;
    const s = CHAR_H / spr.height;
    const dw = spr.width * s;
    const dh = spr.height * s;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (p.flip) {
      ctx.translate(px, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(spr, -dw / 2, py - dh + 6, dw, dh);
    } else {
      ctx.drawImage(spr, px - dw / 2, py - dh + 6, dw, dh);
    }
    ctx.restore();
  }

  // ---------- POI: RING (tanah) + PILL (label) ----------
  private drawPoiLabels(state: RenderState, ox: number, oy: number) {
    const { ctx } = this;
    // ring di tanah dulu (di bawah entitas) — gambar di stage ini masih OK
    // karena drawWorld sudah selesai; ring tipis tidak mengganggu.
    for (const poi of pois) {
      const p = this.worldToScreen(poi.x, poi.y);
      const visited = state.visited.has(poi.id);
      const isNear = state.nearestPoi?.id === poi.id;
      const sx = poi.x + ox;
      const sy = poi.y + 8 + oy;
      const color = this.poiColors[poi.id] ?? '#fff';
      ctx.strokeStyle = visited ? 'rgba(255,255,255,0.4)' : color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, poi.radius * 0.85, poi.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (!visited) {
        const pulse = (Math.sin(state.time * 4) + 1) / 2;
        ctx.globalAlpha = 0.3 + pulse * 0.35;
        ctx.beginPath();
        ctx.ellipse(sx, sy, poi.radius * 0.85 * (1 + pulse * 0.12), poi.radius * 0.42 * (1 + pulse * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (isNear && !visited) {
        const pulse = (Math.sin(state.time * 5) + 1) / 2;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.1 + pulse * 0.1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, poi.radius * 0.8, poi.radius * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // pill di atas objek (labelLift utk POI yang tertutup elemen tinggi)
      const pillY = poi.y - poi.objH - 26 - (poi.labelLift ?? 0) + oy;
      this.drawPoiPill(ctx, poi.x + ox, pillY, poi.label, visited, isNear, state.time);
      void p;
    }
  }

  private poiColors: Record<string, string> = {
    profile: '#f472b6',
    gift: '#a78bfa',
    invitation: '#fbbf24',
    rsvp: '#34d399',
    wishes: '#fb7185',
  };

  private drawPoiPill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, visited: boolean, isNear: boolean, time: number) {
    const bob = Math.sin(time * 2.4 + x * 0.02) * 3;
    const scale = isNear ? 1.12 : 1;
    const ph = 34;
    // clamp ke tepi layar logis; top-min mengikuti tinggi top-hud (mobile 2 baris)
    const topMin = this.cssW < 640 ? 118 : 74;
    const yy = Math.min(Math.max(y + bob, topMin), this.viewH - ph * scale / 2 - 10);

    ctx.font = '600 16px Montserrat, sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = tw + 48;
    const cx = Math.min(Math.max(x, pw / 2 + 10), this.viewW - pw / 2 - 10);

    ctx.save();
    ctx.translate(cx, yy);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(40, 30, 15, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, ph / 2 + 4, pw / 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // pill krem hangat (sesuai referensi #f3e0bd -> #e9d6b0)
    const grad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
    grad.addColorStop(0, '#f3e0bd');
    grad.addColorStop(1, '#e9d6b0');
    ctx.fillStyle = visited ? 'rgba(243, 224, 189, 0.85)' : grad;
    ctx.strokeStyle = '#b89f7a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const r = ph / 2;
    ctx.moveTo(-pw / 2 + r, -ph / 2);
    ctx.arcTo(pw / 2, -ph / 2, pw / 2, ph / 2, r);
    ctx.arcTo(pw / 2, ph / 2, -pw / 2, ph / 2, r);
    ctx.arcTo(-pw / 2, ph / 2, -pw / 2, -ph / 2, r);
    ctx.arcTo(-pw / 2, -ph / 2, pw / 2, -ph / 2, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // dot status
    ctx.fillStyle = visited ? '#10b981' : this.poiColorFor(label);
    ctx.beginPath();
    ctx.arc(-pw / 2 + 18, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    if (visited) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-pw / 2 + 15, 0);
      ctx.lineTo(-pw / 2 + 17.5, 2.5);
      ctx.lineTo(-pw / 2 + 21, -3);
      ctx.stroke();
    } else if (isNear) {
      ctx.fillStyle = 'rgba(255, 220, 120, 0.95)';
      ctx.beginPath();
      ctx.arc(-pw / 2 + 18, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#5c4330';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, -pw / 2 + 32, 1);
    ctx.restore();
  }

  private poiColorFor(label: string): string {
    if (label.includes('Profil')) return '#ec4899';
    if (label.includes('Gift')) return '#8b5cf6';
    if (label.includes('Undangan') || label.includes('Invitation')) return '#f59e0b';
    if (label.includes('Wishes')) return '#fb7185';
    return '#10b981';
  }
}
