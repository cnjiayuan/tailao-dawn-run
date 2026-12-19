// Tailao Dawn Run — the sortie itself: flight model, gate scoring, fuel,
// landing judgement and the title / pause / crash / finish screens.
// Twelve golden gates over granite and tea terraces, then put her down
// on the headland runway before the mist closes in.

import { GAME_TITLE, GAME_SUBTITLE, PLANE, COURSE, PALETTE, clamp, wrapAngle } from './config.js';
import { groundHeight } from './terrain.js';
import { makeGates, gateCrossed, runwayLocal, RUNWAY } from './course.js';
import { ViewCamera, paintSky, paintTerrain, paintRings, paintMist } from './render.js';
import { paintAircraft } from './aircraft.js';
import { paintHud, paintCockpit, clockText } from './hud.js';
import { PilotInput } from './input.js';
import { DawnAudio } from './audio.js';
import { stageScreenshot } from './shots.js';
import { windDrift, turbulenceShake } from './weather.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const camera = new ViewCamera(innerWidth, innerHeight);
const audio = new DawnAudio();

function fitCanvas() {
  const density = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  camera.resize(innerWidth, innerHeight);
}
addEventListener('resize', fitCanvas);
fitCanvas();

export const state = {
  mode: 'title',
  x: PLANE.startPos.x,
  y: PLANE.startPos.y,
  z: PLANE.startPos.z,
  heading: PLANE.startHeading,
  pitch: 0,
  roll: 0,
  speed: PLANE.startSpeed,
  throttle: 0.62,
  vy: 0,
  fuel: PLANE.fuelSeconds,
  camX: 0,
  camY: 0,
  camZ: 0,
  time: 0,
  score: 0,
  gates: makeGates(),
  gatesTotal: COURSE.ringCount,
  gatesPassed: 0,
  activeGate: 0,
  nextGateDist: null,
  gateBearing: null,
  stall: false,
  agl: 999,
  message: '',
  messageT: 0,
  cockpit: false,
  shake: 0,
  staged: false,
  best: Number(localStorage.getItem('tailao-best') || 0),
};

function startSortie() {
  Object.assign(state, {
    mode: 'flying',
    x: PLANE.startPos.x,
    y: PLANE.startPos.y,
    z: PLANE.startPos.z,
    heading: PLANE.startHeading,
    pitch: 0,
    roll: 0,
    speed: PLANE.startSpeed,
    throttle: 0.62,
    vy: 0,
    fuel: PLANE.fuelSeconds,
    time: 0,
    score: 0,
    gates: makeGates(),
    gatesPassed: 0,
    activeGate: 0,
    message: 'Gate 1 — follow the gold ring',
    messageT: 3,
  });
}

const pilot = new PilotInput(canvas, (code) => {
  if (code === 'Enter' || code === 'MouseDown') {
    audio.ensureStarted();
    if (state.mode === 'title' || state.mode === 'crashed' || state.mode === 'finished') {
      startSortie();
    }
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.mode === 'flying') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'flying';
  }
  if (code === 'KeyC') state.cockpit = !state.cockpit;
  if (code === 'KeyM') audio.toggleMute();
  if (code === 'KeyT' && state.mode !== 'title') startSortie();
});

function updateGateTracking(before) {
  const gate = state.gates[state.activeGate];
  if (!gate) {
    state.nextGateDist = Math.hypot(RUNWAY.x - state.x, RUNWAY.y - state.y, RUNWAY.z - state.z);
    state.gateBearing = null;
    return;
  }
  state.nextGateDist = Math.hypot(gate.x - state.x, gate.y - state.y, gate.z - state.z);
  const bearing = Math.atan2(gate.x - state.x, -(gate.z - state.z));
  state.gateBearing = wrapAngle(bearing - state.heading);
  if (!gateCrossed(gate, before, state)) return;

  gate.passed = true;
  state.gatesPassed += 1;
  state.activeGate += 1;
  const centreBonus = Math.max(0, 60 - Math.round(state.nextGateDist / 12));
  state.score += 100 + centreBonus;
  const allClear = state.activeGate >= state.gates.length;
  audio.gateChime(allClear);
  state.message = allClear
    ? 'All gates clear — land on the headland runway!'
    : `Gate ${state.gatesPassed} clear  +${100 + centreBonus}`;
  state.messageT = 2.6;
}

