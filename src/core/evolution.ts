import { LEVEL_COUNT, LEVELS, PART_NAMES, PARTS_PER_LEVEL } from "./constants";
import type { SaveData } from "./types";

export function currentParts(save: SaveData): number {
  return save.boatParts[save.currentLevel] ?? 0;
}

export function nextPartName(parts: number): string | null {
  if (parts < 0 || parts >= PARTS_PER_LEVEL) return null;
  return PART_NAMES[parts] ?? null;
}

export function attachedPartNames(parts: number): string[] {
  return PART_NAMES.slice(0, Math.max(0, Math.min(PARTS_PER_LEVEL, parts)));
}

export function visiblePartFlags(parts: number): {
  leftPontoon: boolean;
  rightPontoon: boolean;
  hydrofoil: boolean;
  motor: boolean;
} {
  const p = Math.max(0, Math.min(PARTS_PER_LEVEL, parts));
  return {
    leftPontoon: p >= 1,
    rightPontoon: p >= 2,
    hydrofoil: p >= 3,
    motor: p >= 4,
  };
}

export function boatFamilyName(level: number): string {
  return LEVELS[Math.max(0, Math.min(LEVEL_COUNT - 1, level))]?.boatFamily ?? LEVELS[0].boatFamily;
}

export function courseName(level: number): string {
  return LEVELS[Math.max(0, Math.min(LEVEL_COUNT - 1, level))]?.name ?? LEVELS[0].name;
}

export function applyBoatUpgrade(save: SaveData): SaveData {
  const next = cloneSave(save);
  const level = next.currentLevel;
  if (next.boatParts[level] < PARTS_PER_LEVEL) {
    next.boatParts[level] += 1;
  }
  return next;
}

export function unlockNextCourse(save: SaveData): SaveData {
  const next = cloneSave(save);
  if (next.currentLevel + 1 < LEVEL_COUNT) {
    next.unlockedLevels = Math.max(next.unlockedLevels, next.currentLevel + 2);
    next.currentLevel += 1;
    next.boatParts[next.currentLevel] = 0;
  }
  return next;
}

export function cloneSave(save: SaveData): SaveData {
  return {
    ...save,
    boatParts: [...save.boatParts] as [number, number, number],
    bestDistance: [...save.bestDistance] as [number, number, number],
  };
}
