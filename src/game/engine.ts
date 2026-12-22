// ============================================================
//  Engine: game loop, pergerakan player/ambient, collision,
//  interaksi — world-space PIXEL (bukan tile grid)
// ============================================================

import { Renderer, RenderState, PlayerState, AmbientState } from './renderer';
import { Input } from './input';
import { Interaction } from './interaction';
import { GameAudio } from './audio';
import {
  WORLD_W,
  WORLD_H,
  WORLD_MARGIN,
  SPAWN,
  colliders,
  ambient as ambientDefs,
  pois,
} from './map';
import { Dir } from './sprites';

const SPEED = 150; // px dunia per detik

export interface EngineHooks {
  onProximity: (poiId: string | null, label: string | null) => void;
  onInteract: (modal: 'invitation' | 'profile' | 'gift' | 'rsvp' | 'wishes') => void;
  onProgress: (visited: number, total: number, done: boolean) => void;
}

interface AmbientStateFull extends AmbientState {
  tx: number;
  ty: number;
  wait: number;
  speed: number;
  homeX: number;
  homeY: number;
  roam: number;
}

export class Engine {
  private renderer: Renderer;
  private input: Input;
  private interaction = new Interaction();
  audio = new GameAudio();
  private hooks: EngineHooks;

  private player: PlayerState & { animT: number; stepT: number } = {
    x: SPAWN.x, y: SPAWN.y, dir: 'down', frame: 0, moving: false,
    animT: 0, stepT: 0, gender: 'male',
  };
  private ambientStates = new Map<string, AmbientStateFull>();
  private time = 0;
  private raf = 0;
  private last = 0;
  private nearestPoiId: string | null = null;
  private running = false;

  constructor(canvas: HTMLCanvasElement, joystick: HTMLElement, knob: HTMLElement, hooks: EngineHooks) {
    this.renderer = new Renderer(canvas);
    this.input = new Input(joystick, knob);
    this.hooks = hooks;
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());

    // init ambient states (hewan dengan wander kecil)
    for (const a of ambientDefs) {
      this.ambientStates.set(a.id, {
        id: a.id,
        x: a.x, y: a.y, dir: 'down', frame: 0, moving: false,
        animal: a.animal, w: a.w, phase: a.phase,
        tx: a.x, ty: a.y, wait: 1 + Math.random() * 3,
        speed: a.speed, homeX: a.x, homeY: a.y, roam: a.roam,
      });
    }

    this.input.onInteract(() => this.tryInteract());
    this.input.bindTap(canvas);