function checkLanding() {
  if (state.activeGate < state.gates.length) return false;
  const local = runwayLocal(state);
  const onStrip = Math.abs(local.along) < RUNWAY.length / 2
    && Math.abs(local.across) < RUNWAY.width / 2;
  if (!onStrip || local.above > 7) return false;
  if (state.vy <= -COURSE.touchdownSinkMax - 2.5) return false;
  finishSortie();
  return true;
}

function finishSortie() {
  state.mode = 'finished';
  const timeBonus = Math.max(0, Math.round((COURSE.parTime - state.time) * 4));
  const fuelBonus = Math.max(0, Math.round(state.fuel * 0.5));
  state.score += 250 + timeBonus + fuelBonus;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('tailao-best', String(state.best));
  }
  audio.gateChime(true);
}

function flyStep(dt) {
  const controls = pilot.readControls();
  state.throttle = clamp(state.throttle + controls.throttleRate * dt * 0.55, 0, 1);
  const targetRoll = controls.roll * PLANE.maxBank;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 3.2);
  state.pitch = clamp(state.pitch + controls.pitch * dt * 0.85, -0.62, 0.62);
  if (controls.pitch === 0) state.pitch *= Math.pow(0.35, dt);

  const bankTurn = (Math.tan(state.roll) * 9.81) / Math.max(28, state.speed);
  state.heading += (bankTurn + controls.yaw * 0.22) * dt;

  state.fuel = Math.max(0, state.fuel - dt * (0.35 + state.throttle * 0.9));
  const engineThrust = state.fuel > 0 ? state.throttle * 46 + (controls.boost ? 16 : 0) : 0;
  const drag = 0.0038 * state.speed * state.speed + Math.max(0, state.pitch) * 14;
  state.speed = clamp(state.speed + (engineThrust - drag) * dt, 12, PLANE.maxSpeed + 22);
  state.stall = state.speed < PLANE.stallSpeed;
  if (state.stall) state.pitch = clamp(state.pitch - dt * 0.5, -0.62, 0.62);
  if (state.fuel === 0 && state.messageT <= 0) {
    state.message = 'Fuel dry — glide her home';
    state.messageT = 3;
  } else if (state.fuel < 45 && state.fuel > 44 && state.messageT <= 0) {
    state.message = 'Low fuel — ease the throttle';
    state.messageT = 2.6;
  }

  const before = { x: state.x, y: state.y, z: state.z };
  const horizontal = Math.cos(state.pitch) * state.speed;
  state.vy = Math.sin(state.pitch) * state.speed - (state.stall ? 13 : 0);
  state.x += Math.sin(state.heading) * horizontal * dt;
  state.z += -Math.cos(state.heading) * horizontal * dt;
  state.y += state.vy * dt;
  const drift = windDrift(state, state.time, dt);
  state.x += drift.dx;
  state.z += drift.dz;
  state.y += drift.dy;
  state.roll += turbulenceShake(state, state.time);
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);

  updateGateTracking(before);
  if (checkLanding()) return;

  const ground = Math.max(groundHeight(state.x, state.z), 0);
  state.agl = state.y - ground;
  if (state.y <= ground + 3) {
    state.mode = 'crashed';
    state.shake = 1;
    audio.touchdownThud();
  }
  audio.followFlight(state.throttle, state.speed, true);
}

function chaseCamera(dt) {
  const back = state.cockpit ? 0 : 72;
  const lift = state.cockpit ? 2.2 : 8;
  const targetX = state.x - Math.sin(state.heading) * back;
  const targetZ = state.z + Math.cos(state.heading) * back;
  const targetY = state.y + lift;
  const blend = state.mode === 'title' ? 1 : Math.min(1, dt * 5.5);
  state.camX += (targetX - state.camX) * blend;
  state.camY += (targetY - state.camY) * blend;
  state.camZ += (targetZ - state.camZ) * blend;
  const floor = Math.max(groundHeight(state.camX, state.camZ), 0) + 6;
  if (state.camY < floor) state.camY = floor;
}

