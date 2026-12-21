// ============================================================
//  Audio: BGM chiptune sederhana + SFX via WebAudio (tanpa file)
// ============================================================

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  muted = false;

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startBgm();
    } catch {
      /* audio tidak didukung */
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
    }
  }

  // Melodi dangdut-pop sederhana, loop 8 baris
  private readonly melody = [
    523, 587, 659, 784, 880, 784, 659, 587,
    523, 587, 659, 784, 880, 1047, 880, 784,
    659, 698, 784, 880, 988, 880, 784, 698,
    659, 587, 523, 440, 523, 587, 659, 523,
  ];
  private readonly bass = [262, 330, 392, 262, 294, 349, 392, 330];

  private startBgm() {
    if (!this.ctx || !this.master) return;
    const beat = 0.42;
    const scheduleBar = () => {
      if (!this.ctx || !this.master || this.muted) {
        this.bgmTimer = window.setTimeout(scheduleBar, beat * 1000);
        return;
      }
      const t = this.ctx.currentTime + 0.05;
      const idx = this.step % this.melody.length;
      const freq = this.melody[idx];
      const bassFreq = this.bass[Math.floor(this.step / 4) % this.bass.length];

      // melodi (square lembut)
      this.tone(freq, t, beat * 0.9, 'square', 0.06);
      // bass (triangle)
      if (this.step % 2 === 0) this.tone(bassFreq, t, beat * 1.8, 'triangle', 0.08);
      // hat noise sederhana
      if (this.step % 2 === 1) this.noise(t, 0.03, 0.02);

      this.step++;
      this.bgmTimer = window.setTimeout(scheduleBar, beat * 1000);
    };
    scheduleBar();
  }

  private tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur);
  }

  private noise(t: number, dur: number, vol: number) {
    if (!this.ctx || !this.master) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  sfx(name: 'open' | 'close' | 'step' | 'success' | 'discover') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'open':
        this.tone(660, t, 0.08, 'square', 0.08);
        this.tone(880, t + 0.08, 0.12, 'square', 0.08);
        break;
      case 'close':
        this.tone(880, t, 0.08, 'square', 0.06);
        this.tone(660, t + 0.08, 0.12, 'square', 0.06);
        break;
      case 'step':
        this.noise(t, 0.04, 0.015);
        break;
      case 'success':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.09, 0.15, 'triangle', 0.09));
        break;
      case 'discover':
        [784, 988, 1175].forEach((f, i) => this.tone(f, t + i * 0.07, 0.12, 'square', 0.07));
        break;
    }
  }
}
