import { WATER_Y } from "./constants";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function rampHeight(z: number, level: number): number {
  const ramps =
    level <= 0
      ? [28, 62, 98, 132]
      : level === 1
        ? [36, 78, 124, 170, 206]
        : [42, 90, 140, 196, 248];
  let height = 0;
  const amp = 0.52 + level * 0.14;
  for (const rz of ramps) {
    const d = z - rz;
    height += Math.exp(-(d * d) / 16) * amp;
  }
  return height;
}

export function waveHeight(x: number, z: number, time: number, level: number): number {
  const amp = 0.09 + level * 0.085;
  const open = smoothstep(5, 14, z);
  const swell =
    Math.sin(z * 0.13 + time * 1.15) * amp +
    Math.sin(x * 0.21 + time * 0.72) * amp * 0.5 +
    Math.sin((x + z) * 0.08 + time * 0.95) * amp * 0.28;
  return WATER_Y + (swell + rampHeight(z, level)) * open;
}

export function waveSlopeZ(x: number, z: number, time: number, level: number): number {
  const eps = 0.35;
  return (waveHeight(x, z + eps, time, level) - waveHeight(x, z - eps, time, level)) / (eps * 2);
}