function paintFrame(now) {
  const width = innerWidth;
  const height = innerHeight;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 14 * state.shake);
    state.shake = Math.max(0, state.shake - 0.02);
  }
  paintSky(ctx, camera, state, now);
  paintTerrain(ctx, camera, state);
  paintMist(ctx, camera, state, now);
  paintRings(ctx, camera, state, state.gates, state.activeGate, now);
  if (state.cockpit) {
    paintCockpit(ctx, width, height, state, pilot.readControls());
  } else {
    const scale = (Math.min(width, height) / 780) * 0.82;
    paintAircraft(ctx, width / 2, height * 0.63, scale, state.roll, state.pitch, now, state.throttle);
  }
  ctx.restore();

  if (state.mode === 'flying' || state.mode === 'paused') {
    paintHud(ctx, width, height, state);
  }
  if (state.mode === 'title') paintTitle(width, height, now);
  if (state.mode === 'paused') {
    screenOverlay(width, height, 'PAUSED', 'P to resume · C camera · M mute · T restart');
  }
  if (state.mode === 'crashed') {
    screenOverlay(
      width, height, 'DOWN IN THE MIST',
      `Gates ${state.gatesPassed}/${state.gatesTotal} · Score ${state.score} · Time ${clockText(state.time)} — Enter to fly again`,
    );
  }
  if (state.mode === 'finished') {
    const medal = state.time <= COURSE.parTime
      ? '🥇 Gold dawn'
      : state.time <= COURSE.parTime * 1.4 ? '🥈 Silver dawn' : '🥉 Bronze dawn';
    screenOverlay(
      width, height, 'LANDED AT DAWN',
      `${medal} · Time ${clockText(state.time)} · Score ${state.score} · Best ${state.best} — Enter to fly again`,
    );
  }
  paintVignette(width, height);
}

function paintVignette(width, height) {
  const shade = ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.42,
    width / 2, height / 2, Math.max(width, height) * 0.78,
  );
  shade.addColorStop(0, 'rgba(20,16,10,0)');
  shade.addColorStop(1, 'rgba(20,16,10,0.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

function screenOverlay(width, height, title, subtitle) {
  ctx.fillStyle = 'rgba(10,20,28,0.45)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 52px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.fillText(title, width / 2, height * 0.42);
  ctx.shadowBlur = 0;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.92)';
  ctx.fillText(subtitle, width / 2, height * 0.42 + 44);
}

function paintTitle(width, height, now) {
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(30,20,8,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff3da';
  ctx.font = `800 ${Math.round(Math.min(84, width * 0.075))}px Georgia, serif`;
  ctx.fillText(GAME_TITLE, width / 2, height * 0.2);
  ctx.shadowBlur = 8;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.95)';
  ctx.fillText(GAME_SUBTITLE, width / 2, height * 0.2 + 40);
  ctx.shadowBlur = 0;

  const boxWidth = Math.min(680, width * 0.86);
  const boxX = width / 2 - boxWidth / 2;
  const boxY = height * 0.7;
  ctx.fillStyle = 'rgba(10,24,34,0.66)';
  ctx.strokeStyle = 'rgba(255,220,170,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, 168, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Thread 12 golden gates, then land the headland runway', width / 2, boxY + 38);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.88)';
  ctx.fillText('W/S pitch · A/D bank · Q/E rudder · Shift/Ctrl throttle · Space boost', width / 2, boxY + 72);
  ctx.fillText('Mouse steers too · C cockpit view · P pause · M mute', width / 2, boxY + 100);
  const pulse = 0.72 + Math.sin(now * 3.2) * 0.28;
  ctx.fillStyle = `rgba(255,182,61,${pulse})`;
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(state.best ? `▶  ENTER TO FLY   ·   BEST ${state.best}` : '▶  ENTER TO FLY', width / 2, boxY + 140);
}

function attractFlight(now) {
  const orbit = now * 0.045;
  state.x = -500 + Math.cos(orbit) * 1500;
  state.z = 300 + Math.sin(orbit) * 1500;
  state.y = 640 + Math.sin(now * 0.24) * 60;
  state.heading = Math.atan2(-Math.sin(orbit), -Math.cos(orbit)) + Math.PI;
  state.roll = 0.34;
  state.pitch = 0.03;
  state.speed = 64;
  chaseCamera(1);
}

const shotParam = new URLSearchParams(location.search).get('shot');
let lastFrame = performance.now();

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  if (shotParam) {
    stageScreenshot(state, shotParam);
    chaseCamera(1);
  } else if (state.mode === 'title') {
    attractFlight(now);
  } else if (state.mode === 'flying') {
    flyStep(dt);
    chaseCamera(dt);
  } else {
    chaseCamera(dt);
    audio.followFlight(state.throttle, state.speed, false);
  }
  paintFrame(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
