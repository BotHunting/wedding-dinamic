// ============================================================
//  Modals: Invitation, Profil & Cerita, Gift, RSVP & Ucapan
//  Konten teks panjang pakai DOM (bukan canvas) agar tajam.
// ============================================================

import { wedding } from '../config/wedding';
import { showToast } from './toast';

export type ModalKind = 'invitation' | 'profile' | 'gift' | 'rsvp' | 'wishes';

interface Wish {
  name: string;
  attendance: string;
  guests: number;
  message: string;
  ts: number;
}

const WISHES_KEY = 'wedding-wishes';

// Nama tamu dari ?to=Nama+Tamu (disanitasi via textContent di cover)
let guestName = '';
export function setGuestName(n: string) {
  guestName = n;
}
export function getGuestName() {
  return guestName;
}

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
    if (kind === 'invitation') html = this.shell('Undangan & Acara', this.invitationHtml());
    else if (kind === 'profile') html = this.shell('Profil & Cerita', this.profileHtml());
    else if (kind === 'gift') html = this.shell('Amplop Digital', this.giftHtml());
    else if (kind === 'wishes') html = this.shell('Send Wishes', this.wishesOnlyHtml(), 'modal-wide');
    else html = this.shell('RSVP & Ucapan', this.rsvpHtml(), 'modal-wide');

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
        <p class="event-date">${ev.dateLabel}<br>${ev.timeLabel}</p>
        <p class="event-desc">${ev.description}</p>
        <p class="event-venue">${ev.venue}<br><small>${ev.address}</small></p>
        <div class="event-actions">
          <button class="btn btn-ghost" data-show-map="${ev.mapsUrl}">Lihat Peta</button>
          <a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.mapsQuery ?? `${ev.venue} ${ev.address}`)}" target="_blank" rel="noopener">Petunjuk Arah</a>
          <button class="btn btn-primary" data-gcal="${ev.id}">+ Google Calendar</button>
          <button class="btn btn-ghost" data-ics="${ev.id}">.ics</button>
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
      <p class="event-status" id="event-status"></p>
      <p class="modal-intro">Assalamu'alaikum Wr. Wb.<br>Kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami.</p>
      ${events}
      <div class="map-wrap" id="map-main">
        <p class="map-hint" id="map-hint">Peta lokasi akan dimuat saat Anda menekan “Lihat Peta”.</p>
      </div>
      <div class="dresscode">
        <h4>Dresscode</h4>
        <p>Busana formal / batik nuansa <b>dusty pink &amp; earth tone</b> — nuansa taman desa yang hangat.</p>
      </div>`;
  }

  // ---------- PROFILE / CERITA ----------
  private profileHtml(): string {
    const c = wedding.couple;
    const story = wedding.story;
    return `
      <div class="couple-hero">
        <div class="couple-photo bride"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/></svg></div>
        <div class="couple-amp">&amp;</div>
        <div class="couple-photo groom"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/></svg></div>
      </div>
      <h3 class="couple-name">${c.display}</h3>
      <p class="couple-parents">${c.groom} — ${c.parentGroom}<br>${c.bride} — ${c.parentBride}</p>

      <h4 class="section-title">Kisah Kami</h4>
      <p class="story-verse">${story.verse}</p>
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

      <h4 class="section-title">Keluarga &amp; Sahabat</h4>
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

      <h4 class="section-title">Galeri Kenangan</h4>
      <div class="gallery-grid" id="gallery-grid">
        ${wedding.gallery.map((g) => `<img src="${g}" alt="Kenangan" loading="lazy" data-zoom="${g}" />`).join('')}
      </div>

      <h4 class="section-title">Ikuti Kami</h4>
      <div class="social-row">
        <a class="btn btn-ghost" href="${wedding.social.youtube}" target="_blank" rel="noopener">YouTube</a>
        <a class="btn btn-ghost" href="${wedding.social.tiktok}" target="_blank" rel="noopener">TikTok</a>
        <a class="btn btn-ghost" href="${wedding.social.instagram}" target="_blank" rel="noopener">Instagram</a>
      </div>
      ${wedding.social.handle ? `<p class="social-handle">${wedding.social.handle}</p>` : ''}`;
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
        <button class="btn btn-primary" data-copy="${a.number}">Salin Nomor</button>
      </div>`,
      )
      .join('');

    const qris = `
      <div class="qris-wrap">
        <img id="qris-img" src="${g.qrisImage}" alt="QRIS" loading="lazy"
             onerror="this.closest('.qris-wrap').querySelector('.qris-empty').classList.remove('hidden');this.remove()" />
        <div class="qris-empty hidden">
          <p>📷 Gambar QRIS belum tersedia.<br>Taruh file di <code>public/assets/qris.png</code></p>
        </div>
        <p class="qris-caption">Scan untuk bayar via QRIS</p>
        <div class="qris-actions">
          <button class="btn btn-ghost" id="qris-zoom">Perbesar QRIS</button>
          <a class="btn btn-ghost" id="qris-dl" href="${g.qrisImage}" download="qris.png">Unduh QRIS</a>
        </div>
      </div>`;

    return `
      <p class="modal-intro">Doa restu Anda adalah hadiah terindah. Namun jika ingin berbagi kebahagiaan, kami sediakan amplop digital:</p>
      <div class="accounts-grid">${accounts}</div>
      ${qris}
      <p class="gift-note">${g.note}</p>`;
  }

  // ---------- RSVP & WISHES ----------
  private rsvpHtml(): string {
    return `
      <div class="rsvp-form-wrap">
        <form id="rsvp-form" class="rsvp-form">
          <input type="text" name="name" placeholder="Namamu" required maxlength="40" value="${escapeHtml(guestName)}" />
          <input type="hidden" name="attendance" id="attendance-val" value="Hadir" />
          <input type="hidden" name="guests" id="guests-val" value="1" />
          <div class="attend-pills" role="radiogroup" aria-label="Kehadiran">
            <button type="button" class="pill-btn active" data-attend="Hadir">Hadir</button>
            <button type="button" class="pill-btn" data-attend="Berhalangan">Berhalangan Hadir</button>
          </div>
          <div class="guest-stepper" id="guest-stepper">
            <label for="guest-count">Jumlah Tamu</label>
            <div class="stepper">
              <button type="button" id="step-minus" aria-label="Kurangi">−</button>
              <span id="guest-count">1</span>
              <button type="button" id="step-plus" aria-label="Tambah">+</button>
            </div>
          </div>
          <textarea name="message" placeholder="Ucapan / doa untuk kami…" rows="3" maxlength="300"></textarea>
          <button type="submit" class="btn btn-primary btn-block">Kirim via WhatsApp</button>
          <button type="button" class="btn btn-ghost btn-block" id="btn-share-link">Buat Link Undangan</button>
          <p class="rsvp-hint">RSVP juga dikirim via WhatsApp ke mempelai.</p>
        </form>
      </div>
      <h4 class="section-title">Ucapan dari Tamu (${getWishes().length})</h4>
      <div class="wishes-feed" id="wishes-feed">${this.wishesFeedHtml()}</div>`;
  }

  // POI "Send Wishes" (mailbox) — hanya feed ucapan + ajakan ke form RSVP
  private wishesOnlyHtml(): string {
    return `
      <p class="wishes-cta-sub">Kirimkan doa & ucapan terbaik untuk ${escapeHtml(wedding.couple.display)}.</p>
      <button type="button" class="btn btn-primary btn-block" id="btn-go-rsvp">Tulis Ucapan / RSVP</button>
      <h4 class="section-title">Ucapan dari Tamu (${getWishes().length})</h4>
      <div class="wishes-feed" id="wishes-feed">${this.wishesFeedHtml()}</div>`;
  }

  private wishesFeedHtml(): string {
    const wishes = getWishes();
    if (wishes.length === 0) {
      return '<p class="wishes-empty">Belum ada ucapan. Jadilah yang pertama!</p>';
    }
    return wishes
      .map(
        (w) => `
      <div class="wish-card">
        <div class="wish-avatar">${escapeHtml(w.name.trim().charAt(0).toUpperCase() || '?')}</div>
        <div class="wish-body">
          <div class="wish-head">
            <b>${escapeHtml(w.name)}</b>
            <span class="wish-status ${w.attendance === 'Hadir' ? 'hadir' : 'absen'}">${w.attendance === 'Hadir' ? `Hadir${w.guests > 1 ? ` (+${w.guests - 1})` : ''}` : 'Berhalangan'}</span>
          </div>
          ${w.message ? `<p>${escapeHtml(w.message)}</p>` : ''}
          <small>${new Date(w.ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
        </div>
      </div>`,
      )
      .join('');
  }

  // ---------- BINDING ----------
  private bind(kind: ModalKind) {
    if (kind === 'invitation') {
      this.startCountdown();
      this.updateEventStatus();
      // Satu iframe Maps utama — lazy-load hanya saat tombol "Lihat Peta" ditekan
      const mapWrap = this.root.querySelector<HTMLElement>('#map-main');
      this.root.querySelectorAll<HTMLElement>('[data-show-map]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const url = btn.dataset.showMap!;
          if (mapWrap && !mapWrap.querySelector('iframe')) {
            const iframe = document.createElement('iframe');
            iframe.src = url;
            iframe.loading = 'lazy';
            iframe.referrerPolicy = 'no-referrer-when-downgrade';
            iframe.allowFullscreen = true;
            mapWrap.innerHTML = '';
            mapWrap.appendChild(iframe);
            mapWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else if (mapWrap?.querySelector('iframe')) {
            const iframe = mapWrap.querySelector('iframe')!;
            iframe.src = url;
            mapWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          this.root.querySelector('#map-hint')?.remove();
        });
      });
      this.root.querySelectorAll('[data-gcal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.gcal!;
          window.open(this.googleCalUrl(id), '_blank', 'noopener');
        });
      });
      this.root.querySelectorAll('[data-ics]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.ics!;
          this.downloadIcs(id);
        });
      });
    } else if (kind === 'profile') {
      this.bindGalleryLightbox();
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
          showToast('Tersalin!');
        });
      });
      // QRIS: perbesar via window.open, unduh via link download (sudah di HTML)
      const zoomBtn = this.root.querySelector<HTMLButtonElement>('#qris-zoom');
      if (zoomBtn) {
        zoomBtn.addEventListener('click', () => {
          window.open(wedding.gift.qrisImage, '_blank', 'noopener');
        });
      }
    } else if (kind === 'wishes') {
      this.root.querySelector('#btn-go-rsvp')?.addEventListener('click', () => this.open('rsvp'));
    } else if (kind === 'rsvp') {
      // pill kehadiran Hadir / Berhalangan
      const attendVal = this.root.querySelector<HTMLInputElement>('#attendance-val')!;
      const guestsVal = this.root.querySelector<HTMLInputElement>('#guests-val')!;
      const stepper = this.root.querySelector<HTMLElement>('#guest-stepper')!;
      const countEl = this.root.querySelector<HTMLElement>('#guest-count')!;
      let guests = 1;
      const syncGuests = () => {
        guestsVal.value = String(guests);
        countEl.textContent = String(guests);
      };
      this.root.querySelectorAll<HTMLElement>('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.root.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const hadir = btn.dataset.attend === 'Hadir';
          attendVal.value = hadir ? 'Hadir' : 'Berhalangan';
          stepper.classList.toggle('hidden', !hadir);
          if (!hadir) guests = 0;
          syncGuests();
        });
      });
      this.root.querySelector('#step-minus')!.addEventListener('click', () => {
        guests = Math.max(1, guests - 1);
        syncGuests();
      });
      this.root.querySelector('#step-plus')!.addEventListener('click', () => {
        guests = Math.min(10, guests + 1);
        syncGuests();
      });

      // Buat Link Undangan (?to=Nama+Tamu)
      this.root.querySelector('#btn-share-link')!.addEventListener('click', async () => {
        const nameInput = this.root.querySelector<HTMLInputElement>('#rsvp-form input[name="name"]')!;
        const to = encodeURIComponent((nameInput.value.trim() || 'Tamu').replace(/\s+/g, '+'));
        const url = `${location.origin}${location.pathname}?to=${to}`;
        try {
          await navigator.clipboard.writeText(url);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast('Link undangan tersalin!');
      });

      const form = this.root.querySelector<HTMLFormElement>('#rsvp-form')!;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get('name') ?? '').trim();
        if (name) setGuestName(name);
        const wish: Wish = {
          name,
          attendance: attendVal.value,
          guests: attendVal.value === 'Hadir' ? guests : 0,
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
        const title = this.root.querySelector('.section-title:last-of-type');
        if (title) title.textContent = `Ucapan dari Tamu (${getWishes().length})`;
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
      this.updateEventStatus();
    };
    tick();
    this.countdownTimer = window.setInterval(tick, 1000);
  }

  // Status acara dinamis: countdown ke acara berikutnya / sedang berlangsung / selesai
  private updateEventStatus() {
    const el = this.root.querySelector('#event-status');
    if (!el) return;
    const now = Date.now();
    const times = wedding.events
      .map((e) => (e as { dateIso?: string }).dateIso)
      .filter(Boolean)
      .map((d) => new Date(d!).getTime())
      .sort((a, b) => a - b);
    const last = times[times.length - 1];
    if (!last) {
      el.textContent = '';
      return;
    }
    if (now > last + 6 * 3600000) {
      el.textContent = 'Rangkaian acara telah selesai. Terima kasih atas doa restu Anda.';
      el.classList.add('done');
      return;
    }
    const next = times.find((t) => t > now) ?? last;
    const diff = next - now;
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff / 3600000) % 24);
    const m = Math.floor((diff / 60000) % 60);
    const s = Math.floor((diff / 1000) % 60);
    el.textContent = `Menuju ${wedding.events[times.indexOf(next)]?.title ?? 'acara'}: ${d}h ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  private googleCalUrl(eventId: string): string {
    const ev = wedding.events.find((e) => e.id === eventId);
    const iso = (ev as { dateIso?: string } | undefined)?.dateIso ?? wedding.date.akad;
    const d = new Date(iso);
    const fmt = (dt: Date) =>
      `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}T${String(dt.getUTCHours()).padStart(2, '0')}${String(dt.getUTCMinutes()).padStart(2, '0')}00Z`;
    const end = new Date(d.getTime() + 4 * 3600000);
    const p = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${ev?.title ?? 'Acara'} - ${wedding.couple.display}`,
      dates: `${fmt(d)}/${fmt(end)}`,
      location: `${ev?.venue ?? ''}, ${ev?.address ?? ''}`,
      details: ev?.description ?? '',
    });
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  }

  // Lightbox galeri: klik foto -> overlay full, panah navigasi
  private bindGalleryLightbox() {
    const grid = this.root.querySelector('#gallery-grid');
    if (!grid) return;
    const imgs = [...grid.querySelectorAll<HTMLImageElement>('img[data-zoom]')];
    let idx = 0;
    const overlay = document.createElement('div');
    overlay.className = 'lightbox hidden';
    overlay.innerHTML = `
      <button class="lb-close" aria-label="Tutup">✕</button>
      <button class="lb-nav lb-prev" aria-label="Sebelumnya">‹</button>
      <img alt="Kenangan" />
      <button class="lb-nav lb-next" aria-label="Berikutnya">›</button>`;
    this.root.querySelector('.modal-card')?.appendChild(overlay);
    const imgEl = overlay.querySelector('img')!;
    const show = (i: number) => {
      idx = (i + imgs.length) % imgs.length;
      imgEl.src = imgs[idx].dataset.zoom!;
      overlay.classList.remove('hidden');
    };
    imgs.forEach((im, i) => im.addEventListener('click', () => show(i)));
    overlay.querySelector('.lb-close')!.addEventListener('click', () => overlay.classList.add('hidden'));
    overlay.querySelector('.lb-prev')!.addEventListener('click', (e) => { e.stopPropagation(); show(idx - 1); });
    overlay.querySelector('.lb-next')!.addEventListener('click', (e) => { e.stopPropagation(); show(idx + 1); });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.add('hidden'); });
  }

  // ---------- ICS ----------
  private downloadIcs(eventId: string) {
    const ev = wedding.events.find((e) => e.id === eventId);
    if (!ev) return;
    // Gunakan dateIso per-acara; fallback ke akad
    const isoSource = (ev as { dateIso?: string }).dateIso ?? wedding.date.akad;
    const [datePart, timePart] = isoSource.split('T');
    const [hh, mm] = timePart.slice(0, 5).split(':');
    const dtStart = `${datePart.replace(/-/g, '')}T${hh}${mm}00`;
    const end = new Date(isoSource).getTime() + 4 * 3600000;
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
