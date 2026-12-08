// Renderer canvas 2D Kampung Futsal: lapangan kampung siang hari, dua tim,
// bola, HUD scoreboard + jam, ticker komentar, dan semua layar (judul
// sebagai brosur, jeda, full-time, klasemen season). Satu-satunya file
// yang tahu soal menggambar — world tidak tahu soal layar.
import { AWAY, BALL, CANVAS, DIFFICULTIES, FIELD, HOME, PLAYER, SEASON_MATCHES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_SEASON = 'season';

const STRIPES = ['#43a854', '#3a9a4b'];
const CONCRETE = '#b8a88a';
const CROWD_COLORS = ['#e23b3b', '#2b6fe3', '#f2c230', '#ffffff', '#222222', '#e88bb0'];

function fmtClock(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawCrowd(y, height, seed) {
    for (let x = 16; x < CANVAS.width - 16; x += 11) {
      for (let row = 0; row < 3; row += 1) {
        const n = (x * 31 + row * 17 + seed) % CROWD_COLORS.length;
        ctx.fillStyle = CROWD_COLORS[n];
        const bounce = ((x + row * 7 + seed) % 5 === 0) ? 2 : 0;
        ctx.beginPath();
        ctx.arc(x, y + 6 + row * (height / 3) - bounce, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawBackdrop(banner) {
    // Langit siang + tribun + rumah kampung di sudut atas + papan iklan.
    ctx.fillStyle = '#9fd4e8';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    // Awan.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [cx, cy, s] of [[220, 26, 1], [520, 18, 0.7], [820, 30, 0.85], [1080, 20, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22 * s, cy + 3, 24 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f7e8b0';
    ctx.beginPath(); ctx.arc(1140, 52, 30, 0, Math.PI * 2); ctx.fill();
    // Tribun atas (penonton) — 3 baris, lebih ramai.
    ctx.fillStyle = '#5d6b7a';
    ctx.fillRect(0, 0, CANVAS.width, 40);
    drawCrowd(4, 30, banner ? 3 : 1);
    // Beton sekeliling lapangan (digambar dulu, rumah + papan di atasnya).
    ctx.fillStyle = CONCRETE;
    ctx.fillRect(0, 64, CANVAS.width, CANVAS.height - 64);
    // Rumah kampung di sudut atas (tidak menutupi gawang).
    for (const hx of [4, CANVAS.width - 44]) {
      ctx.fillStyle = '#d98a4b';
      ctx.fillRect(hx, 96, 40, 60);
      ctx.fillStyle = '#a34d2d';
      ctx.beginPath();
      ctx.moveTo(hx - 4, 96); ctx.lineTo(hx + 20, 72); ctx.lineTo(hx + 44, 96); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8d6';
      ctx.fillRect(hx + 12, 116, 16, 20);
    }
    // Papan iklan di pinggir lapangan (atas + bawah).
    const boards = [
      ['KAMPUNG FUTSAL', '#e23b3b'], ['FUTSAL SEASON 2026', '#2b6fe3'],
      ['KAMPUNG FC', '#1d7a33'], ['GELORA KAMPUNG', '#f2c230'],
    ];
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    boards.forEach(([text, color], i) => {
      const bx = 120 + i * 290;
      ctx.fillStyle = color;
      ctx.fillRect(bx, 70, 250, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, bx + 125, 79);
      ctx.fillStyle = color;
      ctx.fillRect(bx, 676, 250, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, bx + 125, 685);
    });
  }

  function drawPitch() {
    const f = FIELD;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = STRIPES[i % 2];
      ctx.fillRect(f.x + (i * f.width) / 8, f.y, f.width / 8, f.height);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = FIELD.lineWidth;
    ctx.strokeRect(f.x, f.y, f.width, f.height);
    ctx.beginPath();
    ctx.moveTo(f.x + f.width / 2, f.y); ctx.lineTo(f.x + f.width / 2, f.y + f.height); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.x + f.width / 2, f.y + f.height / 2, 62, 0, Math.PI * 2); ctx.stroke();
    // Kotak penalti + kotak gawang.
    for (const left of [true, false]) {
      const x0 = left ? f.x : f.x + f.width;
      const dir = left ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), f.y + f.height / 2 - 150, 150, 300);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), f.y + f.height / 2 - 92, 62, 184);
    }
    // Titik penalti + sudut.
    for (const left of [true, false]) {
      const px = left ? f.x + 108 : f.x + f.width - 108;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px, f.y + f.height / 2, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Gawang: tiang + jaring (garis vertikal + horizontal).
    for (const left of [true, false]) {
      const gx = left ? f.x - FIELD.goalDepth : f.x + f.width;
      const gy = f.y + f.height / 2 - FIELD.goalHalf;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(Math.min(gx, gx + FIELD.goalDepth), gy, FIELD.goalDepth, FIELD.goalHalf * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(Math.min(gx, gx + FIELD.goalDepth) + (i * FIELD.goalDepth) / 4, gy);
        ctx.lineTo(Math.min(gx, gx + FIELD.goalDepth) + (i * FIELD.goalDepth) / 4, gy + FIELD.goalHalf * 2);
        ctx.stroke();
      }
      for (let j = 1; j < 5; j += 1) {
        ctx.beginPath();
        ctx.moveTo(Math.min(gx, gx + FIELD.goalDepth), gy + (j * FIELD.goalHalf * 2) / 5);
        ctx.lineTo(Math.min(gx, gx + FIELD.goalDepth) + FIELD.goalDepth, gy + (j * FIELD.goalHalf * 2) / 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(left ? f.x - 4 : f.x + f.width, gy - 4, 4, FIELD.goalHalf * 2 + 8);
    }
    // Tambalan rumput yang aus (tekstur lapangan).
    ctx.fillStyle = 'rgba(120,90,40,0.10)';
    for (const [px, py, pr] of [[0.2, 0.3, 46], [0.55, 0.7, 60], [0.8, 0.25, 40], [0.35, 0.55, 34]]) {
      ctx.beginPath();
      ctx.ellipse(f.x + px * f.width, f.y + py * f.height, pr, pr * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(p, controlled) {
    const kit = p.team === 'home' ? HOME : AWAY;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER.radius - 2, PLAYER.radius, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Nama pemain di atas kepala (dengan outline gelap supaya terbaca).
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(p.name, p.x, p.y - PLAYER.radius - 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.name, p.x, p.y - PLAYER.radius - 14);
    // Kiper yang loncat digambar miring (gambar di titik 0,0 setelah translate).
    const px = p.x, py = p.y;
    if (p.dive > 0) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.team === 'home' ? 0.5 : -0.5);
      ctx.fillStyle = kit.color;
      ctx.beginPath(); ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2); ctx.fill();
      // Garis kit (stripe putih di dada).
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-PLAYER.radius, -3, PLAYER.radius * 2, 5);
      ctx.strokeStyle = kit.dark;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = kit.text;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.index + 1), 0, 0.5);
      ctx.restore();
    } else {
      ctx.fillStyle = kit.color;
      ctx.beginPath(); ctx.arc(px, py, PLAYER.radius, 0, Math.PI * 2); ctx.fill();
      // Garis kit (stripe putih di dada).
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(px - PLAYER.radius, py - 3, PLAYER.radius * 2, 5);
      ctx.strokeStyle = kit.dark;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, PLAYER.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = kit.text;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.index + 1), px, py + 0.5);
    }
    if (controlled === p) {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 5, 0, Math.PI * 2); ctx.stroke();
      // Bar stamina di atas nama pemain.
      const w = 34;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - w / 2, p.y - PLAYER.radius - 28, w, 5);
      ctx.fillStyle = p.stamina > 30 ? '#7be382' : '#ff5d5d';
      ctx.fillRect(p.x - w / 2, p.y - PLAYER.radius - 28, (w * p.stamina) / 100, 5);
    }
    if (p.flash > 0) {
      ctx.fillStyle = 'rgba(255,225,77,0.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawBall(ball) {
    for (let i = 0; i < ball.trail.length; i += 1) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.12 + (i / ball.trail.length) * 0.2})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, BALL.radius * (0.5 + (i / ball.trail.length) * 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 7, BALL.radius, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 1, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawHud(state, screen, charge) {
    ctx.fillStyle = 'rgba(10,20,12,0.92)';
    ctx.fillRect(0, 40, CANVAS.width, 26);
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const diff = DIFFICULTIES[state.difficulty];
    const scoreText = `Kampung FC  ${state.homeScore} — ${state.awayScore}  ${state.match === 1 ? 'RW 05' : state.match === 2 ? 'Gang Mawar' : 'FC Lapangan'}`;
    // Chip warna tim di samping nama.
    ctx.fillStyle = HOME.color;
    ctx.fillRect(16, 47, 12, 12);
    const awayX = 34 + ctx.measureText(`Kampung FC  ${state.homeScore} — ${state.awayScore}  `).width - 16;
    ctx.fillStyle = AWAY.color;
    ctx.fillRect(awayX, 47, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(scoreText, 34, 53);
    ctx.textAlign = 'center';
    ctx.fillText(`⏱ ${fmtClock(state.clock)} / 02:30`, CANVAS.width / 2, 53);
    ctx.textAlign = 'right';
    ctx.fillText(`Laga ${state.match}/${SEASON_MATCHES} • ${diff.name} • Poin ${state.points}`, CANVAS.width - 16, 53);
    // Charge bar tembakan.
    if (screen === SCREEN_PLAY && charge > 0) {
      const w = 220;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect((CANVAS.width - w) / 2, 688, w, 10);
      ctx.fillStyle = charge > 0.66 ? '#ff5d5d' : '#ffe14d';
      ctx.fillRect((CANVAS.width - w) / 2, 688, w * charge, 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TEMBAKAN… lepas Spasi!', CANVAS.width / 2, 682);
    }
    // Ticker komentar.
    if (state.ticker.length > 0) {
      ctx.fillStyle = 'rgba(10,20,12,0.85)';
      ctx.fillRect(0, 696, CANVAS.width, 24);
      ctx.fillStyle = '#ffe14d';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`🎙 ${state.ticker[state.ticker.length - 1]}`, 16, 708);
    }
  }

  function drawGoalBanner(state) {
    if (state.goalBanner <= 0) return;
    const scale = 1 + 0.25 * Math.sin(state.goalBanner * 6);
    ctx.save();
    ctx.translate(CANVAS.width / 2, 330);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-260, -46, 520, 92);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.goalText, 0, 0);
    ctx.restore();
    // Confetti sederhana.
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 97) % CANVAS.width;
      const y = ((i * 61 + Math.floor(state.goalBanner * 120)) % 300) + 120;
      ctx.fillStyle = ['#e23b3b', '#f2c230', '#2b6fe3', '#ffffff'][i % 4];
      ctx.fillRect(x, y, 6, 4);
    }
  }

  function drawTitle(state, best) {
    drawBackdrop(false);
    drawPitch();
    ctx.fillStyle = 'rgba(8,18,10,0.72)';
    ctx.fillRect(190, 130, 900, 470);
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.strokeRect(190, 130, 900, 470);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAMPUNG FUTSAL', CANVAS.width / 2, 200);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('Futsal jalanan 5 lawan 5 — menangkan season 3 laga dan angkat piala!', CANVAS.width / 2, 238);
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    const features = [
      '✓  Mode Season: 3 laga, klasemen, poin, piala juara',
      '✓  3 Difficulty: Santai • Pro • Legenda  (tekan 1 / 2 / 3)',
      '✓  Passing, pressing, stamina, charged shot, kiper loncat',
      '✓  Throw-in, sepak pojok, tendangan gawang, crowd + komentator',
      '✓  Nama pemain (Budi, Agus, Bambang...) — komentator menyebut pencetak gol',
      '✓  Statistik full-time + grade S / A / B / C',
      '✓  Kontrol: WASD/panah gerak • Shift sprint • X pass • Spasi tembak • klik mouse pass',
    ];
    features.forEach((line, i) => ctx.fillText(line, 250, 282 + i * 28));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7be382';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Tekan ENTER untuk mulai', CANVAS.width / 2, 478);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    ctx.fillText(`Rekor poin season terbaik: ${best}  •  Kampung FC vs RW 05, Gang Mawar, FC Lapangan`, CANVAS.width / 2, 512);
    ctx.fillStyle = '#ffe14d';
    ctx.font = '14px sans-serif';
    ctx.fillText('Game ori — lapangan, nama tim dan komentator dibuat sendiri, bukan klon game komersial.', CANVAS.width / 2, 560);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8,18,10,0.7)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', CANVAS.width / 2, 340);
    ctx.font = '20px sans-serif';
    ctx.fillText('Tekan P untuk lanjut main', CANVAS.width / 2, 392);
  }

  function drawOver(state, best) {
    drawBackdrop(true);
    drawPitch();
    ctx.fillStyle = 'rgba(8,18,10,0.78)';
    ctx.fillRect(290, 120, 700, 470);
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.strokeRect(290, 120, 700, 470);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', CANVAS.width / 2, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Kampung FC  ${state.homeScore} — ${state.awayScore}  ${state.match === 1 ? 'RW 05' : state.match === 2 ? 'Gang Mawar' : 'FC Lapangan'}`, CANVAS.width / 2, 232);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    const rows = [
      `Tembakan: ${state.stats.shots}    Umpan sukses: ${state.stats.passes}`,
      `Tackle: ${state.stats.tackles}    Penyelamatan kiper: ${state.stats.saves}`,
      `Poin season: ${state.points}  (laga ${state.match}/${SEASON_MATCHES})`,
      `Rekor poin season terbaik: ${Math.max(best, state.points)}`,
    ];
    rows.forEach((line, i) => ctx.fillText(line, 360, 292 + i * 32));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 64px sans-serif';
    const gradeLabel = state.match < SEASON_MATCHES
      ? (state.grade === 'W' ? 'MENANG!' : state.grade === 'D' ? 'SERI' : 'KALAH')
      : `Grade ${state.grade}`;
    ctx.fillText(gradeLabel, CANVAS.width / 2, 452);
    ctx.fillStyle = '#7be382';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(state.match < SEASON_MATCHES ? 'Tekan ENTER: laga berikut' : 'Tekan ENTER: klasemen season', CANVAS.width / 2, 520);
  }

  function drawSeason(state) {
    drawBackdrop(false);
    drawPitch();
    ctx.fillStyle = 'rgba(8,18,10,0.8)';
    ctx.fillRect(290, 110, 700, 500);
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.strokeRect(290, 110, 700, 500);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KLASEMEN SEASON', CANVAS.width / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Kampung FC', 360, 220);
    ctx.fillText(`${state.points} poin   •   ${state.gf}-${state.ga} gol`, 360, 250);
    state.seasonTable.forEach((row, i) => {
      ctx.fillText(`${i + 1}. vs ${row.name}: ${row.points} poin (${row.gf}-${row.ga})`, 360, 300 + i * 34);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(state.points >= 7 ? '🏆 JUARA KAMPUNG!' : `Grade ${state.grade}`, CANVAS.width / 2, 452);
    ctx.fillStyle = '#7be382';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan ENTER: main season lagi', CANVAS.width / 2, 520);
  }

  function draw(state, screen, extras) {
    const { best = 0, charge = 0 } = extras || {};
    const controlled = state.players.find((p) => p.team === 'home' && p.index === state.controlled);
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    if (screen === SCREEN_SEASON) { drawSeason(state); return; }
    drawBackdrop(state.goalBanner > 0);
    drawPitch();
    for (const p of state.players) drawPlayer(p, screen === SCREEN_PLAY ? controlled : null);
    drawBall(state.ball);
    drawHud(state, screen, charge);
    drawGoalBanner(state);
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
