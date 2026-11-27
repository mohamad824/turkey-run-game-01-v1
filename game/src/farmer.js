// farmer.js — Farmer Bram: the pursuer. He never runs at a fixed speed;
// his gap behind Gus breathes with the player's mistakes (mud, stumbles)
// and recovers on clean running. He throws nets on a telegraphed timer
// and waves his arms when he closes in.
export const FARMER_CATCH_GAP = 0; // gap <= 0 means caught

export function createFarmer() {
  return {
    gap: 26,        // metres behind Gus; 26 is a comfortable lead
    netT: 6,        // seconds until the next net throw
    net: null,      // active thrown net {x, y, vx, vy} or null
    throwAnim: 0,   // wind-up animation timer
    shoutT: 0,
    runPhase: 0,
  };
}

// gap shrinks when Gus is slow or stumbles, grows on clean running.
export function updateFarmer(f, dt, turkeySpeed, slowed, danger) {
  f.runPhase += dt * (8 + turkeySpeed * 0.01);
  f.throwAnim = Math.max(0, f.throwAnim - dt);
  f.shoutT = Math.max(0, f.shoutT - dt);
  f.netT -= dt;

  const recover = slowed ? -3.2 : 1.15; // metres per second of gap change
  f.gap = Math.min(34, Math.max(0, f.gap + recover * dt));
  if (danger && f.shoutT <= 0) f.shoutT = 1.6;

  // Net flight: arcs forward from the farmer toward Gus's lane. Once
  // stuck on the ground it stops flying and just waits to be jumped.
  if (f.net) {
    if (!f.net.stuck) {
      f.net.vy -= 1500 * dt;
      f.net.x += f.net.vx * dt;
      f.net.y += f.net.vy * dt;
      if (f.net.y <= 0) { f.net.y = 0; f.net.stuck = true; f.net.stuckT = 1.6; }
    } else {
      f.net.stuckT -= dt;
      if (f.net.stuckT <= 0) f.net = null;
    }
  }
  return f.netT <= 0 && !f.net;
}

export function throwNet(f, farmerX) {
  f.netT = 7 + Math.random() * 3;
  f.throwAnim = 0.55;
  f.net = { x: farmerX + 30, y: 95, vx: 560, vy: 420, stuck: false, stuckT: 0 };
}

// Screen x of the farmer, from his gap behind Gus.
export function farmerScreenX(gap) {
  return 300 - 60 - gap * 9;
}

export function drawFarmer(ctx, f, gap, time) {
  const x = farmerScreenX(gap);
  if (x < -140) return; // off-screen far behind
  const gy = 600;
  const swing = Math.sin(f.runPhase) * 10;
  const bob = Math.abs(Math.sin(f.runPhase)) * -4;

  ctx.save();
  ctx.translate(x, gy + bob);

  // Legs: overalls, pumping hard.
  ctx.strokeStyle = '#2f4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -46);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -46);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();

  // Body: red plaid shirt + denim apron.
  ctx.fillStyle = '#a4133c';
  ctx.fillRect(-18, -96, 36, 52);
  ctx.fillStyle = '#e9a319';
  ctx.fillRect(-18, -78, 36, 4);
  ctx.fillRect(-18, -62, 36, 4);
  ctx.fillStyle = '#2f4a6b';
  ctx.fillRect(-14, -96, 28, 34);

  // Arms: one pumping, one raised with the net when winding up.
  ctx.strokeStyle = '#a4133c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -88);
  ctx.lineTo(26, -64 - swing * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -88);
  if (f.throwAnim > 0) ctx.lineTo(-34, -128);
  else ctx.lineTo(-26, -64 + swing * 0.6);
  ctx.stroke();

  // Head: straw hat, beard, determined eyes.
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(0, -108, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(0, -118, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-13, -132, 26, 12);
  ctx.fillStyle = '#f4e3c2';
  ctx.beginPath();
  ctx.ellipse(2, -96, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d0f05';
  ctx.beginPath();
  ctx.arc(6, -110, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Thrown net in flight / stuck on the ground.
  if (f.net) {
    const nx = f.net.x;
    const ny = 600 - f.net.y;
    ctx.save();
    ctx.strokeStyle = '#5e2f0f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(nx, ny, f.net.stuck ? 26 : 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      ctx.moveTo(nx - 18, ny + i * 10);
      ctx.lineTo(nx + 18, ny + i * 10);
      ctx.moveTo(nx + i * 10, ny - 18);
      ctx.lineTo(nx + i * 10, ny + 18);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Shout bubble when he closes in.
  if (f.shoutT > 0 && gap < 12) {
    ctx.save();
    ctx.fillStyle = '#fff8e7';
    ctx.strokeStyle = '#5e2f0f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 8, 600 - 190, 172, 40, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5e2f0f';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('COME BACK HERE!', x + 18, 600 - 164);
    ctx.restore();
  }
}
