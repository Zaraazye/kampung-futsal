// Input keyboard + mouse untuk Kampung Futsal. Membaca tombol tiap frame
// dan mengubahnya menjadi perintah yang dimengerti world: arah gerak,
// sprint, pass (sekali tekan), shoot (tahan untuk charge, lepas untuk
// menendang), ganti pemain, jeda, konfirmasi. Klik mouse = pass ke arah
// titik klik (diolah main.js lewat antrean clickPass).
import { KEYS } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas) {
  const down = new Set();
  const input = {
    left: false, right: false, up: false, down: false,
    sprint: false,
    passPressed: false,
    shootReleased: null, // power 0..1 saat Space dilepas, lalu world yang menghabiskan
    clickPass: null, // {x, y} sekali pakai
    charge: 0, // 0..1, seberapa lama Space ditahan (untuk HUD)
  };
  let shootHeldSince = null;
  let onAction = null;

  function isKey(list) { return list.some((k) => down.has(k)); }

  function refresh() {
    input.left = isKey(KEYS.left);
    input.right = isKey(KEYS.right);
    input.up = isKey(KEYS.up);
    input.down = isKey(KEYS.down);
    input.sprint = isKey(KEYS.sprint);
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    down.add(event.code);
    refresh();
    if (KEYS.pass.includes(event.code)) input.passPressed = true;
    if (KEYS.shoot.includes(event.code) && shootHeldSince === null) {
      shootHeldSince = performance.now();
    }
    if (KEYS.switch.includes(event.code) && onAction) onAction('switch');
    if (KEYS.pause.includes(event.code) && onAction) onAction(ACTION_PAUSE);
    if (KEYS.confirm.includes(event.code) && event.code !== 'Space' && onAction) onAction(ACTION_CONFIRM);
    if (event.code === 'Digit1' && onAction) onAction('difficulty', 0);
    if (event.code === 'Digit2' && onAction) onAction('difficulty', 1);
    if (event.code === 'Digit3' && onAction) onAction('difficulty', 2);
  }

  function onKeyUp(event) {
    down.delete(event.code);
    refresh();
    if (KEYS.shoot.includes(event.code) && shootHeldSince !== null) {
      const held = (performance.now() - shootHeldSince) / 1000;
      shootHeldSince = null;
      input.charge = 0;
      input.shootReleased = Math.min(1, held / 0.9);
    }
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.clickPass = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function tick() {
    if (shootHeldSince !== null) {
      input.charge = Math.min(1, (performance.now() - shootHeldSince) / 900);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    input,
    tick,
    setActionHandler(fn) { onAction = fn; },
  };
}
