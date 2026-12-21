// ============================================================
//  Modals: Invitation, Profil & Cerita, Gift, RSVP & Ucapan
//  Konten teks panjang pakai DOM (bukan canvas) agar tajam.
// ============================================================

import { wedding } from '../config/wedding';
import { showToast } from './toast';

export type ModalKind = 'invitation' | 'profile' | 'gift' | 'rsvp';

interface Wish {
  name: string;
  attendance: string;
  guests: number;
  message: string;
  ts: number;
}

const WISHES_KEY = 'wedding-wishes';

export function getWishes(): Wish[] {
  try {
    return JSON.parse(localStorage.getItem(WISHES_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function saveWish(w: Wish) {
  const list = getWishes();
  list.unshift(w);
  try {
    localStorage.setItem(WISHES_KEY, JSON.stringify(list.slice(0, 200)));
  } catch { /* abaikan */ }
}

export class Modals {
  private root = document.getElementById('modal-root')!;
  private current: ModalKind | null = null;
  onWishesChanged?: (count: number) => void;
  onModalOpened?: (kind: ModalKind) => void;

  open(kind: ModalKind) {
    this.current = kind;
    this.render(kind);
    this.root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', this.onKeydown);
    this.onModalOpened?.(kind);
  }

  close() {
    this.current = null;
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
    document.body.style.overflow = '';
    window.removeEventListener('keydown', this.onKeydown);
    if (this.countdownTimer) {
      window.clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.close();
  };

  get isOpen() {
    return this.current !== null;
  }

  private shell(title: string, inner: string, extraClass = ''): string {
    return `
      <div class="modal-overlay" data-close>
        <div class="modal-card ${extraClass}" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h2>${title}</h2>
            <button class="modal-close" data-close aria-label="Tutup">✕</button>
          </div>
          <div class="modal-body">${inner}</div>
        </div>
      </div>`;
  }

  private render(kind: ModalKind) {
    let html = '';
    if (kind === 'invitation') html = this.shell('💍 Undangan', this.invitationHtml());
    else if (kind === 'profile') html = this.shell('💑 Profil & Cerita', this.profileHtml());
    else if (kind === 'gift') html = this.shell('🎁 Amplop Digital', this.giftHtml());
    else html = this.shell('💌 RSVP & Ucapan', this.rsvpHtml(), 'modal-wide');

    this.root.innerHTML = html;
    this.root.querySelectorAll('[data-close]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.modal-card') && !(e.target as HTMLElement).hasAttribute('data-close') && !(e.target as HTMLElement).classList.contains('modal-close')) return;
        this.close();
      });
    });
    this.bind(kind);
  }

  // ---------- INVITATION ----------
  private invitationHtml(): string {
    const events = wedding.events
      .map(
        (ev) => `
      <div class="event-card">
        <h3>${ev.title}</h3>
        <p class="event-date">📅 ${ev.dateLabel}<br>🕘 ${ev.timeLabel}</p>
        <p class="event-desc">${ev.description}</p>
        <p class="event-venue">📍 ${ev.venue}<br><small>${ev.address}</small></p>
        <div class="event-actions">
          <a class="btn btn-ghost" href="${ev.mapsUrl.replace('embed?', 'search?') === ev.mapsUrl ? '#map-' + ev.id : '#'}" onclick="document.getElementById('map-${ev.id}').scrollIntoView({behavior:'smooth'});return false;">🗺️ Lihat Peta</a>
          <button class="btn btn-primary" data-ics="${ev.id}">📅 + Kalender</button>
        </div>
        <div class="map-wrap" id="map-${ev.id}">
          <iframe src="${ev.mapsUrl}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>
      </div>`,
      )
      .join('');

    return `
      <div class="countdown" id="countdown">
        <div class="cd-item"><span id="cd-d">--</span><label>Hari</label></div>
        <div class="cd-item"><span id="cd-h">--</span><label>Jam</label></div>
        <div class="cd-item"><span id="cd-m">--</span><label>Menit</label></div>
        <div class="cd-item"><span id="cd-s">--</span><label>Detik</label></div>
      </div>
      <p class="modal-intro">Assalamu'alaikum Wr. Wb.<br>Kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami.</p>
      ${events}
      <div class="dresscode">
        <h4>👔 Dresscode</h4>
        <p>Busana formal / batik nuansa <b>dusty pink &amp; earth tone</b> — nuansa taman desa yang hangat 🌸</p>
      </div>`;
  }

  // ---------- PROFILE / CERITA ----------
  private profileHtml(): string {
    const c = wedding.couple;
    const story = wedding.story;
    return `
      <div class="couple-hero">
        <div class="couple-photo bride">👰</div>
        <div class="couple-amp">&amp;</div>
        <div class="couple-photo groom">🤵</div>
      </div>
      <h3 class="couple-name">${c.display}</h3>
      <p class="couple-parents">${c.groom} — ${c.parentGroom}<br>${c.bride} — ${c.parentBride}</p>

      <h4 class="section-title">📖 Kisah Kami</h4>
      <p class="story-intro">${story.intro}</p>
      <ul class="story-points">
        ${story.points.map((p) => `<li>✓ ${p}</li>`).join('')}
      </ul>
      ${story.chapters
        .map(
          (ch, i) => `
        <div class="story-chapter ${i % 2 ? 'flip' : ''}">
          <img src="${ch.image}" alt="${ch.title}" loading="lazy" />
          <div>
            <h5>${ch.title}</h5>
            <p>${ch.text}</p>
          </div>
        </div>`,
        )
        .join('')}

      <h4 class="section-title">👨‍👩‍👧 Keluarga & Sahabat</h4>
      <div class="family-grid">
        ${story.family
          .map(
            (f) => `
          <div class="family-card">
            <img src="${f.image}" alt="${f.name}" loading="lazy" />
            <h5>${f.name}</h5>
            <span class="family-role">${f.role}</span>
            <p>${f.desc}</p>
          </div>`,
          )
          .join('')}
      </div>

      <h4 class="section-title">📸 Galeri Kenangan</h4>
      <div class="gallery-grid">
        ${wedding.gallery.map((g) => `<img src="${g}" alt="Kenangan" loading="lazy" />`).join('')}
      </div>`;
  }

  // ---------- GIFT ----------
  private giftHtml(): string {
    const g = wedding.gift;
    const accounts = g.accounts
      .map(
        (a) => `
      <div class="account-card">
        <div class="account-bank">${a.bank}</div>
        <div class="account-number" id="acc-${a.bank}">${a.number}</div>
        <div class="account-holder">a.n. ${a.holder}</div>
        <button class="btn btn-primary" data-copy="${a.number}">📋 Salin Nomor</button>
      </div>`,
      )
      .join('');

    const qris =
      g.qrisImage && g.qrisImage !== 'assets/img/qris.png'
        ? `<div class="qris-wrap"><img src="${g.qrisImage}" alt="QRIS" loading="lazy" /><p>Scan untuk bayar via QRIS</p></div>`
        : `<div class="qris-wrap qris-empty"><p>📷 Taruh gambar QRIS di <code>assets/img/qris.png</code><br>lalu aktifkan di <code>wedding.ts</code></p></div>`;

    return `
      <p class="modal-intro">Doa restu Anda adalah hadiah terindah. Namun jika ingin berbagi kebahagiaan, kami sediakan amplop digital:</p>
      <div class="accounts-grid">${accounts}</div>
      ${qris}
      <div class="trakteer-wrap">
        <a class="btn btn-ghost" href="${g.trakteerUrl}" target="_blank" rel="noopener">☕ Trakteer (kopi virtual)</a>
      </div>
      <p class="gift-note">${g.note}</p>`;
  }

  // ---------- RSVP & WISHES ----------
  private rsvpHtml(): string {
    return `
      <div class="rsvp-form-wrap">
        <form id="rsvp-form" class="rsvp-form">
          <input type="text" name="name" placeholder="Namamu" required maxlength="40" />
          <select name="attendance" required>
            <option value="Hadir" selected>✓ Hadir</option>
            <option value="Tidak Hadir">✗ Tidak Hadir</option>
          </select>
          <input type="number" name="guests" placeholder="Jumlah tamu" min="0" max="10" value="1" />
          <textarea name="message" placeholder="Ucapan / doa untuk kami…" rows="3" maxlength="300"></textarea>
          <button type="submit" class="btn btn-primary btn-block">💌 Kirim RSVP & Ucapan</button>
          <p class="rsvp-hint">RSVP juga dikirim via WhatsApp ke mempelai.</p>
        </form>
      </div>
      <h4 class="section-title">💬 Ucapan dari Tamu (${getWishes().length})</h4>
      <div class="wishes-feed" id="wishes-feed">${this.wishesFeedHtml()}</div>`;
  }

  private wishesFeedHtml(): string {
    const wishes = getWishes();
    if (wishes.length === 0) {
      return '<p class="wishes-empty">Belum ada ucapan. Jadilah yang pertama! 💌</p>';
    }
    return wishes
      .map(
        (w) => `
      <div class="wish-card">
        <div class="wish-head">
          <b>${escapeHtml(w.name)}</b>
          <span class="wish-status ${w.attendance === 'Hadir' ? 'hadir' : 'absen'}">${w.attendance === 'Hadir' ? `Hadir${w.guests > 1 ? ` (+${w.guests - 1})` : ''}` : 'Tidak Hadir'}</span>
        </div>
        ${w.message ? `<p>${escapeHtml(w.message)}</p>` : ''}
        <small>${new Date(w.ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
      </div>`,
      )
      .join('');
  }

  // ---------- BINDING ----------
  private bind(kind: ModalKind) {
    if (kind === 'invitation') {
      this.startCountdown();
      this.root.querySelectorAll('[data-ics]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.ics!;
          this.downloadIcs(id);
        });
      });
    } else if (kind === 'gift') {
      this.root.querySelectorAll('[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const num = (btn as HTMLElement).dataset.copy!;
          try {
            await navigator.clipboard.writeText(num);
          } catch {
            // fallback
            const ta = document.createElement('textarea');
            ta.value = num;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          showToast('Nomor rekening tersalin! 📋');
        });
      });
    } else if (kind === 'rsvp') {
      const form = this.root.querySelector<HTMLFormElement>('#rsvp-form')!;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const wish: Wish = {
          name: String(fd.get('name') ?? '').trim(),
          attendance: String(fd.get('attendance') ?? 'Hadir'),
          guests: Number(fd.get('guests') ?? 1) || 0,
          message: String(fd.get('message') ?? '').trim(),
          ts: Date.now(),
        };
        if (!wish.name) return;
        saveWish(wish);
        this.openWhatsApp(wish);
        showToast('Terima kasih! Ucapan terkirim 💌');
        this.onWishesChanged?.(getWishes().length);
        // refresh feed
        const feed = this.root.querySelector('#wishes-feed');
        if (feed) feed.innerHTML = this.wishesFeedHtml();
        const countEl = feed?.previousElementSibling?.querySelector?.('.section-title');
        void countEl;
        form.reset();
      });
    }
  }

  private openWhatsApp(w: Wish) {
    const phone = wedding.rsvp.whatsapp;
    const text =
      `*RSVP Pernikahan ${wedding.couple.display}*\n\n` +
      `📛 Nama: ${w.name}\n` +
      `📍 Kehadiran: ${w.attendance}\n` +
      `👥 Jumlah Tamu: ${w.guests}\n` +
      (w.message ? `📝 Ucapan/Doa:\n${w.message}` : '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  // ---------- COUNTDOWN ----------
  private countdownTimer: number | null = null;
  private startCountdown() {
    if (this.countdownTimer) window.clearInterval(this.countdownTimer);
    const target = new Date(wedding.date.akad).getTime();
    const tick = () => {
      const now = Date.now();
      const diff = target - now;
      const els = {
        d: this.root.querySelector('#cd-d'),
        h: this.root.querySelector('#cd-h'),
        m: this.root.querySelector('#cd-m'),
        s: this.root.querySelector('#cd-s'),
      };
      if (!els.d || !els.h || !els.m || !els.s) return;
      if (diff <= 0) {
        els.d.textContent = '🎉';
        els.h.textContent = els.m.textContent = els.s.textContent = '00';
        return;
      }
      els.d.textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
      els.h.textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
      els.m.textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
      els.s.textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
    };
    tick();
    this.countdownTimer = window.setInterval(tick, 1000);
  }

  // ---------- ICS ----------
  private downloadIcs(eventId: string) {
    const ev = wedding.events.find((e) => e.id === eventId);
    if (!ev) return;
    const [datePart, timePart] = wedding.date.akad.split('T');
    const [hh, mm] = timePart.slice(0, 5).split(':');
    const dtStart = `${datePart.replace(/-/g, '')}T${hh}${mm}00`;
    const end = new Date(wedding.date.akad).getTime() + 4 * 3600000;
    const e = new Date(end);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dtEnd = `${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}T${pad(e.getHours())}${pad(e.getMinutes())}00`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Wedding Village//ID',
      'BEGIN:VEVENT',
      `UID:${eventId}@wedding-village`,
      `DTSTAMP:${dtStart}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${ev.title} - ${wedding.couple.display}`,
      `DESCRIPTION:${ev.description}\\n${ev.venue}, ${ev.address}`,
      `LOCATION:${ev.venue}, ${ev.address}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `undangan-${eventId}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File kalender diunduh 📅');
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
