import type { Point } from '../levels/layout.ts'
import type { Bounds } from '../levels/castle.ts'
import { blocked, clearLine, distance, move, type Doors } from './collision.ts'
import { sound } from './audio.ts'
import type { Shift } from './shift.ts'

// The workshop skitterer must still come close enough to knock onto the brake.
const styles = {
  pounce: { speed: 2.08, reach: 2.8, run: 3.8, wind: 0.78, radius: 0.67, dash: 9, lead: 0 },
  skitter: { speed: 1.66, reach: 1.1, run: 2.56, wind: 0.74, radius: 0.64, dash: 8, lead: 0 },
  ambush: { speed: 2.46, reach: 3.45, run: 4.62, wind: 0.91, radius: 0.71, dash: 10, lead: 0.22 },
}
// The order is part of the save format.
const homes: [number, number, (typeof styles)[keyof typeof styles]][] = [
  [-13, 0, styles.pounce],
  [-18.7, 1.5, styles.ambush],
  [-13.4, -14, styles.skitter],
  [-3, -14, styles.ambush],
  [1, -11.3, styles.skitter],
  [12.6, -2, styles.pounce],
  [16, -12, styles.ambush],
]

export const makeEnemies = () =>
  homes.map(([x, z, style]) => ({
    x,
    z,
    y: 0,
    facing: 0,
    move: 0,
    roll: 0,
    swing: 0,
    hurt: 0,
    loaded: false,
    alive: true,
    hp: 2,
    home: { x, z },
    style,
    alert: 0,
    mark: { x, z },
    cooldown: 0.6,
    trapped: 0,
    wind: 0,
    run: 0,
    recovery: 0,
  }))
export type Sludge = ReturnType<typeof makeEnemies>[number]

export function resetSludge(e: Sludge) {
  Object.assign(e, e.home, {
    alert: 0,
    cooldown: 1,
    trapped: 0,
    hurt: 0,
    wind: 0,
    run: 0,
    recovery: 0,
    move: 0,
    swing: 0,
    facing: 0,
  })
}

export function trapSludge(e: Sludge) {
  e.trapped = 3
  e.wind = e.run = e.recovery = e.swing = e.move = 0
}

export function hitSludge(g: Shift, e: Sludge) {
  sound.enemyHit()
  g.shake = 0.085
  e.hurt = 1
  e.cooldown = 0.68
  // During the dash, a surviving attacker stays on the advertised line.
  if (!e.run || e.wind) {
    e.wind = e.run = e.swing = 0
    const a = Math.atan2(e.x - g.player.x, e.z - g.player.z)
    move(e, 0.52 * Math.sin(a), 0.52 * Math.cos(a), g.doors)
  }
  g.burst(e, '#ffcc50')
  if (--e.hp <= 0) {
    e.alive = false
    g.spill(e)
  }
}

// Sight starts an encounter. Beyond that radius, keep pursuing for a few
// seconds, or search the last visible point if the player rounds a corner.
export function pursue(
  g: Shift,
  e: Point & { alert: number; mark: Point },
  dt: number,
  d: number,
  sight: number,
  allowed = true,
) {
  e.alert = Math.max(0, e.alert - dt)
  if (!allowed || d > (e.alert ? sight + 3 : sight) || !clearLine(e, g.player, g.doors)) return false
  if (d <= sight) e.alert = 3.25
  e.mark.x = g.player.x
  e.mark.z = g.player.z
  return true
}

// Sample the full body, not a ray down the middle. A dash never wall-slides.
export function laneLength(origin: Point, angle: number, limit: number, doors: Doors, room?: Bounds) {
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  let d = 0
  while (d < limit) {
    const next = Math.min(limit, d + 0.1)
    const x = origin.x + sin * next,
      z = origin.z + cos * next
    if (room && (x < room.x0 || x > room.x1 || z < room.z0 || z > room.z1)) break
    if (blocked(x, z, doors)) break
    d = next
  }
  return d
}

// A thin line of sight may graze a pipe where the body cannot fit. Probe
// neighbouring headings during pursuit; a committed dash never steers.
export function chase(e: Point & { facing: number }, step: number, doors: Doors) {
  const heading = e.facing
  for (const turn of [0, -Math.PI / 4, Math.PI / 4, -Math.PI / 2, Math.PI / 2]) {
    const angle = heading + turn
    if (laneLength(e, angle, 0.21, doors) < 0.21) continue
    e.facing = angle
    const x = e.x + Math.sin(angle) * step
    const z = e.z + Math.cos(angle) * step
    if (!blocked(x, z, doors)) {
      e.x = x
      e.z = z
    }
    return
  }
}

function launch(g: Shift, e: Sludge, d: number) {
  const { lead, run, radius, wind } = e.style
  const len = Math.hypot(g.dx, g.dz)
  const ahead = len ? Math.min(d * 0.52, 4.75 * lead) / len : 0
  const predicted = Math.atan2(g.player.x + g.dx * ahead - e.x, g.player.z + g.dz * ahead - e.z)
  let angle = predicted
  let length = laneLength(e, angle, run, g.doors)
  if (length + radius < d && ahead) {
    angle = e.facing
    length = laneLength(e, angle, run, g.doors)
  }
  if (length + radius < d || length < 0.09) return
  e.facing = angle
  e.run = length
  e.wind = wind
}

function dash(g: Shift, e: Sludge, dt: number) {
  e.swing = 0.92
  const dx = Math.sin(e.facing),
    dz = Math.cos(e.facing)
  const touches = () =>
    !g.invulnerable && distance(e, g.player) <= e.style.radius && clearLine(e, g.player, g.doors)
  let hit = touches()
  let step = Math.min(e.run, e.style.dash * dt)
  while (step > 0 && !hit) {
    const stride = Math.min(step, 0.1)
    const x = e.x + dx * stride,
      z = e.z + dz * stride
    if (blocked(x, z, g.doors)) {
      e.run = 0
      break
    }
    e.x = x
    e.z = z
    e.run -= stride
    step -= stride
    hit = touches()
  }
  if (hit) {
    g.damage(1)
    e.run = 0
  }
  if (e.run < 0.001) {
    e.run = e.swing = 0
    e.recovery = hit ? 0.72 : 1.08
    g.burst(e, hit ? '#ff9562' : '#76ffdc')
  }
}

export function stepSludge(g: Shift, e: Sludge, dt: number) {
  if (!e.alive) return
  e.hurt = Math.max(0, e.hurt - dt * 4)
  e.cooldown = Math.max(0, e.cooldown - dt)
  e.trapped = Math.max(0, e.trapped - dt)
  e.recovery = Math.max(0, e.recovery - dt)
  e.move = e.swing = 0
  if (e.wind > 0) {
    e.wind = Math.max(0, e.wind - dt)
    e.swing = 0.08 + 0.68 * (1 - e.wind / e.style.wind)
    return
  }
  if (e.run > 0) {
    dash(g, e, dt)
    return
  }
  if (e.recovery || e.trapped || e.hurt) return
  const d = distance(e, g.player)
  const visible = pursue(g, e, dt, d, 5.6, distance(g.player, e.home) < 8.6)
  const target = e.alert ? e.mark : e.home
  const gap = distance(e, target)
  if (!e.alert && gap < 0.07) return
  e.facing = Math.atan2(target.x - e.x, target.z - e.z)
  if (visible && !e.cooldown && d <= e.style.reach) {
    launch(g, e, d)
    if (e.wind) return
  }
  if (gap > (visible ? 0.85 : 0.07)) {
    e.move = 1
    const pace = Math.min(e.style.speed * dt, gap)
    chase(e, pace, g.doors)
  }
}
