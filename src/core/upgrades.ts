import {
  BASE_BOAT_COST,
  BASE_INCOME_COST,
  BASE_SLINGSHOT_COST,
  COST_GROWTH,
  NITRO_DURATION,
  NITRO_THRUST,
  PARTS_PER_LEVEL,
} from "./constants";
import type { BoatStats, SaveData } from "./types";

export function upgradeCost(base: number, level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(base * COST_GROWTH ** (safeLevel - 1));
}

export function slingshotCost(save: SaveData): number {
  return upgradeCost(BASE_SLINGSHOT_COST, save.slingshot);
}

export function incomeCost(save: SaveData): number {
  return upgradeCost(BASE_INCOME_COST, save.income);
}

export function boatCost(save: SaveData): number {
  const parts = save.boatParts[save.currentLevel] ?? 0;
  const levelScale = 1 + save.currentLevel * 0.55;
  return Math.floor(upgradeCost(BASE_BOAT_COST, parts + 1) * levelScale);
}

export function canBuyBoat(save: SaveData): boolean {
  return (save.boatParts[save.currentLevel] ?? 0) < PARTS_PER_LEVEL;
}

export function incomeMultiplier(incomeLevel: number): number {
  return 1 + (Math.max(1, incomeLevel) - 1) * 0.35;
}

export function nitroDuration(nitroLevel: number): number {
  if (nitroLevel <= 0) return 0;
  return NITRO_DURATION + (nitroLevel - 1) * 0.55;
}

export function nitroThrust(nitroLevel: number): number {
  if (nitroLevel <= 0) return 0;
  return NITRO_THRUST + (nitroLevel - 1) * 3.2;
}

export function boatStats(
  level: number,
  parts: number,
  slingshot: number,
  nitroLevel: number,
): BoatStats {
  const p = Math.max(0, Math.min(PARTS_PER_LEVEL, Math.floor(parts)));
  const s = Math.max(1, Math.floor(slingshot));
  const family = Math.max(0, Math.min(2, level));

  const launchSpeed = 9.2 + s * 1.45 + p * 1.45 + family * 0.25;
  const drag = Math.max(0.46, 2.05 - p * 0.28 - (s - 1) * 0.022 - family * 0.025);
  const skip = Math.min(0.95, 0.12 + p * 0.19 + (s - 1) * 0.005);
  const stability = 0.28 + (p >= 1 ? 0.22 : 0) + (p >= 2 ? 0.28 : 0) + family * 0.04;
  const lift = 0.08 + (p >= 3 ? 0.42 : 0) + family * 0.05;
  const thrust = p >= 4 ? 7.4 + family * 0.8 + (s - 1) * 0.12 : 0;
  const steerRate = 1.15 + stability * 0.9 + (p >= 3 ? 0.35 : 0);
  const hullWidth = 0.85 + (p >= 1 ? 0.35 : 0) + (p >= 2 ? 0.35 : 0);

  void nitroLevel;
  return { launchSpeed, drag, skip, stability, lift, thrust, steerRate, hullWidth };
}

export function coinsForRun(
  distance: number,
  incomeLevel: number,
  ringsHit: number,
  pickups: number,
  finished: boolean,
  finishBonus: number,
  ringCoins: number,
  pickupCoins: number,
): number {
  const meters = Math.max(0, distance);
  const base = meters * incomeMultiplier(incomeLevel);
  const extras = ringsHit * ringCoins + pickups * pickupCoins + (finished ? finishBonus : 0);
  return Math.max(1, Math.floor(base + extras));
}
