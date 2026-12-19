// Tailao Dawn Run — shared tuning values for the whole sortie.
// One place for every number the flight model, renderer and HUD agree on,
// so a balance tweak never has to hunt through the drawing code.

export const GAME_TITLE = 'TAILAO DAWN RUN';
export const GAME_SUBTITLE = 'Granite peaks, tea terraces, one misty coastline';

export const WORLD = {
  // North is -z. The sea opens to the east (+x), ridges rise to the west.
  coastX: 2600,
  viewDistance: 5200,
  ridgeHeight: 640,
  valleyFloor: 80,
  fogNear: 850,
  sunAzimuth: 0.62,
  sunElevation: 0.15,
};

export const PLANE = {
  startPos: { x: -1500, y: 640, z: -2600 },
  startHeading: 0.3,
  startSpeed: 64,
  minSpeed: 27,
  maxSpeed: 118,
  stallSpeed: 31,
  cruiseThrottle: 0.55,
  climbRate: 15,
  sinkRate: 9,
  turnRate: 0.6,
  maxBank: 1.05,
  maxPitch: 0.52,
  fuelSeconds: 420,
};

export const COURSE = {
  ringCount: 12,
  ringRadius: 46,
  parTime: 150,
  runwayLength: 920,
  runwayWidth: 48,
  touchdownSpeedMax: 60,
  touchdownSinkMax: 6.5,
};

export const VIEW = {
  fieldOfView: 1.18,
  chaseDistance: 27,
  chaseHeight: 8,
  horizonLift: 0.05,
};

export const PALETTE = {
  skyTop: '#2e4a7a',
  skyMid: '#86aacd',
  skyGlow: '#f6c177',
  sunCore: '#fff3d6',
  graniteLit: '#939fab',
  graniteShade: '#525d6b',
  teaGreen: '#4d7c4f',
  teaPale: '#82b06e',
  riverBlue: '#5d8fb8',
  seaBlue: '#3d6f96',
  mist: 'rgba(240,246,252,0.5)',
  ringGold: '#ffd166',
  ringDone: '#6ee7a0',
  hud: '#ffe9c4',
  hudGreen: '#7dffb0',
  hudAmber: '#ffb454',
  hudRed: '#ff6b5e',
  panel: 'rgba(10,20,30,0.78)',
  ink: '#12222e',
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function headingDegrees(heading) {
  const deg = Math.round((heading * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}

export function knots(metresPerSecond) {
  return Math.round(metresPerSecond * 1.94384);
}

export function feet(metres) {
  return Math.round(metres * 3.28084);
}
