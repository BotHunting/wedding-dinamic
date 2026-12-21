// ============================================================
//  Interaksi: deteksi POI terdekat + status visitedZones
// ============================================================

import { pois, Poi } from './map';

const STORAGE_KEY = 'wedding-village-visited';

export class Interaction {
  visited: Set<string> = new Set();

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) this.visited = new Set(JSON.parse(raw));
    } catch {
      /* abaikan */
    }
  }

  nearest(px: number, py: number): Poi | null {
    let best: Poi | null = null;
    let bestD = Infinity;
    for (const p of pois) {
      const d = Math.hypot(px - (p.gx + 0.5), py - (p.gy + 0.5));
      if (d <= p.radius && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  markVisited(id: string): boolean {
    const had = this.visited.has(id);
    this.visited.add(id);
    this.save();
    return !had;
  }

  get progress(): { visited: number; total: number; done: boolean } {
    return {
      visited: this.visited.size,
      total: pois.length,
      done: this.visited.size >= pois.length,
    };
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.visited]));
    } catch {
      /* abaikan */
    }
  }
}
