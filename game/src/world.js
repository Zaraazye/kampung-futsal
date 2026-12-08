// Aturan dan state Kampung Futsal. Tidak ada drawing dan tidak ada browser
// di sini: step() memajukan satu langkah tetap dan mengembalikan kejadian
// sebagai bit flag, supaya pemanggil bisa bereaksi tanpa world tahu soal
// layar atau suara. Semua keacakan berasal dari RNG ber-seed yang disuntik.
import {
  AWAY, AWAY_NAMES, AWAY_NAMES_PLAYERS, AWAY_SPOTS, BALL, DIFFICULTIES, FIELD, HOME,
  HOME_NAMES, HOME_SPOTS, MATCH_SECONDS, PLAYER, ROLES, SEASON_MATCHES,
} from './config.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_END = 4;
export const EVENT_KICKOFF = 8;

const TAU = Math.PI * 2;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

function makePlayer(team, role, spot, index) {
  const names = team === 'home' ? HOME_NAMES : AWAY_NAMES_PLAYERS;
  return {
    team, role, index,
    name: names[index] || `Pemain ${index + 1}`,
    x: 0, y: 0, vx: 0, vy: 0,
    homeX: spot[0], homeY: spot[1],
    stamina: PLAYER.staminaMax,
    tackle: 0, dive: 0, diveX: 0, diveY: 0,
    flash: 0,
  };
}

