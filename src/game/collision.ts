import { areaAt, coils, gates, intake, reviver, type Point } from '../levels/layout.ts'
import { locks, terrainAt } from '../levels/castle.ts'

export type Doors = Record<string, boolean>
const barriers = [...gates, ...locks]
export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

const obstacles = [
  ...coils.map((p) => ({ ...p, r: 0.52 })),
  { ...intake, r: 0.53 },
  ...[-0.65, 0, 0.65].map((d) => ({ x: reviver.x + d, z: reviver.z, r: 0.81 })),
]
export function blocked(x: number, z: number, doors: Doors, r = 0.34) {
  if (!areaAt(x - r, z - r) || !areaAt(x + r, z - r) || !areaAt(x - r, z + r) || !areaAt(x + r, z + r))
    return true
  const area = areaAt(x, z)
  if (
    area &&
    terrainAt(area.id).some(
      (t) => t.kind === 'stone' && Math.abs(t.x - x) < t.w / 2 + r && Math.abs(t.z - z) < t.d / 2 + r,
    )
  )
    return true
  for (const g of barriers) {
    if (Math.abs(g.x - x) > 2.5 || Math.abs(g.z - z) > 2.5) continue
    if (doors[g.id]) continue
    const dx = Math.abs(x - g.x),
      dz = Math.abs(z - g.z)
    if ((g.side ? dx : dz) < 0.22 + r && (g.side ? dz : dx) < 1.6 + r) return true
  }
  return obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (r + o.r) ** 2)
}

export function move(p: Point, dx: number, dz: number, doors: Doors) {
  // Substeps keep a long knockback or roll from passing through narrow gates.
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.15)
  for (let i = 0; i < n; i++) {
    if (!blocked(p.x + dx / n, p.z, doors)) p.x += dx / n
    if (!blocked(p.x, p.z + dz / n, doors)) p.z += dz / n
  }
}
export function clearLine(a: Point, b: Point, doors: Doors) {
  const n = Math.ceil(distance(a, b) * 6)
  for (let i = 1; i < n; i++) {
    if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, doors, 0.05)) return false
  }
  return true
}
