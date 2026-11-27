// hud.js — score, distance, lives (feathers), stage name, dash
// cooldown and the farmer danger meter. Warm parchment panels with
// cranberry accents, drawn over the top of the play field.
export function drawHud(ctx, s) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Top-left: score panel.
  panel(ctx, 18, 14, 250, 64);
  ctx.fillStyle = '#5e2f0f';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('SCORE', 34, 36);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(String(s.score).padStart(5, '0'), 34, 64);

  // Top-center: distance to freedom with a progress bar.
  panel(ctx, 490, 14, 300, 64);
  ctx.fillStyle = '#5e2f0f';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('DISTANCE TO THE WILD WOODS', 506, 36);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(Math.floor(s.dist) + ' m  /  1200 m', 506, 62);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(506, 68, 268, 6);
  ctx.fillStyle = '#c1440e';
  ctx.fillRect(506, 68, 268 * Math.min(1, s.dist / 1200), 6);

  // Top-right: lives as three feathers + stage name.
  panel(ctx, 1012, 14, 250, 64);
  ctx.fillStyle = '#5e2f0f';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('LIVES', 1028, 36);
  for (let i = 0; i < 3; i++) {
    drawFeatherIcon(ctx, 1034 + i * 34, 52, i < s.lives);
  }
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#a4133c';
  ctx.fillText(s.stageName, 1128, 56);

  // Danger meter: how close Farmer Bram is (bottom-left).
  panel(ctx, 18, 640, 300, 64);
  ctx.fillStyle = '#5e2f0f';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('FARMER BRAM', 34, 662);
  const danger = 1 - Math.min(1, s.farmerGap / 34);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(34, 670, 268, 12);
  ctx.fillStyle = danger > 0.66 ? '#a4133c' : danger > 0.33 ? '#e07b39' : '#4a7c2f';
  ctx.fillRect(34, 670, 268 * danger, 12);
  ctx.fillStyle = danger > 0.66 ? '#a4133c' : '#5e2f0f';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(danger > 0.66 ? 'HE IS RIGHT BEHIND YOU!' : danger > 0.33 ? 'HE IS GAINING…' : 'KEEP RUNNING!', 34, 700 - 4);

  // Dash cooldown (bottom-right), only while playing.
  if (s.dashCd > 0) {
    panel(ctx, 1012, 640, 250, 64);
    ctx.fillStyle = '#5e2f0f';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('DASH RECHARGING…', 1028, 664);
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(1028, 672, 218, 10);
    ctx.fillStyle = '#e9a319';
    ctx.fillRect(1028, 672, 218 * (1 - s.dashCd / 2.4), 10);
  } else {
    panel(ctx, 1012, 640, 250, 64);
    ctx.fillStyle = '#4a7c2f';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('DASH READY — SHIFT / X', 1028, 676);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.strokeStyle = '#5e2f0f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function drawFeatherIcon(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = alive ? '#e07b39' : 'rgba(94,47,15,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Center-screen banner text used for stage changes and warnings.
export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillText(text, 640, 300);
  if (sub) {
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(sub, 640, 340);
  }
  ctx.restore();
}
