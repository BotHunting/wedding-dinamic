// ============================================================
//  HUD: nama, progress kunjungan, badge ucapan, tombol
// ============================================================

import { wedding } from '../config/wedding';

export class Hud {
  private namesEl = document.getElementById('couple-names')!;
  private progressEl = document.getElementById('visit-progress')!;
  private badgeEl = document.getElementById('wishes-badge')!;
  private muteBtn = document.getElementById('btn-mute')!;
  private wishesBtn = document.getElementById('btn-wishes')!;
  private menuBtn = document.getElementById('btn-menu')!;
  private profileBtn = document.getElementById('btn-profile')!;
  private hintEl = document.getElementById('interact-hint')!;
  private coverNames = document.getElementById('cover-names')!;
  private coverDate = document.getElementById('cover-date')!;

  constructor() {
    this.namesEl.textContent = wedding.couple.display;
    // Format nama cover 3-bagian: Mempelai Pria & Mempelai Wanita
    this.coverNames.innerHTML = `${escapeHtml(wedding.couple.groomNick)}<span class="amp">&amp;</span>${escapeHtml(wedding.couple.brideNick)}`;
    // Tanggal display dinamis dari wedding.date.akad -> "27 . 12 . 25"
    const d = new Date(wedding.date.akad);
    const p = (n: number) => String(n).padStart(2, '0');
    this.coverDate.textContent = `${p(d.getDate())} . ${p(d.getMonth() + 1)} . ${String(d.getFullYear()).slice(2)}`;
    this.progressEl.textContent = 'Jelajahi desa & temukan semua tempat!';
  }

  updateProgress(visited: number, total: number, done: boolean) {
    if (done) {
      this.progressEl.textContent = 'Semua tempat sudah dikunjungi. Terima kasih!';
      this.progressEl.classList.add('done');
    } else {
      this.progressEl.textContent = `${visited}/${total} tempat sudah dikunjungi`;
    }
  }

  updateWishesBadge(count: number) {
    if (count > 0) {
      this.badgeEl.textContent = String(count);
      this.badgeEl.classList.remove('hidden');
    } else {
      this.badgeEl.classList.add('hidden');
    }
  }

  setMuted(muted: boolean) {
    document.getElementById('icon-sound-on')!.classList.toggle('hidden', muted);
    document.getElementById('icon-sound-off')!.classList.toggle('hidden', !muted);
  }

  showHint(label: string | null) {
    if (label) {
      this.hintEl.innerHTML = `${label} — tekan <b>E</b> / tap untuk membuka`;
      this.hintEl.classList.remove('hidden');
    } else {
      this.hintEl.classList.add('hidden');
    }
  }

  show() {
    document.getElementById('hud')!.classList.remove('hidden');
    document.getElementById('joystick')!.classList.remove('hidden');
  }

  bind(onMute: () => void, onWishes: () => void, onMenu: () => void, onProfile: () => void) {
    this.muteBtn.onclick = onMute;
    this.wishesBtn.onclick = onWishes;
    this.menuBtn.onclick = onMenu;
    this.profileBtn.onclick = onProfile;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
