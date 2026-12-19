// The little dawn tourer seen from behind: cream fuselage, teal wing tips,
// a blurred propeller disc and nav lights winking against the first light.

function lightGlow(ctx, x, y, colour, radius) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, colour);
  halo.addColorStop(0.35, `${colour}cc`);
  halo.addColorStop(1, `${colour}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPropeller(ctx, time, throttle) {
  const discRadius = 74;
  const disc = ctx.createRadialGradient(0, -118, 6, 0, -118, discRadius);
  disc.addColorStop(0, 'rgba(40,34,28,0.05)');
  disc.addColorStop(0.78, 'rgba(52,44,36,0.16)');
  disc.addColorStop(0.94, 'rgba(70,58,44,0.34)');
  disc.addColorStop(1, 'rgba(70,58,44,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(0, -118, discRadius, discRadius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -118);
  ctx.rotate(time * (14 + throttle * 26));
  ctx.fillStyle = 'rgba(46,38,30,0.35)';
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.ellipse(side * 38, 0, 38, 4.6, side * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWing(ctx, time) {
  const paint = ctx.createLinearGradient(-215, 0, 215, 0);
  paint.addColorStop(0, '#1d6f6a');
  paint.addColorStop(0.18, '#2a8a80');
  paint.addColorStop(0.42, '#f3e5c8');
  paint.addColorStop(0.58, '#f7ecd2');
  paint.addColorStop(0.82, '#2a8a80');
  paint.addColorStop(1, '#1d6f6a');
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(-215, -6);
  ctx.quadraticCurveTo(-120, -26, -34, -30);
  ctx.lineTo(34, -30);
  ctx.quadraticCurveTo(120, -26, 215, -6);
  ctx.quadraticCurveTo(218, 4, 206, 8);
  ctx.quadraticCurveTo(110, 20, 30, 22);
  ctx.lineTo(-30, 22);
  ctx.quadraticCurveTo(-110, 20, -206, 8);
  ctx.quadraticCurveTo(-218, 4, -215, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(90,70,44,0.28)';
  ctx.lineWidth = 1.4;
  for (let rib = -9; rib <= 9; rib += 1) {
    if (rib === 0) continue;
    const ribX = rib * 21;
    ctx.beginPath();
    ctx.moveTo(ribX, -24 + Math.abs(rib) * 1.9);
    ctx.lineTo(ribX * 1.02, 14 - Math.abs(rib) * 0.7);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,60,58,0.5)';
  ctx.beginPath();
  ctx.moveTo(-206, 2);
  ctx.quadraticCurveTo(0, 18, 206, 2);
  ctx.stroke();

  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.ellipse(side * 148, -4, 17, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8433a';
    ctx.beginPath();
    ctx.ellipse(side * 148, -4, 9.5, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const strobe = (time * 1.4) % 1 < 0.12;
  lightGlow(ctx, -213, 0, '#ff4a3d', strobe ? 16 : 8);
  lightGlow(ctx, 213, 0, '#3dff7a', strobe ? 16 : 8);
  return strobe;
}

function drawFuselage(ctx) {
  const skin = ctx.createLinearGradient(-30, 0, 30, 0);
  skin.addColorStop(0, '#8a6f4d');
  skin.addColorStop(0.3, '#e9d9b8');
  skin.addColorStop(0.52, '#fdf3da');
  skin.addColorStop(0.78, '#d9c49c');
  skin.addColorStop(1, '#7c6244');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.bezierCurveTo(26, -124, 31, -84, 27, -34);
  ctx.bezierCurveTo(24, 18, 15, 74, 7, 118);
  ctx.quadraticCurveTo(0, 130, -7, 118);
  ctx.bezierCurveTo(-15, 74, -24, 18, -27, -34);
  ctx.bezierCurveTo(-31, -84, -26, -124, 0, -132);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#22756d';
  ctx.beginPath();
  ctx.moveTo(-27, -52);
  ctx.quadraticCurveTo(0, -42, 27, -52);
  ctx.lineTo(26, -34);
  ctx.quadraticCurveTo(0, -25, -26, -34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2a8a80';
  ctx.beginPath();
  ctx.ellipse(0, -112, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.beginPath();
  ctx.ellipse(0, -126, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(60,48,36,0.8)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 17, -98, 4, 7, side * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCanopy(ctx) {
  const glass = ctx.createLinearGradient(-16, -78, 16, -30);
  glass.addColorStop(0, '#ffe3ae');
  glass.addColorStop(0.35, '#7fc4c9');
  glass.addColorStop(0.75, '#2c5d74');
  glass.addColorStop(1, '#1d4258');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.bezierCurveTo(16, -78, 19, -58, 16, -38);
  ctx.quadraticCurveTo(0, -30, -16, -38);
  ctx.bezierCurveTo(-19, -58, -16, -78, 0, -82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(24,32,40,0.75)';
  ctx.beginPath();
  ctx.ellipse(0, -52, 7.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,244,214,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, -74);
  ctx.quadraticCurveTo(-15, -56, -12, -42);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,50,60,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(0, -52, 17, -58);
  ctx.stroke();
}

function drawTail(ctx, strobe) {
  ctx.fillStyle = '#2a8a80';
  ctx.beginPath();
  ctx.moveTo(-74, 104);
  ctx.quadraticCurveTo(0, 92, 74, 104);
  ctx.quadraticCurveTo(76, 114, 64, 116);
  ctx.quadraticCurveTo(0, 124, -64, 116);
  ctx.quadraticCurveTo(-76, 114, -74, 104);
  ctx.closePath();
  ctx.fill();

  const finPaint = ctx.createLinearGradient(0, 60, 0, 122);
  finPaint.addColorStop(0, '#e8b64c');
  finPaint.addColorStop(0.55, '#c95f3d');
  finPaint.addColorStop(1, '#8f3a30');
  ctx.fillStyle = finPaint;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.quadraticCurveTo(10, 84, 9, 120);
  ctx.lineTo(-9, 120);
  ctx.quadraticCurveTo(-10, 84, 0, 58);
  ctx.closePath();
  ctx.fill();
  lightGlow(ctx, 0, 124, '#ffffff', strobe ? 15 : 6);
}

function drawGear(ctx) {
  ctx.strokeStyle = '#4a3b2a';
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 20, 8);
    ctx.lineTo(side * 44, 34);
    ctx.stroke();
    ctx.fillStyle = '#22756d';
    ctx.beginPath();
    ctx.ellipse(side * 47, 40, 9, 15, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241c14';
    ctx.beginPath();
    ctx.ellipse(side * 47, 52, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintAircraft(ctx, centreX, centreY, scale, roll, pitch, time, throttle) {
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(roll * 0.92);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.18));
  ctx.translate(0, Math.sin(time * 2.1) * 2.2);
  drawPropeller(ctx, time, throttle);
  const strobe = drawWing(ctx, time);
  drawFuselage(ctx);
  drawCanopy(ctx);
  drawTail(ctx, strobe);
  drawGear(ctx);
  ctx.restore();
}
