import {
  ARCH_HALF_WIDTH,
  COURSE_HALF_WIDTH,
  DOCK_Z,
  GRAVITY,
  LAUNCH_Z,
  MAX_PULL,
  MIN_PULL,
  RING_BOOST,
  STOP_SPEED,
} from "./constants";
import type { BoatBody, BoatStats, CourseDef, RunInput } from "./types";
import { clamp, waveHeight, waveSlopeZ } from "./waves";
import { nitroDuration, nitroThrust } from "./upgrades";

export function pullPower(pullDistance: number): number {
  return clamp((pullDistance - MIN_PULL) / (MAX_PULL - MIN_PULL), 0, 1);
}

export function createDockBody(): BoatBody {
  return {
    x: 0,
    y: 1.28,
    z: DOCK_Z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0.04,
    speed: 0,
    airborne: false,
    distance: 0,
    elapsed: 0,
    nitroLeft: 0,
    finished: false,
    crashed: false,
    stopped: false,
    ringsHit: 0,
    pickups: 0,
    skips: 0,
    lastSkipAt: -10,
  };
}

export function launchBoat(stats: BoatStats, power: number, nitroLevel: number): BoatBody {
  const p = clamp(power, 0.12, 1);
  const speed = stats.launchSpeed * (0.48 + 0.52 * p);
  const body = createDockBody();
  body.z = LAUNCH_Z;
  body.y = 1.32;
  body.vz = speed;
  body.vy = 2.6 + 2.1 * p + stats.lift * 1.2;
  body.speed = speed;
  body.airborne = true;
  body.pitch = 0.12 + p * 0.08;
  body.nitroLeft = nitroLevel > 0 ? nitroDuration(nitroLevel) * 0.35 : 0;
  return body;
}

function applySteer(body: BoatBody, stats: BoatStats, input: RunInput, dt: number): void {
  const authority = body.airborne ? 0.55 + stats.lift * 0.4 : 0.75 + stats.stability * 0.35;
  body.yaw += input.steer * stats.steerRate * authority * dt;
  body.yaw = clamp(body.yaw, -0.72, 0.72);
  const targetPitch = 0.04 + input.pitch * (0.22 + stats.lift * 0.18);
  body.pitch += (targetPitch - body.pitch) * Math.min(1, dt * 6);
}

function collectCourse(body: BoatBody, course: CourseDef): void {
  for (const ring of course.rings) {
    if (ring.hit) continue;
    if (Math.abs(body.z - ring.z) > 1.35) continue;
    const dx = body.x - ring.x;
    const dy = body.y - 2.55;
    if (dx * dx + dy * dy <= ring.radius * ring.radius) {
      ring.hit = true;
      body.ringsHit += 1;
      body.speed += RING_BOOST;
      body.vz = Math.max(body.vz, body.speed * Math.cos(body.yaw));
    }
  }

  for (const pickup of course.pickups) {
    if (pickup.taken) continue;
    const dx = body.x - pickup.x;
    const dz = body.z - pickup.z;
    if (dx * dx + dz * dz < 2.1 * 2.1 && body.y < 3.4) {
      pickup.taken = true;
      body.pickups += 1;
    }
  }

  for (const obstacle of course.obstacles) {
    const dx = body.x - obstacle.x;
    const dz = body.z - obstacle.z;
    const hitR = obstacle.radius + 0.7;
    if (dx * dx + dz * dz < hitR * hitR && body.y < 2.2) {
      const push = dx === 0 ? (body.x >= 0 ? 1 : -1) : Math.sign(dx);
      body.x += push * 0.55;
      body.yaw += push * 0.12;
      body.speed *= 0.52;
      body.vz *= 0.52;
      body.vx *= 0.4;
      if (body.speed < 3.2) {
        body.crashed = true;
        body.stopped = true;
      }
    }
  }
}

