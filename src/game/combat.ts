import { roomById, spawns, type Element, type Zone } from '../levels/castle.ts'
import type { Point } from '../levels/layout.ts'
import { blocked, clearLine, distance, move } from './collision.ts'
import { sound } from './audio.ts'
import { chase, laneLength, pursue } from './sludge.ts'
import type { Shift } from './shift.ts'

export const bossNames: Record<Zone, string> = {
  hub: '复生大厅',
  bath: '泡沫大将',
  forge: '吞煤炉',
  garden: '食垢花',
  mill: '飞旋风箱',
  storm: '引雷铜铃',
  ice: '霜糖雪柜',
  mine: '回声钻机',
  core: '零号清洗机',
}
export const paint: Record<Element, string> = {
  water: '#43cdff',
  fire: '#ff652f',
  frost: '#96ffff',
  glue: '#d367ff',
  spark: '#ffee58',
  wind: '#5affd4',
  acid: '#c1ff40',
  echo: '#fb8eb8',
}

// HP is fixed by habitat, so earlier areas get easier as the mop improves.
const bossHp: Record<Zone, number> = {
  hub: 12,
  bath: 39,
  forge: 54,
  garden: 45,
  mill: 82,
  mine: 80,
  storm: 115,
  ice: 138,
  core: 232,
}
const minionHp: Record<Zone, number> = {
  hub: 2,
  bath: 2,
  forge: 2,
  garden: 2,
  mill: 3,
  mine: 3,
  storm: 3,
  ice: 3,
  core: 5,
}
const weakness: Partial<Record<Zone, Element>> = {
  bath: 'glue',
  forge: 'water',
  garden: 'fire',
  mill: 'acid',
  mine: 'fire',
  storm: 'wind',
  ice: 'fire',
  core: 'spark',
}

function createFoe(s: (typeof spawns)[number], index: number) {
  const maxHp = s.boss ? bossHp[s.zone] : minionHp[s.zone] + (s.kind === 1 ? 1 : 0)
  return {
    ...s,
    maxHp,
    hp: maxHp,
    name: bossNames[s.zone],
    home: { x: s.x, z: s.z },
    mark: { x: s.x, z: s.z },
    alert: 0,
    exposed: 0,
    facing: 0,
    move: 0,
    hurt: 0,
    windup: 0,
    recovery: 0.5 + (index % 4) * 0.16,
    cycle: 0,
    phase: 0,
    steady: 0,
    offset: index * 2.619,
    stun: 0,
    wet: 0,
    acid: 0,
    burn: 0,
    frozen: 0,
    glued: 0,
  }
}
export type Foe = ReturnType<typeof createFoe>
type Attack = 'orb' | 'disc' | 'beam' | 'charge' | 'ring' | 'vacuum'
export interface Hazard extends Point {
  source: Foe
  kind: Attack
  angle: number
  age: number
  delay: number
  lifetime: number
  radius: number
  length: number
  speed: number
  damage: number
  reflected: boolean
  spent: boolean
}

const TAU = Math.PI * 2
const angleTo = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
const offset = (p: Point, a: number, d: number) => ({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d })
const remaining = (duration: number, dt: number) => Math.max(duration - dt, 0)
const inFront = (g: Shift, p: Point) =>
  distance(g.player, p) < 0.8 || Math.cos(g.player.facing - angleTo(g.player, p)) > -0.13

/** All attacks use a locked position and heading. The renderer reads the same
 * geometry as the collision code, including the wind-up (negative age). */
export class Combat {
  foes = spawns.map(createFoe)
  nearby: Foe[] = []
  hazards: Hazard[] = []
  boss: Foe | null = null

  reset() {
    this.foes = spawns.map(createFoe)
    this.nearby.length = 0
    this.hazards.length = 0
    this.boss = null
  }

  busy(g: Shift) {
    return this.foes.some((f) => f.room === g.room && f.hp > 0 && !g.dead.includes(f.id))
  }

