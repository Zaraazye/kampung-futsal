// Boot dan satu loop Kampung Futsal: input dibaca tiap frame, world maju
// dalam langkah tetap 1/60 detik, renderer melukis apa yang ada. Game
// bergerak di antara lima layar: judul, main, jeda, full-time, klasemen.
// ?seed=N mengunci keacakan. ?shot=start|play|goal|end (dengan &seed=N)
// men-stage adegan itu, melukis dua kali dan menyetel window.__shotReady
// untuk screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_END } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SEASON, SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const { input, tick, setActionHandler } = createInput(canvas);

let screen = SCREEN_TITLE;
let difficulty = 1;
let best = 0;
try { best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { best = 0; }

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* abaikan */ }
}

function announce(message) { status.textContent = message; }

function startSeason() {
  input.passPressed = false;
  input.shootReleased = null;
  input.charge = 0;
  world.resetSeason(difficulty);
  screen = SCREEN_PLAY;
  announce(`Laga 1: Kampung FC vs ${world.awayName()}. ${['Santai', 'Pro', 'Legenda'][difficulty]}.`);
}

setActionHandler((action, value) => {
  if (action === 'difficulty' && screen === SCREEN_TITLE) {
    difficulty = value;
    announce(`Difficulty: ${['Santai', 'Pro', 'Legenda'][value]}.`);
    return;
  }
  if (action === 'switch' && screen === SCREEN_PLAY) {
    world.switchControl();
    return;
  }
  if (action === ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Jeda.'); }
    else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Lanjut main.'); }
    return;
  }
  if (action === ACTION_CONFIRM) {
    if (screen === SCREEN_TITLE) startSeason();
    else if (screen === SCREEN_OVER) {
      if (world.nextMatch()) { screen = SCREEN_PLAY; announce(`Laga ${world.state.match} dimulai.`); }
      else screen = SCREEN_SEASON;
    } else if (screen === SCREEN_SEASON) {
      world.resetSeason(difficulty);
      screen = SCREEN_TITLE;
    }
  }
});

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  best = Math.max(best, scene.best || 0);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, { best, charge: 0 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    tick();
    // Klik mouse = pass ke arah titik klik.
    if (input.clickPass && screen === SCREEN_PLAY) {
      const cp = input.clickPass;
      input.clickPass = null;
      const me = world.controlledPlayer();
      if (me && world.state.ball.owner === me) world.passBall(me, cp.x, cp.y);
    }
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, input);
        if (events & EVENT_END) {
          screen = SCREEN_OVER;
          if (world.state.points > best) { best = world.state.points; saveBest(best); }
          announce(`Full time: Kampung FC ${world.state.homeScore}-${world.state.awayScore}. Grade ${world.state.grade}.`);
        }
      }
    }
    renderer.draw(world.state, screen, { best, charge: input.charge });
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
