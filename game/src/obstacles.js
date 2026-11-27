// obstacles.js — everything Gus must jump, slide under, dash through or
// avoid: fences, rolling pumpkins, falling carving knives (telegraphed),
// mud puddles, oven steam vents, low branches and scarecrows.
// Each obstacle carries its own kind, x, and per-kind state.
export const GROUND_Y = 600;

const KINDS = {
  fence:    { w: 26, h: 62, score: 0 },
  pumpkin:  { w: 46, h: 46, score: 0 },
  knife:    { w: 16, h: 70, score: 0 },
  mud:      { w: 120, h: 14, score: 0 },
  vent:     { w: 54, h: 90, score: 0 },
  branch:   { w: 90, h: 26, score: 0 },
  scarecrow:{ w: 44, h: 96, score: 0 },
};

export function spawnObstacle(kind, x, extra) {
  const o = { kind, x, t: 0, ...KINDS[kind], ...(extra || {}) };
  if (kind === 'knife') { o.state = 'telegraph'; o.tipY = -40; o.targetX = x; o.telegraph = 0.75; }
  if (kind === 'pumpkin') o.roll = 0;
  if (kind === 'vent') o.steam = Math.random() * Math.PI * 2;
  return o;
}

export function obstacleBox(o) {
  if (o.kind === 'knife' && o.state !== 'stuck') {
    // While falling, only the blade tip is dangerous.
    return { x: o.x - 8, y: o.tipY - 10, w: 16, h: 46 };
  }
  if (o.kind === 'mud') return { x: o.x, y: GROUND_Y - 14, w: o.w, h: 14 };
  if (o.kind === 'branch') return { x: o.x, y: GROUND_Y - 108, w: o.w, h: 26 };
  if (o.kind === 'vent') return { x: o.x + 6, y: GROUND_Y - 90, w: o.w - 12, h: 90 };
  return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
}

export function updateObstacles(list, dt, speed) {
  const dx = speed * dt;
  for (const o of list) {
    o.x -= dx;
    o.t += dt;
    if (o.kind === 'pumpkin') o.roll += dx / 23;
    if (o.kind === 'knife') {
      if (o.state === 'telegraph') {
        o.telegraph -= dt;
        if (o.telegraph <= 0) o.state = 'falling';
      } else if (o.state === 'falling') {
        o.tipY += 1500 * dt;
        if (o.tipY >= GROUND_Y - 70) { o.tipY = GROUND_Y - 70; o.state = 'stuck'; o.stuckT = 2.2; }
      } else if (o.state === 'stuck') {
        o.stuckT -= dt;
      }
    }
    if (o.kind === 'vent') o.steam += dt * 3;
  }
  return list.filter((o) => o.x > -220 && !(o.kind === 'knife' && o.state === 'stuck' && o.stuckT <= 0));
}

export function drawObstacles(ctx, list, time) {
  for (const o of list) {
    const g = GROUND_Y;
    if (o.kind === 'fence') {
      ctx.strokeStyle = '#5e2f0f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(o.x, g - 58); ctx.lineTo(o.x, g);
      ctx.moveTo(o.x + o.w, g - 58); ctx.lineTo(o.x + o.w, g);
      ctx.moveTo(o.x - 6, g - 46); ctx.lineTo(o.x + o.w + 6, g - 46);
      ctx.moveTo(o.x - 6, g - 22); ctx.lineTo(o.x + o.w + 6, g - 22);
      ctx.stroke();
    } else if (o.kind === 'pumpkin') {
      // Telegraph shadow first, then the rolling pumpkin.
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, g + 4, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(o.x + o.w / 2, g - 23);
      ctx.rotate(o.roll);
      ctx.fillStyle = '#d95d39';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a4133c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#4a7c2f';
      ctx.fillRect(o.x + o.w / 2 - 3, g - 52, 6, 10);
    } else if (o.kind === 'knife') {
      if (o.state === 'telegraph') {
        // Ground shadow + glint warning before the blade drops.
        const pulse = 0.5 + Math.sin(time * 14) * 0.5;
        ctx.fillStyle = `rgba(164,19,60,${0.25 + pulse * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(o.targetX, g + 4, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 26px Georgia, serif';
        ctx.fillText('!', o.targetX - 5, g - 84);
      } else {
        const tipY = o.state === 'stuck' ? g - 70 : o.tipY;
        ctx.save();
        ctx.translate(o.x, tipY);
        ctx.fillStyle = '#c9ced6';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(8, 22); ctx.lineTo(0, 62); ctx.lineTo(-8, 22);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5e2f0f';
        ctx.fillRect(-6, -14, 12, 16);
        ctx.restore();
        if (o.state === 'falling') {
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(o.x, tipY - 40); ctx.lineTo(o.x, tipY - 4);
          ctx.stroke();
        }
      }
    } else if (o.kind === 'mud') {
      ctx.fillStyle = '#4a2c14';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, g - 4, o.w / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w * 0.3, g - 6, 16, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'vent') {
      ctx.fillStyle = '#8a8f96';
      ctx.fillRect(o.x, g - 18, o.w, 18);
      ctx.fillStyle = 'rgba(244,227,194,0.55)';
      for (let i = 0; i < 3; i++) {
        const sx = o.x + 12 + i * 15 + Math.sin(o.steam + i * 2) * 5;
        ctx.beginPath();
        ctx.ellipse(sx, g - 46 - ((o.steam * 20 + i * 24) % 48), 9, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.kind === 'branch') {
      ctx.strokeStyle = '#3e2010';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(o.x - 6, g - 82);
      ctx.quadraticCurveTo(o.x + o.w / 2, g - 118, o.x + o.w + 6, g - 86);
      ctx.stroke();
      ctx.fillStyle = '#a4133c';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(o.x + 16 + i * 28, g - 104, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.kind === 'scarecrow') {
      ctx.strokeStyle = '#5e2f0f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(o.x + 22, g - 96); ctx.lineTo(o.x + 22, g);
      ctx.moveTo(o.x, g - 78); ctx.lineTo(o.x + 44, g - 78);
      ctx.stroke();
      ctx.fillStyle = '#e9a319';
      ctx.beginPath();
      ctx.arc(o.x + 22, g - 88, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f4a6b';
      ctx.fillRect(o.x + 6, g - 80, 32, 34);
    }
  }
}
