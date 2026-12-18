import type { Shift } from './shift.ts'
import { distance, move } from './collision.ts'
import { sound } from './audio.ts'
import { roomById, type Element } from '../levels/castle.ts'
import type { Point } from '../levels/layout.ts'

const devices = {
  brush: { label: '巡回清扫刷', cancel: ['water', 'frost'], duration: 1.9 },
  vent: { label: '蒸汽阀', cancel: ['water', 'frost'], duration: 1.1 },
  belt: { label: '送风带', cancel: ['wind'], duration: 2.7 },
  arc: { label: '回转电弧', cancel: ['spark', 'frost'], duration: 2.5 },
} satisfies Record<string, { label: string; cancel: Element[]; duration: number }>

type Kind = keyof typeof devices
export type Trap = Point & { room: string; id: string; kind: Kind; vertical: boolean }
function install(room: string, kind: Kind, x: number, z: number, vertical = false): Trap {
  const center = roomById[room]
  return { room, kind, vertical, x: center.x + x, z: center.z + z, id: room + '-' + kind }
}

export const traps = [
  install('bathD', 'vent', -1, 3),
  install('bathG', 'brush', 0, 1),
  install('bathH', 'vent', 1, -2),
  install('forgeC', 'vent', 0, 1),
  install('forgeH', 'brush', 0, 0),
  install('forgeN', 'vent', -1, -1),
  install('gardenC', 'brush', 3, 1, true),
  install('gardenO', 'brush', 0, 0),
  install('mineD', 'vent', 0, 1),
  install('mineH', 'brush', -3, 1, true),
  install('millC', 'belt', 0, -1),
  install('millF', 'belt', -3, 0, true),
  install('millG', 'belt', 0, 1),
  install('iceE', 'brush', 3, 0, true),
  install('iceJ', 'vent', 0, 0),
  install('stormF', 'arc', -1, -1),
  install('stormN', 'arc', -2, 2),
  install('coreF', 'arc', -3, 0),
]
const byRoom = new Map(traps.map((t) => [t.room, t]))

export const reach = { brush: 0.82, vent: 1.46, arc: 2.15, belt: 2.1 }
export const off = (g: Shift, t: Trap) => g.changes['trap:' + t.id] === 'clear'

// 渲染和碰撞共用相位。停机 1.2 秒，黄灯预警 1 秒，下一轮反向。
export function trapPose(t: Trap, time: number) {
  const duration = devices[t.kind].duration
  const period = 2.2 + duration
  const elapsed = time % period
  const active = elapsed >= 2.2
  const warning = !active && elapsed >= 1.2
  const progress = Math.max(0, (elapsed - 2.2) / duration)
  const direction = Math.floor(time / period) % 2 ? -1 : 1
  const offset = t.kind === 'brush' ? (progress * 2 - 1) * direction * 2 : 0
  const x = t.x + (t.vertical ? 0 : offset)
  const z = t.z + (t.vertical ? offset : 0)
  const angle = direction * progress * Math.PI
  return { x, z, angle, active, warning, direction, progress }
}

export function updateTraps(g: Shift, dt: number) {
  const t = byRoom.get(g.room)
  const player = g.player
  if (!t || player.roll > 0 || off(g, t) || g.phase !== 'play' || g.dialogue) return
  const pose = trapPose(t, g.time)
  if (!pose.active) return
  const x = player.x - pose.x,
    z = player.z - pose.z
  if (t.kind === 'belt') {
    if (Math.abs(t.vertical ? z : x) < reach.belt && Math.abs(t.vertical ? x : z) < 0.76) {
      const step = dt * 3.3 * pose.direction
      move(player, t.vertical ? 0 : step, t.vertical ? step : 0, g.doors)
    }
    return
  }
  if (t.kind === 'arc') {
    if (Math.abs(-x * Math.sin(pose.angle) + z * Math.cos(pose.angle)) > 0.32) return
  }
  if (Math.hypot(x, z) <= reach[t.kind]) g.damage(1)
}

export function hitTrap(g: Shift, point: Point, element: Element) {
  const t = byRoom.get(g.room)
  if (!t || off(g, t)) return false
  const info = devices[t.kind]
  const counter: readonly Element[] = info.cancel
  if (!counter.includes(element)) return false
  if (distance(point, t) > 0.74 && (t.kind !== 'brush' || distance(point, trapPose(t, g.time)) > 0.72))
    return false
  g.changes['trap:' + t.id] = 'clear'
  g.burst(t, '#87f9dd')
  sound.cleanPop()
  g.note(info.label + '已停机')
  g.save()
  return true
}
