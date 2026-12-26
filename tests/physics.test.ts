import { describe, expect, it } from "vitest";
import { buildCourse, cloneCourse } from "../src/core/course";
import { boatStats } from "../src/core/upgrades";
import {
  createDockBody,
  launchBoat,
  pullPower,
  simulateRun,
  stepBoat,
} from "../src/core/physics";
import { waveHeight } from "../src/core/waves";
import { MAX_PULL } from "../src/core/constants";

describe("slingshot launch math", () => {
  it("maps pull distance onto a 0-1 power curve", () => {
    expect(pullPower(0)).toBe(0);
    expect(pullPower(MAX_PULL)).toBe(1);
    expect(pullPower(MAX_PULL * 0.6)).toBeGreaterThan(0.4);
  });

  it("launches faster with a stronger pull and higher slingshot", () => {
    const weak = boatStats(0, 0, 1, 0);
    const strong = boatStats(0, 0, 6, 0);
    const slow = launchBoat(weak, 0.35, 0);
    const fast = launchBoat(weak, 1, 0);
    const upgraded = launchBoat(strong, 1, 0);
    expect(fast.speed).toBeGreaterThan(slow.speed);
    expect(upgraded.speed).toBeGreaterThan(fast.speed);
    expect(fast.airborne).toBe(true);
    expect(fast.z).toBeGreaterThan(createDockBody().z);
  });
});

describe("skim physics", () => {
  it("lets a bare hull travel only a short first-launch distance", () => {
    const stats = boatStats(0, 0, 1, 0);
    const body = simulateRun(stats, cloneCourse(buildCourse(0)), 1, 0);
    expect(body.distance).toBeGreaterThan(3);
    expect(body.distance).toBeLessThan(26);
    expect(body.skips).toBeGreaterThanOrEqual(1);
    expect(body.finished).toBe(false);
  });

  it("sends a fully evolved boat much farther than a bare hull", () => {
    const bare = simulateRun(boatStats(0, 0, 1, 0), cloneCourse(buildCourse(0)), 1, 0);
    const full = simulateRun(boatStats(0, 4, 3, 0), cloneCourse(buildCourse(0)), 1, 0);
    expect(full.distance).toBeGreaterThan(bare.distance * 2.4);
    expect(full.distance).toBeGreaterThan(70);
  });

  it("applies gravity while airborne and returns the boat to the water", () => {
    const stats = boatStats(0, 2, 2, 0);
    const course = cloneCourse(buildCourse(0));
    const body = launchBoat(stats, 1, 0);
    const startY = body.y;
    let time = 0;
    let sawAir = false;
    let landed = false;
    for (let i = 0; i < 240; i += 1) {
      time += 1 / 60;
      stepBoat(body, stats, { steer: 0, pitch: 0, nitro: false }, course, time, 1 / 60, 0);
      if (body.airborne) sawAir = true;
      if (sawAir && !body.airborne) {
        landed = true;
        break;
      }
    }
    expect(startY).toBeGreaterThan(1);
    expect(sawAir).toBe(true);
    expect(landed).toBe(true);
    expect(body.y).toBeLessThan(2.2);
  });

  it("steers the boat sideways when given left or right input", () => {
    const stats = boatStats(0, 3, 2, 0);
    const course = cloneCourse(buildCourse(0));
    const left = launchBoat(stats, 1, 0);
    const right = launchBoat(stats, 1, 0);
    let time = 0;
    for (let i = 0; i < 90; i += 1) {
      time += 1 / 60;
      stepBoat(left, stats, { steer: -1, pitch: 0, nitro: false }, course, time, 1 / 60, 0);
      stepBoat(right, stats, { steer: 1, pitch: 0, nitro: false }, course, time, 1 / 60, 0);
    }
    expect(left.x).toBeLessThan(-0.4);
    expect(right.x).toBeGreaterThan(0.4);
  });

  it("keeps wave height near the dock calm and lively farther out", () => {
    const dock = waveHeight(0, 1, 0.4, 0);
    const open = waveHeight(0, 40, 0.4, 1);
    expect(Math.abs(dock)).toBeLessThan(0.08);
    expect(Math.abs(open)).toBeGreaterThan(0.02);
  });
});
