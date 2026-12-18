import assert from 'node:assert/strict'
import test from 'node:test'
import { Combat } from '../src/game/combat.ts'
import { blocked, distance } from '../src/game/collision.ts'
import { roomById, locks, spawns, terrain } from '../src/levels/castle.ts'

function scenario(id, range = 1.62) {
  const combat = new Combat()
  const f = combat.foes.find((s) => s.id === id)
  const g = {
    combat,
    room: f.room,
    player: { x: f.x, z: f.z + range, facing: Math.PI },
    doors: {},
    hits: 0,
    dead: [],
    spills: [],
    seals: [],
    power: 1,
    invulnerable: 0,
    time: 0,
    damage(amount) {
      this.hits += amount
    },
    winFight(id, zone) {
      this.dead.push(id)
      if (zone) this.seals.push(zone)
    },
    spill(p) {
      this.spills.push(p)
    },
    burst() {},
    onChange() {},
  }
  function tick(frames = 1) {
    for (let i = 0; i < frames; i++) {
      g.time += 1 / 60
      combat.tick(g, 1 / 60)
    }
  }
  return { combat, g, f, tick }
}

test('enemy roster fits the playable floor and only nearby units run', () => {
  const { combat, g, tick } = scenario('boss-bath')
  assert.equal(new Set(spawns.map((f) => f.id)).size, spawns.length)
  assert.equal(spawns.filter((f) => f.boss).length, 8)
  assert.deepEqual(
    [...new Set(spawns.filter((f) => !f.boss).map((f) => f.kind))].sort(),
    [0, 1, 2, 3, 4, 5],
  )
  assert.deepEqual(
    spawns.filter((f) => blocked(f.x, f.z, g.doors)),
    [],
  )
  const far = combat.foes.find((f) => f.zone === 'core')
  const state = { ...far }
  tick(120)
  assert.deepEqual(far, state)
  assert.ok(combat.nearby.every((f) => distance(g.player, f) <= 15))
})

test('all bosses telegraph unique attacks, change phase, and award their seal only once', () => {
  const recipes = new Set()
  for (const spawn of spawns.filter((f) => f.boss)) {
    const { combat, g, f, tick } = scenario(spawn.id)
    const signature = []
    for (let frame = 0; frame < 510; frame++) {
      const before = f.cycle
      tick()
      if (f.cycle !== before) {
        const moves = combat.hazards.filter((h) => h.age < 0 && h.age + h.delay < 0.02)
        signature.push(moves.map((h) => h.kind).join('+'))
        if (!before) assert.equal(g.hits, 0)
      }
    }
    assert.ok(g.hits > 0, f.zone + ' must be able to hit a stationary player')
    assert.equal(combat.boss, f)
    assert.ok(signature[0], f.zone)
    recipes.add(signature.slice(0, 3).join('|'))
    while (f.hp > f.maxHp / 2) combat.splash(g, f, 'water')
    assert.equal(f.phase, 1)
    if (f.zone === 'core') {
      while (f.hp > f.maxHp * 0.32) combat.splash(g, f, 'water')
      assert.equal(f.phase, 2)
    }
    tick(85)
    while (f.hp > 0) combat.splash(g, f, 'water')
    combat.splash(g, f, 'spark')
    tick(1)
    assert.equal(combat.boss, null)
    assert.equal(combat.hazards.length, 0)
    assert.deepEqual(g.seals, [f.zone])
    assert.deepEqual(g.dead, [f.id])
    assert.equal(g.spills.length, 1)
    combat.reset()
    tick(30)
    assert.equal(combat.busy(g), false)
    assert.equal(combat.boss, null)
    assert.ok(combat.nearby.every((a) => a.id !== f.id))
  }
  assert.equal(recipes.size, 8)
})