  nearest(g: Shift, range = 2.1) {
    let target: Foe | undefined
    for (const f of this.foes) {
      const d = distance(f, g.player)
      if (d <= range && f.hp > 0 && !g.dead.includes(f.id) && clearLine(g.player, f, g.doors)) {
        target = f
        range = d
      }
    }
    return target
  }

  private strike(g: Shift, f: Foe, amount: number, color: string) {
    if (f.hp <= 0 || f.room !== g.room) return
    f.hurt = 0.23
    f.hp = Math.max(0, f.hp - amount)
    g.burst(f, color)
    if (!f.hp) {
      for (const h of this.hazards) if (h.source === f) h.spent = true
      if (this.boss === f) this.boss = null
      g.spill({ x: f.x, z: f.z })
      g.winFight(f.id, f.boss ? f.zone : undefined)
      return
    }
    if (!f.boss) {
      f.alert = 3.25
      return
    }
    const ratio = f.hp / f.maxHp
    const phase = f.zone === 'core' ? (ratio <= 0.32 ? 2 : ratio <= 0.68 ? 1 : 0) : ratio <= 0.5 ? 1 : 0
    if (phase > f.phase) {
      f.phase = phase
      f.recovery = Math.min(f.recovery, 0.55)
      g.burst(f, '#fff3a6')
    }
    g.onChange()
  }

  private stun(f: Foe, seconds: number) {
    // Repeated frost still sets up shatters. A guardian can recover before
    // another interrupt, and commits to its wind-up after changing phase.
    if (f.boss) {
      if (f.steady || (f.phase && f.windup)) return
      f.steady = seconds + 2.65
    }
    f.stun = Math.max(f.stun, seconds)
    f.windup = 0
    f.recovery = Math.max(f.recovery, 0.32)
    // Released projectiles are independent, primed attacks are interruptible.
    for (const h of this.hazards) {
      if (h.source === f && (h.age < 0 || h.kind === 'charge')) h.spent = true
    }
  }

  sweep(g: Shift) {
    const p = g.player
    let backhand: Hazard | undefined
    for (const h of this.hazards) {
      if (h.kind !== 'orb' || h.spent || h.age < 0 || h.reflected) continue
      if (distance(p, h) > 2.08 || !inFront(g, h) || !clearLine(p, h, g.doors)) continue
      // One bubble rides the mop. The rest burst, even at point-blank range.
      h.spent = true
      if (!backhand || distance(p, h) < distance(p, backhand)) backhand = h
    }
    if (backhand) {
      backhand.spent = false
      backhand.reflected = true
      backhand.angle = angleTo(backhand, backhand.source)
      backhand.speed = 8.5
      backhand.lifetime = backhand.age + 1.15
      g.burst(backhand, '#aaeaff')
    }
    let connected = !!backhand
    for (const f of this.foes) {
      if (!f.hp || distance(f, p) > (f.boss ? 2.32 : 2.03) || g.dead.includes(f.id)) continue
      if (!inFront(g, f) || !clearLine(p, f, g.doors)) continue
      const shatter = f.frozen > 0
      f.frozen = 0
      if (!f.boss) {
        this.stun(f, 0.17)
        const a = angleTo(p, f)
        move(f, Math.sin(a) * 0.41, Math.cos(a) * 0.41, g.doors)
      }
      this.strike(g, f, g.power + (f.acid ? 1 : 0) + (shatter ? 3 : 0), shatter ? paint.frost : '#ffce4d')
      connected = true
    }
    if (connected) sound.enemyHit()
  }

  splash(g: Shift, p: Point, element: Element): boolean {
    let hit: Foe | undefined
    let nearest = Infinity
    for (const f of this.foes) {
      const d = distance(p, f)
      if (
        f.hp &&
        d <= (f.boss ? 0.96 : 0.62) &&
        d < nearest &&
        !g.dead.includes(f.id) &&
        clearLine(p, f, g.doors)
      ) {
        nearest = d
        hit = f
      }
    }
    if (!hit) return false
    this.apply(g, hit, element)
    return true
  }

