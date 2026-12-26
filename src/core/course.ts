import { LEVELS } from "./constants";
import type { CourseDef, Obstacle, Pickup, SpeedRing } from "./types";

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildCourse(level: number): CourseDef {
  const safe = Math.max(0, Math.min(LEVELS.length - 1, level));
  const finishZ = LEVELS[safe].finishZ;
  const rng = mulberry32(1000 + safe * 97);
  const obstacles: Obstacle[] = [];
  const rings: SpeedRing[] = [];
  const pickups: Pickup[] = [];

  const obstacleCount = 7 + safe * 4;
  for (let i = 0; i < obstacleCount; i += 1) {
    const z = 22 + ((finishZ - 36) * (i + 0.35)) / obstacleCount + rng() * 6;
    const side = i % 2 === 0 ? -1 : 1;
    const lane = 2.4 + rng() * 5.2;
    obstacles.push({
      kind: safe === 0 || rng() > 0.45 ? "buoy" : "rock",
      x: side * lane,
      z,
      radius: safe === 0 ? 0.85 : 1.05,
    });
  }

  const ringCount = 4 + safe;
  for (let i = 0; i < ringCount; i += 1) {
    const z = 26 + ((finishZ - 48) * (i + 1)) / (ringCount + 1);
    rings.push({
      x: (rng() - 0.5) * 3.2,
      z,
      radius: 2.35,
      hit: false,
    });
  }

  const pickupCount = 10 + safe * 3;
  for (let i = 0; i < pickupCount; i += 1) {
    pickups.push({
      x: (rng() - 0.5) * 8,
      z: 16 + ((finishZ - 28) * i) / pickupCount,
      taken: false,
    });
  }

  return { level: safe, finishZ, obstacles, rings, pickups };
}

export function cloneCourse(course: CourseDef): CourseDef {
  return {
    level: course.level,
    finishZ: course.finishZ,
    obstacles: course.obstacles.map((item) => ({ ...item })),
    rings: course.rings.map((item) => ({ ...item })),
    pickups: course.pickups.map((item) => ({ ...item })),
  };
}