export function stepBoat(
  body: BoatBody,
  stats: BoatStats,
  input: RunInput,
  course: CourseDef,
  time: number,
  dt: number,
  nitroLevel: number,
): BoatBody {
  if (body.stopped || body.finished) return body;

  const next = body;
  next.elapsed += dt;
  applySteer(next, stats, input, dt);

  if (input.nitro && nitroLevel > 0 && next.nitroLeft > 0) {
    next.speed += nitroThrust(nitroLevel) * dt;
    next.nitroLeft = Math.max(0, next.nitroLeft - dt);
  } else if (next.nitroLeft > 0 && nitroLevel > 0) {
    next.speed += nitroThrust(nitroLevel) * 0.35 * dt;
    next.nitroLeft = Math.max(0, next.nitroLeft - dt);
  }

  const water = waveHeight(next.x, next.z, time, course.level);
  const slope = waveSlopeZ(next.x, next.z, time, course.level);

  if (next.airborne) {
    next.vy -= GRAVITY * dt;
    next.vy += stats.lift * 3.4 * dt;
    next.x += next.vx * dt;
    next.y += next.vy * dt;
    next.z += next.vz * dt;
    next.speed = Math.hypot(next.vx, next.vz);
    next.vx += Math.sin(next.yaw) * next.speed * 0.15 * dt;
  } else {
    next.speed += stats.thrust * dt;
    next.speed += -slope * 7.5 * dt;
    next.speed *= Math.exp(-stats.drag * dt);
    next.speed = Math.max(0, next.speed);
    next.vz = next.speed * Math.cos(next.yaw);
    next.vx = next.speed * Math.sin(next.yaw);
    next.x += next.vx * dt;
    next.z += next.vz * dt;
    next.y = water + 0.18;
    next.vy = 0;

    const wantSkip =
      (slope > 0.08 || input.pitch > 0.35) &&
      next.speed > 6.4 &&
      stats.skip > 0.12 &&
      next.elapsed - next.lastSkipAt > 0.52;
    if (wantSkip) {
      next.airborne = true;
      next.vy = 2.4 + stats.skip * 4.2 + Math.max(0, input.pitch) * 1.6;
      next.y = water + 0.28;
      next.lastSkipAt = next.elapsed;
      next.skips += 1;
    }
  }

  if (next.airborne && next.y <= water + 0.16 && next.vy <= 0) {
    const impact = -next.vy;
    const canSkip =
      next.speed > 5.6 &&
      stats.skip > 0.1 &&
      impact < 8.6 + stats.skip * 3 &&
      next.pitch > -0.18;
    if (canSkip) {
      next.y = water + 0.2;
      next.vy = impact * (0.22 + stats.skip * 0.42) + stats.lift * 1.1;
      next.speed *= 0.93 + stats.skip * 0.04;
      next.vz = next.speed * Math.cos(next.yaw);
      next.vx = next.speed * Math.sin(next.yaw);
      next.airborne = true;
      next.skips += 1;
      next.lastSkipAt = next.elapsed;
    } else {
      next.airborne = false;
      next.y = water + 0.18;
      next.vy = 0;
      next.speed *= 0.84 + stats.stability * 0.08;
    }
  }

  next.x = clamp(next.x, -COURSE_HALF_WIDTH, COURSE_HALF_WIDTH);
  if (Math.abs(next.x) >= COURSE_HALF_WIDTH - 0.05) {
    next.speed *= 0.96;
    next.yaw *= 0.8;
  }

  collectCourse(next, course);
  next.distance = Math.max(next.distance, next.z - DOCK_Z);

  if (next.z >= course.finishZ && Math.abs(next.x) <= ARCH_HALF_WIDTH && next.y < 6.5) {
    next.finished = true;
    next.stopped = true;
  } else if (next.z > course.finishZ + 18) {
    next.stopped = true;
  }

  if (!next.airborne && next.speed < STOP_SPEED && next.elapsed > 0.45) {
    next.stopped = true;
    next.speed = 0;
    next.vz = 0;
    next.vx = 0;
  }

  if (next.elapsed > 48) {
    next.stopped = true;
  }

  return next;
}

export function simulateRun(
  stats: BoatStats,
  course: CourseDef,
  power: number,
  nitroLevel: number,
  input: RunInput = { steer: 0, pitch: 0.15, nitro: false },
  dt = 1 / 60,
): BoatBody {
  const body = launchBoat(stats, power, nitroLevel);
  let time = 0;
  while (!body.stopped && !body.finished && time < 48) {
    time += dt;
    stepBoat(body, stats, input, course, time, dt, nitroLevel);
  }
  return body;
}

export function dockAimPosition(pullX: number, pullZ: number): { x: number; y: number; z: number } {
  return {
    x: clamp(pullX, -1.6, 1.6),
    y: 1.28,
    z: DOCK_Z - clamp(pullZ, 0, MAX_PULL),
  };
}
