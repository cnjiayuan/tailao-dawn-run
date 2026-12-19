// Tailao Dawn Run — main loop, flight model and game states.
// Fly the twelve dawn gates over granite peaks, tea terraces and the coast, then land the
// headland runway. Keyboard or mouse steering, chase or cockpit camera, synthesized audio.

import { GAME_TITLE, GAME_SUBTITLE, PLANE, COURSE, COLORS } from './config.js';
import { terrainHeight } from './terrain.js';
import { buildCourse, crossedGate, RUNWAY } from './course.js';
import { Camera, drawSky, drawTerrain, drawRings, drawMist } from './render.js';
import { drawAircraft } from './aircraft.js';
import { drawHud, drawCockpit, formatTime } from './hud.js';
import { Input, clamp } from './input.js';
import { FlightAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const cam = new Camera(innerWidth, innerHeight);
const audio = new FlightAudio();

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cam.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

export const state = {
  mode: 'title', // title | flying | paused | crashed | finished
  x: PLANE.startPos.x, y: PLANE.startPos.y, z: PLANE.startPos.z,
  heading: PLANE.startHeading, pitch: 0, roll: 0,
  speed: PLANE.cruiseSpeed, throttle: 0.62, vy: 0,
  camX: 0, camY: 0, camZ: 0,
  time: 0, score: 0, gatesPassed: 0, gatesTotal: 12,
  course: buildCourse(), activeGate: 0,
  nextGateDist: null, gateBearing: null,
  stall: false, agl: 999, message: '', messageT: 0,
  cockpit: false, shake: 0, best: Number(localStorage.getItem('tailao-best') || 0),
};

function reset() {
  Object.assign(state, {
    mode: 'flying',
    x: PLANE.startPos.x, y: PLANE.startPos.y, z: PLANE.startPos.z,
    heading: PLANE.startHeading, pitch: 0, roll: 0,
    speed: PLANE.cruiseSpeed, throttle: 0.62, vy: 0,
    time: 0, score: 0, gatesPassed: 0,
    course: buildCourse(), activeGate: 0,
    message: 'Gate 1 — follow the gold ring', messageT: 3,
  });
}

const input = new Input(canvas, (code) => {
  if (code === 'Enter' || code === 'MouseDown') {
    audio.start();
    if (state.mode === 'title' || state.mode === 'crashed' || state.mode === 'finished') reset();
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.mode === 'flying') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'flying';
  }
  if (code === 'KeyC') state.cockpit = !state.cockpit;
  if (code === 'KeyM') audio.toggleMute();
  if (code === 'KeyT' && state.mode !== 'title') reset();
});

function step(dt) {
  const ctl = input.read();
  state.throttle = clamp(state.throttle + ctl.throttle * dt * 0.55, 0, 1);
  const targetRoll = ctl.roll * 1.05;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 3.2);
  state.pitch = clamp(state.pitch + ctl.pitch * dt * 0.85, -0.62, 0.62);
  if (ctl.pitch === 0) state.pitch *= Math.pow(0.35, dt); // gentle self-level
  state.heading += (Math.tan(state.roll) * 9.81 / Math.max(28, state.speed) + ctl.yaw * 0.22) * dt;

  const thrust = state.throttle * 46 + (ctl.boost ? 16 : 0);
  const drag = 0.0038 * state.speed * state.speed + Math.max(0, state.pitch) * 14;
  state.speed = clamp(state.speed + (thrust - drag) * dt, 12, PLANE.maxSpeed + 22);
  state.stall = state.speed < PLANE.stallSpeed;
  if (state.stall) state.pitch = clamp(state.pitch - dt * 0.5, -0.62, 0.62);

  const prev = { x: state.x, y: state.y, z: state.z };
  const vx = Math.sin(state.heading) * Math.cos(state.pitch) * state.speed;
  const vz = -Math.cos(state.heading) * Math.cos(state.pitch) * state.speed;
  state.vy = Math.sin(state.pitch) * state.speed - (state.stall ? 13 : 0);
  state.x += vx * dt;
  state.z += vz * dt;
  state.y += state.vy * dt;
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);

  const gate = state.course[state.activeGate];
  if (gate) {
    state.nextGateDist = Math.hypot(gate.x - state.x, gate.y - state.y, gate.z - state.z);
    const bearing = Math.atan2(gate.x - state.x, -(gate.z - state.z));
    let rel = bearing - state.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    state.gateBearing = rel;
    if (crossedGate(gate, prev, state)) {
      gate.passed = true;
      state.gatesPassed++;
      state.activeGate++;
      const centreBonus = Math.max(0, 60 - Math.round(state.nextGateDist / 12));
      state.score += 100 + centreBonus;
      audio.chime(state.activeGate >= state.course.length);
      state.message = state.activeGate >= state.course.length
        ? 'All gates clear — land on the headland runway!'
        : `Gate ${state.gatesPassed} clear  +${100 + centreBonus}`;
      state.messageT = 2.6;
    }
  } else {
    state.nextGateDist = Math.hypot(RUNWAY.x - state.x, RUNWAY.y - state.y, RUNWAY.z - state.z);
    state.gateBearing = null;
    // Touchdown on the runway strip at a sane sink rate finishes the run.
    const fx = Math.sin(RUNWAY.heading), fz = -Math.cos(RUNWAY.heading);
    const rx = Math.cos(RUNWAY.heading), rz = Math.sin(RUNWAY.heading);
    const along = (state.x - RUNWAY.x) * fx + (state.z - RUNWAY.z) * fz;
    const side = (state.x - RUNWAY.x) * rx + (state.z - RUNWAY.z) * rz;
    if (Math.abs(along) < RUNWAY.length / 2 && Math.abs(side) < RUNWAY.width / 2 &&
        state.y <= RUNWAY.y + 7 && state.vy > -9) {
      finishRun();
      return;
    }
  }

  const ground = Math.max(terrainHeight(state.x, state.z), 0);
  state.agl = state.y - ground; // height above terrain/sea, drives the PULL UP warning
  if (state.y <= ground + 3) {
    state.mode = 'crashed';
    state.shake = 1;
    audio.thud();
  }
  audio.update(state.throttle, state.speed, true);
}

