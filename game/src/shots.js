// Staged screenshot scenes (?shot=1..4): deterministic poses of the real game state so the
// entry screenshots are genuine renders of this code — chase view at a gold gate, the lit
// cockpit, a low run over tea terraces toward the coast, and the runway approach.

import { buildCourse } from './course.js';

export function stageShot(state, shot, now) {
  if (!state._staged) {
    state._staged = true;
    state.course = buildCourse();
    state.mode = 'flying';
    state.time = 74;
    state.score = 860;
    state.throttle = 0.78;
    state.speed = 82;
    state.message = '';
    state.messageT = 0;
  }
  const gate = (i) => state.course[i];
  const aimAt = (g, back, above, side = 0) => {
    const fx = Math.sin(g.heading), fz = -Math.cos(g.heading);
    const rx = Math.cos(g.heading), rz = Math.sin(g.heading);
    state.x = g.x - fx * back + rx * side;
    state.z = g.z - fz * back + rz * side;
    state.y = g.y + above;
    state.heading = g.heading;
  };

  if (shot === '1') {
    // Chase view: banking toward the first gold gate above granite peaks in cloud sea.
    state.cockpit = false;
    state.activeGate = 1;
    state.gatesPassed = 1;
    state.course[0].passed = true;
    aimAt(gate(1), 430, 26, -60);
    state.roll = 0.38;
    state.pitch = 0.05;
    state.nextGateDist = 438;
    state.gateBearing = 0.1;
  } else if (shot === '2') {
    // Cockpit view: lit gauges, yoke banked, gold gate centred in the windshield.
    state.cockpit = true;
    state.activeGate = 4;
    state.gatesPassed = 4;
    state.course.forEach((g, i) => { g.passed = i < 4; });
    aimAt(gate(4), 520, 10, 0);
    state.roll = -0.22;
    state.pitch = 0.02;
    state.nextGateDist = 524;
    state.gateBearing = 0.02;
    state.score = 1240;
    state.time = 96;
  } else if (shot === '3') {
    // Low over tea terraces, coast and sea glitter beyond the next gate.
    state.cockpit = false;
    state.activeGate = 5;
    state.gatesPassed = 5;
    state.course.forEach((g, i) => { g.passed = i < 5; });
    aimAt(gate(5), 560, 44, 90);
    state.heading += 0.24;
    state.roll = -0.46;
    state.pitch = -0.04;
    state.nextGateDist = 571;
    state.gateBearing = -0.2;
    state.score = 1520;
    state.time = 112;
  } else {
    // Final approach: all gates clear, runway lights ahead on the headland.
    state.cockpit = false;
    state.activeGate = 12;
    state.gatesPassed = 12;
    state.course.forEach((g) => { g.passed = true; });
    state.x = 1010; state.z = 4300; state.y = 255;
    state.heading = 2.41;
    state.roll = 0.3;
    state.pitch = -0.06;
    state.nextGateDist = 690;
    state.gateBearing = 0.05;
    state.score = 1980;
    state.time = 138;
    state.message = 'All gates clear — land on the headland runway!';
    state.messageT = 3;
  }
  state.vy = Math.sin(state.pitch) * state.speed;
  state.stall = false;
}
