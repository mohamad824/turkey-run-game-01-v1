// pickups.js — corn kernels (+10) and rare golden feathers (+50).
// Corn sits low on the run line; golden feathers float high so the
// player must jump for them. Both bob gently and sparkle.
export function spawnPickup(kind, x, y) {
  return { kind, x, y, t: Math.random() * Math.PI * 2, taken: false };
}

export function updatePickups(list, dt, speed) {
  const dx = speed * dt;
  for (const p of list) { p.x -= dx; p.t += dt; }
  return list.filter((p) => p.x > -60 && !p.taken);
}

export function pickupBox(p) {
  return { x: p.x - 18, y: p.y - 18, w: 36, h: 36 };
}

export function drawPickups(ctx, list) {
  for (const p of list) {
    const bob = Math.sin(p.t * 3) * 4;
    const y = p.y + bob;
    if (p.kind === 'corn') {
      ctx.save();
      ctx.translate(p.x, y);
      ctx.rotate(Math.sin(p.t * 2) * 0.12);
      ctx.fillStyle = '#e9a319';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4d35e';
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.arc(r * 5, -6, 2.2, 0, Math.PI * 2);
        ctx.arc(r * 5, 0, 2.2, 0, Math.PI * 2);
        ctx.arc(r * 5, 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4a7c2f';
      ctx.beginPath();
      ctx.ellipse(-8, 10, 8, 4, -0.6, 0, Math.PI * 2);
      ctx.ellipse(8, 10, 8, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Golden feather: glowing, worth the jump.
      const glow = ctx.createRadialGradient(p.x, y, 2, p.x, y, 30);
      glow.addColorStop(0, 'rgba(233,163,25,0.55)');
      glow.addColorStop(1, 'rgba(233,163,25,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(p.x, y);
      ctx.rotate(-0.5 + Math.sin(p.t * 2) * 0.15);
      ctx.fillStyle = '#e9a319';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b87700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.restore();
    }
  }
}
