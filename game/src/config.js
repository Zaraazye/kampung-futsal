// Kampung Futsal — konstanta game. Satu tempat untuk semua angka yang
// mengatur lapangan, tim, fisika, kesulitan dan season, supaya tuning
// tidak tersebar di file lain.
export const CANVAS = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const MATCH_SECONDS = 150; // 2:30 per laga
export const SEASON_MATCHES = 3;
export const BEST_KEY = 'kampung-futsal-best';

// Lapangan (koordinat canvas). HUD di atas (y 0..64), papan iklan di
// y 70..88, ticker di bawah (y 696..720).
export const FIELD = {
  x: 48, y: 92, width: 1184, height: 580,
  goalDepth: 26, goalHalf: 78, // mulut gawang setengah tinggi
  lineWidth: 3,
};

// Tim: nama, warna kit, warna gelap untuk bayangan/nomor.
export const HOME = { name: 'Kampung FC', short: 'KPG', color: '#e23b3b', dark: '#8f1d1d', text: '#ffffff' };
export const AWAY_NAMES = ['RW 05', 'Gang Mawar', 'FC Lapangan'];
export const AWAY = { name: 'RW 05', short: 'RW5', color: '#2b6fe3', dark: '#173f8f', text: '#ffffff' };

// Peran: 1 kiper + 4 pemain lapangan per tim (5v5).
export const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];
// Nama pemain (ditampilkan di atas pemain + di ticker komentar).
export const HOME_NAMES = ['Budi', 'Agus', 'Slamet', 'Joko', 'Bambang'];
export const AWAY_NAMES_PLAYERS = ['Rian', 'Dedi', 'Fajar', 'Eko', 'Gilang'];
// Formasi kandang (posisi relatif di lapangan, 0..1 dari kiri/atas lapangan).
export const HOME_SPOTS = [
  [0.06, 0.5], [0.3, 0.22], [0.3, 0.78], [0.55, 0.5], [0.78, 0.5],
];
// Formasi tandang (cermin).
export const AWAY_SPOTS = [
  [0.94, 0.5], [0.7, 0.22], [0.7, 0.78], [0.45, 0.5], [0.22, 0.5],
];

export const PLAYER = {
  radius: 13,
  walk: 235,      // px/detik
  sprint: 330,    // px/detik saat sprint
  dribble: 205,   // bawa bola sedikit lebih lambat
  accel: 2400,
  staminaMax: 100,
  staminaDrain: 26,  // per detik saat sprint
  staminaRegen: 13,  // per detik saat tidak sprint
  staminaShotCost: 12,
  tackleTime: 0.65,  // detik lawan menempel sebelum rebut
  tackleProtect: 0.7, // detik kebal tackle setelah direbut / kickoff
};

export const BALL = {
  radius: 8,
  friction: 0.9,      // per detik (peluruhan eksponensial kasar)
  stopSpeed: 12,
  passSpeed: 520,
  shotSpeed: 760,
  shotChargeMax: 1.4, // pengali saat charge penuh
  maxSpeed: 950,
};

// Kesulitan: pengali kecepatan AI lawan + stamina pemain.
export const DIFFICULTIES = [
  { id: 0, name: 'Santai', ai: 0.82, stamina: 1.35, label: '1 Santai' },
  { id: 1, name: 'Pro', ai: 1.0, stamina: 1.0, label: '2 Pro' },
  { id: 2, name: 'Legenda', ai: 1.16, stamina: 0.8, label: '3 Legenda' },
];

export const KEYS = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['KeyX', 'KeyK'], shoot: ['Space'],
  switch: ['Tab', 'KeyQ'], pause: ['KeyP', 'Escape'],
  confirm: ['Enter', 'Space'],
};
