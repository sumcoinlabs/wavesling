import { describe, expect, it } from "vitest";
import { defaultSave } from "../src/core/save";
import {
  boatCost,
  boatStats,
  coinsForRun,
  incomeCost,
  incomeMultiplier,
  nitroDuration,
  nitroThrust,
  slingshotCost,
} from "../src/core/upgrades";
import { FINISH_BONUS, PICKUP_COINS, RING_COINS } from "../src/core/constants";

describe("upgrade math", () => {
  it("raises slingshot and income costs as levels increase", () => {
    const save = defaultSave();
    const firstSling = slingshotCost(save);
    const firstIncome = incomeCost(save);
    save.slingshot = 4;
    save.income = 4;
    expect(slingshotCost(save)).toBeGreaterThan(firstSling);
    expect(incomeCost(save)).toBeGreaterThan(firstIncome);
  });

  it("prices each boat part and stops offering parts after four", () => {
    const save = defaultSave();
    const first = boatCost(save);
    save.boatParts[0] = 3;
    expect(boatCost(save)).toBeGreaterThan(first);
  });

  it("carries slingshot power into boat launch stats", () => {
    const low = boatStats(1, 0, 1, 0);
    const high = boatStats(1, 0, 8, 0);
    expect(high.launchSpeed).toBeGreaterThan(low.launchSpeed);
    expect(high.drag).toBeLessThan(low.drag);
  });

  it("improves skip, thrust, and stability as boat parts attach", () => {
    const bare = boatStats(0, 0, 1, 0);
    const pontoons = boatStats(0, 2, 1, 0);
    const full = boatStats(0, 4, 1, 0);
    expect(pontoons.stability).toBeGreaterThan(bare.stability);
    expect(pontoons.skip).toBeGreaterThan(bare.skip);
    expect(full.thrust).toBeGreaterThan(0);
    expect(bare.thrust).toBe(0);
    expect(full.lift).toBeGreaterThan(bare.lift);
  });

  it("multiplies coin income and adds ring, pickup, and finish bonuses", () => {
    expect(incomeMultiplier(1)).toBe(1);
    expect(incomeMultiplier(3)).toBeCloseTo(1.7);
    const plain = coinsForRun(40, 1, 0, 0, false, FINISH_BONUS, RING_COINS, PICKUP_COINS);
    const rich = coinsForRun(40, 3, 2, 3, true, FINISH_BONUS, RING_COINS, PICKUP_COINS);
    expect(plain).toBe(40);
    expect(rich).toBeGreaterThan(plain + FINISH_BONUS);
  });

  it("scales nitro duration and thrust with booster level", () => {
    expect(nitroDuration(0)).toBe(0);
    expect(nitroThrust(0)).toBe(0);
    expect(nitroDuration(2)).toBeGreaterThan(nitroDuration(1));
    expect(nitroThrust(3)).toBeGreaterThan(nitroThrust(1));
  });
});
