// The ring course: twelve gates sweeping from the granite peaks, down the river valley,
// across the tea terraces and out over the coast, finishing at the dawn runway.

import { terrainHeight } from './terrain.js';
import { COURSE } from './config.js';

const GATE_SPOTS = [
  // x, z, height above terrain
  [-1150, -1750, 210],
  [-420, -1050, 170],
  [180, -420, 150],
  [760, 180, 140],
  [1250, 760, 130],
  [980, 1420, 120],
  [380, 1980, 130],
  [-260, 2480, 160],
  [-880, 2960, 190],
  [-240, 3480, 150],
  [520, 3960, 120],
  [1180, 4420, 110],
];

export function buildCourse() {
  return GATE_SPOTS.map(([x, z, above], i) => {
    const ground = Math.max(terrainHeight(x, z), 0);
    const next = GATE_SPOTS[i + 1] || [x + 500, z + 700];
    const heading = Math.atan2(next[0] - x, -(next[1] - z));
    return {
      index: i,
      x, z,
      y: ground + above,
      heading,
      radius: COURSE.ringRadius,
      passed: false,
    };
  });
}

// The finish runway sits on a flat headland shelf past the last gate.
export const RUNWAY = { x: 1750, z: 5050, heading: 2.41, length: 780, width: 86 };
RUNWAY.y = Math.max(terrainHeight(RUNWAY.x, RUNWAY.z), 6) + 2;

// Returns true when the segment prev->pos crosses the gate plane inside the ring.
export function crossedGate(gate, prev, pos) {
  const nx = Math.sin(gate.heading), nz = -Math.cos(gate.heading);
  const dPrev = (prev.x - gate.x) * nx + (prev.z - gate.z) * nz;
  const dPos = (pos.x - gate.x) * nx + (pos.z - gate.z) * nz;
  if (dPrev === dPos || (dPrev < 0) === (dPos < 0)) return false;
  const t = dPrev / (dPrev - dPos);
  const cx = prev.x + (pos.x - prev.x) * t;
  const cy = prev.y + (pos.y - prev.y) * t;
  const cz = prev.z + (pos.z - prev.z) * t;
  return Math.hypot(cx - gate.x, cy - gate.y, cz - gate.z) <= gate.radius;
}
