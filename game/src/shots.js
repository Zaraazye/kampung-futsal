// Staging screenshot: mengatur state world ke adegan tertentu secara
// deterministik (seed tetap), supaya screenshot adalah render nyata dari
// kode game sendiri di momen tersibuk — bukan lapangan kosong.
import { FIELD, MATCH_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SEASON, SCREEN_TITLE } from './render.js';

function placeCluster(world, spots) {
  // spots: daftar [team, index, xRel, yRel] posisi relatif lapangan 0..1.
  const f = FIELD;
  for (const [team, index, rx, ry] of spots) {
    const p = world.state.players.find((q) => q.team === team && q.index === index);
    if (!p) continue;
    p.x = f.x + rx * f.width;
    p.y = f.y + ry * f.height;
    p.vx = 0; p.vy = 0;
  }
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    world.resetSeason(world.state.difficulty);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Menit 67, skor 1-0, bola di kotak penalti lawan: FW kandang siap
    // tembak, 2 bek lawan pressing, kiper lawan siap loncat.
    world.resetSeason(world.state.difficulty);
    s.homeScore = 1; s.awayScore = 0;
    s.clock = 67; s.match = 1;
    placeCluster(world, [
      ['home', 4, 0.82, 0.5], ['home', 3, 0.68, 0.35], ['home', 2, 0.62, 0.72],
      ['home', 1, 0.45, 0.2], ['home', 0, 0.06, 0.5],
      ['away', 0, 0.94, 0.46], ['away', 1, 0.86, 0.32], ['away', 2, 0.86, 0.68],
      ['away', 3, 0.74, 0.5], ['away', 4, 0.55, 0.45],
    ]);
    const fw = s.players.find((p) => p.team === 'home' && p.index === 4);
    s.ball.owner = fw; s.ball.lastTouch = fw;
    s.ball.x = fw.x + 18; s.ball.y = fw.y;
    s.controlled = 4;
    s.ticker = ['Menit 67: Kampung FC menekan! Bambang siap menembak dari kotak penalti!'];
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'goal') {
    // Baru saja gol: bola di dalam gawang kanan, banner GOOOL, skor 2-1.
    world.resetSeason(world.state.difficulty);
    s.homeScore = 2; s.awayScore = 1;
    s.clock = 88; s.match = 1;
    s.goalBanner = 2.0; s.goalText = 'GOOOL! Kampung FC!';
    placeCluster(world, [
      ['home', 4, 0.9, 0.5], ['home', 3, 0.84, 0.4], ['home', 2, 0.84, 0.62],
      ['home', 1, 0.7, 0.3], ['home', 0, 0.06, 0.5],
      ['away', 0, 0.95, 0.55], ['away', 1, 0.88, 0.35], ['away', 2, 0.88, 0.65],
      ['away', 3, 0.76, 0.5], ['away', 4, 0.6, 0.45],
    ]);
    const f = FIELD;
    s.ball.owner = null;
    s.ball.x = f.x + f.width + 10; s.ball.y = f.y + f.height / 2;
    s.ball.vx = 0; s.ball.vy = 0;
    s.ticker = ['GOOOL! Kampung FC! Tendangan Budi tak terbendung!'];
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'season') {
    // Klasemen season: 3 laga menang semua, 9 poin, juara kampung, grade S.
    world.resetSeason(world.state.difficulty);
    s.match = 3; s.points = 9; s.gf = 7; s.ga = 2;
    s.seasonTable = [
      { name: 'RW 05', points: 3, gf: 2, ga: 1 },
      { name: 'Gang Mawar', points: 3, gf: 3, ga: 1 },
      { name: 'FC Lapangan', points: 3, gf: 2, ga: 0 },
    ];
    s.grade = 'S';
    s.homeScore = 2; s.awayScore = 0;
    return { screen: SCREEN_SEASON, best: 9 };
  }
  // 'end': full-time, skor 2-1, statistik terisi, grade A.
  world.resetSeason(world.state.difficulty);
  s.homeScore = 2; s.awayScore = 1;
  s.clock = MATCH_SECONDS; s.over = true;
  s.match = 1; s.points = 3; s.gf = 2; s.ga = 1;
  s.grade = 'W';
  s.stats = { shots: 9, passes: 24, tackles: 7, saves: 3 };
  s.ticker = ['FT: Kampung FC 2-1 RW 05 — MENANG!'];
  return { screen: SCREEN_OVER, best: 3 };
}
