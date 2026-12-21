// ============================================================
//  Entry point: init canvas, HUD, modals, cover gate
// ============================================================

import './styles/main.css';
import { Engine } from './game/engine';
import { Hud } from './ui/hud';
import { Modals, ModalKind, getWishes } from './ui/modals';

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

// ---- wishes badge ----
modals.onWishesChanged = (count) => hud.updateWishesBadge(count);
hud.updateWishesBadge(getWishes().length);

// ---- HUD bindings ----
hud.bind(
  () => {
    if (!engine) return;
    engine.audio.setMuted(!engine.audio.muted);
    hud.setMuted(engine.audio.muted);
  },
  () => openModal('rsvp'),
  () => quickMenu.classList.toggle('hidden'),
  () => openModal('profile'),
);

// ---- engine ----
engine = new Engine(canvas, joystick, knob, {
  onProximity: (_id, label) => hud.showHint(label),
  onInteract: (modal) => openModal(modal),
  onProgress: (v, t, done) => hud.updateProgress(v, t, done),
});
hud.show();

// ---- cover gate ----
document.getElementById('btn-open')!.addEventListener('click', () => {
  cover.classList.add('fade-out');
  setTimeout(() => cover.remove(), 600);
  if (engine) {
    engine.audio.init();
    engine.start();
  }
});

// Init audio juga saat interaksi pertama (fallback autoplay policy)
const initAudio = () => {
  if (audioReady || !engine) return;
  audioReady = true;
  engine.audio.init();
};
window.addEventListener('pointerdown', initAudio);
window.addEventListener('keydown', initAudio);
