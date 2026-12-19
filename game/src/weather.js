// Dawn weather over the ridges: a steady sea breeze from the east with
// slow gusts rolling off the granite. The wind pushes the little tourer
// sideways and lifts or drops it in the lee of the peaks, so holding a
// gate line takes small, constant corrections — like real morning air.

import { clamp } from './config.js';

const SEA_BREEZE = {
  // Metres per second, blowing from the sea toward the hills (-x).
  baseX: -3.2,
  baseZ: 0.8,
  gustPeriod: 17,
  gustStrength: 2.6,
};

export function windAt(x, y, z, time) {
  const gustPhase = Math.sin((time / SEA_BREEZE.gustPeriod) * Math.PI * 2 + z * 0.0006);
  const gust = gustPhase * SEA_BREEZE.gustStrength;
  const altitudeFactor = clamp(0.55 + y / 900, 0.55, 1.35);
  const ridgeWave = Math.sin(x * 0.0016 + time * 0.35) * Math.cos(z * 0.0011);
  return {
    x: (SEA_BREEZE.baseX + gust * 0.7) * altitudeFactor,
    z: (SEA_BREEZE.baseZ + gust * 0.35) * altitudeFactor,
    lift: ridgeWave * 1.9 * altitudeFactor,
    gusting: Math.abs(gustPhase) > 0.82,
  };
}

export function windDrift(state, time, dt) {
  const wind = windAt(state.x, state.y, state.z, time);
  return {
    dx: wind.x * dt,
    dz: wind.z * dt,
    dy: wind.lift * dt,
    gusting: wind.gusting,
  };
}

export function crosswindLabel(state, time) {
  const wind = windAt(state.x, state.y, state.z, time);
  const rightX = Math.cos(state.heading);
  const rightZ = Math.sin(state.heading);
  const across = wind.x * rightX + wind.z * rightZ;
  const knotsAcross = Math.round(Math.abs(across) * 1.94384);
  if (knotsAcross < 2) return 'calm';
  return across > 0 ? `${knotsAcross}kt from left` : `${knotsAcross}kt from right`;
}

export function turbulenceShake(state, time) {
  const wind = windAt(state.x, state.y, state.z, time);
  const lowOverRidges = state.agl < 220 ? 1 : 0.35;
  const buffet = Math.sin(time * 7.3) * Math.sin(time * 3.1 + 1.4);
  return buffet * (wind.gusting ? 0.012 : 0.004) * lowOverRidges;
}
