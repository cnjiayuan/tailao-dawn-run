// Twelve dawn gates: out of the granite, down the river valley, across
// the tea terraces, out over the coast and home to the headland runway.

import { groundHeight } from './terrain.js';
import { COURSE } from './config.js';

const GATE_PLAN = [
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

export function makeGates() {
  return GATE_PLAN.map((spot, index) => {
    const [x, z, clearance] = spot;
    const following = GATE_PLAN[index + 1] || [x + 500, z + 700];
    return {
      index,
      x,
      z,
      y: Math.max(groundHeight(x, z), 0) + clearance,
      heading: Math.atan2(following[0] - x, -(following[1] - z)),
      radius: COURSE.ringRadius,
      passed: false,
    };
  });
}

export const RUNWAY = {
  x: 1750,
  z: 5050,
  heading: 2.41,
  length: COURSE.runwayLength,
  width: COURSE.runwayWidth,
  y: 0,
};
RUNWAY.y = Math.max(groundHeight(RUNWAY.x, RUNWAY.z), 6) + 2;

export function gateCrossed(gate, before, after) {
  const normalX = Math.sin(gate.heading);
  const normalZ = -Math.cos(gate.heading);
  const sideBefore = (before.x - gate.x) * normalX + (before.z - gate.z) * normalZ;
  const sideAfter = (after.x - gate.x) * normalX + (after.z - gate.z) * normalZ;
  if (sideBefore === sideAfter) return false;
  if ((sideBefore < 0) === (sideAfter < 0)) return false;
  const fraction = sideBefore / (sideBefore - sideAfter);
  const crossX = before.x + (after.x - before.x) * fraction;
  const crossY = before.y + (after.y - before.y) * fraction;
  const crossZ = before.z + (after.z - before.z) * fraction;
  const miss = Math.hypot(crossX - gate.x, crossY - gate.y, crossZ - gate.z);
  return miss <= gate.radius;
}

export function runwayFrame() {
  const alongX = Math.sin(RUNWAY.heading);
  const alongZ = -Math.cos(RUNWAY.heading);
  return {
    alongX,
    alongZ,
    acrossX: -alongZ,
    acrossZ: alongX,
  };
}

export function runwayLocal(pos) {
  const frame = runwayFrame();
  const dx = pos.x - RUNWAY.x;
  const dz = pos.z - RUNWAY.z;
  return {
    along: dx * frame.alongX + dz * frame.alongZ,
    across: dx * frame.acrossX + dz * frame.acrossZ,
    above: pos.y - RUNWAY.y,
  };
}
