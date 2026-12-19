// Analytic dawn landscape: granite ridges inland, stepped tea slopes,
// a river valley running to a curving coast, open sea in the east.
// Everything is a pure function of position, so every flight and every
// screenshot sees exactly the same world.

import { WORLD, clamp, smoothstep } from './config.js';

function latticeHash(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x, z) {
  const cellX = Math.floor(x);
  const cellZ = Math.floor(z);
  const fracX = x - cellX;
  const fracZ = z - cellZ;
  const easeX = fracX * fracX * (3 - 2 * fracX);
  const easeZ = fracZ * fracZ * (3 - 2 * fracZ);
  const cornerA = latticeHash(cellX, cellZ);
  const cornerB = latticeHash(cellX + 1, cellZ);
  const cornerC = latticeHash(cellX, cellZ + 1);
  const cornerD = latticeHash(cellX + 1, cellZ + 1);
  const top = cornerA + (cornerB - cornerA) * easeX;
  const bottom = cornerC + (cornerD - cornerC) * easeX;
  return top + (bottom - top) * easeZ;
}

function layeredNoise(x, z, octaves) {
  let total = 0;
  let weight = 0.5;
  let scale = 1;
  for (let i = 0; i < octaves; i += 1) {
    total += weight * valueNoise(x * scale, z * scale);
    weight *= 0.5;
    scale *= 2.03;
  }
  return total;
}

export function coastLineX(z) {
  return WORLD.coastX + Math.sin(z * 0.00042) * 900 + Math.sin(z * 0.00131 + 1.7) * 380;
}

function riverCentreX(z) {
  return -900 + Math.sin(z * 0.00055 + 0.6) * 700 + z * 0.16;
}

export function groundHeight(x, z) {
  const inland = Math.max(0, (coastLineX(z) - x) / 5200);
  const ridgeNoise = layeredNoise(x * 0.00023 + 7.3, z * 0.00023 - 2.1, 4);
  const ridged = 1 - Math.abs(2 * ridgeNoise - 1);
  const peaks = Math.pow(ridged, 2.2) * 1720 * Math.min(1, inland * 1.5 + 0.12);
  const foothills = layeredNoise(x * 0.00085, z * 0.00085, 3) * 255 * Math.min(1, inland * 2.2 + 0.25);
  let height = peaks + foothills - 26;

  if (height > 40 && height < 430) {
    const terraceStep = 17;
    const snapped = Math.round(height / terraceStep) * terraceStep;
    height = height * 0.28 + snapped * 0.72;
  }

  const riverGap = Math.abs(x - riverCentreX(z));
  if (riverGap < 420 && height > 4) {
    height *= 0.25 + 0.75 * Math.min(1, riverGap / 420);
  }

  const runwayGap = Math.hypot(x - 1750, z - 5050);
  if (runwayGap < 780) {
    const blend = Math.min(1, runwayGap / 780);
    height = 150 * (1 - blend * blend) + height * blend * blend;
  }

  const offshore = (x - coastLineX(z)) / 900;
  if (offshore > 0) {
    height = height * Math.max(0, 1 - offshore * 1.6) - offshore * 60;
  }
  return height;
}

export function overWater(x, z) {
  return groundHeight(x, z) <= 1.5;
}

const SUN_DIR = {
  x: Math.sin(WORLD.sunAzimuth) * Math.cos(WORLD.sunElevation),
  y: Math.sin(WORLD.sunElevation),
  z: -Math.cos(WORLD.sunAzimuth) * Math.cos(WORLD.sunElevation),
};

function blendColour(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function groundColour(x, z, height) {
  const probe = 42;
  const slopeX = (groundHeight(x + probe, z) - groundHeight(x - probe, z)) / (2 * probe);
  const slopeZ = (groundHeight(x, z + probe) - groundHeight(x, z - probe)) / (2 * probe);
  const normalLen = Math.hypot(slopeX, 1, slopeZ);
  const diffuse = Math.max(0, (-slopeX * SUN_DIR.x + SUN_DIR.y - slopeZ * SUN_DIR.z) / normalLen);
  const steepness = Math.min(1, Math.hypot(slopeX, slopeZ) * 1.15);

  let base;
  if (height <= 2) {
    base = [198, 174, 130];
  } else if (height < 46) {
    base = blendColour([86, 128, 74], [122, 150, 84], layeredNoise(x * 0.002, z * 0.002, 2));
  } else if (height < 430 && steepness < 0.55) {
    const band = Math.floor(height / 17) % 2;
    base = band ? [80, 140, 78] : [96, 156, 86];
    const lipPhase = 1 - Math.abs(((height / 17) % 1) - 0.5) * 2;
    base = blendColour(base, [170, 198, 112], Math.max(0, lipPhase - 0.72) * 1.6);
  } else if (height < 720) {
    base = blendColour([70, 110, 72], [114, 118, 106], steepness);
  } else {
    base = blendColour([130, 124, 114], [174, 166, 152], clamp((height - 720) / 520, 0, 1));
  }
  if (steepness > 0.62) {
    base = blendColour(base, [140, 132, 120], (steepness - 0.62) * 1.7);
  }
  if (height > 1050) {
    base = blendColour(base, [242, 240, 234], smoothstep(1050, 1350, height));
  }

  const shade = 0.34 + diffuse * 0.95;
  return [
    Math.min(255, base[0] * shade + 255 * diffuse * 0.16),
    Math.min(255, base[1] * shade + 196 * diffuse * 0.13),
    Math.min(255, base[2] * shade + 140 * diffuse * 0.09),
  ];
}
