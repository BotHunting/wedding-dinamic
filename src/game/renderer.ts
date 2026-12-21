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
  palette?: 'player' | 'bride' | 'guest1' | 'guest2' | 'guest3';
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

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites = new Sprites();
  camX = 0;
  camY = 0;
  viewW = 0;
  viewH = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = this.viewW * dpr;
    this.canvas.height = this.viewH * dpr;
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // proyeksi iso: grid -> layar (sebelum kamera)
  private iso(gx: number, gy: number): { x: number; y: number } {
    return {
      x: (gx - gy) * (TILE_W / 2),
      y: (gx + gy) * (TILE_H / 2),
    };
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

        if (t === 'path') {
          ctx.fillStyle = '#cbb894';
        } else if (t === 'water') {
          ctx.fillStyle = '#7cc4e8';
        } else if (t === 'flower') {
          ctx.fillStyle = '#8fd07a';
        } else {
          // variasi rumput halus
          const v = (gx * 7 + gy * 13) % 5;
          ctx.fillStyle = v === 0 ? '#7ec96f' : v === 1 ? '#74bd64' : '#79c269';
        }
        ctx.fill();

        // tekstur pixel di atas tile
        if (t === 'grass' || t === 'flower') {
          ctx.fillStyle = 'rgba(0,0,0,0.05)';
          const seed = (gx * 31 + gy * 17) % 4;
          if (seed === 0) ctx.fillRect(c.x - 10, c.y - 2, 3, 3);
          if (seed === 1) ctx.fillRect(c.x + 6, c.y + 3, 3, 3);
          if (seed === 2) ctx.fillRect(c.x + 2, c.y - 6, 2, 2);
        } else if (t === 'path') {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(c.x - 12 + ((gx + gy) % 3) * 8, c.y - 2, 4, 2);
          ctx.fillRect(c.x - 6 - ((gx * gy) % 3) * 5, c.y + 4, 4, 2);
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
      // anchor di tile depan-kanan (max x+y)
      const ax = o.gx + w - 0.5;
      const ay = o.gy + h - 0.5;
      const depth = o.gx + w - 1 + (o.gy + h - 1);
      const p = anchor(ax, ay);

      drawables.push({
        depth,
        draw: (c) => this.drawObject(c, o.kind, p.x, p.y, o, w, h, state.time),
      });
    }

    for (const o of specialObjects) {
      const p = anchor(o.gx + 0.5, o.gy + 0.5);
      drawables.push({
        depth: o.gx + o.gy,
        draw: (c) => this.drawSpecial(c, o.kind, p.x, p.y, o.id, state.time, state.visited.has(o.id.replace('profile-board', 'profile').replace('gift-pile', 'gift'))),
      });
    }

    // POI marker melayang
    for (const poi of pois) {
      const p = anchor(poi.gx + 0.5, poi.gy + 0.5);
      const visited = state.visited.has(poi.id);
      const isNear = state.nearestPoi?.id === poi.id;
      drawables.push({
        depth: poi.gx + poi.gy - 0.1,
        draw: (c) => this.drawPoiMarker(c, p.x, p.y - 30, poi, visited, isNear, state.time),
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
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 4;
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
    const bob = Math.sin(time * 2.5) * 1.5;
    const baseY = y - TILE_H * 0.5 + bob;

    // kado bawah (besar)
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(x - 22, baseY - 22, 44, 26);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(x - 22, baseY - 22, 44, 6);
    // pita
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x - 3, baseY - 22, 6, 26);

    // kado atas (kecil)
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(x - 14, baseY - 38, 28, 18);
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(x - 14, baseY - 38, 28, 5);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x - 2, baseY - 38, 4, 18);

    // pita melayang
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    const w = Math.sin(time * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 6, baseY - 40);
    ctx.quadraticCurveTo(x - 12 + w, baseY - 48, x - 8 + w, baseY - 54);
    ctx.stroke();

    if (visited) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', x + 24, baseY - 30);
    }
  }

  private drawAnimal(ctx: CanvasRenderingContext2D, kind: 'goat' | 'cat' | 'chicken', x: number, y: number, time: number, id: string) {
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

    addChar(state.player, 'player');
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

  // ---------- POI MARKER ----------
  private poiColors: Record<string, string> = {
    profile: '#f472b6',
    gift: '#a78bfa',
    invitation: '#fbbf24',
    rsvp: '#34d399',
  };
  private poiIcons: Record<string, string> = {
    profile: '♥',
    gift: '🎁',
    invitation: '💍',
    rsvp: '💌',
  };

  private drawPoiMarker(ctx: CanvasRenderingContext2D, x: number, y: number, poi: Poi, visited: boolean, isNear: boolean, time: number) {
    const color = this.poiColors[poi.id] ?? '#fff';
    const bob = Math.sin(time * 3 + poi.gx) * 4;
    const yy = y + bob;

    // ring di tanah
    const gp = this.toScreen(poi.gx + 0.5, poi.gy + 0.5);
    ctx.strokeStyle = visited ? 'rgba(255,255,255,0.5)' : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(gp.x, gp.y, poi.radius * TILE_W * 0.45, poi.radius * TILE_H * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!visited) {
      const pulse = (Math.sin(time * 4) + 1) / 2;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.4 + pulse * 0.4;
      ctx.beginPath();
      ctx.ellipse(gp.x, gp.y, (poi.radius * TILE_W * 0.45) * (1 + pulse * 0.15), (poi.radius * TILE_H * 0.45) * (1 + pulse * 0.15), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // bubble marker
    ctx.fillStyle = visited ? '#9ca3af' : color;
    ctx.beginPath();
    ctx.arc(x, yy, isNear ? 16 : 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '15px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.poiIcons[poi.id] ?? '★', x, yy + 1);


    if (visited) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('✓', x + 10, yy - 10);
    }
    if (isNear && !visited) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Montserrat, sans-serif';
      ctx.fillText('!', x, yy - 22);
    }
  }
}

