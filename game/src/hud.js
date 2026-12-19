// Flight HUD: altitude / speed / heading tapes, artificial horizon, gate tracker,
// score and timer — plus the lit cockpit dashboard for cockpit view.

import { COLORS } from './config.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = 'rgba(255,220,170,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}

function tape(ctx, x, y, w, h, value, step, label, unit, fmt) {
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 16);
  const cy = y + h / 2 + 8;
  const base = Math.round(value / step) * step;
  ctx.font = '600 13px ui-monospace, monospace';
  for (let k = -3; k <= 3; k++) {
    const v = base + k * step;
    const yy = cy - (v - value) / step * 26;
    if (yy < y + 22 || yy > y + h - 6) continue;
    ctx.fillStyle = k === 0 ? COLORS.hud : COLORS.hudDim;
    ctx.fillText(fmt(v), x + w / 2, yy + 4);
    ctx.fillRect(x + 8, yy, 10, 1.6);
    ctx.fillRect(x + w - 18, yy, 10, 1.6);
  }
  ctx.restore();
  // Centre readout box.
  ctx.fillStyle = '#ffb63d';
  ctx.beginPath(); ctx.roundRect(x + w / 2 - 30, cy - 13, 60, 26, 6); ctx.fill();
  ctx.fillStyle = '#241708';
  ctx.font = '800 16px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(fmt(value), x + w / 2, cy + 6);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText(unit, x + w / 2, y + h - 7);
}

