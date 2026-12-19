// Tailao Dawn Run — a golden-hour ring run over granite peaks, tea terraces and a misty coast.
// Original browser flight game. No libraries, no network: Canvas 2D pseudo-3D, synthesized audio.

export const GAME_TITLE = 'TAILAO DAWN RUN';
export const GAME_SUBTITLE = 'Granite peaks · tea terraces · one misty coastline';

export const WORLD = {
  seaLevel: 0,
  coastBaseX: 2600, // land lies west of the coast curve, sea to the east
  viewDistance: 5200,
  terrainStep: 62, // metres between heightfield samples in the near field
  terrainHalf: 38, // samples each side of the camera axis
  fogColor: [246, 205, 160],
  sunAzimuth: 0.62, // radians, low in the east over the sea
  sunElevation: 0.16,
};

export const PLANE = {
  startPos: { x: -1500, y: 620, z: -2600 },
  startHeading: 0.32, // radians from north (-z), turning toward the coast
  cruiseSpeed: 68, // m/s
  minSpeed: 34,
  maxSpeed: 118,
  stallSpeed: 30,
};

export const COURSE = {
  ringRadius: 46,
  parTime: 150, // seconds for a gold medal
};

export const COLORS = {
  ink: '#12222e',
  hud: '#ffe9c4',
  hudDim: 'rgba(255,233,196,0.55)',
  gold: '#ffb63d',
  cyan: '#53e6d8',
  panel: 'rgba(10,24,34,0.62)',
};
