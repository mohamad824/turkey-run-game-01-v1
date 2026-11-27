// world.js — the autumn world: gradient sky, sun, parallax layers
// (barn silhouettes, fences, corn, trees), ground, and the three stages.
// Stage palettes shift as Gus runs from farmyard to wild woods.
export const STAGES = [
  { name: '1 · FARMYARD', from: 0, to: 400,
    skyTop: '#f7b267', skyBot: '#f4845f', sun: '#ffd166',
    far: '#b4552d', mid: '#8a3b1e', ground: '#7b4a21', grass: '#c98a3d' },
  { name: '2 · CORNFIELD', from: 400, to: 900,
    skyTop: '#f4a261', skyBot: '#e76f51', sun: '#ffe08a',
    far: '#9c4a1f', mid: '#6e3410', ground: '#6b3f1a', grass: '#d9a441' },
  { name: '3 · WILD WOODS', from: 900, to: 1200,
    skyTop: '#e07856', skyBot: '#8a4b3a', sun: '#ffb703',
    far: '#5e2f1a', mid: '#3e2010', ground: '#4a2c14', grass: '#a9712e' },
];

export function stageFor(dist) {
  if (dist < 400) return STAGES[0];
  if (dist < 900) return STAGES[1];
  return STAGES[2];
}

// Deterministic pseudo-random from an integer seed — scenery is stable
// and cheap, no per-frame allocation beyond the visible strip.
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawBarn(ctx, x, y, s, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x - 46 * s, y - 64 * s, 92 * s, 64 * s);
  ctx.beginPath();
  ctx.moveTo(x - 54 * s, y - 64 * s);
  ctx.lineTo(x, y - 96 * s);
  ctx.lineTo(x + 54 * s, y - 64 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(244,227,194,0.85)';
  ctx.fillRect(x - 14 * s, y - 40 * s, 28 * s, 40 * s);
}

function drawTree(ctx, x, y, s, col) {
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(x - 4 * s, y - 46 * s, 8 * s, 46 * s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y - 66 * s, 26 * s, 0, Math.PI * 2);
  ctx.arc(x - 18 * s, y - 48 * s, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, y - 48 * s, 18 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawCorn(ctx, x, y, s, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 64 * s);
  ctx.stroke();
  ctx.fillStyle = '#e9a319';
  ctx.beginPath();
  ctx.ellipse(x + 6 * s, y - 44 * s, 5 * s, 12 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWorld(ctx, dist, time, scrollPx) {
  const W = 1280, H = 720, G = 600;
  const st = stageFor(dist);
  // Sky gradient + low autumn sun.
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, st.skyTop);
  sky.addColorStop(1, st.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, G + 2);
  const sunX = 1020, sunY = 120;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
  glow.addColorStop(0, st.sun);
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = st.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, slow and soft.
  ctx.fillStyle = 'rgba(255,248,231,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 - scrollPx * 0.05 + time * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far layer: barns and trees (parallax 0.25).
  const farOff = scrollPx * 0.25;
  for (let i = -1; i < 9; i++) {
    const bx = i * 190 - (farOff % 190);
    const h = hash(i + Math.floor(farOff / 190));
    if (h < 0.3) drawBarn(ctx, bx, G, 1.1, st.far);
    else drawTree(ctx, bx + 60, G, 1.2, st.far);
  }
  // Mid layer: fences and corn (parallax 0.55).
  const midOff = scrollPx * 0.55;
  for (let i = -1; i < 14; i++) {
    const fx = i * 110 - (midOff % 110);
    const h = hash(i * 3 + Math.floor(midOff / 110));
    if (stageFor(dist).name.startsWith('2')) drawCorn(ctx, fx, G, 1.1, st.mid);
    else if (h < 0.55) {
      ctx.strokeStyle = st.mid;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fx, G - 34);
      ctx.lineTo(fx, G);
      ctx.moveTo(fx + 40, G - 34);
      ctx.lineTo(fx + 40, G);
      ctx.moveTo(fx - 8, G - 26);
      ctx.lineTo(fx + 48, G - 26);
      ctx.moveTo(fx - 8, G - 12);
      ctx.lineTo(fx + 48, G - 12);
      ctx.stroke();
    } else drawTree(ctx, fx + 20, G, 0.9, st.mid);
  }

  // Ground: dirt path with grass tufts and a soft shadow band.
  ctx.fillStyle = st.ground;
  ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = st.grass;
  ctx.fillRect(0, G, W, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, G + 10, W, 6);
  const gOff = scrollPx;
  ctx.fillStyle = st.grass;
  for (let i = -1; i < 22; i++) {
    const gx = i * 64 - (gOff % 64);
    const h = hash(i * 7 + Math.floor(gOff / 64));
    ctx.beginPath();
    ctx.moveTo(gx, G + 12);
    ctx.lineTo(gx + 4, G + 2 + h * 4);
    ctx.lineTo(gx + 9, G + 12);
    ctx.fill();
  }
  // Morning mist in the woods, plus drifting autumn leaves.
  if (dist >= 900) {
    ctx.fillStyle = 'rgba(244,227,194,0.10)';
    for (let i = 0; i < 3; i++) {
      const my = 480 + i * 44 + Math.sin(time * 0.4 + i) * 6;
      ctx.fillRect(0, my, W, 26);
    }
  }
  ctx.fillStyle = 'rgba(193,68,14,0.7)';
  for (let i = 0; i < 6; i++) {
    const lx = ((i * 230 - scrollPx * 0.7 + time * 24) % 1400 + 1400) % 1400 - 60;
    const ly = 120 + ((i * 97 + time * 30) % 380);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + i) * 0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