export function createWorld(random) {
  const state = {
    difficulty: 1,
    match: 1, // laga ke-1..3 di season
    points: 0, gf: 0, ga: 0,
    seasonTable: [], // {name, points, gf, ga} per lawan setelah tiap laga
    homeScore: 0, awayScore: 0,
    clock: 0, over: false,
    goalBanner: 0, goalText: '',
    ticker: [],
    best: 0,
    grade: '',
    stats: { shots: 0, passes: 0, tackles: 0, saves: 0 },
    protect: 0, // detik kebal tackle (setelah direbut / kickoff)
    aiShotCd: 0, // jeda antar tembakan AI supaya tidak rapid-fire
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null, lastTouch: null, trail: [] },
    controlled: 4, // index pemain kandang yang dikendalikan (mulai FW)
    kickoffTeam: 'home',
  };

  function buildPlayers() {
    state.players = [];
    for (let i = 0; i < 5; i += 1) {
      state.players.push(makePlayer('home', ROLES[i], HOME_SPOTS[i], i));
      state.players.push(makePlayer('away', ROLES[i], AWAY_SPOTS[i], i));
    }
  }

  function placeForKickoff(teamWithBall) {
    const f = FIELD;
    for (const p of state.players) {
      const s = p.team === 'home' ? HOME_SPOTS[p.index] : AWAY_SPOTS[p.index];
      p.x = f.x + s[0] * f.width;
      p.y = f.y + s[1] * f.height;
      p.vx = 0; p.vy = 0; p.tackle = 0; p.dive = 0; p.flash = 0;
      if (p.role !== 'GK') p.stamina = PLAYER.staminaMax;
    }
    state.ball.x = f.x + f.width / 2;
    state.ball.y = f.y + f.height / 2;
    state.ball.vx = 0; state.ball.vy = 0;
    state.ball.trail = [];
    const fw = state.players.find((p) => p.team === teamWithBall && p.role === 'FW');
    state.ball.owner = fw;
    state.ball.lastTouch = fw;
    state.controlled = teamWithBall === 'home' ? 4 : 4;
    state.protect = PLAYER.tackleProtect;
  }

  function resetMatch() {
    state.homeScore = 0; state.awayScore = 0;
    state.clock = 0; state.over = false;
    state.goalBanner = 0; state.goalText = '';
    state.ticker = [];
    state.stats = { shots: 0, passes: 0, tackles: 0, saves: 0 };
    state.grade = '';
    buildPlayers();
    placeForKickoff('home');
    state.kickoffTeam = 'home';
  }

  function resetSeason(difficulty) {
    state.difficulty = difficulty;
    state.match = 1; state.points = 0; state.gf = 0; state.ga = 0;
    state.seasonTable = AWAY_NAMES.map((n) => ({ name: n, points: 0, gf: 0, ga: 0 }));
    resetMatch();
  }

  function awayName() { return AWAY_NAMES[state.match - 1]; }

  function gradeFor(points, gf, ga) {
    if (points >= 9) return 'S';
    if (points >= 7) return 'A';
    if (points >= 4) return 'B';
    return 'C';
  }

  function finishMatch() {
    state.over = true;
    const won = state.homeScore > state.awayScore;
    const draw = state.homeScore === state.awayScore;
    const pts = won ? 3 : draw ? 1 : 0;
    state.points += pts;
    state.gf += state.homeScore; state.ga += state.awayScore;
    const row = state.seasonTable[state.match - 1];
    if (row) { row.points = pts; row.gf = state.homeScore; row.ga = state.awayScore; }
    state.grade = state.match >= SEASON_MATCHES
      ? gradeFor(state.points, state.gf, state.ga)
      : (won ? 'W' : draw ? 'D' : 'L');
    pushTicker(`FT: Kampung FC ${state.homeScore}-${state.awayScore} ${awayName()} — ${won ? 'MENANG!' : draw ? 'Seri.' : 'Kalah.'}`);
  }

  function pushTicker(text) {
    state.ticker.push(text);
    if (state.ticker.length > 3) state.ticker.shift();
  }

  function goalScored(team) {
    const scorer = state.ball.lastTouch;
    if (team === 'home') { state.homeScore += 1; state.goalText = `GOOOL! ${scorer ? scorer.name : 'Kampung FC'}!`; }
    else { state.awayScore += 1; state.goalText = `Gol ${scorer ? scorer.name : awayName()}...`; }
    state.goalBanner = 2.2;
    pushTicker(state.goalText);
    placeForKickoff(team === 'home' ? 'away' : 'home');
    state.kickoffTeam = team === 'home' ? 'away' : 'home';
  }

  function restartAfterGoal(team) {
    // Dipakai renderer: banner sudah dihitung di goalScored.
    return team;
  }

  // ---- kontrol pemain ----
  function controlledPlayer() {
    return state.players.find((p) => p.team === 'home' && p.index === state.controlled);
  }

  function nearestHomeToBall(exclude) {
    let bestP = null; let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== 'home' || p.role === 'GK' || p === exclude) continue;
      const d = dist(p.x, p.y, state.ball.x, state.ball.y);
      if (d < bestD) { bestD = d; bestP = p; }
    }
    return bestP;
  }

  function switchControl() {
    const next = nearestHomeToBall(controlledPlayer());
    if (next) state.controlled = next.index;
  }

  function autoSwitch() {
    // Saat bola lepas, kendali pindah ke pemain kandang terdekat.
    if (!state.ball.owner || state.ball.owner.team !== 'home') {
      const next = nearestHomeToBall(null);
      if (next) state.controlled = next.index;
    }
  }

  function passBall(from, tx, ty) {
    // Cari rekan setim yang posisinya paling searah target.
    let bestP = null; let bestScore = -Infinity;
    const dx = tx - from.x, dy = ty - from.y;
    const dl = Math.hypot(dx, dy) || 1;
    for (const p of state.players) {
      if (p.team !== from.team || p === from || p.role === 'GK') continue;
      const px = p.x - from.x, py = p.y - from.y;
      const pl = Math.hypot(px, py) || 1;
      const align = (px * dx + py * dy) / (pl * dl);
      const score = align * 2 - pl / 900;
      if (score > bestScore) { bestScore = score; bestP = p; }
    }
    if (!bestP) return false;
    const lead = 0.25;
    const gx = bestP.x + bestP.vx * lead, gy = bestP.y + bestP.vy * lead;
    const bx = gx - state.ball.x, by = gy - state.ball.y;
    const bl = Math.hypot(bx, by) || 1;
    const speed = Math.min(BALL.passSpeed, 380 + bl * 0.55);
    state.ball.vx = (bx / bl) * speed;
    state.ball.vy = (by / bl) * speed;
    state.ball.owner = null;
    state.ball.lastTouch = from;
    state.stats.passes += from.team === 'home' ? 1 : 0;
    return true;
  }

