// main.js — game loop + state machine (title / play / caught / escaped),
// spawning, collisions, scoring and all screen rendering. The one file
// that wires every other module together.
import { createTurkey, updateTurkey, drawTurkey, turkeyBox, stumble as turkeyStumble, TURKEY_X, GROUND_Y } from './turkey.js';
import { createFarmer, updateFarmer, throwNet, drawFarmer, farmerScreenX } from './farmer.js';
import { drawWorld, stageFor } from './world.js';
import { spawnObstacle, updateObstacles, drawObstacles, obstacleBox } from './obstacles.js';
import { spawnPickup, updatePickups, drawPickups, pickupBox } from './pickups.js';
import { drawHud, drawBanner } from './hud.js';
import * as audio from './audio.js';
import * as input from './input.js';

const W = 1280, H = 720;
const WIN_DIST = 1200;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'title',       // title | play | caught | escaped
  time: 0,
  dist: 0,
  score: 0,
  lives: 3,
  speed: 300,
  scrollPx: 0,
  turkey: createTurkey(),
  farmer: createFarmer(),
  obstacles: [],
  pickups: [],
  spawnT: 1.2,
  banner: null,         // {text, sub, t}
  bannerT: 0,
  slowed: false,
  stingT: 0,
  endT: 0,
  titleTurkey: createTurkey(),
  muted: false,
};
window.__game = game;

function resetRun(startDist) {
  game.dist = startDist || 0;
  game.score = Math.floor(game.dist * 0.5);
  game.lives = 3;
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.obstacles = [];
  game.pickups = [];
  game.spawnT = 0.8;
  game.banner = null;
  game.bannerT = 0;
  game.slowed = false;
  game.state = 'play';
}

function showBanner(text, sub) {
  game.banner = { text, sub: sub || '' };
  game.bannerT = 2.2;
}

function stageSpeed(dist) {
  return Math.min(560, 300 + dist * 0.16);
}

// --- spawning -------------------------------------------------------------
function pickKind(dist) {
  const r = Math.random();
  if (dist < 400) {
    if (r < 0.34) return 'fence';
    if (r < 0.55) return 'pumpkin';
    if (r < 0.70) return 'mud';
    if (r < 0.84) return 'vent';
    return 'scarecrow';
  }
  if (dist < 900) {
    if (r < 0.24) return 'fence';
    if (r < 0.42) return 'pumpkin';
    if (r < 0.56) return 'knife';
    if (r < 0.70) return 'mud';
    if (r < 0.86) return 'scarecrow';
    return 'branch';
  }
  if (r < 0.22) return 'branch';
  if (r < 0.44) return 'knife';
  if (r < 0.62) return 'pumpkin';
  if (r < 0.78) return 'mud';
  if (r < 0.90) return 'fence';
  return 'scarecrow';
}

function spawnWave() {
  const kind = pickKind(game.dist);
  const x = W + 80 + Math.random() * 120;
  if (kind === 'knife') {
    // Telegraph first: the knife hangs in the air, then drops onto the
    // spot marked by its shadow and glint.
    const o = spawnObstacle('knife', x, {});
    o.state = 'telegraph';
    o.tipY = -40;
    o.targetX = x;
    game.obstacles.push(o);
  } else {
    game.obstacles.push(spawnObstacle(kind, x, {}));
  }
  // Sometimes a corn trail rides along with the obstacle.
  if (Math.random() < 0.55) {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      game.pickups.push(spawnPickup('corn', x + 90 + i * 52, GROUND_Y - 26));
    }
  }
  if (Math.random() < 0.10) {
    game.pickups.push(spawnPickup('golden', x + 200, GROUND_Y - 190));
  }
}

// --- collisions -----------------------------------------------------------
function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function handleHit(ob) {
  const t = game.turkey;
  if (t.invulnT > 0) return;
  if (t.dashT > 0 && t.dashThrough) {
    t.dashThrough = false;
    game.score += 5;
    game.obstacles = game.obstacles.filter((o) => o !== ob);
    return;
  }
  game.lives -= 1;
  game.farmer.gap = Math.max(0, game.farmer.gap - 9);
  turkeyStumble(t);
  audio.playThud();
  game.obstacles = game.obstacles.filter((o) => o !== ob);
  if (game.lives <= 0) endRun('caught');
}

function endRun(kind) {
  game.state = kind;
  game.endT = 0;
  if (kind === 'escaped') audio.playFanfare();
  else audio.playCaught();
}

