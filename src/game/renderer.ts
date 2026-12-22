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

const ZOOM = 0.5; // viewport logis = css / ZOOM (dunia 1920px muat di desktop)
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
  readonly zoom = ZOOM;
  private mapImg: HTMLImageElement | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    void this.initAssets();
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
    this.viewW = window.innerWidth / ZOOM;
    this.viewH = window.innerHeight / ZOOM;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.ctx.setTransform(dpr * ZOOM, 0, 0, dpr * ZOOM, 0, 0);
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
    let cx = tx;
    let cy = ty;
    if (this.viewW < WORLD_W) cx = Math.min(Math.max(cx, this.viewW / 2), WORLD_W - this.viewW / 2);
    else cx = WORLD_W / 2;
    if (this.viewH < WORLD_H) cy = Math.min(Math.max(cy, this.viewH / 2 - 30), WORLD_H - this.viewH / 2 + 60);
    else cy = WORLD_H / 2;
    this.camX += (cx - this.camX) * 0.1;
    this.camY += (cy - this.camY) * 0.1;
  }

  render(state: RenderState) {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    const ox = this.viewW / 2 - this.camX;
    const oy = this.viewH / 2 - this.camY;

    // latar: langit + map.png cover dunia
    const sky = ctx.createLinearGradient(0, 0, 0, this.viewH);
    sky.addColorStop(0, '#bfe6f5');
    sky.addColorStop(1, '#e4f4d8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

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

    this.drawPads(state, ox, oy);
    this.drawWorld(state, ox, oy);
    this.drawEntities(state, ox, oy);
    this.drawPoiLabels(state, ox, oy);
  }

  // ---------- PAD highlight di tanah ----------
  private drawPads(state: RenderState, ox: number, oy: number) {
    const { ctx } = this;
    for (const pad of pads) {
      const poi = pois.find((p) => p.id === pad.poi);
      const near = state.nearestPoi?.id === pad.poi && !state.visited.has(pad.poi);
      const pulse = near ? (Math.sin(state.time * 5) + 1) / 2 : 0;
      const sx = pad.x + ox;
      const sy = pad.y + 8 + oy;
      const rx = pad.w / 2;
      const ry = pad.w / 4.4;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rx);
      g.addColorStop(0, `rgba(255, 224, 130, ${0.34 + pulse * 0.25})`);
      g.addColorStop(0.7, `rgba(255, 205, 90, ${0.16 + pulse * 0.15})`);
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
          c.save();
          c.shadowColor = isNear ? 'rgba(255, 220, 120, 0.85)' : 'rgba(0,0,0,0.32)';
          c.shadowBlur = isNear ? 14 : 6;
          c.shadowOffsetY = 4;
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

    const frame = p.moving ? p.frame % 3 : 1; // idle = frame tengah
    const sheet = this.sprites.walkFrame(p.gender, p.dir, frame);
    const dw = CHAR_FRAME_W * CHAR_SCALE;
    const dh = CHAR_FRAME_H * CHAR_SCALE;
    const dx = px - dw / 2;
    const dy = py - dh + 6;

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
      // pill di atas objek
      const pillY = poi.y - poi.objH - 26 + oy;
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
    const yy = y + bob;
    const scale = isNear ? 1.12 : 1;

    ctx.font = '600 15px Montserrat, sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = tw + 40;
    const ph = 32;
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
