import { chambers, passages, type Bounds } from './castle.ts'
// 格子中心是整数坐标。所有区域共用一张平面，过门不切换场景。
const baseRooms = [
  { id: 'lobby', name: '复生大厅', x0: -6, x1: 6, z0: -4, z1: 4 },
  { id: 'drain', name: '沉泥池', x0: -20, x1: -10, z0: -4, z1: 4 },
  { id: 'tools', name: '检修工坊', x0: -20, x1: -10, z0: -17, z1: -9 },
  { id: 'pump', name: '回流泵房', x0: -6, x1: 6, z0: -17, z1: -9 },
  { id: 'vault', name: '失物库', x0: 10, x1: 20, z0: -17, z1: -9 },
  { id: 'cloister', name: '屋顶花圃', x0: 10, x1: 20, z0: -4, z1: 4 },
] as const
const baseHalls = [
  { id: 'west', x0: -9, x1: -7, z0: -1, z1: 1 },
  { id: 'stairs', x0: -17, x1: -15, z0: -8, z1: -5 },
  { id: 'service', x0: -9, x1: -7, z0: -14, z1: -12 },
  { id: 'shortcut', x0: 2, x1: 4, z0: -8, z1: -5 },
  { id: 'east', x0: 7, x1: 9, z0: -1, z1: 1 },
  { id: 'trellis', x0: 14, x1: 16, z0: -8, z1: -5 },
  { id: 'back', x0: 7, x1: 9, z0: -14, z1: -12 },
] as const

export type Point = { x: number; z: number }
export const rooms: (Bounds & { name: string })[] = [
  ...baseRooms.map((r) => ({ ...r, zone: 'hub' as const })),
  ...chambers,
]
export const halls: Bounds[] = [...baseHalls.map((r) => ({ ...r, zone: 'hub' as const })), ...passages]
export const floor: Bounds[] = [...rooms, ...halls]
export type Area = Bounds
const grid = new Map<number, Area>()
const key = (x: number, z: number) => x * 512 + z
for (const r of floor) {
  for (let z = r.z0; z <= r.z1; z++)
    for (let x = r.x0; x <= r.x1; x++) {
      const n = key(x, z)
      if (grid.has(n)) throw Error('Overlapping floor at ' + x + ',' + z + ' ' + r.id)
      grid.set(n, r)
    }
}
export function areaAt(x: number, z: number) {
  if (Math.abs(x) > 150 || Math.abs(z) > 150) return
  return grid.get(key(Math.round(x), Math.round(z)))
}
export const gates = [
  { id: 'west', x: -6.55, z: 0, side: true },
  { id: 'stairs', x: -16, z: -5, side: false },
  { id: 'service', x: -9.6, z: -13, side: true },
  { id: 'shortcut', x: 3, z: -4.65, side: false },
  { id: 'east', x: 6.6, z: 0, side: true },
  { id: 'back', x: 9.65, z: -13, side: true },
] as const
export type GateId = (typeof gates)[number]['id']
export const rotors = [
  { id: 'stairs', x: -16, z: -2 },
  { id: 'service', x: -11.6, z: -13 },
  { id: 'east', x: 4.75, z: 0 },
  { id: 'pump', x: 0, z: -13.6 },
] as const

export const reviver = { x: -1.5, z: -2.85 }
export const intake = { x: 0.4, z: -1.9 }
export const tool = { x: -18.5, z: -15 }
export const shortcut = { x: 3, z: -8.9 }
export const archive = { x: 11.25, z: -13 }
export const stash = { x: 18, z: -15 }
export const souls = [
  { x: -2.7, z: 0.6 },
  { x: 2.65, z: 1.6 },
]
export const sources = [
  { x: -15, z: -15.4 },
  { x: -2.8, z: -11 },
  { x: 17.7, z: 1.5 },
]
export const coils = [
  { x: -13, z: 1.5 },
  { x: -18, z: -0.3 },
  { x: -14, z: -11 },
  { x: 2.7, z: -15.5 },
  { x: 14, z: -14.75 },
  { x: 17, z: -11.5 },
  { x: 13.2, z: 1 },
]