export function drawHud(ctx, w, h, s) {
  const cockpit = s.cockpit;
  const altFt = Math.max(0, s.y * 3.281);
  const speedKt = s.speed * 1.944;
  const headingDeg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;

  if (!cockpit) tape(ctx, 18, h * 0.30, 92, 190, speedKt, 20, 'SPEED', 'knots', (v) => String(Math.round(v)));
  if (!cockpit) tape(ctx, w - 110, h * 0.30, 92, 190, altFt, 200, 'ALTITUDE', 'feet', (v) => String(Math.round(v)));

  // Heading ribbon across the top centre.
  const hw = 340, hx = w / 2 - hw / 2;
  panel(ctx, hx, 16, hw, 44);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(hx, 16, hw, 44, 12); ctx.clip();
  ctx.font = '700 14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(headingDeg / 15) * 15 + d) % 360 + 360) % 360;
    const xx = w / 2 + (d - (headingDeg % 15)) * 4.4;
    ctx.fillStyle = names[deg] ? COLORS.gold : COLORS.hudDim;
    ctx.fillText(names[deg] || String(Math.round(deg / 10)), xx, 44);
    ctx.fillRect(xx - 0.8, 50, 1.6, 7);
  }
  ctx.restore();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 7, 62); ctx.lineTo(w / 2 + 7, 62); ctx.lineTo(w / 2, 72);
  ctx.closePath(); ctx.fill();
  ctx.font = '800 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(headingDeg)).padStart(3, '0') + '°', w / 2, 92);

  // Artificial horizon, bottom centre-left.
  if (!cockpit) drawHorizon(ctx, 84, h - 84, 52, s.roll, s.pitch);
  // Throttle + vertical speed, bottom right.
  if (!cockpit) { panel(ctx, w - 150, h - 128, 132, 110);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THROTTLE', w - 136, h - 106);
  ctx.fillStyle = 'rgba(255,233,196,0.2)';
  ctx.beginPath(); ctx.roundRect(w - 136, h - 98, 104, 12, 6); ctx.fill();
  const tg = ctx.createLinearGradient(w - 136, 0, w - 32, 0);
  tg.addColorStop(0, '#53e6d8'); tg.addColorStop(1, '#ffb63d');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.roundRect(w - 136, h - 98, 104 * s.throttle, 12, 6); ctx.fill();
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('VERT SPEED', w - 136, h - 64);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 17px ui-monospace, monospace';
  const vs = Math.round(s.vy * 196.85);
  ctx.fillText((vs >= 0 ? '+' : '') + vs + ' fpm', w - 136, h - 40); }

  // Score / gates / timer top corners.
  panel(ctx, 18, 16, 196, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('GATES', 34, 38);
  ctx.fillText('SCORE', 118, 38);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(`${s.gatesPassed}/${s.gatesTotal}`, 34, 68);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(String(s.score), 118, 68);

  panel(ctx, w - 214, 16, 196, 74);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('TIME', w - 198, 38);
  ctx.fillText('NEXT GATE', w - 118, 38);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(formatTime(s.time), w - 198, 68);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(s.nextGateDist == null ? '—' : Math.round(s.nextGateDist) + 'm', w - 118, 68);

  // Warning banners pulse so they catch the eye against bright dawn terrain.
  const warnPulse = 0.72 + 0.28 * Math.abs(Math.sin(performance.now() / 180));
  if (s.stall) {
    ctx.fillStyle = `rgba(200,40,30,${warnPulse})`;
    ctx.beginPath(); ctx.roundRect(w / 2 - 92, h * 0.2, 184, 40, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL', w / 2, h * 0.2 + 27);
  } else if (s.agl < 60 && s.vy < -4) {
    // Ground-proximity warning: low over the peaks/sea and still sinking.
    ctx.fillStyle = `rgba(200,110,20,${warnPulse})`;
    ctx.beginPath(); ctx.roundRect(w / 2 - 118, h * 0.2, 236, 40, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ PULL UP · ${Math.max(0, Math.round(s.agl))}m`, w / 2, h * 0.2 + 27);
  }
  if (s.message && s.messageT > 0) {
    ctx.globalAlpha = Math.min(1, s.messageT);
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.fillText(s.message, w / 2, h * 0.24);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  // Direction arrow toward the next gate when it is off-centre.
  if (s.gateBearing != null && Math.abs(s.gateBearing) > 0.16) {
    const dir = Math.sign(s.gateBearing);
    ctx.save();
    ctx.translate(w / 2 + dir * 150, h * 0.42);
    ctx.rotate(dir * Math.PI / 2);
    ctx.fillStyle = 'rgba(255,182,61,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(11, 8); ctx.lineTo(0, 2); ctx.lineTo(-11, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawHorizon(ctx, cx, cy, r, roll, pitch) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const off = pitch * r * 1.1;
  ctx.fillStyle = '#5d94b8';
  ctx.fillRect(-r * 1.6, -r * 1.6 + off, r * 3.2, r * 1.6);
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(-r * 1.6, off, r * 3.2, r * 1.6);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(-r * 1.6, off - 1.5, r * 3.2, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.6;
  for (const k of [-2, -1, 1, 2]) {
    const yy = off + k * r * 0.32;
    ctx.beginPath(); ctx.moveTo(-r * 0.34, yy); ctx.lineTo(r * 0.34, yy); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy); ctx.lineTo(cx, cy + 7); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx + 26, cy);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + r + 15);
}

export function formatTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Cockpit view: glareshield, lit round gauges, yoke that moves with input, windshield posts.
export function drawCockpit(ctx, w, h, s, input) {
  const dashY = h * 0.70;
  // Windshield posts + top frame.
  ctx.fillStyle = '#1c2b33';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w * 0.16, 0); ctx.lineTo(w * 0.30, dashY); ctx.lineTo(0, dashY + 30);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w * 0.84, 0); ctx.lineTo(w * 0.70, dashY); ctx.lineTo(w, dashY + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillStyle = 'rgba(255,214,160,0.16)';
  ctx.fillRect(0, h * 0.045, w, 3);
  // Centre post.
  ctx.fillStyle = '#22363f';
  ctx.fillRect(w / 2 - 7, h * 0.045, 14, dashY - h * 0.045);

  // Dashboard body with leather gradient and stitching.
  const g = ctx.createLinearGradient(0, dashY, 0, h);
  g.addColorStop(0, '#33454e');
  g.addColorStop(0.18, '#24363f');
  g.addColorStop(1, '#131f26');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 26);
  ctx.quadraticCurveTo(w / 2, dashY - 34, w, dashY + 26);
  ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 26);
  ctx.quadraticCurveTo(w / 2, dashY - 34, w, dashY + 26);
  ctx.stroke();

  const gy = dashY + (h - dashY) * 0.44;
  const gr = Math.min(58, h * 0.082);
  gauge(ctx, w * 0.30, gy, gr, 'AIRSPEED', s.speed * 1.944, 0, 240, 'kt');
  drawHorizon(ctx, w * 0.42, gy, gr, s.roll, s.pitch);
  gauge(ctx, w * 0.54, gy, gr, 'ALTIMETER', (s.y * 3.281) % 1000, 0, 1000, 'ft');
  gauge(ctx, w * 0.66, gy, gr, 'HEADING', ((s.heading * 180 / Math.PI) % 360 + 360) % 360, 0, 360, 'deg');
  gauge(ctx, w * 0.78, gy, gr * 0.86, 'RPM', 900 + s.throttle * 1600, 0, 3000, 'rpm');
  // Warning lamps row.
  const lamps = [
    ['STALL', s.stall, '#ff5040'],
    ['GEAR', true, '#3dff7a'],
    ['GATE', s.nextGateDist != null && s.nextGateDist < 500, '#ffb63d'],
  ];
  lamps.forEach(([label, on, color], i) => {
    const lx = w * 0.335 + i * 92, ly = dashY + 16;
    ctx.fillStyle = on ? color : 'rgba(255,255,255,0.14)';
    if (on) { ctx.shadowColor = color; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.roundRect(lx, ly, 76, 24, 6); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#1a1206' : 'rgba(255,255,255,0.45)';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, lx + 38, ly + 16);
  });
  // Yoke, tilting with roll input.
  ctx.save();
  ctx.translate(w * 0.42, h * 0.97);
  ctx.rotate(input.roll * 0.5);
  ctx.strokeStyle = '#0e161c';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-86, -52); ctx.quadraticCurveTo(-92, 6, -40, 16);
  ctx.lineTo(40, 16); ctx.quadraticCurveTo(92, 6, 86, -52);
  ctx.stroke();
  ctx.strokeStyle = '#3d5563';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-86, -52); ctx.quadraticCurveTo(-92, 6, -40, 16);
  ctx.lineTo(40, 16); ctx.quadraticCurveTo(92, 6, 86, -52);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.arc(0, 14, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Throttle quadrant.
  ctx.fillStyle = '#1a2a33';
  ctx.beginPath(); ctx.roundRect(w * 0.60, h * 0.88, 150, 54, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.3)';
  ctx.stroke();
  const tx = w * 0.60 + 18 + s.throttle * 114;
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath(); ctx.arc(tx, h * 0.88 + 27, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', w * 0.60 + 75, h * 0.88 - 6);
}

function gauge(ctx, cx, cy, r, label, value, min, max, unit) {
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#2c424e');
  face.addColorStop(1, '#101c23');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,233,196,0.85)';
  ctx.font = `700 ${Math.max(9, r * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5;
    const x1 = cx + Math.cos(a) * r * 0.78, y1 = cy + Math.sin(a) * r * 0.78;
    const x2 = cx + Math.cos(a) * r * 0.92, y2 = cy + Math.sin(a) * r * 0.92;
    ctx.strokeStyle = 'rgba(255,233,196,0.8)';
    ctx.lineWidth = k % 5 === 0 ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    if (k % 2 === 0) {
      const v = Math.round(min + (max - min) * k / 10);
      ctx.fillText(String(unit === 'deg' ? v / 10 : v), cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6 + 4);
    }
  }
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const na = Math.PI * 0.75 + t * Math.PI * 1.5;
  ctx.strokeStyle = '#ffb63d';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
  ctx.lineTo(cx + Math.cos(na) * r * 0.82, cy + Math.sin(na) * r * 0.82);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,196,0.75)';
  ctx.font = `700 ${Math.max(8, r * 0.17)}px system-ui, sans-serif`;
  ctx.fillText(label, cx, cy + r * 0.60);
  ctx.fillText(unit, cx, cy + r * 0.80);
}