  pulse(g: Shift, origin: Point, radius: number, element: Element = 'echo') {
    for (const f of this.foes) {
      if (f.hp && distance(origin, f) <= radius && !g.dead.includes(f.id) && clearLine(origin, f, g.doors))
        this.apply(g, f, element)
    }
  }

  private apply(g: Shift, f: Foe, el: Element) {
    let damage = g.power + 1 + (weakness[f.zone] === el ? 2 : 0)
    const nearby = (radius: number, amount: number) => {
      for (const other of this.foes) {
        if (other === f || !other.hp || distance(f, other) > radius || g.dead.includes(other.id)) continue
        if (clearLine(f, other, g.doors)) this.strike(g, other, amount, paint[el])
      }
    }
    const stun = (time: number) => this.stun(f, f.boss ? time * 0.36 : time)
    switch (el) {
      case 'glue':
        if (!f.boss) damage = 1
        f.glued = 3.4
        stun(2.4)
        break
      case 'water':
        if (f.burn) {
          // Scalding steam.
          nearby(2.1, 2)
          damage += 2
          f.burn = 0
        }
        f.wet = 5
        break
      case 'fire':
        if (f.glued || f.wet) {
          nearby(2.1, 2)
          damage += 2
          f.glued = f.wet = 0
        }
        f.burn = 2.6
        break
      case 'acid':
        f.acid = 6
        break
      case 'frost':
        f.frozen = f.wet ? 4 : 2
        f.wet = f.burn = 0
        stun(f.frozen)
        break
      case 'wind': {
        const a = angleTo(g.player, f)
        const start = { x: f.x, z: f.z }
        const d = f.boss ? 0.64 : 2.6
        move(f, Math.sin(a) * d, Math.cos(a) * d, g.doors)
        if (distance(start, f) < d * 0.8) damage += 3
        nearby(1.25, 2)
        break
      }
      case 'spark':
        if (f.wet) {
          nearby(3.6, 4)
          damage += 4
          f.wet = 0
          stun(1.4)
        } else nearby(2, 1)
        break
      case 'echo':
        if (f.frozen) {
          damage += 4
          f.frozen = 0
        }
        stun(0.85)
        break
    }
    this.strike(g, f, damage, paint[el])
  }

