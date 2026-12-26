export type AgeGroup = "under16" | "16plus";

export type RunPhase = "dock" | "aiming" | "running" | "ended";

export interface SaveData {
  version: number;
  coins: number;
  slingshot: number;
  income: number;
  boatParts: [number, number, number];
  currentLevel: number;
  unlockedLevels: number;
  bestDistance: [number, number, number];
  mute: boolean;
  ageGroup: AgeGroup | null;
  adsRemoved: boolean;
  nitroLevel: number;
  nitroCharges: number;
  starterPackOwned: boolean;
  totalRuns: number;
}

export interface BoatStats {
  launchSpeed: number;
  drag: number;
  skip: number;
  stability: number;
  lift: number;
  thrust: number;
  steerRate: number;
  hullWidth: number;
}

export interface RunInput {
  steer: number;
  pitch: number;
  nitro: boolean;
}

export interface Obstacle {
  kind: "rock" | "buoy";
  x: number;
  z: number;
  radius: number;
}

export interface SpeedRing {
  x: number;
  z: number;
  radius: number;
  hit: boolean;
}

export interface Pickup {
  x: number;
  z: number;
  taken: boolean;
}

export interface CourseDef {
  level: number;
  finishZ: number;
  obstacles: Obstacle[];
  rings: SpeedRing[];
  pickups: Pickup[];
}

export interface BoatBody {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  speed: number;
  airborne: boolean;
  distance: number;
  elapsed: number;
  nitroLeft: number;
  finished: boolean;
  crashed: boolean;
  stopped: boolean;
  ringsHit: number;
  pickups: number;
  skips: number;
  lastSkipAt: number;
}

export interface RunResult {
  distance: number;
  coins: number;
  finished: boolean;
  ringsHit: number;
  pickups: number;
  skips: number;
  elapsed: number;
}