// --- update ---------------------------------------------------------------
function update(dt) {
  game.time += dt;
  if (game.bannerT > 0) game.bannerT -= dt;
  if (input.pressedMute()) game.muted = audio.toggleMute();

  if (game.state === 'title') {
    game.scrollPx += 40 * dt;
    game.titleTurkey.runPhase += dt * 9;
    if (input.pressedEnter() || clickedIn(440, 470, 400, 64)) {
      audio.unlockAudio();
      audio.playGobble();
      resetRun(0);
      showBanner('STAGE 1 · FARMYARD', 'Run, Gus, run!');
    }
    return;
  }
  if (game.state === 'caught' || game.state === 'escaped') {
    game.endT += dt;
    // Restart on R / Enter / click. No grace delay: a press made the
    // instant the run ends must not be swallowed by the end screen.
    if (input.pressedRestart() || clickedIn(440, 540, 400, 64)) {
      audio.unlockAudio();
      resetRun(0);
      showBanner('STAGE 1 · FARMYARD', 'Run, Gus, run!');
    }
    return;
  }

  // --- play ---
  const t = game.turkey;
  const act = updateTurkey(t, dt, input, game.speed);
  if (act === 'jump') audio.playGobble();
  if (act === 'dash') audio.playDash();

  let speed = stageSpeed(game.dist);
  if (t.dashT > 0) speed *= 1.8;
  game.speed = speed;

  // Stage banners.
  const st = stageFor(game.dist);
  if (game.dist >= 400 && game.dist - speed * dt * 0.075 < 400) showBanner('STAGE 2 · CORNFIELD', 'Watch the sky — carving knives!');
  if (game.dist >= 900 && game.dist - speed * dt * 0.075 < 900) showBanner('STAGE 3 · WILD WOODS', 'Almost free — mind the branches!');

  game.dist += speed * dt * 0.075;
  game.score = Math.max(game.score, Math.floor(game.dist * 0.5));
  game.scrollPx += speed * dt;

  // Spawning gets denser with distance.
  game.spawnT -= dt;
  if (game.spawnT <= 0) {
    spawnWave();
    game.spawnT = Math.max(1.0, 2.1 - game.dist / 900) + Math.random() * 0.5;
  }

  // Farmer AI: net throws and the closing gap.
  const netDue = updateFarmer(game.farmer, dt, speed, game.slowed, game.farmer.gap < 10);
  if (netDue && game.dist > 60) {
    game.farmer.throwAnim = 0.55;
    throwNet(game.farmer, farmerScreenX(game.farmer.gap));
    audio.playSting();
  }
  game.stingT -= dt;
  if (game.farmer.gap < 8 && game.stingT <= 0) { audio.playSting(); game.stingT = 4; }
  if (game.farmer.gap <= 0) { endRun('caught'); return; }

  // Obstacles & pickups move with the world.
  game.obstacles = updateObstacles(game.obstacles, dt, speed);
  game.pickups = updatePickups(game.pickups, dt, speed);

  // Mud slows Gus while he is in it — the farmer closes in.
  const tb = turkeyBox(t);
  game.slowed = false;
  for (const o of game.obstacles) {
    if (o.kind === 'mud' && boxesOverlap(tb, obstacleBox(o))) game.slowed = true;
  }
  if (game.slowed) game.speed *= 0.55;

  // Net collision: slide under it, or it tangles Gus. A stuck net lies
  // on the ground and scrolls left with the world like any obstacle.
  const net = game.farmer.net;
  if (net && net.stuck) net.x -= speed * dt;
  if (net) {
    const nb = { x: net.x - 22, y: GROUND_Y - net.y - 22, w: 44, h: 44 };
    if (net.y < 60 && boxesOverlap(tb, nb) && t.dashT <= 0) handleHitNet();
    if (net.stuck && boxesOverlap(tb, { x: net.x - 24, y: GROUND_Y - 20, w: 48, h: 20 })) {
      // Stuck net on the ground trips Gus unless he jumps it.
      if (t.grounded) handleHitNet();
    }
  }

  // Obstacle collisions.
  for (const o of [...game.obstacles]) {
    if (o.kind === 'mud') continue;
    if (boxesOverlap(tb, obstacleBox(o))) handleHit(o);
    if (game.state !== 'play') return;
  }

  // Pickups.
  for (const p of game.pickups) {
    if (!p.taken && boxesOverlap(tb, pickupBox(p))) {
      p.taken = true;
      if (p.kind === 'corn') { game.score += 10; audio.playChirp(); }
      else { game.score += 50; audio.playGolden(); }
    }
  }

  if (game.dist >= WIN_DIST) endRun('escaped');
}

function handleHitNet() {
  const t = game.turkey;
  if (t.invulnT > 0) return;
  if (t.dashT > 0 && t.dashThrough) { t.dashThrough = false; game.score += 5; game.farmer.net = null; return; }
  game.lives -= 1;
  game.farmer.gap = Math.max(0, game.farmer.gap - 9);
  turkeyStumble(t);
  audio.playThud();
  game.farmer.net = null;
  if (game.lives <= 0) endRun('caught');
}

function clickedIn(x, y, w, h) {
  const c = input.clickPos();
  return c.clicked && c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h;
}