  private attack(g: Shift, f: Foe, rush = 0) {
    // The marksman and lobber lead a moving target. Turning back after the
    // warning appears leaves a clear route to the shooter.
    const lead = !f.boss && (f.kind === 2 || f.kind === 3) ? Math.hypot(g.dx, g.dz) : 0
    const predicted = lead ? offset(g.player, Math.atan2(g.dx, g.dz), f.kind === 2 ? 1.38 : 0.88) : g.player
    const target =
      lead &&
      !blocked(predicted.x, predicted.z, g.doors, 0.1) &&
      clearLine(g.player, predicted, g.doors) &&
      clearLine(f, predicted, g.doors)
        ? predicted
        : g.player
    const aim = angleTo(f, target)
    const cycle = f.cycle++
    const phase = f.phase
    const heavy = !!phase || f.zone === 'core'
    const wind = f.boss ? 0.77 - phase * 0.066 : 0.71 + f.kind * 0.025
    f.windup = wind
    f.recovery = wind + (f.boss ? 1.12 - phase * 0.215 : 1.32 + f.kind * 0.085)

    const add = (
      kind: Attack,
      origin: Point,
      angle: number,
      radius: number,
      delay: number,
      lifetime: number,
      speed = 0,
      length = 0,
    ) => {
      if (this.hazards.length >= 112) return
      const damage = f.boss && (f.zone === 'core' || (heavy && kind !== 'orb')) ? 2 : 1
      this.hazards.push({
        kind,
        source: f,
        angle,
        radius,
        x: origin.x,
        z: origin.z,
        delay,
        lifetime,
        age: -delay,
        reflected: false,
        spent: false,
        speed,
        length,
        damage,
      })
    }
    const disc = (p: Point, radius: number, delay = wind, lifetime = 0.19) => {
      if (!blocked(p.x, p.z, g.doors, 0.05) && clearLine(f, p, g.doors))
        add('disc', p, 0, radius, delay, lifetime)
    }
    const beam = (angle: number, radius = 0.5, delay = wind, dash = false) => {
      const end = { x: f.x, z: f.z }
      let length = 0
      const limit = dash ? 5.5 : 8.1
      for (; length < limit; length += 0.15) {
        end.x += Math.sin(angle) * 0.15
        end.z += Math.cos(angle) * 0.15
        if (blocked(end.x, end.z, g.doors, dash ? 0.34 : 0.08)) break
      }
      add(
        dash ? 'charge' : 'beam',
        f,
        angle,
        radius,
        delay,
        dash ? length / 10 : 0.23,
        dash ? 10 : 0,
        length,
      )
      if (dash) f.windup = delay + length / 10
    }
    const wave = (speed: number, delay = wind) => add('ring', f, 0, 0.36, delay, 7.2 / speed, speed)
    const volley = (count: number, step: number, speed: number, offset = 0, delay = wind) => {
      for (let i = 0; i < count; i++) {
        add('orb', f, aim + offset + step * (i - (count - 1) / 2), 0.19, delay, 9.5 / speed, speed)
      }
    }

    if (!f.boss) {
      f.facing = aim
      switch (f.kind) {
        case 0:
        case 1: {
          const speed = f.kind ? 10 : 8.25
          add('charge', f, aim, 0.67, wind, rush / speed, speed, rush)
          f.windup = wind + rush / speed
          f.recovery = f.windup + 1.16
          break
        }
        case 2:
          volley(1, 0, 4.8)
          break
        case 3:
          disc(target, 1.16, wind, 1.34)
          break
        case 4:
          volley(3, 0.49, 3.34)
          break
        case 5:
          wave(3.25)
          break
      }
      return
    }
    switch (f.zone) {
      case 'bath':
        // Slow bubbles can be batted back. The second wash adds a delayed fan.
        if (cycle % 2) disc(f, 2.46)
        else {
          volley(5, 0.49, 3.55)
          if (phase) volley(4, 0.49, 3.55, 0, wind + 0.46)
        }
        break
      case 'forge':
        if (cycle % 2) {
          for (let i = 0; i < 5; i++) disc(offset(f, aim, 1.4 * i), 1.11, wind + i * 0.13, 0.9)
        } else {
          beam(aim, 0.71)
          if (phase) for (const side of [-1, 1]) beam(aim + side * 0.67, 0.45, wind + 0.47)
        }
        break
      case 'garden':
        // Plant pods around the player's last position, leaving a gap to escape through.
        if (cycle % 3 === 2) volley(7, TAU / 7, 3.42)
        else {
          disc(target, 1.18, wind, 2.5)
          for (let i = 0; i < 2 + phase; i++) {
            disc(offset(target, aim + cycle + (i * TAU) / 4, 2.4), 0.95, wind + 0.32, 1.7)
          }
        }
        break
      case 'mill':
        if (cycle % 2) beam(aim, 0.86, wind, true)
        else {
          for (let turn = 0; turn < 2 + phase; turn++) volley(6, TAU / 6, 4, turn * 0.38, wind + turn * 0.3)
        }
        break
      case 'storm':
        for (let i = 0; i < 4; i++) beam(aim + (i * TAU) / 4, 0.46)
        if (phase) {
          for (let i = 0; i < 4; i++) beam(aim + ((i + 0.5) * TAU) / 4, 0.39, wind + 0.69)
        } else if (cycle % 2) disc(target, 1.1, wind + 0.45)
        break
      case 'ice':
        if (cycle % 2) {
          wave(3.9)
          if (phase) volley(5, 0.37, 4.6, 0, wind + 0.62)
        } else {
          for (let i = -2; i <= 2; i++)
            disc(offset(target, aim + Math.PI / 2, i * 1.7), 1, wind + Math.abs(i) * 0.12, 0.78)
        }
        break
      case 'mine':
        // The drill's shockwave travels out twice from the same point.
        if (cycle % 2) beam(aim, 0.92, wind, true)
        else {
          wave(4.8)
          wave(4.8, wind + 0.83)
          if (phase) disc(f, 2.6, wind + 1.22)
        }
        break
      case 'core':
        if (cycle % 3 === 0) {
          add('vacuum', f, 0, 6.8, 0.17, 1.17, 2.5 + phase)
          disc(f, 2.35, 1.4, 0.22)
          f.windup = 1.4
          f.recovery = 2.21
        } else if (cycle % 3 === 1) {
          volley(10, TAU / 10, 3.7)
          if (phase) wave(4.2, wind + 0.35)
          if (phase === 2) volley(10, TAU / 10, 4, TAU / 20, wind + 0.85)
        } else {
          beam(aim, 0.79, wind, true)
          for (let i = 0; i < 1 + phase; i++) disc(offset(f, aim, i * 1.92), 1.16, wind + 0.5, 1.1)
        }
        break
    }
  }

