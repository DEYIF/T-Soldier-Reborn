import assert from 'node:assert/strict'
import test from 'node:test'
import { Shift } from '../src/game/shift.ts'
import { blocked, distance } from '../src/game/collision.ts'
import { nodes, passages, roomById } from '../src/levels/castle.ts'

// Each branch has only tools and seals along its route. Collect a lunchbox
// from each completed zone; no guard, enhanced roll, lamp or station recharge.
const encounters = [
  ['bath', [], ['water']],
  ['forge', ['bath'], ['water']],
  ['garden', ['bath'], ['acid']],
  ['mine', ['bath', 'forge'], ['fire', 'water']],
  ['mill', ['bath', 'garden'], ['acid']],
  ['ice', ['bath', 'forge', 'mine'], ['fire', 'water']],
  ['storm', ['bath', 'garden', 'mill'], ['water', 'spark']],
  ['core', ['bath', 'forge', 'garden', 'mine', 'mill', 'ice', 'storm'], ['water', 'spark']],
]
const tools = ['water', 'fire', 'acid', 'echo', 'wind', 'frost', 'spark', 'slam', 'hook']

function atDoor(t, zone, previous) {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null, setItem() {} },
  })
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
  })
  const g = new Shift()
  g.begin(false)
  while (g.dialogue) g.advance()
  g.complete = g.upgrade = g.repaired = true
  g.deliveries = 2
  g.crests = [...previous]
  g.found = nodes
    .filter(
      (n) =>
        n.kind === 'skill' && tools.includes(n.data) && [...previous, zone].includes(roomById[n.room].zone),
    )
    .map((n) => n.id)
  for (const heart of nodes.filter((n) => n.kind === 'heart' && previous.includes(roomById[n.room].zone))) {
    g.player.x = heart.x
    g.player.z = heart.z
    g.room = heart.room
    g.interact()
    while (g.dialogue) g.advance()
    assert.ok(g.found.includes(heart.id))
  }
  const boss = g.combat.foes.find((f) => f.boss && f.zone === zone)
  const entry = passages.find((h) => h.id.endsWith('-' + boss.room))
  g.doors[entry.id] = true
  g.player.x = (entry.x0 + entry.x1) / 2
  g.player.z = (entry.z0 + entry.z1) / 2
  assert.ok(!blocked(g.player.x, g.player.z, g.doors))
  assert.equal(g.hp, 5 + previous.length)
  assert.equal(g.invulnerable, 0)
  assert.equal(boss.hp, boss.maxHp)
  return { g, boss }
}

// Aim and choose one input every 100 ms. Walk in eight directions, step into
// broom range between casts, and dodge across the final part of a telegraph.
function steer(g, boss, combo, moves) {
  const p = g.player
  if (p.roll) return
  const aim = Math.atan2(boss.x - p.x, boss.z - p.z)
  const d = distance(boss, p)
  g.aim = aim
  g.dx = d > 1.61 ? Math.round(Math.sin(aim)) : 0
  g.dz = d > 1.61 ? Math.round(Math.cos(aim)) : 0
  const warning = g.combat.hazards.find((h) => {
    if (h.spent || h.kind === 'vacuum') return false
    if (h.kind === 'ring') {
      const gap = distance(h, p) - h.age * h.speed
      return h.age > 0 && gap > -0.1 && gap < 1.4
    }
    return h.age >= -0.17 && h.age < 0
  })
  if (warning && !g.rollCooldown) {
    const room = roomById[boss.room]
    const side = (p.x - room.x) * Math.cos(aim) - (p.z - room.z) * Math.sin(aim)
    // Roll into a shockwave, sidestep the flower's planting pattern,
    // otherwise create distance. Don't retreat out of the arena.
    const turn =
      warning.kind === 'ring'
        ? aim
        : aim + ((side > 0 ? -1 : 1) * Math.PI) / (boss.zone === 'garden' ? 2 : 1)
    g.dx = Math.round(Math.sin(turn))
    g.dz = Math.round(Math.cos(turn))
    const endX = p.x + 2.3 * g.dx,
      endZ = p.z + 2.3 * g.dz
    if (endX < room.x0 || endX > room.x1 || endZ < room.z0 || endZ > room.z1) {
      const center = Math.max(1, distance(p, room))
      g.dx = Math.round((room.x - p.x) / center)
      g.dz = Math.round((room.z - p.z) / center)
    }
    g.roll()
    assert.ok(p.roll)
    moves.roll++
  } else if (!p.swing && g.room === boss.room) {
    if (g.charge >= 22 && d < 5.6) {
      const element = combo[moves.casts.length % combo.length]
      assert.ok(g.has(element))
      g.select(element)
      g.fling()
      assert.ok(p.swing)
      moves.casts.push(element)
    } else if (d <= 2.18) {
      g.sweep()
      assert.ok(p.swing)
      moves.sweep++
    }
  }
}

for (const [zone, previous, combo] of encounters) {
  test('player inputs defeat the ' + zone + ' guardian', (t) => {
    const { g, boss } = atDoor(t, zone, previous)
    const moves = { casts: [], sweep: 0, roll: 0 }
    const initial = g.hp
    let low = initial,
      entered = false
    for (let frame = 0; frame < 3600 && g.phase === 'play' && !g.dialogue; frame++) {
      if (frame % 6 === 0) steer(g, boss, combo, moves)
      g.tick(1 / 60)
      low = Math.min(low, g.hp)
      if (g.room === boss.room) entered = true
      if (entered) assert.equal(g.room, boss.room, 'the player must stay inside the arena')
    }
    // Victory restores HP, so report the lowest health observed during the duel.
    t.diagnostic(
      JSON.stringify({
        boss: boss.name,
        seconds: +g.time.toFixed(2),
        initial,
        low,
        after: g.hp,
        enemyHp: boss.hp,
        sweep: moves.sweep,
        roll: moves.roll,
        casts: Object.fromEntries(combo.map((el) => [el, moves.casts.filter((c) => c === el).length])),
      }),
    )
    assert.ok(entered && moves.casts.length && moves.roll && moves.sweep)
    assert.equal(g.phase, 'play')
    assert.ok(low > 0)
    assert.equal(g.deaths, 0)
    assert.equal(boss.hp, 0)
    assert.ok(g.dead.includes(boss.id))
    assert.deepEqual(g.crests, [...previous, zone])
    assert.equal(g.combat.boss, null)
  })
}
