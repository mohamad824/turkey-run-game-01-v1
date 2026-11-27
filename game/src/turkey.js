// turkey.js — Gus the turkey: physics (run / jump / slide / dash) and
// all vector drawing. Squash-and-stretch gives the run its comic timing:
// the body stretches on takeoff, squashes on landing, leans into a dash.
export const TURKEY_X = 300;
export const GROUND_Y = 600;

const GRAVITY = 2300;
const JUMP_V = 1020;

export function createTurkey() {
  return {
    y: 0,            // height above ground (px)
    vy: 0,
    grounded: true,
    sliding: false,
    slideT: 0,
    dashT: 0,        // remaining dash time (s)
    dashCd: 0,       // dash cooldown (s)
    dashThrough: false, // dash may pass through one obstacle
    invulnT: 0,      // brief post-hit grace period (s)
    squash: 0,       // +1 stretched, -1 squashed; eases back to 0
    runPhase: 0,     // leg-cycle phase
    puffT: 0,        // feather-puff timer after a stumble
  };
}

export function turkeyBox(t) {
  // Collision box is tighter than the drawing so near-misses feel fair.
  const h = t.sliding ? 44 : 78;
  return { x: TURKEY_X - 26, y: GROUND_Y - t.y - h, w: 56, h };
}

export function updateTurkey(t, dt, input, speed) {
  t.dashCd = Math.max(0, t.dashCd - dt);
  t.invulnT = Math.max(0, t.invulnT - dt);
  t.puffT = Math.max(0, t.puffT - dt);
  t.squash += (0 - t.squash) * Math.min(1, dt * 10);
  t.runPhase += dt * (9 + speed * 0.012);

  // Slide: hold Down while grounded; a short slide on landing feels good.
  const wantSlide = input.slidingHeld() && t.grounded;
  if (wantSlide && !t.sliding) t.slideT = 0.55;
  t.sliding = wantSlide || t.slideT > 0;
  if (t.slideT > 0) t.slideT -= dt;

  // Jump: only from the ground, with a stretch pop.
  if (input.pressedJump() && t.grounded && !t.sliding) {
    t.vy = JUMP_V;
    t.grounded = false;
    t.squash = 0.55;
    return 'jump';
  }
  // Dash: burst + one free pass through an obstacle.
  if (input.pressedDash() && t.dashCd <= 0 && t.dashT <= 0) {
    t.dashT = 0.55;
    t.dashCd = 2.4;
    t.dashThrough = true;
    t.squash = 0.7;
    return 'dash';
  }

  if (t.dashT > 0) t.dashT -= dt;
  if (!t.grounded) {
    t.vy -= GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y <= 0) {
      t.y = 0;
      t.vy = 0;
      t.grounded = true;
      t.squash = -0.6; // landing squash
    }
  }
  return null;
}

export function stumble(t) {
  t.invulnT = 1.4;
  t.puffT = 0.7;
  t.dashThrough = false;
  t.squash = -0.8;
}

// --- drawing -------------------------------------------------------------
// Palette: burnt orange body, cranberry + gold tail fan, cream belly.
export function drawTurkey(ctx, t, time) {
  const x = TURKEY_X;
  const gy = GROUND_Y - t.y;
  const stretch = 1 + t.squash * 0.22;
  const squashX = 1 - t.squash * 0.16;
  const bob = t.grounded && !t.sliding ? Math.sin(t.runPhase * 2) * 3 : 0;

  ctx.save();
  ctx.translate(x, gy + bob);
  ctx.scale(squashX, stretch);

  const legSwing = t.grounded && !t.sliding ? Math.sin(t.runPhase) * 12 : 0;
  const legEnd = t.grounded ? 0 : -14; // legs tuck up while airborne
  // Legs (two, alternating while running; tucked while airborne).
  ctx.strokeStyle = '#e07b39';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(-8 + legSwing, legEnd);
  ctx.moveTo(8, -26);
  ctx.lineTo(8 - legSwing, legEnd);
  ctx.stroke();

  // Tail fan: five fanned feathers, orange / cranberry / gold.
  const tailCols = ['#c1440e', '#e07b39', '#e9a319', '#a4133c', '#d95d39'];
  ctx.save();
  ctx.translate(-34, -58);
  ctx.rotate(-0.5 + (t.dashT > 0 ? 0.35 : 0));
  for (let i = 0; i < 5; i++) {
    const a = -0.7 + i * 0.35;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = tailCols[i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e3c2';
    ctx.beginPath();
    ctx.ellipse(0, -46, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body: plump brown ellipse, cream belly, wing.
  ctx.fillStyle = '#7b3f16';
  ctx.beginPath();
  ctx.ellipse(0, -52, 34, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath();
  ctx.ellipse(6, -44, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e2f0f';
  ctx.beginPath();
  ctx.ellipse(-6, -56, 16, 20, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle, eye — always facing right, toward freedom.
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.arc(28, -86, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9a319';
  ctx.beginPath();
  ctx.moveTo(40, -90);
  ctx.lineTo(56, -84);
  ctx.lineTo(40, -78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a4133c';
  ctx.beginPath();
  ctx.ellipse(36, -74, 5, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(32, -90, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d0f05';
  ctx.beginPath();
  ctx.arc(33, -90, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Feather puff after a stumble.
  if (t.puffT > 0) {
    const p = 1 - t.puffT / 0.7;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = '#f4e3c2';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + time;
      const r = 14 + p * 46;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r, gy - 50 + Math.sin(a) * r * 0.7, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dash speed lines.
  if (t.dashT > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,244,214,0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const yy = gy - 30 - i * 16;
      ctx.beginPath();
      ctx.moveTo(x - 46 - i * 12, yy);
      ctx.lineTo(x - 96 - i * 18, yy);
      ctx.stroke();
    }
    ctx.restore();
  }
}
