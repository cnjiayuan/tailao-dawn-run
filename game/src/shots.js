// Deterministic screenshot poses (?shot=1..4). Each one parks the real
// game state at a photogenic moment — a gold gate over the granite, the
// lit cockpit, a low tea-terrace run, and the runway approach — so the
// entry screenshots are genuine renders of this code.

import { makeGates } from './course.js';

function aimBehindGate(state, gate, back, above, side = 0) {
  const forwardX = Math.sin(gate.heading);
  const forwardZ = -Math.cos(gate.heading);
  const rightX = Math.cos(gate.heading);
  const rightZ = Math.sin(gate.heading);
  state.x = gate.x - forwardX * back + rightX * side;
  state.z = gate.z - forwardZ * back + rightZ * side;
  state.y = gate.y + above;
  state.heading = gate.heading;
}

function markPassed(state, count) {
  state.gates.forEach((gate, index) => {
    gate.passed = index < count;
  });
  state.activeGate = count;
  state.gatesPassed = count;
}

export function stageScreenshot(state, shot) {
  if (!state.staged) {
    state.staged = true;
    state.gates = makeGates();
    state.mode = 'flying';
    state.time = 74;
    state.score = 860;
    state.throttle = 0.78;
    state.speed = 82;
    state.fuel = 300;
    state.message = '';
    state.messageT = 0;
  }

  if (shot === '1') {
    state.cockpit = false;
    markPassed(state, 1);
    aimBehindGate(state, state.gates[1], 430, 26, -60);
    state.roll = 0.38;
    state.pitch = 0.05;
    state.nextGateDist = 438;
    state.gateBearing = 0.1;
  } else if (shot === '2') {
    state.cockpit = true;
    markPassed(state, 4);
    aimBehindGate(state, state.gates[4], 520, 10, 0);
    state.roll = -0.22;
    state.pitch = 0.02;
    state.nextGateDist = 524;
    state.gateBearing = 0.02;
    state.score = 1240;
    state.time = 96;
  } else if (shot === '3') {
    state.cockpit = false;
    markPassed(state, 5);
    aimBehindGate(state, state.gates[5], 560, 44, 90);
    state.heading += 0.24;
    state.roll = -0.46;
    state.pitch = -0.04;
    state.nextGateDist = 571;
    state.gateBearing = -0.2;
    state.score = 1520;
    state.time = 112;
  } else {
    state.cockpit = false;
    markPassed(state, 12);
    state.x = 1010;
    state.z = 4300;
    state.y = 255;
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
