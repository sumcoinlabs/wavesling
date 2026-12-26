import { describe, expect, it } from "vitest";
import { SAVE_KEY } from "../src/core/constants";
import {
  defaultSave,
  loadSave,
  sanitizeSave,
  writeSave,
  type StorageLike,
} from "../src/core/save";
import { applyStarterPack, grantNitroFromAd } from "../src/core/shop";

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe("save logic", () => {
  it("returns defaults when storage is empty or corrupt", () => {
    const storage = new MemoryStorage();
    expect(loadSave(storage)).toEqual(defaultSave());
    storage.setItem(SAVE_KEY, "{not json");
    expect(loadSave(storage).coins).toBe(defaultSave().coins);
    expect(loadSave(null).ageGroup).toBeNull();
  });

  it("persists coins, upgrades, best distance, courses, mute, and age", () => {
    const storage = new MemoryStorage();
    const save = defaultSave();
    save.coins = 321;
    save.slingshot = 4;
    save.income = 3;
    save.boatParts = [2, 0, 0];
    save.currentLevel = 0;
    save.unlockedLevels = 2;
    save.bestDistance = [44.5, 12, 0];
    save.mute = true;
    save.ageGroup = "under16";
    save.nitroLevel = 2;
    writeSave(storage, save);

    const loaded = loadSave(storage);
    expect(loaded.coins).toBe(321);
    expect(loaded.slingshot).toBe(4);
    expect(loaded.income).toBe(3);
    expect(loaded.boatParts[0]).toBe(2);
    expect(loaded.unlockedLevels).toBe(2);
    expect(loaded.bestDistance[0]).toBe(44.5);
    expect(loaded.mute).toBe(true);
    expect(loaded.ageGroup).toBe("under16");
    expect(loaded.nitroLevel).toBe(2);
  });

  it("clamps impossible values instead of trusting raw JSON", () => {
    const clean = sanitizeSave({
      coins: -20,
      slingshot: 0,
      boatParts: [9, -1, 2.8],
      currentLevel: 8,
      unlockedLevels: 1,
      ageGroup: "grownup",
      mute: "yes",
    });
    expect(clean.coins).toBe(0);
    expect(clean.slingshot).toBe(1);
    expect(clean.boatParts).toEqual([4, 0, 2]);
    expect(clean.currentLevel).toBe(0);
    expect(clean.ageGroup).toBeNull();
    expect(clean.mute).toBe(false);
  });

  it("applies simulated shop and rewarded-ad grants", () => {
    const start = defaultSave();
    const packed = applyStarterPack(start);
    expect(packed.starterPackOwned).toBe(true);
    expect(packed.coins).toBeGreaterThan(start.coins);
    expect(packed.slingshot).toBe(start.slingshot + 2);
    const nitro = grantNitroFromAd(packed);
    expect(nitro.nitroLevel).toBeGreaterThanOrEqual(1);
    expect(nitro.nitroCharges).toBeGreaterThan(packed.nitroCharges);
  });

  it("carries old Under 13 / 13+ answers over to the 16+ checkbox", () => {
    expect(sanitizeSave({ ageGroup: "under13" }).ageGroup).toBe("under16");
    expect(sanitizeSave({ ageGroup: "13plus" }).ageGroup).toBe("16plus");
    expect(sanitizeSave({ ageGroup: "16plus" }).ageGroup).toBe("16plus");
    expect(sanitizeSave({ ageGroup: "under16" }).ageGroup).toBe("under16");
  });
});
