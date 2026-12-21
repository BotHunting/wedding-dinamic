// ============================================================
//  Entry point: init canvas, HUD, modals, cover gate
// ============================================================

import './styles/main.css';
import { wedding } from './config/wedding';
import { Engine } from './game/engine';
import { Hud } from './ui/hud';
import { Modals, ModalKind, getWishes, setGuestName } from './ui/modals';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const joystick = document.getElementById('joystick') as HTMLElement;
const knob = document.getElementById('joystick-knob') as HTMLElement;
const cover = document.getElementById('cover')!;
const quickMenu = document.getElementById('quick-menu')!;

const hud = new Hud();
const modals = new Modals();

let engine: Engine | null = null;
let audioReady = false;

function openModal(kind: ModalKind) {
  if (modals.isOpen) modals.close();
  modals.open(kind);
  engine?.visitByModal(kind);
}

// ---- quick menu (aksesibilitas) ----
document.getElementById('quick-close')!.addEventListener('click', () => quickMenu.classList.add('hidden'));
quickMenu.querySelectorAll('button[data-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    quickMenu.classList.add('hidden');
    openModal((btn as HTMLElement).dataset.modal as ModalKind);
  });
});

// ---- ?to=Nama+Tamu : sapaan personal + auto-fill RSVP ----
const params = new URLSearchParams(location.search);
const toParam = params.get('to');
if (toParam) {
  const name = decodeURIComponent(toParam.replace(/\+/g, ' ')).trim().slice(0, 60);
  if (name) {
    setGuestName(name);
    const g = document.getElementById('cover-greeting')!;
    g.textContent = `Kepada Yth. ${name},`;
    g.classList.remove('hidden');
  }
}

// ---- wishes badge ----
modals.onWishesChanged = (count) => hud.updateWishesBadge(count);
hud.updateWishesBadge(getWishes().length);
startWishTicker();

// ---- HUD bindings ----
hud.bind(
  () => {
    if (!engine) return;
    engine.audio.setMuted(!engine.audio.muted);
    hud.setMuted(engine.audio.muted);
  },
  () => openModal('rsvp'),
  () => quickMenu.classList.toggle('hidden'),
  () => quickMenu.classList.toggle('hidden'), // avatar = quick-jump drawer
);

// ---- quick menu: Buat Link Undangan ----
document.getElementById('quick-share')!.addEventListener('click', async () => {
  quickMenu.classList.add('hidden');
  const to = encodeURIComponent((document.querySelector<HTMLInputElement>('#rsvp-form input[name="name"]')?.value || getGuestNameSafe() || 'Tamu').replace(/\s+/g, '+'));
  const url = `${location.origin}${location.pathname}?to=${to}`;
  try {
    await navigator.clipboard.writeText(url);
  } catch { /* clipboard diblokir — biarkan */ }
  const { showToast } = await import('./ui/toast');
  showToast('Link undangan tersalin!');
});

function getGuestNameSafe(): string {
  // nama tamu dari ?to= (tanpa import siklik)
  const p = new URLSearchParams(location.search).get('to');
  return p ? decodeURIComponent(p.replace(/\+/g, ' ')).trim() : '';
}

// ---- ticker ucapan melayang ----
function startWishTicker() {
  const el = document.getElementById('wish-ticker')!;
  const wishes = getWishes().filter((w) => w.message);
  if (!wishes.length) return;
  let i = 0;
  const show = () => {
    const w = wishes[i++ % wishes.length];
    el.textContent = `“${w.message.length > 80 ? w.message.slice(0, 80) + '…' : w.message}” — ${w.name}`;
    el.classList.remove('hidden');
    el.classList.add('show');
  };
  show();
  setInterval(() => {
    el.classList.remove('show');
    setTimeout(show, 400);
  }, 7000);
}

// ---- engine ----
engine = new Engine(canvas, joystick, knob, {
  onProximity: (_id, label) => hud.showHint(label),
  onInteract: (modal) => openModal(modal),
  onProgress: (v, t, done) => hud.updateProgress(v, t, done),
});
hud.show();

// ---- cover gate -> character select -> welcome -> game ----
const charSelect = document.getElementById('char-select')!;
const welcome = document.getElementById('welcome')!;

document.getElementById('btn-open')!.addEventListener('click', () => {
  cover.classList.add('fade-out');
  setTimeout(() => cover.remove(), 600);
  charSelect.classList.remove('hidden');
  engine?.start(); // dunia tetap hidup di belakang overlay
});

charSelect.querySelectorAll<HTMLElement>('.char-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine?.setPlayerPalette(btn.dataset.gender === 'playerF' ? 'playerF' : 'player');
    charSelect.classList.add('hidden');
    (document.getElementById('welcome-names') as HTMLElement).textContent = wedding.couple.display;
    welcome.classList.remove('hidden');
    if (engine) {
      engine.audio.init();
      engine.audio.fadeIn();
    }
  });
});

document.getElementById('btn-start')!.addEventListener('click', () => {
  welcome.classList.add('hidden');
});

// Init audio juga saat interaksi pertama (fallback autoplay policy)
const initAudio = () => {
  if (audioReady || !engine) return;
  audioReady = true;
  engine.audio.init();
};
window.addEventListener('pointerdown', initAudio);
window.addEventListener('keydown', initAudio);
