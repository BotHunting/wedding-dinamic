// ============================================================
//  Renderer isometrik: proyeksi tile, y-sorting, gambar objek
// ============================================================

import { Sprites, Dir } from './sprites';
import {
  TILE_W,
  TILE_H,
  MAP_W,
  MAP_H,
  tileAt,
  objects,
  specialObjects,
  pois,
  Poi,
} from './map';

export interface EntityState {
  x: number; // posisi dunia (tile units, pusat)
  y: number;
  dir: Dir;
  frame: number;
  moving: boolean;
  palette?: 'player' | 'playerF' | 'groom' | 'bride' | 'kebaya' | 'guest1' | 'guest2' | 'guest3';
  animal?: 'goat' | 'cat' | 'chicken';
  flip?: boolean;
}

export interface RenderState {
  player: EntityState;
  npcs: EntityState[];
  animals: EntityState[];
  time: number; // detik
  nearestPoi: Poi | null;
  visited: Set<string>;
}

interface Drawable {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const SCALE = 3; // pixel-art scale
const ZOOM = 1.22; // zoom diorama intim (logical viewport = css / ZOOM)

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites = new Sprites();
  camX = 0;
  camY = 0;
  viewW = 0;
  viewH = 0;
  readonly zoom = ZOOM;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    void this.sprites.init(); // override opsional via manifest; fallback prosedural
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // viewport logis lebih kecil dari css px -> dunia tampak lebih dekat
    this.viewW = window.innerWidth / ZOOM;
    this.viewH = window.innerHeight / ZOOM;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.ctx.setTransform(dpr * ZOOM, 0, 0, dpr * ZOOM, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // proyeksi iso: grid -> layar (sebelum kamera)
  private iso(gx: number, gy: number): { x: number; y: number } {
    return {
      x: (gx - gy) * (TILE_W / 2),
      y: (gx + gy) * (TILE_H / 2),
    };
  }

  // publik: posisi layar sebuah tile (untuk deteksi tap POI)
  worldToScreen(gx: number, gy: number) {
    return this.toScreen(gx, gy);
  }

  viewRect() {
    return this.canvas.getBoundingClientRect();
  }

  private toScreen(gx: number, gy: number) {
    const p = this.iso(gx, gy);
    return { x: p.x - this.camX + this.viewW / 2, y: p.y - this.camY + this.viewH / 2 };
  }

  updateCamera(targetX: number, targetY: number) {
    const p = this.iso(targetX, targetY);
    // batas dunia dalam koordinat iso (sebelum kamera)
    const left = this.iso(0, MAP_H).x; // -512
    const right = this.iso(MAP_W, 0).x; // +512
    const top = -160; // ruang untuk objek tinggi di atas tile
    const bottom = this.iso(MAP_W, MAP_H).y + 60; // + kaki objek
    let cx = p.x;
    let cy = p.y;
    if (right - left > this.viewW) {
      cx = Math.min(Math.max(cx, left + this.viewW / 2), right - this.viewW / 2);
    } else {
      cx = (left + right) / 2;
    }
    if (bottom - top > this.viewH) {
      cy = Math.min(Math.max(cy, top + this.viewH / 2), bottom - this.viewH / 2);
    } else {
      cy = (top + bottom) / 2;
    }
    this.camX += (cx - this.camX) * 0.12;
    this.camY += (cy - this.camY) * 0.12;
  }

  render(state: RenderState) {
    const { ctx } = this;
    this.timeNow = state.time;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // ---- latar langit ----
    const sky = ctx.createLinearGradient(0, 0, 0, this.viewH);
    sky.addColorStop(0, '#aee3f5');
    sky.addColorStop(1, '#d8f3dc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    this.drawTiles();
    this.drawWorld(state);
    this.drawEntities(state);
  }

  // ---------- TILE ----------
  private drawTiles() {
    const { ctx } = this;
    for (let gy = 0; gy < MAP_H; gy++) {
      for (let gx = 0; gx < MAP_W; gx++) {
        const t = tileAt(gx, gy);
        const c = this.toScreen(gx + 0.5, gy + 0.5); // pusat tile
        // diamond
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - TILE_H / 2);
        ctx.lineTo(c.x + TILE_W / 2, c.y);
        ctx.lineTo(c.x, c.y + TILE_H / 2);
        ctx.lineTo(c.x - TILE_W / 2, c.y);
        ctx.closePath();

        // ---- palet tile ----
        if (t === 'stone') {
          ctx.fillStyle = '#c9b182';
        } else if (t === 'water') {
          ctx.fillStyle = '#7cc4e8';
        } else if (t === 'grass') {
          // pulau rumput lime dengan variasi
          const v = (gx * 7 + gy * 13) % 4;
          ctx.fillStyle = v === 0 ? '#a4ce4a' : v === 1 ? '#9cc640' : v === 2 ? '#a8d24e' : '#a0ca48';
        } else {
          // courtyard pasir ochre dengan variasi halus
          const v = (gx * 5 + gy * 11) % 4;
          ctx.fillStyle = v === 0 ? '#e8ce96' : v === 1 ? '#e2c68c' : v === 2 ? '#ecd9a4' : '#e6cc92';
        }
        ctx.fill();

        // ---- detail per tile ----
        if (t === 'stone') {
          // ubin batu pipihan: highlight atas, bayangan bawah, garis celah
          ctx.fillStyle = '#d9c49a';
          ctx.beginPath();
          ctx.moveTo(c.x, c.y - TILE_H / 2 + 4);
          ctx.lineTo(c.x + TILE_W / 2 - 6, c.y - 2);
          ctx.lineTo(c.x, c.y + TILE_H / 2 - 8);
          ctx.lineTo(c.x - TILE_W / 2 + 6, c.y - 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#7e5c3e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(c.x - TILE_W / 2 + 8, c.y - 4);
          ctx.lineTo(c.x + TILE_W / 2 - 10, c.y - 4);
          ctx.moveTo(c.x - 4, c.y - TILE_H / 2 + 8);
          ctx.lineTo(c.x + 2, c.y + TILE_H / 2 - 12);
          ctx.stroke();
          // retakan pixel
          ctx.fillStyle = '#b3986a';
          ctx.fillRect(c.x + 4, c.y - 2, 5, 2);
          ctx.fillRect(c.x - 8, c.y + 4, 4, 2);
        } else if (t === 'sand') {
          // bintik tekstur pasir
          ctx.fillStyle = 'rgba(120, 90, 50, 0.16)';
          const seed = (gx * 31 + gy * 17) % 4;
          if (seed === 0) ctx.fillRect(c.x - 12, c.y - 3, 4, 2);
          if (seed === 1) ctx.fillRect(c.x + 8, c.y + 2, 4, 2);
          if (seed === 2) ctx.fillRect(c.x + 2, c.y - 7, 3, 2);
          if (seed === 3) ctx.fillRect(c.x - 6, c.y + 6, 3, 2);
        } else if (t === 'grass') {
          // tepian pulau: highlight atas + bayangan bawah saat adjacent ke sand
          const nSand =
            tileAt(gx, gy - 1) === 'sand' ||
            tileAt(gx, gy + 1) === 'sand' ||
            tileAt(gx - 1, gy) === 'sand' ||
            tileAt(gx + 1, gy) === 'sand';
          if (nSand) {
            ctx.fillStyle = 'rgba(181, 220, 92, 0.55)';
            ctx.beginPath();
            ctx.moveTo(c.x, c.y - TILE_H / 2 + 3);
            ctx.lineTo(c.x + TILE_W / 2 - 5, c.y - 1);
            ctx.lineTo(c.x, c.y + 2);
            ctx.lineTo(c.x - TILE_W / 2 + 5, c.y - 1);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(90, 130, 40, 0.28)';
            ctx.beginPath();
            ctx.moveTo(c.x, c.y + TILE_H / 2 - 4);
            ctx.lineTo(c.x + TILE_W / 2 - 6, c.y + 1);
            ctx.lineTo(c.x, c.y + 6);
            ctx.lineTo(c.x - TILE_W / 2 + 6, c.y + 1);
            ctx.closePath();
            ctx.fill();
          }
          // helai rumput kecil
          ctx.strokeStyle = 'rgba(60, 120, 30, 0.55)';
          ctx.lineWidth = 1;
          const gx2 = c.x - 8 + ((gx * 11 + gy * 7) % 16);
          const gy2 = c.y - 4 + ((gx * 5 + gy * 13) % 10);
          ctx.beginPath();
          ctx.moveTo(gx2, gy2);
          ctx.lineTo(gx2 - 1, gy2 - 4);
          ctx.moveTo(gx2 + 2, gy2);
          ctx.lineTo(gx2 + 3, gy2 - 5);
          ctx.stroke();
          // daisy putih/kuning mungil
          const fl = (gx * 17 + gy * 23) % 13;
          if (fl === 0) {
            ctx.fillStyle = '#fffdf5';
            ctx.beginPath(); ctx.arc(gx2 + 6, gy2 - 2, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.arc(gx2 + 6, gy2 - 2, 1, 0, Math.PI * 2); ctx.fill();
          } else if (fl === 5) {
            ctx.fillStyle = '#f9a8d4';
            ctx.beginPath(); ctx.arc(gx2 + 6, gy2 - 2, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde68a';
            ctx.beginPath(); ctx.arc(gx2 + 6, gy2 - 2, 0.8, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'water') {
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1;
          const w = Math.sin(this.timeNow * 2 + gx + gy) * 4;
          ctx.beginPath();
          ctx.moveTo(c.x - 12 + w, c.y);
          ctx.lineTo(c.x - 4 + w, c.y);
          ctx.stroke();
        }
      }
    }
  }

  private timeNow = 0;

  // ---------- OBJEK DUNIA ----------
  private drawWorld(state: RenderState) {
    const { ctx } = this;
    const drawables: Drawable[] = [];

    // helper proyeksi anchor objek
    const anchor = (gx: number, gy: number) => this.toScreen(gx, gy);

    for (const o of objects) {
      const w = o.w ?? 1;
      const h = o.h ?? 1;
      // anchor kustom atau tile depan-kanan (max x+y)
      const ax = o.anchorDx !== undefined ? o.gx + o.anchorDx : o.gx + w - 0.5;
      const ay = o.anchorDy !== undefined ? o.gy + o.anchorDy : o.gy + h - 0.5;
      const depth = o.gx + w - 1 + (o.gy + h - 1) + (o.anchorDy ?? h - 0.5);
      const p = anchor(ax, ay);

      drawables.push({
        depth,
        draw: (c) => {
          // contact shadow oval di bawah objek
          c.fillStyle = 'rgba(74, 46, 27, 0.22)';
          c.beginPath();
          c.ellipse(p.x, p.y + 4, w * TILE_W * 0.34, TILE_H * 0.3, 0, 0, Math.PI * 2);
          c.fill();
          this.drawObject(c, o.kind, p.x, p.y, o, w, h, state.time);
        },
      });
    }

    for (const o of specialObjects) {
      const p = anchor(o.gx + 0.5, o.gy + 0.5);
      drawables.push({
        depth: o.gx + o.gy,
        draw: (c) => {
          c.fillStyle = 'rgba(74, 46, 27, 0.2)';
          c.beginPath();
          c.ellipse(p.x, p.y + 4, TILE_W * 0.42, TILE_H * 0.34, 0, 0, Math.PI * 2);
          c.fill();
          // kilau sparkle di tile highlight bawah POI
          this.drawSparkle(c, p.x, p.y, state.time, o.id);
          this.drawSpecial(c, o.kind, p.x, p.y, o.id, state.time, state.visited.has(o.id.replace('profile-board', 'profile').replace('gift-pile', 'gift').replace('guestbook', 'rsvp')));
        },
      });
    }

    // POI floating pill labels + ring highlight
    for (const poi of pois) {
      const p = anchor(poi.gx + 0.5, poi.gy + 0.5);
      const visited = state.visited.has(poi.id);
      const isNear = state.nearestPoi?.id === poi.id;
      drawables.push({
        depth: poi.gx + poi.gy - 0.1,
        draw: (c) => this.drawPoiPill(c, p.x, p.y - 52, poi.label, visited, isNear, state.time),
      });
      drawables.push({
        depth: poi.gx + poi.gy - 0.05,
        draw: (c) => this.drawPoiRing(c, p.x, p.y, poi, visited, isNear, state.time),
      });
    }

    drawables.sort((a, b) => a.depth - b.depth);
    for (const d of drawables) d.draw(ctx);
  }

  private drawObject(
    ctx: CanvasRenderingContext2D,
    kind: string,
    x: number,
    y: number,
    o: { animal?: string; id: string },
    w: number,
    h: number,
    time: number,
  ) {
    switch (kind) {
      case 'joglo':
        this.drawJoglo(ctx, x, y, w, h);
        break;
      case 'house':
        this.drawHouse(ctx, x, y);
        break;
      case 'javanese-house':
        this.drawJavaneseHouse(ctx, x, y, w, h);
        break;
      case 'banana':
        this.drawBanana(ctx, x, y, time);
        break;
      case 'pelaminan':
        this.drawPelaminan(ctx, x, y, time);
        break;
      case 'fence':
        this.drawFence(ctx, x, y);
        break;
      case 'roof':
        this.drawRoof(ctx, x, y, w, h);
        break;
      case 'gate':
        this.drawGate(ctx, x, y);
        break;
      case 'tree':
        this.drawSpriteCentered(ctx, this.sprites.deco('tree'), x, y, 32 * SCALE, 40 * SCALE, 0, 40 * SCALE);
        break;
      case 'flower':
        this.drawSpriteCentered(ctx, this.sprites.deco('flower'), x, y, 12 * SCALE, 12 * SCALE, 0, 12 * SCALE);
        break;
      case 'lamp':
        this.drawSpriteCentered(ctx, this.sprites.deco('lamp'), x, y, 12 * SCALE, 26 * SCALE, 0, 26 * SCALE);
        break;
      case 'bush':
        this.drawSpriteCentered(ctx, this.sprites.deco('bush'), x, y, 16 * SCALE, 10 * SCALE, 0, 10 * SCALE);
        break;
      case 'pond':
        this.drawPond(ctx, x, y, w, h);
        break;
      case 'animal':
        this.drawAnimal(ctx, o.animal as 'goat' | 'cat' | 'chicken', x, y, time, o.id);
        break;
    }
  }

  private drawSpecial(
    ctx: CanvasRenderingContext2D,
    kind: string,
    x: number,
    y: number,
    id: string,
    time: number,
    visited: boolean,
  ) {
    if (kind === 'board') this.drawFlowerBoard(ctx, x, y, time, visited);
    else if (kind === 'giftpile') this.drawGiftPile(ctx, x, y, time, visited);
    else if (kind === 'guestbook') this.drawGuestBook(ctx, x, y, time, visited);
    void id;
  }

  // ---------- GAMBAR OBJEK ----------

  private drawJoglo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    // rumah joglo 3x2 tile — basis di (x,y) = pojok depan-kanan
    const bw = w * TILE_W * 0.9;
    const bh = h * TILE_H * 0.9;
    const baseX = x - bw / 2;
    const baseY = y;

    // dinding
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(baseX - bw * 0.32, baseY - bh * 0.55, bw * 0.64, bh * 0.55);
    // aksen dinding
    ctx.fillStyle = '#a06a45';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(baseX - bw * 0.32 + 4 + i * (bw * 0.15), baseY - bh * 0.55 + 4, bw * 0.08, bh * 0.4);
    }
    // pintu
    ctx.fillStyle = '#4a2c1a';
    ctx.fillRect(baseX - bw * 0.06, baseY - bh * 0.3, bw * 0.12, bh * 0.3);

    // atap joglo bertingkat (trapesium)
    const roofH = bh * 0.5;
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(baseX - bw * 0.5, baseY - bh * 0.55);
    ctx.lineTo(baseX, baseY - bh * 0.55 - roofH);
    ctx.lineTo(baseX + bw * 0.5, baseY - bh * 0.55);
    ctx.closePath();
    ctx.fill();
    // atap atas
    ctx.fillStyle = '#8f5a35';
    ctx.beginPath();
    ctx.moveTo(baseX - bw * 0.28, baseY - bh * 0.55 - roofH * 0.75);
    ctx.lineTo(baseX, baseY - bh * 0.55 - roofH * 1.25);
    ctx.lineTo(baseX + bw * 0.28, baseY - bh * 0.55 - roofH * 0.75);
    ctx.closePath();
    ctx.fill();
    // hiasan sudut atap
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(baseX - bw * 0.52, baseY - bh * 0.55 - 3, 6, 6);
    ctx.fillRect(baseX + bw * 0.52 - 6, baseY - bh * 0.55 - 3, 6, 6);

    // lonceng / payung kecil di puncak
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(baseX, baseY - bh * 0.55 - roofH * 1.3, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHouse(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const bw = TILE_W * 0.9;
    const bh = TILE_H * 1.6;
    const baseX = x - bw / 2;
    const baseY = y;

    // dinding
    ctx.fillStyle = '#d9b38c';
    ctx.fillRect(baseX - bw * 0.4, baseY - bh * 0.5, bw * 0.8, bh * 0.5);
    // jendela
    ctx.fillStyle = '#7cc4e8';
    ctx.fillRect(baseX - bw * 0.28, baseY - bh * 0.4, bw * 0.16, bh * 0.16);
    ctx.fillRect(baseX + bw * 0.12, baseY - bh * 0.4, bw * 0.16, bh * 0.16);
    // pintu
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(baseX - bw * 0.08, baseY - bh * 0.28, bw * 0.16, bh * 0.28);

    // atap genteng (segitiga)
    ctx.fillStyle = '#b0483a';
    ctx.beginPath();
    ctx.moveTo(baseX - bw * 0.55, baseY - bh * 0.5);
    ctx.lineTo(baseX, baseY - bh * 0.95);
    ctx.lineTo(baseX + bw * 0.55, baseY - bh * 0.5);
    ctx.closePath();
    ctx.fill();
    // ubin atap
    ctx.strokeStyle = '#8f352a';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(baseX - bw * 0.55 + bw * 0.55 * t, baseY - bh * 0.5);
      ctx.lineTo(baseX, baseY - bh * 0.95 + bh * 0.45 * t);
      ctx.stroke();
    }
  }

  private drawGate(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const bw = TILE_W * 1.2;
    const bh = TILE_H * 1.4;
    const baseX = x - bw / 2;
    const baseY = y;

    // tiang
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(baseX - bw * 0.45, baseY - bh, 8, bh);
    ctx.fillRect(baseX + bw * 0.45 - 8, baseY - bh, 8, bh);
    // balok
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(baseX - bw * 0.55, baseY - bh - 6, bw * 1.1, 8);
    // atap kecil
    ctx.fillStyle = '#b0483a';
    ctx.beginPath();
    ctx.moveTo(baseX - bw * 0.6, baseY - bh - 6);
    ctx.lineTo(baseX, baseY - bh - 20);
    ctx.lineTo(baseX + bw * 0.6, baseY - bh - 6);
    ctx.closePath();
    ctx.fill();
    // hiasan
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(baseX, baseY - bh - 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(baseX, baseY - bh - 10, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    const pw = w * TILE_W * 0.9;
    const ph = h * TILE_H * 0.9;
    ctx.fillStyle = '#5aa9d6';
    ctx.beginPath();
    ctx.ellipse(x, y - ph * 0.3, pw / 2, ph / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d8ab5';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.ellipse(x - pw * 0.15, y - ph * 0.35, pw * 0.15, ph * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFlowerBoard(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, visited: boolean) {
    // papan bingkai bunga — POI Profil
    const bw = TILE_W * 0.8;
    const bh = TILE_H * 1.5;
    const bob = Math.sin(time * 2) * 2;
    const baseX = x - bw / 2;
    const baseY = y - bh * 0.6 + bob;

    // kaki
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(baseX + bw * 0.15, baseY + bh * 0.4, 6, bh * 0.4);
    ctx.fillRect(baseX + bw * 0.85 - 6, baseY + bh * 0.4, 6, bh * 0.4);

    // papan
    ctx.fillStyle = '#a06a45';
    ctx.fillRect(baseX, baseY, bw, bh * 0.55);
    ctx.strokeStyle = '#4a2e1b';
    ctx.lineWidth = 3;
    ctx.strokeRect(baseX, baseY, bw, bh * 0.55);

    // bingkai bunga
    for (let i = 0; i < 8; i++) {
      const fx = baseX + 4 + i * (bw / 8);
      const fy = baseY + (i % 2 === 0 ? 0 : bh * 0.55);
      ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#fde68a';
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // ikon hati di papan
    ctx.fillStyle = visited ? '#10b981' : '#dc2626';
    const cx = x;
    const cy = baseY + bh * 0.27;
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♥', cx, cy);
    if (visited) {
      ctx.font = '16px serif';
      ctx.fillStyle = '#166534';
      ctx.fillText('✓', cx + bw * 0.3, baseY + bh * 0.1);
    }
  }

  private drawGiftPile(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, visited: boolean) {
    // tumpukan vertikal 3 kotak kado isometrik + outline cokelat hangat
    const bob = Math.sin(time * 2.5) * 1.5;
    const baseY = y - TILE_H * 0.4 + bob;
    const OL = '#4a2e1b';

    const box = (bw: number, bh: number, by: number, face: string, top: string, ribbon: string) => {
      // sisi kiri (lebih gelap)
      ctx.fillStyle = this.shade(face, -18);
      ctx.beginPath();
      ctx.moveTo(x - bw / 2, by);
      ctx.lineTo(x - bw / 2 + 8, by - 6);
      ctx.lineTo(x - bw / 2 + 8, by - bh - 6);
      ctx.lineTo(x - bw / 2, by - bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // muka depan
      ctx.fillStyle = face;
      ctx.fillRect(x - bw / 2 + 8, by - bh - 6, bw - 8, bh);
      ctx.strokeRect(x - bw / 2 + 8, by - bh - 6, bw - 8, bh);
      // tutup atas
      ctx.fillStyle = top;
      ctx.beginPath();
      ctx.moveTo(x - bw / 2, by - bh);
      ctx.lineTo(x - bw / 2 + 8, by - bh - 6);
      ctx.lineTo(x + bw / 2 - 8, by - bh - 6);
      ctx.lineTo(x + bw / 2, by - bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // pita vertikal + Horizontal
      ctx.fillStyle = ribbon;
      ctx.fillRect(x - 3, by - bh - 6, 6, bh);
      ctx.fillRect(x - bw / 2 + 8, by - bh - 3, bw - 8, 5);
      ctx.strokeStyle = OL;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 3, by - bh - 6, 6, bh);
    };

    // bawah: besar ivory + pita emas
    box(56, 26, baseY, '#f3e2bd', '#fbf0da', '#d89c56');
    // tengah: sedang cokelat-emas + pita marun
    box(44, 22, baseY - 30, '#d89c3c', '#e8b968', '#a32d2d');
    // atas: kecil merah tua + pita kuning
    box(32, 18, baseY - 50, '#b33030', '#cc4a3a', '#e8c454');

    // pita melayang
    ctx.strokeStyle = '#e8c454';
    ctx.lineWidth = 2;
    const w = Math.sin(time * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 4, baseY - 72);
    ctx.quadraticCurveTo(x - 12 + w, baseY - 80, x - 8 + w, baseY - 88);
    ctx.stroke();

    if (visited) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', x + 30, baseY - 60);
    }
  }

  private shade(hex: string, amt: number): string {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
    const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
    return `rgb(${r},${g},${b})`;
  }

  private drawAnimal(ctx: CanvasRenderingContext2D, kind: 'goat' | 'cat' | 'chicken' | 'duck', x: number, y: number, time: number, id: string) {
    const spr = this.sprites.animal(kind);
    const bob = Math.sin(time * 3 + id.length) * 1;
    ctx.drawImage(spr, 0, 0, spr.width, spr.height, x - (spr.width * SCALE) / 2, y - spr.height * SCALE + bob, spr.width * SCALE, spr.height * SCALE);
  }

  private drawSpriteCentered(
    ctx: CanvasRenderingContext2D,
    spr: HTMLCanvasElement,
    x: number,
    y: number,
    w: number,
    h: number,
    _ox: number,
    footOffset: number,
  ) {
    ctx.drawImage(spr, x - w / 2, y - footOffset * SCALE, w, h);
  }

  // ---------- ENTITY (player + NPC) ----------
  private drawEntities(state: RenderState) {
    const { ctx } = this;
    const drawables: Drawable[] = [];

    const addChar = (e: EntityState, palette: string) => {
      drawables.push({
        depth: e.x + e.y,
        draw: (c) => this.drawCharacter(c, e, palette),
      });
    };

    addChar(state.player, state.player.palette ?? 'player');
    for (const n of state.npcs) addChar(n, n.palette ?? 'guest1');
    for (const a of state.animals) {
      drawables.push({
        depth: a.x + a.y,
        draw: (c) => {
          const spr = this.sprites.animal(a.animal ?? 'cat');
          c.drawImage(spr, this.toScreen(a.x, a.y).x - (spr.width * SCALE) / 2, this.toScreen(a.x, a.y).y - spr.height * SCALE, spr.width * SCALE, spr.height * SCALE);
        },
      });
    }

    drawables.sort((a, b) => a.depth - b.depth);
    for (const d of drawables) d.draw(ctx);
  }

  private drawCharacter(ctx: CanvasRenderingContext2D, e: EntityState, palette: string) {
    const p = this.toScreen(e.x, e.y);
    const spr = this.sprites.character(palette as 'player', e.dir, e.frame);
    const w = spr.width * SCALE;
    const h = spr.height * SCALE;
    ctx.save();
    ctx.translate(p.x, p.y - h + TILE_H * 0.4);
    if (e.flip) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(spr, 0, 0, w, h);
    ctx.restore();
  }

  // ---------- POI PILL LABEL & RING ----------
  private poiColors: Record<string, string> = {
    profile: '#f472b6',
    gift: '#a78bfa',
    invitation: '#fbbf24',
    rsvp: '#34d399',
  };

  private drawPoiRing(ctx: CanvasRenderingContext2D, x: number, y: number, poi: Poi, visited: boolean, isNear: boolean, time: number) {
    const color = this.poiColors[poi.id] ?? '#fff';
    ctx.strokeStyle = visited ? 'rgba(255,255,255,0.45)' : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, poi.radius * TILE_W * 0.45, poi.radius * TILE_H * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!visited) {
      const pulse = (Math.sin(time * 4) + 1) / 2;
      ctx.globalAlpha = 0.35 + pulse * 0.4;
      ctx.beginPath();
      ctx.ellipse(x, y, (poi.radius * TILE_W * 0.45) * (1 + pulse * 0.15), (poi.radius * TILE_H * 0.45) * (1 + pulse * 0.15), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (isNear && !visited) {
      // kilau lembut di bawah pemain saat dekat
      const pulse = (Math.sin(time * 5) + 1) / 2;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.12 + pulse * 0.1;
      ctx.beginPath();
      ctx.ellipse(x, y, poi.radius * TILE_W * 0.4, poi.radius * TILE_H * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drawPoiPill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, visited: boolean, isNear: boolean, time: number) {
    const bob = Math.sin(time * 2.4 + x * 0.05) * 3;
    const yy = y + bob;
    const scale = isNear ? 1.12 : 1;

    ctx.font = '600 13px Montserrat, sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = tw + 34;
    const ph = 26;
    // clamp horizontal agar label tidak terpotong di tepi layar
    const cx = Math.min(Math.max(x, pw / 2 + 8), this.viewW - pw / 2 - 8);

    ctx.save();
    ctx.translate(cx, yy);
    ctx.scale(scale, scale);

    // shadow halus
    ctx.fillStyle = 'rgba(74, 46, 27, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, ph / 2 + 3, pw / 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // pill krem hangat
    ctx.fillStyle = visited ? 'rgba(246, 237, 216, 0.9)' : 'rgba(246, 237, 216, 0.96)';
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
    ctx.arc(-pw / 2 + 15, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    if (visited) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-pw / 2 + 12.5, 0);
      ctx.lineTo(-pw / 2 + 14.5, 2);
      ctx.lineTo(-pw / 2 + 17.5, -2.5);
      ctx.stroke();
    } else {
      // glow saat dekat
      if (isNear) {
        ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
        ctx.beginPath();
        ctx.arc(-pw / 2 + 15, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#5c4330';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, -pw / 2 + 26, 1);
    ctx.restore();
  }

  private poiColorFor(label: string): string {
    if (label.includes('Profil')) return '#ec4899';
    if (label.includes('Amplop') || label.includes('Gift')) return '#8b5cf6';
    if (label.includes('Undangan') || label.includes('Invitation')) return '#f59e0b';
    return '#10b981';
  }

  // ---------- SPARKLE ----------
  private drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, id: string) {
    const seed = id.length * 7;
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.9 + i * 0.7 + seed * 0.01) % 2.4;
      if (t > 1.6) continue;
      const a = Math.sin((t / 1.6) * Math.PI);
      const sx = x - 24 + ((seed * (i + 3) * 13) % 48);
      const sy = y - 10 + ((seed * (i + 5) * 7) % 22);
      ctx.strokeStyle = `rgba(255, 235, 150, ${a * 0.9})`;
      ctx.lineWidth = 1.5;
      const s = 3 + a * 3;
      ctx.beginPath();
      ctx.moveTo(sx - s, sy); ctx.lineTo(sx + s, sy);
      ctx.moveTo(sx, sy - s); ctx.lineTo(sx, sy + s);
      ctx.stroke();
    }
  }

  // ---------- OBJEK BARU: RUMAH JAWA, PISANG, BUKU TAMU ----------
  private drawJavaneseHouse(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    // rumah tradisional Jawa foreground: joglo kecil + pagar bambu + pisang
    const bw = w * TILE_W * 0.95;
    const baseX = x - bw / 2;
    const baseY = y;
    const wallH = TILE_H * 1.5;

    // contact-friendly: dinding plester krem + balok kayu
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(baseX - bw * 0.36, baseY - wallH, bw * 0.72, wallH);
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(baseX - bw * 0.36, baseY - wallH, bw * 0.72, 6); // balok atas
    ctx.fillRect(baseX - bw * 0.36, baseY - 8, bw * 0.72, 8); // balok bawah
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(baseX - bw * 0.3 + i * bw * 0.17, baseY - wallH + 8, 5, wallH - 16);
    }
    // jendela anyaman
    ctx.fillStyle = '#d9c9a8';
    ctx.fillRect(baseX - bw * 0.22, baseY - wallH * 0.62, bw * 0.16, wallH * 0.3);
    ctx.fillRect(baseX + bw * 0.06, baseY - wallH * 0.62, bw * 0.16, wallH * 0.3);
    // pintu
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(baseX - bw * 0.07, baseY - wallH * 0.42, bw * 0.14, wallH * 0.42);

    // atap genteng terakota berlapis (pelana/joglo mini)
    const roofH = TILE_H * 1.15;
    ctx.fillStyle = '#b0483a';
    ctx.beginPath();
    ctx.moveTo(baseX - bw * 0.48, baseY - wallH);
    ctx.lineTo(baseX - bw * 0.18, baseY - wallH - roofH);
    ctx.lineTo(baseX + bw * 0.18, baseY - wallH - roofH);
    ctx.lineTo(baseX + bw * 0.48, baseY - wallH);
    ctx.closePath();
    ctx.fill();
    // layer atap
    ctx.strokeStyle = '#8f352a';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      const lx = baseX - bw * 0.48 + bw * 0.96 * t;
      ctx.beginPath();
      ctx.moveTo(lx, baseY - wallH);
      ctx.lineTo(baseX + (lx - baseX) * 0.35, baseY - wallH - roofH * 0.85);
      ctx.stroke();
    }
    // ujung atap
    ctx.fillStyle = '#7a2e22';
    ctx.fillRect(baseX - bw * 0.5, baseY - wallH - 2, 8, 8);
    ctx.fillRect(baseX + bw * 0.5 - 8, baseY - wallH - 2, 8, 8);

    // pagar bambu di depan
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12 - 3, baseY + 4);
      ctx.lineTo(x + i * 12 - 3, baseY - 16);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 40, baseY - 8);
    ctx.lineTo(x + 40, baseY - 8);
    ctx.moveTo(x - 40, baseY - 2);
    ctx.lineTo(x + 40, baseY - 2);
    ctx.stroke();

    void h;
  }

  private drawBanana(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
    // pohon pisang/palem tropis
    const sway = Math.sin(time * 1.4 + x * 0.1) * 3;
    // batang
    ctx.strokeStyle = '#7a8a3a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.4, y - TILE_H * 2.2, x + sway, y - TILE_H * 3.4);
    ctx.stroke();
    // daun pisang menjuntai
    const leafColors = ['#4a9e3f', '#3d8a35', '#5cb34a'];
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.15 - (i / 5) * Math.PI * 0.9 + sway * 0.01;
      const lx = x + sway + Math.cos(ang) * TILE_W * 1.1;
      const ly = y - TILE_H * 3.4 + Math.sin(ang) * TILE_H * 1.4 + 14;
      ctx.fillStyle = leafColors[i % 3];
      ctx.beginPath();
      ctx.ellipse((x + sway + lx) / 2, (y - TILE_H * 3.4 + ly) / 2, TILE_W * 0.55, TILE_H * 0.5, ang * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // setandan pisang kecil
    ctx.fillStyle = '#f4d03f';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x + sway - 8 + i * 5, y - TILE_H * 2.6 + (i % 2) * 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPelaminan(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
    // pendopo pelaminan: panggung + tiang + atap + karangan bunga + payung
    const sway = Math.sin(time * 1.8) * 2;
    const baseY = y;
    // panggung
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(x - 34, baseY - 10, 68, 10);
    ctx.fillStyle = '#a87f1e';
    ctx.fillRect(x - 34, baseY - 4, 68, 4);
    // tiang
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(x - 30, baseY - 70, 6, 62);
    ctx.fillRect(x + 24, baseY - 70, 6, 62);
    ctx.strokeStyle = '#4a2e1b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 30, baseY - 70, 6, 62);
    ctx.strokeRect(x + 24, baseY - 70, 6, 62);
    // atap pelana terakota
    ctx.fillStyle = '#b0483a';
    ctx.beginPath();
    ctx.moveTo(x - 42, baseY - 70);
    ctx.lineTo(x - 14, baseY - 96);
    ctx.lineTo(x + 14, baseY - 96);
    ctx.lineTo(x + 42, baseY - 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8f352a';
    ctx.beginPath();
    ctx.moveTo(x - 30, baseY - 72);
    ctx.lineTo(x - 10, baseY - 88);
    ctx.lineTo(x + 10, baseY - 88);
    ctx.lineTo(x + 30, baseY - 72);
    ctx.closePath();
    ctx.fill();
    // payung kecil di puncak
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(x + sway * 0.3, baseY - 100, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x + sway * 0.3 - 1, baseY - 108, 2, 10);
    // kerudung/curtain samping
    ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
    ctx.fillRect(x - 28, baseY - 66, 8, 56);
    ctx.fillRect(x + 20, baseY - 66, 8, 56);
    // karangan bunga di depan panggung
    for (const fx of [-22, 0, 22]) {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(x + fx, baseY - 16 + Math.sin(time * 2 + fx) * 1.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x + fx, baseY - 16 + Math.sin(time * 2 + fx) * 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawGuestBook(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, visited: boolean) {
    // meja kayu isometrik + taplak batik teal + buku tamu + pena
    const bob = Math.sin(time * 2 + x) * 1.2;
    const baseY = y - bob;
    const OL = '#4a2e1b';

    // taplak batik teal menutupi atas meja (lid + lipatan depan)
    ctx.fillStyle = '#427568'; // lipatan bawah
    ctx.beginPath();
    ctx.moveTo(x - 38, baseY - 22);
    ctx.lineTo(x - 30, baseY - 30);
    ctx.lineTo(x + 30, baseY - 30);
    ctx.lineTo(x + 38, baseY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c9b8a'; // bidang taplak
    ctx.beginPath();
    ctx.moveTo(x - 34, baseY - 26);
    ctx.lineTo(x - 26, baseY - 34);
    ctx.lineTo(x + 26, baseY - 34);
    ctx.lineTo(x + 34, baseY - 26);
    ctx.closePath();
    ctx.fill();
    // motif batik garis + lis emas
    ctx.strokeStyle = '#d9bc7e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 20, baseY - 31); ctx.lineTo(x - 12, baseY - 29);
    ctx.moveTo(x - 4, baseY - 32); ctx.lineTo(x + 4, baseY - 30);
    ctx.moveTo(x + 12, baseY - 31); ctx.lineTo(x + 20, baseY - 29);
    ctx.stroke();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 34, baseY - 26);
    ctx.lineTo(x - 26, baseY - 34);
    ctx.lineTo(x + 26, baseY - 34);
    ctx.lineTo(x + 34, baseY - 26);
    ctx.stroke();

    // buku tamu terbuka di atas taplak
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(x - 18, baseY - 34);
    ctx.quadraticCurveTo(x, baseY - 42, x + 18, baseY - 34);
    ctx.lineTo(x + 18, baseY - 27);
    ctx.quadraticCurveTo(x, baseY - 35, x - 18, baseY - 27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // garis tulisan
    ctx.strokeStyle = '#b8a888';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 13, baseY - 32); ctx.lineTo(x - 2, baseY - 33);
    ctx.moveTo(x + 2, baseY - 33); ctx.lineTo(x + 13, baseY - 32);
    ctx.moveTo(x - 13, baseY - 29); ctx.lineTo(x - 4, baseY - 30);
    ctx.moveTo(x + 4, baseY - 30); ctx.lineTo(x + 13, baseY - 29);
    ctx.stroke();
    // pena
    ctx.strokeStyle = '#4a2c1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 22, baseY - 36);
    ctx.lineTo(x + 28, baseY - 44);
    ctx.stroke();
    // hiasan kecil: lilin/lampion
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x - 26, baseY - 38, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1;
    ctx.stroke();

    // kaki meja kayu
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(x - 32, baseY - 14, 6, 16);
    ctx.fillRect(x + 26, baseY - 14, 6, 16);
    ctx.strokeStyle = OL;
    ctx.strokeRect(x - 32, baseY - 14, 6, 16);
    ctx.strokeRect(x + 26, baseY - 14, 6, 16);

    if (visited) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', x + 30, baseY - 40);
    }
  }

  private drawFence(ctx: CanvasRenderingContext2D, x: number, y: number) {
    // pagar kayu vertikal rustic
    const OL = '#4a2e1b';
    ctx.strokeStyle = '#a86d3e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y - 2);
      ctx.lineTo(x + dx + 2, y - 26);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 8);
    ctx.lineTo(x + 18, y - 10);
    ctx.moveTo(x - 18, y - 18);
    ctx.lineTo(x + 18, y - 20);
    ctx.stroke();
    // bayangan tiang
    ctx.strokeStyle = '#7d4d28';
    ctx.lineWidth = 1.5;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(x + dx + 3, y - 3);
      ctx.lineTo(x + dx + 5, y - 24);
      ctx.stroke();
    }
    void OL;
  }

  private drawRoof(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    // potongan atap genteng terakota foreground (besar, menggantung dari atas layar)
    const bw = w * TILE_W * 1.15;
    const bh = h * TILE_H * 3.4;
    const cx = x;
    const topY = y - bh * 0.9;
    const OL = '#4a2e1b';

    // bubungan krem
    ctx.fillStyle = '#ead5b0';
    ctx.fillRect(cx - bw * 0.5, topY, bw, 10);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - bw * 0.5, topY, bw, 10);

    // badan atap: dua bidang miring
    ctx.fillStyle = '#c85a32';
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.52, topY + 10);
    ctx.lineTo(cx, topY + bh * 0.55);
    ctx.lineTo(cx, topY + bh * 0.75);
    ctx.lineTo(cx - bw * 0.52, topY + bh * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#de7246'; // highlight kiri-atas
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.52, topY + 10);
    ctx.lineTo(cx - bw * 0.2, topY + bh * 0.42);
    ctx.lineTo(cx - bw * 0.2, topY + bh * 0.58);
    ctx.lineTo(cx - bw * 0.52, topY + bh * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b04a28'; // bidang kanan lebih gelap
    ctx.beginPath();
    ctx.moveTo(cx, topY + bh * 0.55);
    ctx.lineTo(cx + bw * 0.52, topY + 10);
    ctx.lineTo(cx + bw * 0.52, topY + bh * 0.2);
    ctx.lineTo(cx, topY + bh * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // baris genteng
    ctx.strokeStyle = '#9b3f1f';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(cx - bw * 0.52 + bw * 0.52 * t, topY + 10 + bh * 0.1 * t);
      ctx.lineTo(cx - bw * 0.52 * (1 - t) * 0 + (cx - bw * 0.52) * (1 - t) + cx * t, topY + bh * (0.2 + 0.35 * t));
      ctx.stroke();
    }
    // ujung atap kanan
    ctx.fillStyle = '#9b3f1f';
    ctx.beginPath();
    ctx.moveTo(cx + bw * 0.52, topY + 10);
    ctx.lineTo(cx + bw * 0.62, topY + 26);
    ctx.lineTo(cx + bw * 0.52, topY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

