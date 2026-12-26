import { LEVEL_COUNT, PARTS_PER_LEVEL, SAVE_KEY, SAVE_VERSION, STARTING_COINS } from "./constants";
import type { AgeGroup, SaveData } from "./types";
import { cloneSave } from "./evolution";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    coins: STARTING_COINS,
    slingshot: 1,
    income: 1,
    boatParts: [0, 0, 0],
    currentLevel: 0,
    unlockedLevels: 1,
    bestDistance: [0, 0, 0],
    mute: false,
    ageGroup: null,
    adsRemoved: false,
    nitroLevel: 0,
    nitroCharges: 0,
    starterPackOwned: false,
    totalRuns: 0,
  };
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asAge(value: unknown): AgeGroup | null {
  // Saves written by the old Under 13 / 13+ gate are carried over to the 16+ checkbox.
  if (value === "under16" || value === "under13") return "under16";
  if (value === "16plus" || value === "13plus") return "16plus";
  return null;
}

function clampParts(value: unknown): number {
  return Math.max(0, Math.min(PARTS_PER_LEVEL, Math.floor(asNumber(value, 0))));
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Record<string, unknown>;
  const partsRaw = Array.isArray(data.boatParts) ? data.boatParts : [];
  const bestRaw = Array.isArray(data.bestDistance) ? data.bestDistance : [];

  const unlocked = Math.max(1, Math.min(LEVEL_COUNT, Math.floor(asNumber(data.unlockedLevels, 1))));
  const current = Math.max(0, Math.min(unlocked - 1, Math.floor(asNumber(data.currentLevel, 0))));

  return {
    version: SAVE_VERSION,
    coins: Math.max(0, Math.floor(asNumber(data.coins, base.coins))),
    slingshot: Math.max(1, Math.floor(asNumber(data.slingshot, 1))),
    income: Math.max(1, Math.floor(asNumber(data.income, 1))),
    boatParts: [clampParts(partsRaw[0]), clampParts(partsRaw[1]), clampParts(partsRaw[2])],
    currentLevel: current,
    unlockedLevels: unlocked,
    bestDistance: [
      Math.max(0, asNumber(bestRaw[0], 0)),
      Math.max(0, asNumber(bestRaw[1], 0)),
      Math.max(0, asNumber(bestRaw[2], 0)),
    ],
    mute: asBool(data.mute, false),
    ageGroup: asAge(data.ageGroup),
    adsRemoved: asBool(data.adsRemoved, false),
    nitroLevel: Math.max(0, Math.floor(asNumber(data.nitroLevel, 0))),
    nitroCharges: Math.max(0, Math.floor(asNumber(data.nitroCharges, 0))),
    starterPackOwned: asBool(data.starterPackOwned, false),
    totalRuns: Math.max(0, Math.floor(asNumber(data.totalRuns, 0))),
  };
}

export function loadSave(storage: StorageLike | null | undefined): SaveData {
  if (!storage) return defaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return sanitizeSave(JSON.parse(raw) as unknown);
  } catch {
    return defaultSave();
  }
}

export function writeSave(storage: StorageLike | null | undefined, save: SaveData): SaveData {
  const clean = sanitizeSave(save);
  if (storage) {
    storage.setItem(SAVE_KEY, JSON.stringify(clean));
  }
  return clean;
}

export function browserStorage(): StorageLike | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const probe = "__wavesling_probe__";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export { cloneSave };
