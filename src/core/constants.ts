export const SAVE_KEY = "wavesling.save.v1";
export const SAVE_VERSION = 1;

export const LEVEL_COUNT = 3;
export const PARTS_PER_LEVEL = 4;

export const PART_NAMES = [
  "Left Pontoon",
  "Right Pontoon",
  "Hydrofoil / Rudder",
  "Outboard Motor",
] as const;

export const LEVELS = [
  {
    id: 0,
    name: "Calm Cove",
    boatFamily: "Wooden Raft",
    finishZ: 168,
    waterHue: 0.48,
    skyTop: 0x7ec8e3,
    skyHorizon: 0xf7d9a0,
    fog: 0x9fd4c8,
  },
  {
    id: 1,
    name: "Reef Rapids",
    boatFamily: "Speedboat",
    finishZ: 228,
    waterHue: 0.52,
    skyTop: 0x4aa3d8,
    skyHorizon: 0xffc98a,
    fog: 0x7eb8c9,
  },
  {
    id: 2,
    name: "Open Ocean",
    boatFamily: "Hydrofoil Catamaran",
    finishZ: 292,
    waterHue: 0.58,
    skyTop: 0x2f7fbf,
    skyHorizon: 0xffd7a1,
    fog: 0x6aa7c4,
  },
] as const;

export const GRAVITY = 18.5;
export const WATER_Y = 0;
export const DOCK_Z = 0;
export const LAUNCH_Z = 3.4;
export const STOP_SPEED = 1.15;
export const MAX_PULL = 7.2;
export const MIN_PULL = 0.55;

export const STARTING_COINS = 40;
export const BASE_SLINGSHOT_COST = 25;
export const BASE_BOAT_COST = 35;
export const BASE_INCOME_COST = 30;
export const COST_GROWTH = 1.38;

export const NITRO_DURATION = 2.4;
export const NITRO_THRUST = 16;
export const RING_BOOST = 5.5;
export const RING_COINS = 8;
export const PICKUP_COINS = 3;
export const FINISH_BONUS = 60;
export const ARCH_HALF_WIDTH = 6.2;
export const COURSE_HALF_WIDTH = 11;