function finishRun() {
  state.mode = 'finished';
  const timeBonus = Math.max(0, Math.round((COURSE.parTime - state.time) * 4));
  state.score += 250 + timeBonus;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('tailao-best', String(state.best));
  }
  audio.chime(true);
}

function updateCamera(dt) {
  const back = state.cockpit ? 0 : 72;
  const up = state.cockpit ? 2.2 : 8;
  const tx = state.x - Math.sin(state.heading) * back;
  const tz = state.z + Math.cos(state.heading) * back;
  const ty = state.y + up;
  const k = state.mode === 'title' ? 1 : Math.min(1, dt * 5.5);
  state.camX += (tx - state.camX) * k;
  state.camY += (ty - state.camY) * k;
  state.camZ += (tz - state.camZ) * k;
  const ground = Math.max(terrainHeight(state.camX, state.camZ), 0);
  if (state.camY < ground + 6) state.camY = ground + 6;
}

function draw(now) {
  const w = innerWidth, h = innerHeight;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 14 * state.shake);
    state.shake = Math.max(0, state.shake - 0.02);
  }
  drawSky(ctx, cam, state, now);
  drawTerrain(ctx, cam, state);
  drawMist(ctx, cam, state, now);
  drawRings(ctx, cam, state, state.course, state.activeGate, now);
  if (!state.cockpit) {
    const scale = Math.min(w, h) / 780;
    drawAircraft(ctx, w / 2, h * 0.63, scale * 0.82, state.roll, state.pitch, now, state.throttle);
  } else {
    drawCockpit(ctx, w, h, state, input.read());
  }
  ctx.restore();

  if (state.mode === 'flying' || state.mode === 'paused') drawHud(ctx, w, h, state);
  if (state.mode === 'title') drawTitle(w, h, now);
  if (state.mode === 'paused') overlay(w, h, 'PAUSED', 'P to resume · C camera · M mute · T restart');
  if (state.mode === 'crashed') {
    overlay(w, h, 'DOWN IN THE MIST',
      `Gates ${state.gatesPassed}/${state.gatesTotal} · Score ${state.score} · Time ${formatTime(state.time)} — Enter to fly again`);
  }
  if (state.mode === 'finished') {
    const medal = state.time <= COURSE.parTime ? '🥇 Gold dawn' : state.time <= COURSE.parTime * 1.4 ? '🥈 Silver dawn' : '🥉 Bronze dawn';
    overlay(w, h, 'LANDED AT DAWN',
      `${medal} · Time ${formatTime(state.time)} · Score ${state.score} · Best ${state.best} — Enter to fly again`);
  }
  vignette(w, h);
}

function vignette(w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(20,16,10,0)');
  g.addColorStop(1, 'rgba(20,16,10,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function overlay(w, h, title, sub) {
  ctx.fillStyle = 'rgba(10,20,28,0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 52px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.fillText(title, w / 2, h * 0.42);
  ctx.shadowBlur = 0;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.92)';
  ctx.fillText(sub, w / 2, h * 0.42 + 44);
}

function drawTitle(w, h, now) {
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(30,20,8,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff3da';
  ctx.font = `800 ${Math.round(Math.min(84, w * 0.075))}px Georgia, serif`;
  ctx.fillText(GAME_TITLE, w / 2, h * 0.20);
  ctx.shadowBlur = 8;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.95)';
  ctx.fillText(GAME_SUBTITLE, w / 2, h * 0.20 + 40);
  ctx.shadowBlur = 0;

  const bw = Math.min(680, w * 0.86), bx = w / 2 - bw / 2, by = h * 0.70;
  ctx.fillStyle = 'rgba(10,24,34,0.66)';
  ctx.strokeStyle = 'rgba(255,220,170,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, 168, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.hud;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Thread 12 golden gates, then land the headland runway', w / 2, by + 38);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,216,0.88)';
  ctx.fillText('W/S pitch · A/D bank · Q/E rudder · Shift/Ctrl throttle · Space boost', w / 2, by + 72);
  ctx.fillText('Mouse steers too · C cockpit view · P pause · M mute', w / 2, by + 100);
  const pulse = 0.72 + Math.sin(now * 3.2) * 0.28;
  ctx.fillStyle = `rgba(255,182,61,${pulse})`;
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(state.best ? `▶  ENTER TO FLY   ·   BEST ${state.best}` : '▶  ENTER TO FLY', w / 2, by + 140);
}

// Title-screen attract flight: slow orbit over the peaks behind the menu.
function attract(now) {
  const t = now * 0.045;
  state.x = -500 + Math.cos(t) * 1500;
  state.z = 300 + Math.sin(t) * 1500;
  state.y = 640 + Math.sin(now * 0.24) * 60;
  state.heading = Math.atan2(-Math.sin(t), -Math.cos(t)) + Math.PI;
  state.roll = 0.34;
  state.pitch = 0.03;
  state.speed = 64;
  updateCamera(1);
}

const shot = new URLSearchParams(location.search).get('shot');
let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (shot) {
    stageShot(state, shot, now);
    updateCamera(1);
  } else if (state.mode === 'title') {
    attract(now);
  } else if (state.mode === 'flying') {
    step(dt);
    updateCamera(dt);
  } else {
    updateCamera(dt);
    audio.update(state.throttle, state.speed, false);
  }
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
