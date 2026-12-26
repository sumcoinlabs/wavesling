import { describe, expect, it } from "vitest";
import { PART_NAMES } from "../src/core/constants";
import {
  applyBoatUpgrade,
  attachedPartNames,
  boatFamilyName,
  courseName,
  nextPartName,
  unlockNextCourse,
  visiblePartFlags,
} from "../src/core/evolution";
import { defaultSave } from "../src/core/save";
import { boatStats } from "../src/core/upgrades";
import { buildCourse, cloneCourse } from "../src/core/course";
import { simulateRun } from "../src/core/physics";

describe("4-part boat evolution", () => {
  it("starts every course as a bare hull with no attached parts", () => {
    const save = defaultSave();
    expect(save.boatParts).toEqual([0, 0, 0]);
    expect(visiblePartFlags(0)).toEqual({
      leftPontoon: false,
      rightPontoon: false,
      hydrofoil: false,
      motor: false,
    });
    expect(nextPartName(0)).toBe("Left Pontoon");
  });

  it("attaches the four parts in the required order", () => {
    let save = defaultSave();
    const seen: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const next = nextPartName(save.boatParts[0]);
      expect(next).toBe(PART_NAMES[i]);
      seen.push(next ?? "");
      save = applyBoatUpgrade(save);
    }
    expect(seen).toEqual([...PART_NAMES]);
    expect(save.boatParts[0]).toBe(4);
    expect(nextPartName(4)).toBeNull();
    expect(attachedPartNames(4)).toEqual([...PART_NAMES]);
    expect(visiblePartFlags(4)).toEqual({
      leftPontoon: true,
      rightPontoon: true,
      hydrofoil: true,
      motor: true,
    });
  });

  it("reveals parts one at a time", () => {
    expect(visiblePartFlags(1)).toEqual({
      leftPontoon: true,
      rightPontoon: false,
      hydrofoil: false,
      motor: false,
    });
    expect(visiblePartFlags(2).rightPontoon).toBe(true);
    expect(visiblePartFlags(2).hydrofoil).toBe(false);
    expect(visiblePartFlags(3).hydrofoil).toBe(true);
    expect(visiblePartFlags(3).motor).toBe(false);
  });

  it("unlocks the next course with a new family and a fresh bare hull", () => {
    let save = defaultSave();
    save.boatParts[0] = 4;
    save.slingshot = 5;
    save.income = 3;
    save = unlockNextCourse(save);
    expect(save.currentLevel).toBe(1);
    expect(save.unlockedLevels).toBe(2);
    expect(save.boatParts[1]).toBe(0);
    expect(save.slingshot).toBe(5);
    expect(save.income).toBe(3);
    expect(boatFamilyName(0)).toBe("Wooden Raft");
    expect(boatFamilyName(1)).toBe("Speedboat");
    expect(boatFamilyName(2)).toBe("Hydrofoil Catamaran");
    expect(courseName(0)).toBe("Calm Cove");
    expect(courseName(1)).toBe("Reef Rapids");
    expect(courseName(2)).toBe("Open Ocean");
  });

  it("lets a fully evolved raft reach farther than a bare raft on Calm Cove", () => {
    const bare = simulateRun(boatStats(0, 0, 1, 0), cloneCourse(buildCourse(0)), 1, 0);
    const evolved = simulateRun(boatStats(0, 4, 4, 0), cloneCourse(buildCourse(0)), 1, 0);
    expect(evolved.distance).toBeGreaterThan(bare.distance);
  });
});
