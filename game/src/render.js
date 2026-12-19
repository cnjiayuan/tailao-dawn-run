// Pseudo-3D renderer: heightfield mesh with painter sorting, gradient dawn sky, sun glitter
// on the sea, valley mist, drifting cloud puffs, glowing course rings and the finish runway.

import { WORLD } from './config.js';
import { terrainHeight, terrainColor, coastX } from './terrain.js';
import { RUNWAY } from './course.js';

export class Camera {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.focal = h * 1.05;
  }
  resize(w, h) { this.w = w; this.h = h; this.focal = h * 1.05; }

  // World -> camera space. Camera sits behind/above the plane in chase view.
  project(state, x, y, z) {
    const dx = x - state.camX, dy = y - state.camY, dz = z - state.camZ;
    const sh = Math.sin(state.heading), ch = Math.cos(state.heading);
    // forward = (sh, -ch) in xz; right = (ch, sh)
    const fwd = dx * sh - dz * ch;
    const right = dx * ch + dz * sh;
    const sp = Math.sin(state.pitch * 0.55), cp = Math.cos(state.pitch * 0.55);
    const up = dy * cp - fwd * sp;
    const depth = fwd * cp + dy * sp;
    if (depth < 8) return null;
    let sx = this.w / 2 + (right / depth) * this.focal;
    let sy = this.h * 0.52 - (up / depth) * this.focal;
    // Roll the whole frame around screen centre.
    const roll = -state.roll * 0.55;
    const ox = sx - this.w / 2, oy = sy - this.h * 0.52;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    sx = this.w / 2 + ox * cr - oy * sr;
    sy = this.h * 0.52 + ox * sr + oy * cr;
    return { x: sx, y: sy, depth };
  }
}

function fogMix(rgb, depth) {
  const t = Math.min(1, Math.max(0, (depth - 1500) / (WORLD.viewDistance - 1500)));
  const f = WORLD.fogColor;
  const k = t * t * 0.92;
  return `rgb(${Math.round(rgb[0] + (f[0] - rgb[0]) * k)},${Math.round(rgb[1] + (f[1] - rgb[1]) * k)},${Math.round(rgb[2] + (f[2] - rgb[2]) * k)})`;
}

export function drawSky(ctx, cam, state, time) {
  const { w, h } = cam;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2e5f86');
  g.addColorStop(0.34, '#7fb0c9');
  g.addColorStop(0.55, '#f2c184');
  g.addColorStop(0.68, '#ffd9a0');
  g.addColorStop(0.78, '#f7c489');
  g.addColorStop(1, '#e8a878');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Sun disc + halo, projected from its azimuth/elevation.
  const sunDir = {
    x: state.camX + Math.sin(WORLD.sunAzimuth) * 9000,
    y: state.camY + Math.tan(WORLD.sunElevation) * 9000,
    z: state.camZ - Math.cos(WORLD.sunAzimuth) * 9000,
  };
  const sp = cam.project(state, sunDir.x, sunDir.y, sunDir.z);
  if (sp) {
    const halo = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, h * 0.85);
    halo.addColorStop(0, 'rgba(255,236,190,0.75)');
    halo.addColorStop(0.08, 'rgba(255,205,130,0.34)');
    halo.addColorStop(0.4, 'rgba(255,170,100,0.16)');
    halo.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, h * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  drawCloudLayer(ctx, cam, state, time);
}

// Deterministic cloud puffs scattered over peaks and sea.
const CLOUDS = [];
for (let i = 0; i < 90; i++) {
  const a = i * 2.39996; // golden angle scatter
  const r = 700 + (i * 173) % 4600;
  CLOUDS.push({
    x: Math.cos(a) * r + ((i * 911) % 2400) - 1200,
    z: Math.sin(a) * r + ((i * 733) % 5200) - 1600,
    y: 430 + ((i * 389) % 520),
    s: 260 + ((i * 271) % 480),
    drift: 2 + (i % 5),
  });
}