test('melee can return bubbles, and interrupted fire does not damage the player', () => {
  const { combat, g, f, tick } = scenario('boss-bath', 3.78)
  for (let i = 0; i < 180 && !combat.hazards.some((h) => h.age > 0.27); i++) tick()
  assert.equal(g.hits, 0)
  assert.ok(distance(f, g.player) > 2.32)
  combat.sweep(g)
  assert.ok(combat.hazards.some((h) => h.reflected))
  tick(24)
  assert.ok(f.hp < f.maxHp)
  assert.equal(g.hits, 0)
  const other = scenario('boss-forge')
  other.tick(65)
  assert.ok(other.combat.hazards.some((h) => h.age < 0))
  other.combat.splash(other.g, other.f, 'frost')
  other.tick(44)
  assert.equal(other.g.hits, 0)
  assert.equal(other.combat.hazards.length, 0)
  const close = scenario('boss-bath')
  close.tick(80)
  close.combat.sweep(close.g)
  assert.equal(close.combat.hazards.filter((h) => h.reflected).length, 1)
  assert.equal(close.combat.hazards.filter((h) => !h.reflected && !h.spent).length, 0)
})

test('cold, acid and echo interact with the target already on the map', () => {
  const { combat, g, f } = scenario('boss-mine')
  combat.splash(g, f, 'water')
  combat.splash(g, f, 'frost')
  assert.equal(f.frozen, 4)
  const hp = f.hp
  combat.sweep(g)
  assert.equal(f.hp, hp - 4)
  assert.equal(f.frozen, 0)
  combat.splash(g, f, 'acid')
  const before = f.hp
  combat.sweep(g)
  assert.equal(before - f.hp, 2)
  combat.splash(g, f, 'frost')
  const frozen = f.hp
  combat.pulse(g, g.player, 4.2, 'echo')
  assert.equal(frozen - f.hp, 6)
})

test('wet sparks chain, glue ignites and wind slams a foe against the wall', () => {
  const { combat, g, f } = scenario('boss-core')
  const peer = { ...f, id: 'spark-target', x: f.x + 1.14, boss: false }
  combat.foes.push(peer)
  combat.splash(g, f, 'water')
  combat.splash(g, f, 'spark')
  assert.equal(peer.maxHp - peer.hp, 4)
  combat.splash(g, f, 'glue')
  combat.splash(g, f, 'fire')
  assert.equal(peer.maxHp - peer.hp, 6)
  assert.equal(f.glued, 0)
  peer.z = roomById[peer.room].z0 + 0.4
  g.player.x = peer.x
  g.player.z = peer.z + 1
  const before = peer.hp
  combat.splash(g, peer, 'wind')
  assert.equal(before - peer.hp, 5)
  assert.ok(!blocked(peer.x, peer.z, g.doors))
})

test('an isolation lock distinguishes a defeated room from the rest of the castle', () => {
  for (const l of locks.filter((l) => l.rule === 'battle')) {
    const guards = spawns.filter((f) => f.room === l.room)
    assert.ok(guards.length > 0)
    const { combat, g } = scenario(guards[0].id)
    assert.ok(combat.busy(g))
    g.power = 99
    for (const f of guards) combat.splash(g, f, 'echo')
    assert.ok(!combat.busy(g))
    assert.equal(g.dead.length, guards.length)
    assert.deepEqual(g.seals, [])
    assert.equal(g.spills.length, guards.length)
  }
})

test('an obstacle blocks targeting and damage from both sides', () => {
  const { combat, g, f } = scenario('boss-bath')
  const wall = terrain.find((t) => t.kind === 'stone' && t.w <= 1)
  Object.assign(f, { x: wall.x + 0.94, z: wall.z })
  Object.assign(g.player, { x: wall.x - 0.94, z: wall.z, facing: Math.PI / 2 })
  combat.foes = [f]
  assert.equal(combat.nearest(g), undefined)
  combat.sweep(g)
  combat.pulse(g, g.player, 5, 'fire')
  assert.equal(f.hp, f.maxHp)
})
