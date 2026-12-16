import type { ParsedLevel } from '../levels';

const BLOCKING_TILES = new Set(['stone', 'hole', 'chest', 'sign', 'marine', 'torch']);

/**
 * 检查圆心 (x, z) 半径 radius 是否与不可通行格子发生碰撞
 */
export function collidesWithWorld(
  x: number,
  z: number,
  radius: number,
  parsed: ParsedLevel
): boolean {
  if (x - radius < -0.45 || x + radius > parsed.cols - 0.55) return true;
  if (z - radius < -0.45 || z + radius > parsed.rows - 0.55) return true;

  const minTx = Math.max(0, Math.floor(x - radius + 0.5));
  const maxTx = Math.min(parsed.cols - 1, Math.floor(x + radius + 0.5));
  const minTz = Math.max(0, Math.floor(z - radius + 0.5));
  const maxTz = Math.min(parsed.rows - 1, Math.floor(z + radius + 0.5));

  for (let tz = minTz; tz <= maxTz; tz++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const tile = parsed.tiles[tz]?.[tx];
      if (!tile || !BLOCKING_TILES.has(tile)) continue;

      const closestX = Math.max(tx - 0.48, Math.min(x, tx + 0.48));
      const closestZ = Math.max(tz - 0.48, Math.min(z, tz + 0.48));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 平滑轴分离滑行移动，绝不卡墙角
 */
export function moveWithSlide(
  x: number,
  z: number,
  dx: number,
  dz: number,
  radius: number,
  parsed: ParsedLevel
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  if (!collidesWithWorld(nx + dx, nz, radius, parsed)) {
    nx += dx;
  }
  if (!collidesWithWorld(nx, nz + dz, radius, parsed)) {
    nz += dz;
  }

  return { x: nx, z: nz };
}

export function angleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function lerpAngle(a: number, b: number, t: number): number {
  return a + angleDiff(a, b) * t;
}