  private stepFoe(g: Shift, f: Foe, dt: number, d: number) {
    f.move = 0
    f.hurt = remaining(f.hurt, dt)
    f.steady = remaining(f.steady, dt)
    f.stun = remaining(f.stun, dt)
    f.glued = remaining(f.glued, dt)
    f.frozen = remaining(f.frozen, dt)
    f.acid = remaining(f.acid, dt)
    f.wet = remaining(f.wet, dt)
    if (f.burn) {
      const prev = Math.floor(f.burn)
      f.burn = remaining(f.burn, dt)
      if (Math.floor(f.burn) < prev) this.strike(g, f, 1, paint.fire)
    }
    if (!f.hp || f.stun) return
    if (!f.boss) {
      f.exposed = remaining(f.exposed, dt)
      if (f.windup && f.windup <= dt) f.exposed = f.kind < 2 ? 0.87 : 0.44
    }
    f.windup = remaining(f.windup, dt)
    f.recovery = remaining(f.recovery, dt)
    if (f.windup || f.exposed || (f.boss && d > 11)) return
    const seen = f.boss || pursue(g, f, dt, d, 7.6, f.room === g.room)
    if (!seen && (!f.alert || distance(f, f.mark) < 0.12)) return
    const aim = angleTo(f, seen ? g.player : f.mark)
    f.facing = aim
    const range = f.boss ? 7.1 : [2.47, 4.8, 6.3, 5.5, 5.85, 4.2][f.kind]
    if (!f.recovery && seen && d <= range && (!f.boss || clearLine(f, g.player, g.doors))) {
      const melee = !f.boss && f.kind < 2
      const rush = melee ? laneLength(f, aim, f.kind ? 5.5 : 3.29, g.doors, roomById[f.room]) : 0
      if (!melee || rush + 0.67 >= d) {
        this.attack(g, f, rush)
        return
      }
    }
    const ranged = seen && !f.boss && f.kind >= 2
    const stride = (f.boss ? 1.42 + f.phase * 0.2 : f.kind === 0 ? 2.21 : 1.69) * (f.glued ? 0.31 : 1)
    if (!f.boss && !ranged) {
      if (!seen || d > 0.82 || !f.recovery) {
        chase(f, dt * stride, g.doors)
        f.move = 1
      }
      return
    }
    const separation = f.boss ? 1.31 : 2.89
    const advance = Math.min(1, Math.max(-0.64, (d - separation) * 1.55))
    const drift = ranged ? Math.sin(g.time * 1.91 + f.offset) * 0.72 : 0
    const dx = Math.sin(aim) * advance + Math.cos(aim) * drift
    const dz = Math.cos(aim) * advance - Math.sin(aim) * drift
    move(f, dx * dt * stride, dz * dt * stride, g.doors)
    f.move = Math.min(1, Math.abs(advance) + Math.abs(drift))
  }