// --- drawing --------------------------------------------------------------
function draw() {
  ctx.clearRect(0, 0, W, H);
  const st = stageFor(game.dist);

  if (game.state === 'title') {
    drawWorld(ctx, 0, game.time, game.scrollPx);
    // Big hero turkey, idle-bobbing on the farmyard grass.
    const tt = game.titleTurkey;
    tt.y = 0; tt.grounded = true;
    ctx.save();
    ctx.translate(300, 600);
    ctx.scale(1.9, 1.9);
    ctx.translate(-300, -600);
    drawTurkey(ctx, tt, game.time);
    ctx.restore();
    // Title block.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillText('GOBBLE DASH', 640, 150);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('The Great Thanksgiving Escape', 640, 196);
    ctx.fillStyle = '#5e2f0f';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Gus the turkey is on the run — Farmer Bram is right behind him.', 640, 240);
    ctx.fillText('Reach the wild woods, 1200 m away. Three stumbles and dinner is served.', 640, 272);
    // Controls card.
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    ctx.strokeStyle = '#5e2f0f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(380, 300, 520, 140, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5e2f0f';
    ctx.textAlign = 'left';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText('SPACE / W / ↑  —  Jump', 410, 334);
    ctx.fillText('SHIFT / X  —  Dash (smash through one obstacle)', 410, 364);
    ctx.fillText('↓ / S  —  Slide under branches & nets', 410, 394);
    ctx.fillText('M  —  Mute      Mouse  —  Click buttons', 410, 424);
    // Start button (pulsing).
    const pulse = 1 + Math.sin(game.time * 4) * 0.04;
    ctx.save();
    ctx.translate(640, 502); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#c1440e';
    ctx.beginPath(); ctx.roundRect(-200, -32, 400, 64, 14); ctx.fill();
    ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER TO RUN', 0, 10);
    ctx.restore();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('A tiny autumn chase game — no turkeys were harmed. Probably.', 640, 600);
    return;
  }

  drawWorld(ctx, game.dist, game.time, game.scrollPx);
  drawPickups(ctx, game.pickups);
  drawObstacles(ctx, game.obstacles, game.time);
  drawFarmer(ctx, game.farmer, game.farmer.gap, game.time);
  drawTurkey(ctx, game.turkey, game.time);

  if (game.state === 'play') {
    drawHud(ctx, {
      score: game.score, dist: game.dist, lives: game.lives,
      stageName: st.name, farmerGap: game.farmer.gap, dashCd: game.turkey.dashCd,
    });
    if (game.bannerT > 0 && game.banner) {
      drawBanner(ctx, game.banner.text, game.banner.sub, Math.min(1, game.bannerT));
    }
    if (game.slowed) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText('STUCK IN THE MUD!', 640, 150);
    }
    return;
  }

  // End screens share a dusk overlay.
  ctx.fillStyle = 'rgba(43,22,8,0.55)';
  ctx.fillRect(0, 0, W, H);
  if (game.state === 'caught') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('CAUGHT!', 640, 220);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Farmer Bram holds up his net and grins.', 640, 272);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('“DINNER IS SERVED… almost.”', 640, 316);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Score ' + game.score + '   ·   Distance ' + Math.floor(game.dist) + ' m', 640, 360);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('FREE!', 640, 220);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Gus vanishes into the wild woods as the sun sets.', 640, 272);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Happy Thanksgiving!', 640, 316);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Score ' + game.score + '   ·   1200 m escaped', 640, 360);
  }
  ctx.fillStyle = '#c1440e';
  ctx.beginPath(); ctx.roundRect(440, 540, 400, 64, 14); ctx.fill();
  ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO RUN AGAIN', 640, 580);
}

// --- hash states (same real render path; used for staged captures) --------
function applyHash() {
  const h = location.hash.replace('#', '');
  if (h === 'play') {
    resetRun(520);
    game.farmer.gap = 15;
    game.obstacles.push(spawnObstacle('fence', 760, {}));
    game.obstacles.push(spawnObstacle('pumpkin', 980, {}));
    game.pickups.push(spawnPickup('corn', 560, GROUND_Y - 26));
    game.pickups.push(spawnPickup('corn', 612, GROUND_Y - 26));
    game.pickups.push(spawnPickup('golden', 880, GROUND_Y - 190));
  } else if (h === 'chase') {
    resetRun(880);
    game.farmer.gap = 5;
    game.turkey.dashT = 0.4;
    const o = spawnObstacle('knife', 700, {});
    o.state = 'telegraph'; o.tipY = -40; o.targetX = 700;
    game.obstacles.push(o);
    game.obstacles.push(spawnObstacle('branch', 950, {}));
    game.pickups.push(spawnPickup('corn', 600, GROUND_Y - 26));
    showBanner('DANGER!', 'The knife is falling — dash through!');
    game.bannerT = 3;
  } else if (h === 'caught') {
    resetRun(640); game.lives = 0; game.score = 312; game.dist = 640; endRun('caught');
  } else if (h === 'escaped') {
    resetRun(1200); game.score = 874; game.dist = 1200; endRun('escaped');
  }
}

input.initInput(canvas, {
  onKey: (code) => { if (code === 'Enter' || code === 'Space') audio.unlockAudio(); },
  onClick: () => audio.unlockAudio(),
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  update(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

applyHash();
requestAnimationFrame(frame);
