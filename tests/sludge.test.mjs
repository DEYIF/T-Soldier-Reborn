import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Shift } from '../src/game/shift.ts'
import { blocked, distance } from '../src/game/collision.ts'

const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null, setItem() {} },
  })
})
afterEach(() => {
  if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
  else delete globalThis.localStorage
})

function encounter(x = -9.2, z = 0) {
  const g = new Shift()
  g.begin()
  while (g.dialogue) g.advance()
  assert.ok(!blocked(x, z, g.doors))
  Object.assign(g.player, { x, z })
  return g
}
function walk(g, dx, dz, frames) {
  g.dx = dx
  g.dz = dz
  for (let i = 0; i < frames; ++i) g.tick(1 / 60)
  g.dx = g.dz = 0
}
function until(g, done) {
  for (let i = 0; i < 240 && !done(); ++i) g.tick(1 / 60)
  assert.ok(done())
}

test('all seven sludges warn, commit to a dash and hit a stationary player exactly once', () => {
  const starts = [
    [-12, 0],
    [-17.9, 1.5],
    [-12.4, -14],
    [-2, -14],
    [2, -11.3],
    [13.6, -2],
    [15, -12],
  ]
  for (const [i, [x, z]] of starts.entries()) {
    const g = encounter(x, z)
    const e = g.enemies[i]
    const hp = g.hp
    until(g, () => e.wind > 0)
    assert.ok(e.wind > 0.6 && e.run > 0)
    const start = { x: e.x, z: e.z }
    until(g, () => !e.wind)
    assert.equal(distance(e, start), 0)
    assert.equal(g.hp, hp)
    until(g, () => e.recovery > 0)
    assert.ok(distance(e, start) > 0)
    assert.equal(g.hp, hp - 1)
  }
})

test('stepping just outside detection and then attack range does not cancel a rush', () => {
  const g = encounter(-7.45)
  const e = g.enemies[0]
  g.doors.west = true
  walk(g, 0, 0, 1)
  walk(g, 1, 0, 12)
  assert.ok(distance(e, g.player) > 5.6)
  const before = e.x
  walk(g, 0, 0, 10)
  assert.ok(e.x > before)
  until(g, () => e.wind)
  walk(g, 1, 0, 11)
  assert.ok(distance(e, g.player) > e.style.reach)
  until(g, () => e.recovery)
  assert.equal(g.hp, g.maxHp - 1)
})

test('a sidestep leaves the locked lane empty and gives time for two counter-swings', () => {
  const g = encounter()
  const e = g.enemies[0]
  until(g, () => e.wind)
  const expected = { x: e.x + e.run, z: e.z }
  walk(g, 0, -1, 13)
  until(g, () => e.recovery)
  assert.ok(distance(e, expected) < 0.01)
  assert.equal(g.hp, g.maxHp)
  for (let i = 0; i < 2; ++i) {
    g.aim = Math.atan2(e.x - g.player.x, e.z - g.player.z)
    g.sweep()
    walk(g, Math.sin(g.aim), Math.cos(g.aim), 8)
    until(g, () => !g.player.swing)
  }
  assert.ok(!e.alive && e.recovery)
  assert.ok(g.spills.some((spill) => distance(spill, e) < 0.1))
})

test('a timed roll passes through the attacker without stalling the dash', () => {
  const g = encounter()
  const e = g.enemies[0]
  until(g, () => e.wind > 0 && e.wind < 0.07)
  g.dx = -1
  g.roll()
  g.dx = 0
  until(g, () => e.recovery)
  assert.ok(e.x > g.player.x + 2)
  assert.equal(g.hp, g.maxHp)
})

test('glue actually stops an in-flight attack, and a closed gate blocks sight and movement', () => {
  const g = encounter()
  const e = g.enemies[0]
  g.upgrade = g.player.loaded = true
  until(g, () => !e.wind && e.run)
  walk(g, 0, 0, 4)
  g.aim = -Math.PI / 2
  g.fling()
  assert.ok(e.trapped && !e.wind && !e.run)
  const x = e.x
  walk(g, 0, 0, 100)
  assert.equal(e.x, x)
  assert.equal(g.hp, g.maxHp)

  const door = encounter(-5.8)
  const foe = door.enemies[0]
  Object.assign(foe, { x: -7.31, z: 0 })
  Object.assign(foe.home, { x: foe.x, z: foe.z })
  walk(door, 0, 0, 120)
  assert.equal(foe.alert, 0)
  assert.equal(door.hp, door.maxHp)
})

test('later melee guards lunge past their attack threshold and become exposed', () => {
  const g = encounter(-19, 15.7)
  const f = g.combat.foes.find((f) => f.id === 'bathA!0')
  until(g, () => f.windup)
  const dash = g.combat.hazards.find((h) => h.source === f)
  assert.equal(dash.kind, 'charge')
  walk(g, 0, -1, 17)
  assert.ok(distance(f, g.player) > 2.47)
  until(g, () => f.exposed)
  assert.equal(g.hp, g.maxHp - 1)
  const stop = { x: f.x, z: f.z }
  walk(g, 1, 0, 16)
  assert.equal(distance(f, stop), 0)
})

test('a grazing sightline makes the second sludge walk around the pipe before it commits', () => {
  const g = encounter(-18.7, -1.95)
  const e = g.enemies[1]
  const x = e.x
  for (let i = 0; i < 180 && !e.recovery; i++) {
    g.tick(1 / 60)
    assert.ok(!blocked(e.x, e.z, g.doors))
  }
  assert.ok(e.recovery && Math.abs(e.x - x) > 0.01)
  assert.equal(g.hp, g.maxHp - 1)
})