function shootBall(from, power) {
    const f = FIELD;
    const gx = from.team === 'home' ? f.x + f.width : f.x;
    // Arahkan ke sudut gawang yang jauh dari kiper, dengan sedikit error
    // (makin keras tembakan, makin besar error) — tidak semua tembakan on target.
    const gk = state.players.find((p) => p.team !== from.team && p.role === 'GK');
    const err = (random() - 0.5) * (30 + 40 * clamp(power, 0, 1));
    const aimY = (gk && gk.y > f.y + f.height / 2)
      ? f.y + f.height / 2 - FIELD.goalHalf * 0.55 + err
      : f.y + f.height / 2 + FIELD.goalHalf * 0.55 + err;
    const dx = gx - state.ball.x, dy = aimY - state.ball.y;
    const dl = Math.hypot(dx, dy) || 1;
    const speed = BALL.shotSpeed * (0.75 + 0.65 * clamp(power, 0, 1));
    state.ball.vx = (dx / dl) * speed;
    state.ball.vy = (dy / dl) * speed;
    state.ball.owner = null;
    state.ball.lastTouch = from;
    from.stamina = Math.max(0, from.stamina - PLAYER.staminaShotCost);
    if (from.team === 'home') state.stats.shots += 1;
  }

  // ---- AI ----
  function aiMove(p, dt) {
    const f = FIELD;
    const diff = DIFFICULTIES[state.difficulty];
    const ball = state.ball;
    // Pemilik bola (AI): giring ke gawang lawan, tembak saat dekat,
    // umpan saat ditekan. Kiper yang menangkap langsung distribusi.
    if (ball.owner === p) {
      if (p.role === 'GK') {
        const df = state.players.find((q) => q.team === p.team && q.role === 'DF');
        if (df) passBall(p, df.x, df.y);
        return;
      }
      const oppGoalX = p.team === 'home' ? f.x + f.width : f.x;
      const dGoal = dist(p.x, p.y, oppGoalX, f.y + f.height / 2);
      if (dGoal < 300 && state.aiShotCd <= 0) { state.aiShotCd = 1.2; shootBall(p, 0.7 + random() * 0.3); return; }
      const nearestFoe = Math.min(...state.players
        .filter((q) => q.team !== p.team)
        .map((q) => dist(q.x, q.y, p.x, p.y)));
      if (nearestFoe < 48 && random() < 0.04) {
        passBall(p, oppGoalX, ball.y + (random() - 0.5) * 200);
        return;
      }
      const tx = oppGoalX, ty = f.y + f.height / 2 + (p.homeY - 0.5) * 160;
      const dx = tx - p.x, dy = ty - p.y;
      const dl = Math.hypot(dx, dy) || 1;
      const speed = PLAYER.dribble * diff.ai;
      p.vx = (dx / dl) * speed; p.vy = (dy / dl) * speed;
      return;
    }
    const speed = PLAYER.walk * diff.ai * (p.role === 'GK' ? 0.92 : 1);
    let tx = f.x + p.homeX * f.width;
    let ty = f.y + p.homeY * f.height;
    let pressing = false; // 2 pemain terdekat sprint menekan pembawa bola
    const isAway = p.team === 'away';
    const myGoalX = isAway ? f.x + f.width : f.x;
    const oppGoalX = isAway ? f.x : f.x + f.width;

    if (p.role === 'GK') {
      // Kiper: jaga garis gawang, ikuti bola, loncat saat tembakan datang.
      tx = myGoalX + (isAway ? -14 : 14);
      ty = clamp(ball.y, f.y + f.height / 2 - FIELD.goalHalf, f.y + f.height / 2 + FIELD.goalHalf);
      if (!ball.owner) {
        const shotComing = Math.abs(ball.vx) > 420 && Math.sign(ball.vx) === Math.sign(myGoalX - ball.x);
        const close = dist(ball.x, ball.y, myGoalX, f.y + f.height / 2) < 340;
        if (shotComing && close && p.dive <= 0 && random() < 0.75) {
          p.dive = 0.55;
          // Loncat ke posisi PROYEKSI bola di garis gawang (bukan posisi
          // bola sekarang) dengan sedikit error — tidak semua tembakan terselamatkan.
          const t = (myGoalX - ball.x) / (ball.vx || 1);
          const projY = ball.y + ball.vy * t;
          p.diveX = clamp(projY - p.y + (random() - 0.5) * 70, -110, 110);
          p.diveY = 0;
          state.stats.saves += p.team === 'away' ? 0 : 1;
        }
      }
      if (p.dive > 0) {
        p.dive -= dt;
        p.y += p.diveX * 3.2 * dt;
        p.y = clamp(p.y, f.y + 20, f.y + f.height - 20);
        return;
      }
      // Kiper tangkap bola lambat yang datang.
      if (!ball.owner && dist(p.x, p.y, ball.x, ball.y) < PLAYER.radius + BALL.radius + 4
        && Math.hypot(ball.vx, ball.vy) < 500) {
        ball.owner = p; ball.vx = 0; ball.vy = 0; ball.lastTouch = p;
      }
    } else if (ball.owner && ball.owner.team === p.team) {
      // Rekan setim pemilik bola: dukung — satu lari ke depan, lainnya jaga posisi.
      if (p.index === 4) { tx = oppGoalX + (isAway ? 90 : -90); ty = ball.y * 0.6 + (f.y + f.height / 2) * 0.4; }
      else { tx = f.x + p.homeX * f.width + (ball.x - (f.x + f.width / 2)) * 0.18; ty = f.y + p.homeY * f.height; }
    } else if (ball.owner) {
      // Lawan pegang bola: 2 terdekat pressing, sisanya jaga shape.
      const d = dist(p.x, p.y, ball.x, ball.y);
      const pressers = state.players
        .filter((q) => q.team === p.team && q.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (pressers[0] === p || pressers[1] === p) { tx = ball.x; ty = ball.y; pressing = true; }
      else {
        tx = clamp(ball.x + (isAway ? -110 : 110), f.x + 30, f.x + f.width - 30);
        ty = clamp(p.homeY * f.height + f.y + (ball.y - (f.y + f.height / 2)) * 0.25, f.y + 30, f.y + f.height - 30);
      }
      void d;
    } else {
      // Bola lepas: yang terdekat mengejar, sisanya jaga posisi.
      const chasers = state.players
        .filter((q) => q.team === p.team && q.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (chasers[0] === p) { tx = ball.x; ty = ball.y; }
    }

    const dx = tx - p.x, dy = ty - p.y;
    const dl = Math.hypot(dx, dy);
    if (dl > 4) {
      const sp = Math.min(speed * (pressing ? 1.45 : 1), (dl / dt) * 0.9);
      p.vx = (dx / dl) * sp; p.vy = (dy / dl) * sp;
    } else { p.vx = 0; p.vy = 0; }
  }

  function tackleCheck(dt) {
    // Lawan yang menempel pembawa bola cukup lama merebutnya.
    const ball = state.ball;
    if (!ball.owner || state.protect > 0) return;
    for (const p of state.players) {
      if (!ball.owner) return; // sudah direbut di iterasi ini
      if (p.team === ball.owner.team) continue;
      if (dist(p.x, p.y, ball.owner.x, ball.owner.y) < PLAYER.radius * 2 + 10) {
        p.tackle += dt;
        if (p.tackle >= PLAYER.tackleTime) {
          p.tackle = 0;
          const deflected = random() * TAU;
          ball.vx = Math.cos(deflected) * 160;
          ball.vy = Math.sin(deflected) * 160;
          ball.lastTouch = p;
          ball.owner = null;
          state.protect = PLAYER.tackleProtect;
          if (p.team === 'home') state.stats.tackles += 1;
          pushTicker(`${p.team === 'away' ? awayName() : 'Kampung FC'} merebut bola!`);
        }
      } else p.tackle = 0;
    }
  }

  function stepBall(dt) {
    const f = FIELD;
    const ball = state.ball;
    if (ball.owner) {
      // Bola menempel di depan pembawa bola.
      const o = ball.owner;
      const dirx = o.vx, diry = o.vy;
      const dl = Math.hypot(dirx, diry);
      const nx = dl > 1 ? dirx / dl : (o.team === 'home' ? 1 : -1);
      const ny = dl > 1 ? diry / dl : 0;
      ball.x = o.x + nx * (PLAYER.radius + BALL.radius + 2);
      ball.y = o.y + ny * (PLAYER.radius + BALL.radius + 2);
      ball.vx = 0; ball.vy = 0;
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 6) ball.trail.shift();
      return;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const decay = Math.exp(-BALL.friction * dt);
    ball.vx *= decay; ball.vy *= decay;
    if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) { ball.vx = 0; ball.vy = 0; }
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 8) ball.trail.shift();
    // Tangkap bola lepas yang lambat; kiper menahan bola yang datang ke
    // arahnya — ditangkap kalau cukup pelan, ditepis kalau terlalu keras.
    // (Tanpa ini, kiper yang sudah berada di jalur tembakan pun tidak
    // menghentikan bola karena cek gol tidak peduli posisi kiper.)
    for (const p of state.players) {
      const reach = PLAYER.radius + BALL.radius + (p.dive > 0 ? 12 : 2);
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < reach) {
        const speed = Math.hypot(ball.vx, ball.vy);
        if (p.role === 'GK') {
          if (speed < 900) {
            ball.owner = p; ball.vx = 0; ball.vy = 0; ball.lastTouch = p;
            if (p.team === 'home') autoSwitch();
            break;
          }
          // Tepis: buang bola ke arah touchline (bukan kembali ke tengah
          // tempat penyerang menunggu rebound), dengan sedikit acak.
          const toSide = ball.y < f.y + f.height / 2 ? -1 : 1;
          ball.vx = -Math.sign(ball.vx || 1) * speed * 0.18;
          ball.vy = toSide * speed * (0.55 + random() * 0.3);
          ball.lastTouch = p;
          state.protect = PLAYER.tackleProtect;
          if (p.team === 'home') state.stats.saves += 1;
          pushTicker('Penyelamatan gemilang kiper!');
          break;
        }
        if (speed < 260) {
          ball.owner = p; ball.vx = 0; ball.vy = 0; ball.lastTouch = p;
          if (p.team === 'home') autoSwitch();
          break;
        }
      }
    }
  }

  function stepBounds() {
    const f = FIELD;
    const ball = state.ball;
    const cy = f.y + f.height / 2;
    const inMouth = Math.abs(ball.y - cy) < FIELD.goalHalf;
    // Gol: bola SELURUHNYA melewati garis gawang di dalam mulut gawang.
    if (ball.x + BALL.radius < f.x && inMouth && !ball.owner) { goalScored('away'); return EVENT_GOAL_AWAY; }
    if (ball.x - BALL.radius > f.x + f.width && inMouth && !ball.owner) { goalScored('home'); return EVENT_GOAL_HOME; }
    // Keluar lapangan di luar mulut gawang: tendangan ke dalam / pojok /
    // tendangan gawang (bola kembali ke pemain terdekat tim lawan sentuh).
    // Di dalam mulut gawang bola dibiarkan masuk ke jaring (gol dicek di atas).
    if (ball.x < f.x) {
      if (!inMouth) { ball.x = f.x; ball.vx = 0; restartThrowIn('x', 'left'); }
    } else if (ball.x > f.x + f.width) {
      if (!inMouth) { ball.x = f.x + f.width; ball.vx = 0; restartThrowIn('x', 'right'); }
    }
    if (ball.y < f.y) {
      ball.y = f.y; ball.vy = 0;
      restartThrowIn('y', 'top');
    } else if (ball.y > f.y + f.height) {
      ball.y = f.y + f.height; ball.vy = 0;
      restartThrowIn('y', 'bottom');
    }
    return 0;
  }

  function restartThrowIn(axis, side) {
    // Sederhana & adil: bola kembali ke pemain terdekat dari tim yang
    // terakhir TIDAK menyentuh bola, di titik keluar.
    const ball = state.ball;
    const other = ball.lastTouch && ball.lastTouch.team === 'home' ? 'away' : 'home';
    let bestP = null; let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== other) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; bestP = p; }
    }
    void axis; void side;
    if (bestP) { ball.owner = bestP; ball.vx = 0; ball.vy = 0; ball.lastTouch = bestP; }
  }

  function stepPlayers(dt, input) {
    const diff = DIFFICULTIES[state.difficulty];
    for (const p of state.players) {
      if (p.flash > 0) p.flash -= dt;
      if (p.team === 'home' && p.index === state.controlled && input) {
        // Pemain yang dikendalikan: baca input.
        let mx = 0, my = 0;
        if (input.left) mx -= 1;
        if (input.right) mx += 1;
        if (input.up) my -= 1;
        if (input.down) my += 1;
        const ml = Math.hypot(mx, my) || 1;
        const sprinting = input.sprint && p.stamina > 1 && (mx !== 0 || my !== 0);
        const hasBall = state.ball.owner === p;
        let speed = sprinting ? PLAYER.sprint : PLAYER.walk;
        if (hasBall) speed = Math.min(speed, PLAYER.dribble + (sprinting ? 55 : 0));
        speed *= (0.72 + 0.28 * (p.stamina / PLAYER.staminaMax));
        p.vx = (mx / ml) * speed * (mx !== 0 || my !== 0 ? 1 : 0);
        p.vy = (my / ml) * speed * (mx !== 0 || my !== 0 ? 1 : 0);
        if (sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * diff.stamina * dt);
        else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
        if (input.passPressed) { input.passPressed = false; if (state.ball.owner === p) passBall(p, p.x + (p.team === 'home' ? 200 : -200), p.y); }
        if (input.shootReleased !== null) {
          const power = input.shootReleased;
          input.shootReleased = null;
          if (state.ball.owner === p) shootBall(p, power);
        }
      } else {
        aiMove(p, dt);
        if (p.team === 'away' || p.index !== state.controlled) {
          p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, FIELD.x + PLAYER.radius, FIELD.x + FIELD.width - PLAYER.radius);
      p.y = clamp(p.y, FIELD.y + PLAYER.radius, FIELD.y + FIELD.height - PLAYER.radius);
    }
  }

  function step(dt, input) {
    let events = 0;
    if (state.over) return events;
    state.clock += dt;
    if (state.protect > 0) state.protect -= dt;
    if (state.aiShotCd > 0) state.aiShotCd -= dt;
    if (state.goalBanner > 0) state.goalBanner -= dt;
    if (state.clock >= MATCH_SECONDS) { finishMatch(); return EVENT_END; }
    stepPlayers(dt, input);
    stepBall(dt);
    tackleCheck(dt);
    events |= stepBounds();
    autoSwitch();
    return events;
  }

  function nextMatch() {
    if (state.match >= SEASON_MATCHES) return false;
    state.match += 1;
    resetMatch();
    pushTicker(`Laga ${state.match}: Kampung FC vs ${awayName()}`);
    return true;
  }

  resetSeason(1);
  return {
    state,
    resetSeason, resetMatch, nextMatch, step,
    controlledPlayer, switchControl, passBall, shootBall,
    awayName, goalScored, restartAfterGoal,
  };
}