function drawCloudLayer(ctx, cam, state, time) {
  const sorted = CLOUDS
    .map((c) => ({ c, p: cam.project(state, c.x + time * c.drift, c.y, c.z) }))
    .filter((e) => e.p && e.p.depth > 200)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { c, p } of sorted) {
    const scale = (c.s / p.depth) * cam.focal * 0.01;
    if (scale < 0.06) continue;
    const wdt = 340 * scale, hgt = 74 * scale;
    const alpha = Math.min(0.5, 260 / p.depth);
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * wdt * 0.22;
      const oy = Math.sin(k * 2.1 + c.x) * hgt * 0.22;
      const g = ctx.createRadialGradient(p.x + ox, p.y + oy, 0, p.x + ox, p.y + oy, wdt * 0.34);
      g.addColorStop(0, `rgba(255,240,222,${alpha})`);
      g.addColorStop(0.7, `rgba(250,214,182,${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(250,214,182,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, wdt * 0.34, hgt * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Terrain mesh: grid snapped to world cells around the camera, drawn far to near.
export function drawTerrain(ctx, cam, state) {
  const step = WORLD.terrainStep, half = WORLD.terrainHalf;
  const sh = Math.sin(state.heading), ch = Math.cos(state.heading);
  // Grid axes aligned to heading so density stays ahead of the plane.
  const pts = [];
  for (let j = 0; j <= half * 2; j++) {
    const row = [];
    const fwdDist = (j - 6) * step * 1.35;
    for (let i = 0; i <= half * 2; i++) {
      const side = (i - half) * step * (1 + Math.max(0, fwdDist) / 2600);
      const wx = state.camX + sh * fwdDist + ch * side;
      const wz = state.camZ - ch * fwdDist + sh * side;
      const wy = Math.max(terrainHeight(wx, wz), WORLD.seaLevel);
      row.push({ wx, wy, wz, p: cam.project(state, wx, wy, wz) });
    }
    pts.push(row);
  }
  for (let j = half * 2 - 1; j >= 0; j--) {
    for (let i = 0; i < half * 2; i++) {
      const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
      if (!a.p || !b.p || !c.p || !d.p) continue;
      const cx = (a.wx + c.wx) / 2, cz = (a.wz + c.wz) / 2;
      const chgt = (a.wy + b.wy + c.wy + d.wy) / 4;
      const depth = (a.p.depth + c.p.depth) / 2;
      let rgb;
      if (chgt <= WORLD.seaLevel + 1.5 && cx > coastX(cz) - 300) {
        rgb = seaColor(cx, cz, depth);
      } else {
        rgb = terrainColor(cx, cz, chgt);
      }
      ctx.fillStyle = fogMix(rgb, depth);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y);
      ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y);
      ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawRunway(ctx, cam, state);
}

function seaColor(x, z, depth) {
  // Dawn sea: teal body, golden glitter lane toward the sun azimuth.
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

function drawRunway(ctx, cam, state) {
  const { x, z, y, heading, length, width } = RUNWAY;
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const rx = Math.cos(heading), rz = Math.sin(heading);
  const corner = (along, side) => cam.project(state, x + fx * along + rx * side, y, z + fz * along + rz * side);
  const c1 = corner(-length / 2, -width / 2), c2 = corner(-length / 2, width / 2);
  const c3 = corner(length / 2, width / 2), c4 = corner(length / 2, -width / 2);
  if (!c1 || !c2 || !c3 || !c4) return;
  ctx.fillStyle = fogMix([52, 58, 62], c1.depth);
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y);
  ctx.closePath(); ctx.fill();
  // Threshold stripes + centreline dashes + edge lights.
  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  for (let i = -3; i <= 3; i++) {
    const a = corner(-length / 2 + 14, i * width / 8 - 2.4);
    const b = corner(-length / 2 + 62, i * width / 8 + 2.4);
    if (a && b) ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)));
  }
  for (let d = -length / 2 + 110; d < length / 2 - 40; d += 92) {
    const a = corner(d, -2), b = corner(d + 44, 2);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(a.x, b.y);
      ctx.closePath(); ctx.fill();
    }
  }
  for (let d = -length / 2; d <= length / 2; d += 78) {
    for (const s of [-1, 1]) {
      const p = corner(d, s * (width / 2 + 5));
      if (!p) continue;
      const r = Math.max(1.6, 900 / p.depth);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      g.addColorStop(0, 'rgba(255,214,140,0.95)');
      g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Glowing course rings; the active gate pulses gold, upcoming gates glow cyan.
export function drawRings(ctx, cam, state, course, activeIndex, time) {
  const sorted = course
    .map((gate) => ({ gate, p: cam.project(state, gate.x, gate.y, gate.z) }))
    .filter((e) => e.p && !e.gate.passed)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { gate, p } of sorted) {
    const active = gate.index === activeIndex;
    const r = (gate.radius / p.depth) * cam.focal;
    if (r < 3) continue;
    // Ring plane faces its heading; squash by view angle.
    const viewDot = Math.abs(Math.cos(state.heading - gate.heading));
    const rx = Math.max(r * 0.18, r * viewDot);
    const pulse = active ? 1 + Math.sin(time * 4.2) * 0.05 : 1;
    const color = active ? '255,182,61' : '83,230,216';
    // Halo
    ctx.strokeStyle = `rgba(${color},${active ? 0.34 : 0.18})`;
    ctx.lineWidth = Math.max(3, r * 0.16);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * pulse, r * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    // Core
    ctx.strokeStyle = `rgba(${color},0.98)`;
    ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * pulse, r * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    // Inner glass tint + orbiting sparkles on the active gate.
    ctx.fillStyle = `rgba(${color},${active ? 0.10 : 0.05})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * pulse, r * pulse, 0, 0, Math.PI * 2); ctx.fill();
    if (active) {
      for (let k = 0; k < 10; k++) {
        const a = time * 1.7 + (k / 10) * Math.PI * 2;
        const sx = p.x + Math.cos(a) * rx * pulse, sy = p.y + Math.sin(a) * r * pulse;
        ctx.fillStyle = 'rgba(255,226,160,0.95)';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.6, r * 0.035), 0, Math.PI * 2); ctx.fill();
      }
      // Beacon pillar so the next gate reads from far away.
      const top = cam.project(state, gate.x, gate.y + 620, gate.z);
      if (top) {
        const grad = ctx.createLinearGradient(p.x, p.y, top.x, top.y);
        grad.addColorStop(0, 'rgba(255,182,61,0.30)');
        grad.addColorStop(1, 'rgba(255,182,61,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      }
    }
  }
}

// Low mist sheets pooled in the valleys.
export function drawMist(ctx, cam, state, time) {
  for (let i = 0; i < 14; i++) {
    const wx = -1800 + ((i * 977) % 4200) + Math.sin(time * 0.05 + i) * 60;
    const wz = -2200 + ((i * 1319) % 7200);
    const wy = 150 + ((i * 173) % 260);
    const p = cam.project(state, wx, wy, wz);
    if (!p || p.depth < 300) continue;
    const wdt = (1500 / p.depth) * cam.focal * 0.5;
    const alpha = Math.min(0.34, 420 / p.depth);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, wdt);
    g.addColorStop(0, `rgba(255,238,218,${alpha})`);
    g.addColorStop(1, 'rgba(255,238,218,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, wdt, wdt * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
