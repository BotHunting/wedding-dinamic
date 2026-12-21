// ============================================================
//  Input: keyboard (WASD/Arrow) + virtual joystick (touch)
// ============================================================

export interface Axis {
  x: number; // -1..1
  y: number;
}

export class Input {
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private interactHandlers: (() => void)[] = [];

  constructor(private joystickEl: HTMLElement, private knobEl: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys.add(k);
      if (k === 'e' || k === 'enter' || k === ' ') this.triggerInteract();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    this.setupJoystick();
  }

  onInteract(fn: () => void) {
    this.interactHandlers.push(fn);
  }

  private triggerInteract() {
    for (const fn of this.interactHandlers) fn();
  }

  // Tap pada canvas/layar = interaksi bila dekat POI
  bindTap(el: HTMLElement) {
    el.addEventListener('pointerdown', () => this.triggerInteract());
  }

  private setupJoystick() {
    const base = this.joystickEl;
    const knob = this.knobEl;
    const R = 45;
    let active = false;
    let pid: number | null = null;
    const rect = () => base.getBoundingClientRect();

    const setKnob = (dx: number, dy: number) => {
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };

    base.addEventListener('pointerdown', (e) => {
      active = true;
      pid = e.pointerId;
      base.setPointerCapture(e.pointerId);
      updateJoy(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (active && e.pointerId === pid) updateJoy(e);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId === pid) {
        active = false;
        pid = null;
        this.joyX = this.joyY = 0;
        setKnob(0, 0);
      }
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);

    const updateJoy = (e: PointerEvent) => {
      const r = rect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > R) {
        dx = (dx / len) * R;
        dy = (dy / len) * R;
      }
      this.joyX = dx / R;
      this.joyY = dy / R;
      setKnob(dx, dy);
    };
  }

  axis(): Axis {
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    x += this.joyX;
    y += this.joyY;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }
}
