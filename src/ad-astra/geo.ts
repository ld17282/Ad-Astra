import { Vector3 } from "three";

const RAD = Math.PI / 180;

/** A place on the unit globe, matching how three.js wraps a world map around a sphere */
export function onGlobe(lat: number, lon: number, radius = 1) {
  const phi = (90 - lat) * RAD;
  const theta = (lon + 180) * RAD;
  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/** Direction of the sun at a moment (Astronomical Almanac's short formula, good to about 0.01°) */
export function sunAt(ms: number) {
  const d = ms / 86_400_000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * d;
  const lon = ((((ra - gmst + 180) % 360) + 360) % 360) - 180;
  return onGlobe(dec, lon);
}
