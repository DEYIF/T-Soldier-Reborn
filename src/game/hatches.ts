import type { Shift, Prompt } from './shift.ts'
import { roomById, type Element } from '../levels/castle.ts'
import type { Point } from '../levels/layout.ts'
import { distance, clearLine } from './collision.ts'
import { sound } from './audio.ts'

// The registry doesn't know about these older pneumatic laundry tubes.
type Lid = Point & { room: string }
type Route = { id: string; a: Lid; b: Lid }
function lid(room: string, x: number, z: number): Lid {
  const base = roomById[room]
  return { room, x: x + (base?.x ?? 0), z: z + (base?.z ?? 0) }
}
export const tubes: Route[] = [
  { id: 'laundry', a: lid('lobby', 3, 3), b: lid('bathE', 2, -2) },
  { id: 'pantry', a: lid('gardenJ', -3, -2), b: lid('forgeA', 0, 2) },
  { id: 'shaft', a: lid('mineF', -3, 2), b: lid('millE', 0, -2) },
  { id: 'mail', a: lid('iceH', -2, 3), b: lid('stormC', 3, -2) },
  { id: 'staff', a: lid('coreL', -2, -1), b: lid('lobby', -2, 3) },
]
function available(g: Shift, t: Route) {
  return g.complete && (t.id !== 'staff' || g.crests.length >= 7)
}
export function rinse(g: Shift, p: Point, el: Element) {
  if (el !== 'water' && el !== 'echo') return
  for (const t of tubes) {
    if (!available(g, t) || g.changes[t.id]) continue
    if ([t.a, t.b].some((l) => distance(l, p) < 0.86)) {
      g.changes[t.id] = 'wet'
      g.note('泥壳下面隐约露出了铁环……')
      g.onChange()
    }
  }
}
export function uncover(g: Shift) {
  for (const t of tubes) {
    if (!available(g, t) || g.changes[t.id] === 'open') continue
    const l = [t.a, t.b].find((n) => distance(n, g.player) < 1.82 && clearLine(g.player, n, g.doors))
    if (!l) continue
    if (!g.changes[t.id] && !g.has('lamp')) {
      g.note('拖不掉的硬泥。好像还缺了点水。')
      continue
    }
    g.changes[t.id] = 'open'
    g.burst(l)
    sound.chestFanfare()
    g.note('旧衣物管已疏通！禁止把自己塞进去。')
    g.progress()
  }
}
export function hatchPrompt(g: Shift): Prompt | null {
  for (const t of tubes) {
    if (!available(g, t) || g.changes[t.id] !== 'open') continue
    const dest = distance(t.a, g.player) < 1.2 ? t.b : distance(t.b, g.player) < 1.2 ? t.a : null
    if (!dest) continue
    return {
      key: 'E',
      label:
        '钻进洗衣管 · ' +
        (g.visited.includes(dest.room) ? (roomById[dest.room]?.name ?? '复生大厅') : '去向不明'),
      action: () => {
        Object.assign(g.player, { x: dest.x, z: dest.z, swing: 0, roll: 0, move: 0 })
        g.room = dest.room
        if (!g.visited.includes(dest.room)) g.visited.push(dest.room)
        g.invulnerable = 1.6
        g.combat.reset()
        g.burst(dest)
        sound.dodgeRoll()
        g.note('抵达' + g.location + '。以及，你的袜子也到了。')
        g.progress()
      },
    }
  }
  return null
}