    // tap langsung pada pill label / objek POI
    let downX = 0;
    let downY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    canvas.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 14) return; // bukan tap
      const hit = this.poiAtScreen(e.clientX, e.clientY);
      if (hit) {
        this.audio.sfx('open');
        this.hooks.onInteract(hit.modal);
      }
    });
  }

  private poiAtScreen(clientX: number, clientY: number) {
    const rect = this.renderer.viewRect();
    const cx = (clientX - rect.left) / this.renderer.zoom;
    const cy = (clientY - rect.top) / this.renderer.zoom;
    for (const poi of pois) {
      const p = this.renderer.worldToScreen(poi.x, poi.y);
      // area pill (di atas objek) + ring di tanah
      if (Math.abs(cx - p.x) < 120 && cy > p.y - poi.objH - (poi.labelLift ?? 0) - 70 && cy < p.y + 40) return poi;
    }
    return null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    this.emitProgress();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  get visited() {
    return this.interaction.visited;
  }

  markVisited(id: string) {
    const isNew = this.interaction.markVisited(id);
    this.emitProgress();
    if (isNew) this.audio.sfx('discover');
  }

  private emitProgress() {
    const p = this.interaction.progress;
    this.hooks.onProgress(p.visited, p.total, p.done);
  }

  private tryInteract() {
    const poi = this.interaction.nearest(this.player.x, this.player.y);
    if (poi) {
      this.audio.sfx('open');
      this.hooks.onInteract(poi.modal);
    }
  }

  // Dipanggil dari character select (Pria/Wanita)
  setPlayerPalette(p: 'player' | 'playerF') {
    this.player.gender = p === 'playerF' ? 'female' : 'male';
  }

  // Dipanggil main.ts saat modal dibuka lewat quick menu
  visitByModal(modal: string) {
    const map: Record<string, string> = {
      invitation: 'invitation',
      profile: 'profile',
      gift: 'gift',
      rsvp: 'rsvp',
      wishes: 'wishes',
    };
    if (map[modal]) this.markVisited(map[modal]);
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.time += dt;

    this.updatePlayer(dt);
    this.updateAmbient(dt);
    this.updateCameraAndRender();
    this.checkPoi();

    this.raf = requestAnimationFrame(this.loop);
  };

  private updatePlayer(dt: number) {
    const ax = this.input.axis();
    const p = this.player;
    const moving = Math.hypot(ax.x, ax.y) > 0.05;

    if (moving) {
      const len = Math.hypot(ax.x, ax.y) || 1;
      const vx = (ax.x / len) * SPEED * dt;
      const vy = (ax.y / len) * SPEED * dt;

      if (Math.abs(ax.x) > Math.abs(ax.y)) {
        p.dir = 'side';
        p.flip = ax.x < 0;
      } else {
        p.dir = ax.y < 0 ? 'up' : 'down';
        p.flip = false;
      }

      const nx = p.x + vx;
      if (!this.collides(nx, p.y)) p.x = nx;
      const ny = p.y + vy;
      if (!this.collides(p.x, ny)) p.y = ny;

      p.x = Math.max(WORLD_MARGIN, Math.min(WORLD_W - WORLD_MARGIN, p.x));
      p.y = Math.max(WORLD_MARGIN, Math.min(WORLD_H - WORLD_MARGIN, p.y));

      p.animT += dt;
      p.frame = Math.floor(p.animT * 7) % 3;
      p.stepT += dt;
      if (p.stepT > 0.36) {
        p.stepT = 0;
        this.audio.sfx('step');
      }
    } else {
      p.frame = 1;
    }
    p.moving = moving;
  }

  private collides(x: number, y: number): boolean {
    for (const c of colliders) {
      const dx = x - c.x;
      const dy = (y - c.y) * 1.6; // collider vertikal lebih ketat (iso feel)
      if (dx * dx + dy * dy < c.r * c.r) return true;
    }
    return false;
  }

  private updateAmbient(dt: number) {
    for (const [, n] of this.ambientStates) {
      if (n.wait > 0) {
        n.wait -= dt;
        n.moving = false;
        continue;
      }
      const dx = n.tx - n.x;
      const dy = n.ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * n.roam;
        n.tx = n.homeX + Math.cos(ang) * r;
        n.ty = n.homeY + Math.sin(ang) * r * 0.6;
        n.wait = 1.5 + Math.random() * 3.5;
        continue;
      }
      const sp = n.speed * dt;
      const nx = n.x + (dx / d) * sp;
      const ny = n.y + (dy / d) * sp * 0.6;
      n.x = nx;
      n.y = ny;
      n.moving = true;
      n.flip = dx < 0;
      n.dir = Math.abs(dx) > Math.abs(dy) ? 'side' : dy < 0 ? 'up' : 'down';
    }
  }

  private updateCameraAndRender() {
    this.renderer.updateCamera(this.player.x, this.player.y);

    const state: RenderState = {
      player: { ...this.player },
      ambient: [...this.ambientStates.values()].map((n) => ({
        id: n.id,
        x: n.x, y: n.y, dir: n.dir, frame: n.frame, moving: n.moving,
        animal: n.animal, w: n.w, phase: n.phase, flip: n.flip,
      })),
      time: this.time,
      nearestPoi: this.interaction.nearest(this.player.x, this.player.y),
      visited: this.interaction.visited,
    };
    this.renderer.render(state);
  }

  private checkPoi() {
    const poi = this.interaction.nearest(this.player.x, this.player.y);
    const id = poi ? poi.id : null;
    const label = poi ? poi.label : null;
    if (id !== this.nearestPoiId) {
      this.nearestPoiId = id;
      this.hooks.onProximity(id, label);
    }
  }
}
