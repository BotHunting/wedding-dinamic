// ============================================================
//  Engine: game loop, pergerakan player/NPC, collision, interaksi
// ============================================================

import { Renderer, RenderState, EntityState } from './renderer';
import { Input } from './input';
import { Interaction } from './interaction';
import { GameAudio } from './audio';
import { MAP_W, MAP_H, SPAWN, isBlocked, npcs, gridToWorld, pois } from './map';
import { Dir } from './sprites';

const SPEED = 4.2; // tile per detik
const NPC_WANDER_RADIUS = 2.2;

export interface EngineHooks {
  onProximity: (poiId: string | null, label: string | null) => void;
  onInteract: (modal: 'invitation' | 'profile' | 'gift' | 'rsvp') => void;
  onProgress: (visited: number, total: number, done: boolean) => void;
}

export class Engine {
  private renderer: Renderer;
  private input: Input;
  private interaction = new Interaction();
  audio = new GameAudio();
  private hooks: EngineHooks;

  private player = { x: SPAWN.gx + 0.5, y: SPAWN.gy + 0.5, dir: 'down' as Dir, frame: 0, moving: false, animT: 0, stepT: 0 };
  private npcStates = new Map<string, EntityState & { tx: number; ty: number; wait: number; speed: number; palette: string }>();
  private time = 0;
  private raf = 0;
  private last = 0;
  private nearestPoiId: string | null = null;
  private running = false;
  private playerPalette: 'player' | 'playerF' = 'player';

  constructor(canvas: HTMLCanvasElement, joystick: HTMLElement, knob: HTMLElement, hooks: EngineHooks) {
    this.renderer = new Renderer(canvas);
    this.input = new Input(joystick, knob);
    this.hooks = hooks;
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());

    // init NPC states
    for (const n of npcs) {
      const w = gridToWorld(n.gx, n.gy);
      this.npcStates.set(n.id, {
        x: w.x, y: w.y, dir: 'down', frame: 0, moving: false,
        tx: w.x, ty: w.y, wait: n.wait, speed: n.speed, palette: n.palette,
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
    // koordinat client (css px) -> logical viewport (css / zoom)
    const cx = (clientX - rect.left) / this.renderer.zoom;
    const cy = (clientY - rect.top) / this.renderer.zoom;
    for (const poi of pois) {
      const p = this.renderer.worldToScreen(poi.gx + 0.5, poi.gy + 0.5);
      // area pill (di atas objek) + ring di tanah
      if (Math.abs(cx - p.x) < 90 && cy > p.y - 90 && cy < p.y + 24) return poi;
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
    this.playerPalette = p;
  }

  // Dipanggil main.ts saat modal dibuka lewat quick menu
  // (tetap menandai visited)
  visitByModal(modal: string) {
    const map: Record<string, string> = {
      invitation: 'invitation',
      profile: 'profile',
      gift: 'gift',
      rsvp: 'rsvp',
    };
    if (map[modal]) this.markVisited(map[modal]);
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.time += dt;

    this.updatePlayer(dt);
    this.updateNpcs(dt);
    this.updateCameraAndRender();
    this.checkPoi();

    this.raf = requestAnimationFrame(this.loop);
  };

  private updatePlayer(dt: number) {
    const ax = this.input.axis();
    const p = this.player;
    const moving = Math.hypot(ax.x, ax.y) > 0.05;

    // arah iso: input x = kanan-timur, y = depan-barat
    // dalam grid iso, gerakan "atas" (W) = gy berkurang, "kanan" (D) = gx bertambah
    let dx = ax.x;
    let dy = ax.y;

    if (moving) {
      // tentukan arah sprite
      if (Math.abs(dx) > Math.abs(dy)) {
        p.dir = 'side';
        (p as { flip?: boolean }).flip = dx < 0;
      } else {
        p.dir = dy < 0 ? 'up' : 'down';
        (p as { flip?: boolean }).flip = false;
      }

      // gerak dengan collision per-tile (axis-separated)
      const len = Math.hypot(dx, dy) || 1;
      const vx = (dx / len) * SPEED * dt;
      const vy = (dy / len) * SPEED * dt;

      // coba gerak x lalu y
      const nx = p.x + vx;
      if (!this.collides(nx, p.y)) p.x = nx;
      const ny = p.y + vy;
      if (!this.collides(p.x, ny)) p.y = ny;

      // clamp ke map
      p.x = Math.max(0.6, Math.min(MAP_W - 0.4, p.x));
      p.y = Math.max(0.6, Math.min(MAP_H - 0.4, p.y));

      p.animT += dt;
      p.frame = Math.floor(p.animT * 6) % 2;
      p.stepT += dt;
      if (p.stepT > 0.38) {
        p.stepT = 0;
        this.audio.sfx('step');
      }
    } else {
      p.moving = false;
      p.frame = 0;
    }
    p.moving = moving;
  }

  private collides(x: number, y: number): boolean {
    // cek tile di sekitar kaki (radius ~0.3 tile)
    const r = 0.28;
    const tiles = [
      [x - r, y - r], [x + r, y - r],
      [x - r, y + r], [x + r, y + r],
      [x, y],
    ];
    for (const [tx, ty] of tiles) {
      if (isBlocked(Math.floor(tx), Math.floor(ty))) return true;
    }
    return false;
  }

  private updateNpcs(dt: number) {
    for (const [, n] of this.npcStates) {
      if (n.wait > 0) {
        n.wait -= dt;
        n.moving = false;
        n.frame = 0;
        continue;
      }
      const dx = n.tx - n.x;
      const dy = n.ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.08) {
        // pilih target baru di sekitar spawn awal
        const base = npcs.find((np) => this.npcStates.get(np.id) === n);
        const home = base ? { x: base.gx + 0.5, y: base.gy + 0.5 } : { x: n.x, y: n.y };
        n.tx = home.x + (Math.random() - 0.5) * NPC_WANDER_RADIUS * 2;
        n.ty = home.y + (Math.random() - 0.5) * NPC_WANDER_RADIUS * 2;
        // jangan ke tile blocked
        if (isBlocked(Math.floor(n.tx), Math.floor(n.ty))) {
          n.tx = home.x;
          n.ty = home.y;
        }
        n.wait = 1 + Math.random() * 3;
        continue;
      }
      const sp = n.speed * dt;
      const nx = n.x + (dx / d) * sp;
      const ny = n.y + (dy / d) * sp;
      if (!this.collides(nx, n.y)) n.x = nx;
      if (!this.collides(n.x, ny)) n.y = ny;
      n.moving = true;
      n.frame = Math.floor(this.time * 5) % 2;
      if (Math.abs(dx) > Math.abs(dy)) {
        n.dir = 'side';
        n.flip = dx < 0;
      } else {
        n.dir = dy < 0 ? 'up' : 'down';
        n.flip = false;
      }
    }
  }

  private updateCameraAndRender() {
    this.renderer.updateCamera(this.player.x, this.player.y);

    const state: RenderState = {
      player: {
        x: this.player.x,
        y: this.player.y,
        dir: this.player.dir,
        frame: this.player.frame,
        moving: this.player.moving,
        flip: (this.player as { flip?: boolean }).flip,
        palette: this.playerPalette,
      },
      npcs: [...this.npcStates.values()].map((n) => ({
        x: n.x, y: n.y, dir: n.dir, frame: n.frame, moving: n.moving, palette: n.palette as EntityState['palette'], flip: n.flip,
      })),
      animals: [],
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
