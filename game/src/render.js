// Pseudo-3D dawn renderer on Canvas 2D: gradient sky and sun, drifting
// cloud puffs, a painter-sorted heightfield mesh, glittering sea, valley
// mist, glowing course rings and the lit headland runway.

import { WORLD } from './config.js';
import { groundHeight, groundColour, coastLineX } from './terrain.js';
import { RUNWAY } from './course.js';

export class ViewCamera {
  constructor(width, height) {
    this.resize(width, height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.focal = height * 1.05;
  }

  project(state, x, y, z) {
    const dx = x - state.camX;
    const dy = y - state.camY;
    const dz = z - state.camZ;
    const sinH = Math.sin(state.heading);
    const cosH = Math.cos(state.heading);
    const forward = dx * sinH - dz * cosH;
    const right = dx * cosH + dz * sinH;
    const sinP = Math.sin(state.pitch * 0.55);
    const cosP = Math.cos(state.pitch * 0.55);
    const up = dy * cosP - forward * sinP;
    const depth = forward * cosP + dy * sinP;
    if (depth < 8) return null;
    let screenX = this.width / 2 + (right / depth) * this.focal;
    let screenY = this.height * 0.52 - (up / depth) * this.focal;
    const rollAngle = -state.roll * 0.55;
    const offsetX = screenX - this.width / 2;
    const offsetY = screenY - this.height * 0.52;
    const cosR = Math.cos(rollAngle);
    const sinR = Math.sin(rollAngle);
    screenX = this.width / 2 + offsetX * cosR - offsetY * sinR;
    screenY = this.height * 0.52 + offsetX * sinR + offsetY * cosR;
    return { x: screenX, y: screenY, depth };
  }
}

const FOG_RGB = [246, 205, 160];

function applyFog(rgb, depth) {
  const t = Math.min(1, Math.max(0, (depth - 1500) / (WORLD.viewDistance - 1500)));
  const k = t * t * 0.92;
  const r = Math.round(rgb[0] + (FOG_RGB[0] - rgb[0]) * k);
  const g = Math.round(rgb[1] + (FOG_RGB[1] - rgb[1]) * k);
  const b = Math.round(rgb[2] + (FOG_RGB[2] - rgb[2]) * k);
  return `rgb(${r},${g},${b})`;
}

export function paintSky(ctx, camera, state, time) {
  const { width, height } = camera;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#2e5f86');
  gradient.addColorStop(0.34, '#7fb0c9');
  gradient.addColorStop(0.55, '#f2c184');
  gradient.addColorStop(0.68, '#ffd9a0');
  gradient.addColorStop(0.78, '#f7c489');
  gradient.addColorStop(1, '#e8a878');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const sunPoint = camera.project(
    state,
    state.camX + Math.sin(WORLD.sunAzimuth) * 9000,
    state.camY + Math.tan(WORLD.sunElevation) * 9000,
    state.camZ - Math.cos(WORLD.sunAzimuth) * 9000,
  );
  if (sunPoint) {
    const halo = ctx.createRadialGradient(sunPoint.x, sunPoint.y, 0, sunPoint.x, sunPoint.y, height * 0.85);
    halo.addColorStop(0, 'rgba(255,236,190,0.75)');
    halo.addColorStop(0.08, 'rgba(255,205,130,0.34)');
    halo.addColorStop(0.4, 'rgba(255,170,100,0.16)');
    halo.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.arc(sunPoint.x, sunPoint.y, height * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  paintClouds(ctx, camera, state, time);
}

const CLOUD_FIELD = [];
for (let i = 0; i < 90; i += 1) {
  const angle = i * 2.39996;
  const radius = 700 + ((i * 173) % 4600);
  CLOUD_FIELD.push({
    x: Math.cos(angle) * radius + ((i * 911) % 2400) - 1200,
    z: Math.sin(angle) * radius + ((i * 733) % 5200) - 1600,
    y: 430 + ((i * 389) % 520),
    size: 260 + ((i * 271) % 480),
    drift: 2 + (i % 5),
  });
}

function paintClouds(ctx, camera, state, time) {
  const visible = CLOUD_FIELD
    .map((cloud) => ({ cloud, point: camera.project(state, cloud.x + time * cloud.drift, cloud.y, cloud.z) }))
    .filter((entry) => entry.point && entry.point.depth > 200)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { cloud, point } of visible) {
    const scale = (cloud.size / point.depth) * camera.focal * 0.01;
    if (scale < 0.06) continue;
    const puffWidth = 340 * scale;
    const puffHeight = 74 * scale;
    const alpha = Math.min(0.5, 260 / point.depth);
    for (let k = 0; k < 5; k += 1) {
      const offsetX = (k - 2) * puffWidth * 0.22;
      const offsetY = Math.sin(k * 2.1 + cloud.x) * puffHeight * 0.22;
      const glow = ctx.createRadialGradient(
        point.x + offsetX, point.y + offsetY, 0,
        point.x + offsetX, point.y + offsetY, puffWidth * 0.34,
      );
      glow.addColorStop(0, `rgba(255,240,222,${alpha})`);
      glow.addColorStop(0.7, `rgba(250,214,182,${alpha * 0.55})`);
      glow.addColorStop(1, 'rgba(250,214,182,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(point.x + offsetX, point.y + offsetY, puffWidth * 0.34, puffHeight * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function seaColour(x, z) {
  const sparkle = Math.sin(x * 0.012 + z * 0.005) * Math.sin(z * 0.009 - x * 0.003);
  const lane = Math.max(0, 1 - Math.abs(((x * 0.62 + z * 0.78) % 2600) - 1300) / 1300);
  const base = [44, 110, 128];
  const gold = [255, 196, 118];
  const k = Math.min(1, lane * 0.5 + Math.max(0, sparkle - 0.55) * 0.9);
  return [
    base[0] + (gold[0] - base[0]) * k,
    base[1] + (gold[1] - base[1]) * k,
    base[2] + (gold[2] - base[2]) * k,
  ];
}

export function paintTerrain(ctx, camera, state) {
  const step = 62;
  const half = 38;
  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);
  const rows = [];
  for (let j = 0; j <= half * 2; j += 1) {
    const row = [];
    const forwardDist = (j - 6) * step * 1.35;
    for (let i = 0; i <= half * 2; i += 1) {
      const side = (i - half) * step * (1 + Math.max(0, forwardDist) / 2600);
      const worldX = state.camX + sinH * forwardDist + cosH * side;
      const worldZ = state.camZ - cosH * forwardDist + sinH * side;
      const worldY = Math.max(groundHeight(worldX, worldZ), 0);
      row.push({ worldX, worldY, worldZ, point: camera.project(state, worldX, worldY, worldZ) });
    }
    rows.push(row);
  }
  for (let j = half * 2 - 1; j >= 0; j -= 1) {
    for (let i = 0; i < half * 2; i += 1) {
      const a = rows[j][i];
      const b = rows[j][i + 1];
      const c = rows[j + 1][i + 1];
      const d = rows[j + 1][i];
      if (!a.point || !b.point || !c.point || !d.point) continue;
      const centreX = (a.worldX + c.worldX) / 2;
      const centreZ = (a.worldZ + c.worldZ) / 2;
      const centreH = (a.worldY + b.worldY + c.worldY + d.worldY) / 4;
      const depth = (a.point.depth + c.point.depth) / 2;
      const rgb = centreH <= 1.5 && centreX > coastLineX(centreZ) - 300
        ? seaColour(centreX, centreZ)
        : groundColour(centreX, centreZ, centreH);
      ctx.fillStyle = applyFog(rgb, depth);
      ctx.beginPath();
      ctx.moveTo(a.point.x, a.point.y);
      ctx.lineTo(b.point.x, b.point.y);
      ctx.lineTo(c.point.x, c.point.y);
      ctx.lineTo(d.point.x, d.point.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  paintRunway(ctx, camera, state);
}

function paintRunway(ctx, camera, state) {
  const { x, z, y, heading, length, width } = RUNWAY;
  const forwardX = Math.sin(heading);
  const forwardZ = -Math.cos(heading);
  const rightX = Math.cos(heading);
  const rightZ = Math.sin(heading);
  const corner = (along, side) => camera.project(
    state,
    x + forwardX * along + rightX * side,
    y,
    z + forwardZ * along + rightZ * side,
  );
  const c1 = corner(-length / 2, -width / 2);
  const c2 = corner(-length / 2, width / 2);
  const c3 = corner(length / 2, width / 2);
  const c4 = corner(length / 2, -width / 2);
  if (!c1 || !c2 || !c3 || !c4) return;
  ctx.fillStyle = applyFog([52, 58, 62], c1.depth);
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y);
  ctx.lineTo(c2.x, c2.y);
  ctx.lineTo(c3.x, c3.y);
  ctx.lineTo(c4.x, c4.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  for (let i = -3; i <= 3; i += 1) {
    const a = corner(-length / 2 + 14, (i * width) / 8 - 2.4);
    const b = corner(-length / 2 + 62, (i * width) / 8 + 2.4);
    if (a && b) {
      ctx.fillRect(
        Math.min(a.x, b.x), Math.min(a.y, b.y),
        Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)),
      );
    }
  }
  for (let d = -length / 2 + 110; d < length / 2 - 40; d += 92) {
    const a = corner(d, -2);
    const b = corner(d + 44, 2);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(a.x, b.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (let d = -length / 2; d <= length / 2; d += 78) {
    for (const side of [-1, 1]) {
      const point = corner(d, side * (width / 2 + 5));
      if (!point) continue;
      const radius = Math.max(1.6, 900 / point.depth);
      const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius * 4);
      glow.addColorStop(0, 'rgba(255,214,140,0.95)');
      glow.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function paintRings(ctx, camera, state, gates, activeIndex, time) {
  const visible = gates
    .map((gate) => ({ gate, point: camera.project(state, gate.x, gate.y, gate.z) }))
    .filter((entry) => entry.point && !entry.gate.passed)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { gate, point } of visible) {
    const isActive = gate.index === activeIndex;
    const radius = (gate.radius / point.depth) * camera.focal;
    if (radius < 3) continue;
    const facing = Math.abs(Math.cos(state.heading - gate.heading));
    const radiusX = Math.max(radius * 0.18, radius * facing);
    const pulse = isActive ? 1 + Math.sin(time * 4.2) * 0.05 : 1;
    const colour = isActive ? '255,182,61' : '83,230,216';

    ctx.strokeStyle = `rgba(${colour},${isActive ? 0.34 : 0.18})`;
    ctx.lineWidth = Math.max(3, radius * 0.16);
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, radiusX * pulse, radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${colour},0.98)`;
    ctx.lineWidth = Math.max(2, radius * 0.055);
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, radiusX * pulse, radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(${colour},${isActive ? 0.1 : 0.05})`;
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, radiusX * pulse, radius * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isActive) {
      for (let k = 0; k < 10; k += 1) {
        const angle = time * 1.7 + (k / 10) * Math.PI * 2;
        const sparkX = point.x + Math.cos(angle) * radiusX * pulse;
        const sparkY = point.y + Math.sin(angle) * radius * pulse;
        ctx.fillStyle = 'rgba(255,226,160,0.95)';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, Math.max(1.6, radius * 0.035), 0, Math.PI * 2);
        ctx.fill();
      }
      const pillarTop = camera.project(state, gate.x, gate.y + 620, gate.z);
      if (pillarTop) {
        const beam = ctx.createLinearGradient(point.x, point.y, pillarTop.x, pillarTop.y);
        beam.addColorStop(0, 'rgba(255,182,61,0.30)');
        beam.addColorStop(1, 'rgba(255,182,61,0)');
        ctx.strokeStyle = beam;
        ctx.lineWidth = Math.max(2, radius * 0.1);
        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(pillarTop.x, pillarTop.y);
        ctx.stroke();
      }
    }
  }
}

export function paintMist(ctx, camera, state, time) {
  for (let i = 0; i < 14; i += 1) {
    const worldX = -1800 + ((i * 977) % 4200) + Math.sin(time * 0.05 + i) * 60;
    const worldZ = -2200 + ((i * 1319) % 7200);
    const worldY = 150 + ((i * 173) % 260);
    const point = camera.project(state, worldX, worldY, worldZ);
    if (!point || point.depth < 300) continue;
    const sheetWidth = (1500 / point.depth) * camera.focal * 0.5;
    const alpha = Math.min(0.34, 420 / point.depth);
    const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, sheetWidth);
    glow.addColorStop(0, `rgba(255,238,218,${alpha})`);
    glow.addColorStop(1, 'rgba(255,238,218,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, sheetWidth, sheetWidth * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
