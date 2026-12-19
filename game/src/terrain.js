// Deterministic analytic terrain: ridged granite peaks inland, stepped tea terraces on the
// lower slopes, a curving coastline and open sea to the east. Pure functions of (x, z) so the
// world is identical every run and screenshots are reproducible.

import { WORLD } from './config.js';

function hash2(ix, iz) {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

function fbm(x, z, octaves) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * smoothNoise(x * freq, z * freq);
    amp *= 0.5; freq *= 2.03;
  }
  return sum;
}

// Coastline x as a function of z: bays and headlands.
export function coastX(z) {
  return WORLD.coastBaseX + Math.sin(z * 0.00042) * 900 + Math.sin(z * 0.00131 + 1.7) * 380;
}

// A river carves a valley from the peaks down to the sea.
function riverDist(x, z) {
  const cx = -900 + Math.sin(z * 0.00055 + 0.6) * 700 + z * 0.16;
  return Math.abs(x - cx);
}

export function terrainHeight(x, z) {
  const inland = Math.max(0, (coastX(z) - x) / 5200); // 0 at coast, ~1 deep inland
  const ridge = 1 - Math.abs(2 * fbm(x * 0.00023 + 7.3, z * 0.00023 - 2.1, 4) - 1);
  const peaks = Math.pow(ridge, 2.2) * 1750 * Math.min(1, inland * 1.5 + 0.12);
  const hills = fbm(x * 0.00085, z * 0.00085, 3) * 260 * Math.min(1, inland * 2.2 + 0.25);
  let h = peaks + hills - 26;
  // Tea terraces: quantize gentle mid-slopes into visible steps.
  if (h > 40 && h < 430) {
    const step = 17;
    const q = Math.round(h / step) * step;
    const blend = 0.72;
    h = h * (1 - blend) + q * blend;
  }
  // River valley carve.
  const rd = riverDist(x, z);
  if (rd < 420 && h > 4) h *= 0.25 + 0.75 * Math.min(1, rd / 420);
  // Flatten a shelf for the finish runway on the headland.
  const rdRun = Math.hypot(x - 1750, z - 5050);
  if (rdRun < 780) {
    const t = Math.min(1, rdRun / 780);
    h = 150 * (1 - t * t) + h * t * t;
  }
  // Sink below sea level east of the coast.
  const sea = (x - coastX(z)) / 900;
  if (sea > 0) h = h * Math.max(0, 1 - sea * 1.6) - sea * 60;
  return h;
}

export function isWater(x, z) {
  return terrainHeight(x, z) <= WORLD.seaLevel + 1.5;
}

// Biome colour for a terrain cell, lit by a low eastern sun.
const SUN = (() => {
  const az = WORLD.sunAzimuth, el = WORLD.sunElevation;
  return { x: Math.sin(az) * Math.cos(el), y: Math.sin(el), z: -Math.cos(az) * Math.cos(el) };
})();

function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

export function terrainColor(x, z, h) {
  const e = 42;
  const hx = terrainHeight(x + e, z) - terrainHeight(x - e, z);
  const hz = terrainHeight(x, z + e) - terrainHeight(x, z - e);
  const nx = -hx / (2 * e), nz = -hz / (2 * e);
  const inv = 1 / Math.hypot(nx, 1, nz);
  const diffuse = Math.max(0, (nx * SUN.x + SUN.y + nz * SUN.z) * inv);
  const slope = Math.min(1, Math.hypot(hx, hz) / (2 * e) * 1.15);

  let base;
  if (h <= 2) base = [196, 172, 128]; // wet sand
  else if (h < 46) base = mix([86, 128, 74], [120, 148, 82], fbm(x * 0.002, z * 0.002, 2));
  else if (h < 430 && slope < 0.55) {
    // Tea terraces: alternating green bands by step, warm rim light on the lip.
    const band = Math.floor(h / 17) % 2;
    base = band ? [82, 142, 80] : [94, 154, 84];
    const lip = 1 - Math.abs(((h / 17) % 1) - 0.5) * 2;
    base = mix(base, [168, 196, 110], Math.max(0, lip - 0.72) * 1.6);
  } else if (h < 720) base = mix([70, 110, 72], [112, 116, 104], slope);
  else base = mix([128, 122, 112], [172, 164, 150], Math.min(1, (h - 720) / 520)); // granite
  if (slope > 0.62) base = mix(base, [138, 130, 118], (slope - 0.62) * 1.7); // bare rock faces
  if (h > 1050) base = mix(base, [240, 238, 232], Math.min(1, (h - 1050) / 300)); // dawn frost caps

  const shade = 0.34 + diffuse * 0.95;
  const warm = [255, 196, 140];
  return [
    Math.min(255, base[0] * shade + warm[0] * diffuse * 0.16),
    Math.min(255, base[1] * shade + warm[1] * diffuse * 0.13),
    Math.min(255, base[2] * shade + warm[2] * diffuse * 0.09),
  ];
}
