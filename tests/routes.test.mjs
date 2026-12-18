import assert from 'node:assert/strict'
import test from 'node:test'
import { Shift } from '../src/game/shift.ts'
import { action, cast, unlocked } from '../src/game/campaign.ts'
import { blocked, move } from '../src/game/collision.ts'
import { areaAt, gates, rooms, halls } from '../src/levels/layout.ts'
import { locks, nodes, patterns, skills, spawns } from '../src/levels/castle.ts'

test('room, exit, relay, pickup and spawn coordinates are consistent', () => {
  assert.equal(rooms.length, 110)
  const opened = Object.fromEntries([...gates, ...locks].map((g) => [g.id, true]))
  assert.equal(Object.keys(opened).length, gates.length + locks.length)
  assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length)
  for (const target of [...spawns, ...nodes]) {
    assert.equal(areaAt(target.x, target.z)?.id, target.room, target.id)
    assert.ok(!blocked(target.x, target.z, opened), target.id)
  }
  for (const l of locks) {
    assert.equal(areaAt(l.x, l.z)?.id, l.id)
    assert.equal(areaAt(l.x - l.dx, l.z - l.dz)?.id, l.room)
    const shut = { ...opened, [l.id]: false }
    for (const offset of [-1, 0, 1]) {
      const x = l.x + offset * l.dz,
        z = l.z + offset * l.dx
      assert.ok(blocked(x, z, shut), 'gap in ' + l.id)
      assert.ok(!blocked(x, z, opened), 'blocked exit ' + l.id)
    }
  }
  const relays = locks.filter((l) => l.rule === 'relay')
  assert.deepEqual(relays.map((l) => l.room).sort(), Object.keys(patterns).sort())
  for (const l of relays) {
    const sequence = nodes.filter((n) => n.room === l.room && n.kind === 'relay')
    assert.deepEqual(
      sequence.map((n) => n.data),
      patterns[l.room].order,
      l.id,
    )
  }
})

// The search takes real one-tile walks, including the mover's substeps. Revisit
// the frontier at each newly opened door rather than reflooding the castle.
function walker(g) {
  const cell = (x, z) => x * 1024 + z
  const seen = new Set([cell(0, 2)])
  const areas = new Set()
  const queue = [{ x: 0, z: 2 }]
  const entrances = new Set()
  const reached = ({ x, z }) => seen.has(cell(Math.round(x), Math.round(z)))
  function explore() {
    for (const l of locks) {
      if (!g.doors[l.id] || entrances.has(l.id)) continue
      for (const side of [-1, 1]) {
        const p = { x: l.x + side * l.dx, z: l.z + side * l.dz }
        if (reached(p)) {
          entrances.add(l.id)
          queue.push(p)
        }
      }
    }
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      areas.add(areaAt(p.x, p.z).id)
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const x = p.x + dx,
          z = p.z + dz
        if (seen.has(cell(x, z)) || !areaAt(x, z)) continue
        const step = { ...p }
        move(step, dx, dz, g.doors)
        if (Math.hypot(step.x - x, step.z - z) > 0.001) continue
        seen.add(cell(x, z))
        queue.push({ x, z })
      }
    }
    queue.length = 0
  }
  return { explore, areas, reached }
}

const west = ['forge', 'mine', 'ice']
const east = ['garden', 'mill', 'storm']

// Begin after the prologue with optional hub shortcuts open. Only bosses at
// walked-to positions may grant seals. This checks route feasibility, not
// combat, environmental damage or the player's speed during a timed puzzle.
for (const first of [west, east]) {
  test('post-prologue route via ' + first.join(' → ') + ' reaches all exits and the final boss', () => {
    const g = new Shift()
    g.save = () => {}
    g.phase = 'play'
    g.complete = g.repaired = g.upgrade = true
    g.deliveries = 2
    for (const door of gates) g.doors[door.id] = true
    unlocked(g)
    const walk = walker(g)
    const allowed = new Set(['hub', 'bath', ...first])
    function position(p) {
      if (!walk.reached(p)) return false
      const here = areaAt(p.x, p.z)
      if (!allowed.has(here.zone)) return false
      g.room = here.id
      Object.assign(g.player, { x: Math.round(p.x), z: Math.round(p.z), swing: 0 })
      g.dialogue = null
      g.charge = 100
      return true
    }
    function expand() {
      const progress = () => g.dead.length + g.found.length + Object.values(g.doors).filter(Boolean).length
      let before
      do {
        before = progress()
        walk.explore()
        if (g.crests.length < 7) assert.ok(!rooms.some((r) => r.zone === 'core' && walk.areas.has(r.id)))
        for (const n of nodes) {
          if (['post', 'boss', 'source'].includes(n.kind) || g.found.includes(n.id) || !position(n))
            continue
          if (n.kind === 'relay') {
            if (!g.has(n.data)) continue
            g.element = n.data
          }
          g.getPrompt()?.action?.()
        }
        for (const s of spawns) {
          if (!g.dead.includes(s.id) && position(s)) g.winFight(s.id, s.boss ? s.zone : undefined)
        }
        for (const l of locks) {
          if (g.doors[l.id] || !position({ x: l.x - l.dx, z: l.z - l.dz })) continue
          if (l.rule === 'lever' || l.rule === 'battle') g.getPrompt()?.action?.()
          else if (g.has(l.rule)) {
            g.aim = Math.atan2(l.dx, l.dz)
            if (l.rule === 'hook' || l.rule === 'slam') action(g, l.rule)
            else {
              g.element = l.rule
              cast(g)
            }
          }
        }
      } while (progress() !== before)
    }
    expand()
    assert.deepEqual(g.crests, ['bath', ...first])
    for (const zone of [...east, ...west, 'core']) allowed.add(zone)
    expand()
    assert.equal(g.crests.length, 8)
    assert.equal(g.crests.at(-1), 'core')
    assert.deepEqual(
      [...rooms, ...halls].filter((r) => !walk.areas.has(r.id)).map((r) => r.id),
      [],
    )
    assert.deepEqual(
      locks.filter((l) => !g.doors[l.id]).map((l) => l.id),
      [],
    )
    assert.deepEqual(
      skills.filter((s) => !g.has(s.id)).map((s) => s.id),
      [],
    )
    assert.deepEqual(
      nodes.filter((n) => !walk.reached(n)).map((n) => n.id),
      [],
    )
    assert.deepEqual(
      nodes.filter((n) => !['post', 'source'].includes(n.kind) && !g.found.includes(n.id)).map((n) => n.id),
      [],
    )
  })
}