  private stepAttack(g: Shift, h: Hazard, dt: number) {
    const p = g.player
    if (h.spent || !h.source.hp || distance(p, h) > 17) return false
    h.age += dt
    if (h.age < 0) return true
    if (h.kind === 'charge' && !h.source.boss) {
      const f = h.source
      // Keep the path fixed, even if the player doubles back mid-charge.
      const length = Math.min(h.length, h.age * h.speed)
      const end = offset(h, h.angle, length)
      if (blocked(end.x, end.z, g.doors)) return false
      f.x = end.x
      f.z = end.z
      if (!g.invulnerable && distance(p, f) <= h.radius && clearLine(f, p, g.doors)) {
        g.damage(h.damage)
        f.windup = dt
        return false
      }
      return h.age < h.lifetime
    }
    if (h.age >= h.lifetime) return false
    const sin = Math.sin(h.angle),
      cos = Math.cos(h.angle)
    const d = distance(p, h)
    const step = h.speed * Math.min(dt, h.age)
    let hit = false
    switch (h.kind) {
      case 'disc':
        hit = d <= h.radius
        break
      case 'beam': {
        const along = (p.x - h.x) * sin + (p.z - h.z) * cos
        const across = (p.x - h.x) * cos - (p.z - h.z) * sin
        hit = along >= 0 && along < h.length && Math.abs(across) <= h.radius
        break
      }
      case 'ring':
        hit = Math.abs(d - h.age * h.speed) < h.radius
        break
      case 'vacuum':
        if (d < h.radius && d > 0.63 && !g.invulnerable && clearLine(h, p, g.doors))
          move(p, (step * (h.x - p.x)) / d, (step * (h.z - p.z)) / d, g.doors)
        break
      case 'charge':
        move(h.source, sin * step, cos * step, g.doors)
        hit = distance(p, h.source) <= h.radius
        break
      case 'orb': {
        h.x += sin * step
        h.z += cos * step
        if (blocked(h.x, h.z, g.doors, 0.1)) return false
        if (h.reflected) {
          const f = this.nearby.find((f) => f.hp && distance(f, h) < (f.boss ? 0.92 : 0.58))
          if (!f) return true
          this.strike(g, f, 2 + g.power, '#baffee')
          return false
        }
        hit = distance(p, h) < h.radius + 0.285
        break
      }
    }
    if (hit && clearLine(h.kind === 'charge' ? h.source : h, p, g.doors)) {
      g.damage(h.damage)
      if (h.kind === 'orb') return false
    }
    return true
  }

  tick(g: Shift, dt: number) {
    let boss: Foe | null = null
    this.nearby.length = 0
    for (const f of this.foes) {
      if (!f.hp || Math.abs(f.x - g.player.x) > 15 || Math.abs(f.z - g.player.z) > 15) continue
      if (g.dead.includes(f.id)) {
        f.hp = 0
        continue
      }
      const d = distance(f, g.player)
      if (d > 15) continue
      this.nearby.push(f)
      if (f.room !== g.room && (f.boss || (!f.alert && !f.windup && !f.exposed))) continue
      this.stepFoe(g, f, dt, d)
      if (f.boss && f.hp) boss = f
    }
    // Compact in place; new attacks appended during the tick are visible this frame.
    let kept = 0
    for (const h of this.hazards) if (this.stepAttack(g, h, dt)) this.hazards[kept++] = h
    this.hazards.length = kept
    for (const f of this.nearby) {
      // Do not let a push or a charge carry a required foe into the next room.
      const room = roomById[f.room]
      if (!room) continue
      if (f.x < room.x0 || f.x > room.x1 || f.z < room.z0 || f.z > room.z1) {
        f.x = Math.min(room.x1, Math.max(room.x0, f.x))
        f.z = Math.min(room.z1, Math.max(room.z0, f.z))
      }
    }
    if (boss && !boss.hp) boss = null
    if (boss !== this.boss) {
      this.boss = boss
      g.onChange()
    }
  }
}
