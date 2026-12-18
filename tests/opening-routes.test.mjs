import test from 'node:test'
import assert from 'node:assert/strict'
import { Shift } from '../src/game/shift.ts'
import { pipes } from '../src/game/knocks.ts'
import { locks, nodes } from '../src/levels/castle.ts'
import { intake, rotors, souls } from '../src/levels/layout.ts'
import { blocked } from '../src/game/collision.ts'

function hall() {
  const g = new Shift()
  g.save = () => {}
  g.begin()
  return g
}
function stand(g, where) {
  assert.ok(!blocked(where.x, where.z, g.doors))
  Object.assign(g.player, { x: where.x, z: where.z })
  g.tick(1 / 60)
}
function tap(g, p) {
  g.aim = Math.atan2(p.x - g.player.x, p.z - g.player.z)
  g.sweep()
  for (let i = 0; i < 23; i++) g.tick(1 / 60)
}
function answer(g) {
  stand(g, { x: 3, z: -2.25 })
  for (const i of [0, 1, 1, 0]) tap(g, pipes[i])
  assert.ok(g.doors.shortcut)
}
test('the pipe signal is repeatable and works without opening any menu or receiving a tool', () => {
  const g = hall()
  stand(g, { x: 3, z: -2.25 })
  g.interact()
  let song = ''
  for (let i = 0; i < 150; i++) {
    g.tick(1 / 60)
    for (const p of g.particles)
      if (p.time > 0.44) song += pipes.find((b) => b.x === p.x && b.tint === p.color)?.name ?? ''
  }
  assert.equal(song, '咚叮叮咚')
  assert.ok(!g.doors.shortcut)
  for (const i of [1, 0, 0, 1]) tap(g, pipes[i])
  assert.ok(!g.doors.shortcut)
  answer(g)
  assert.equal(g.upgrade, false)
  assert.equal(g.deliveries, 0)
  assert.ok(!g.doors.west && !g.doors['lobby-bathB'])
  g.dz = -1
  for (let i = 0; i < 120 && g.room !== 'pump'; i++) g.tick(1 / 60)
  assert.equal(g.room, 'pump')
})
test('early pump repair never bypasses the two badges or strands the janitor', () => {
  const g = hall()
  answer(g)
  const pump = rotors.find((r) => r.id === 'pump')
  stand(g, pump)
  tap(g, pump)
  assert.ok(g.repaired)
  const deliver = () => {
    stand(g, { x: intake.x, z: intake.z + 1.1 })
    g.interact()
    while (g.dialogue) g.advance()
  }
  deliver()
  assert.ok(!g.complete)
  for (const badge of souls) {
    stand(g, badge)
    tap(g, badge)
    assert.ok(g.carrying)
    deliver()
    assert.ok(!g.complete)
  }
  deliver()
  assert.equal(g.phase, 'end')
  assert.ok(g.complete && g.doors['lobby-bathB'] && g.doors.west)
})
test('the early junctions have distinct, usable tool locks on both approaches', () => {
  const rules = ['fire', 'water', 'echo', 'acid', 'frost', 'wind', 'water', 'glue', 'acid']
  const paths = [
    'bathA-drain',
    'bathC-cloister',
    'mineH-drain',
    'millE-cloister',
    'mineD-tools',
    'millA-vault',
    'bathA-bathB',
    'bathE-bathB',
    'bathH-bathI',
  ]
  for (const [i, id] of paths.entries()) {
    const gate = locks.find((l) => l.id === id)
    assert.equal(gate.rule, rules[i], id)
    for (const dir of [1, -1]) {
      const g = hall()
      g.upgrade = true
      g.player.loaded = true
      const item = nodes.find((n) => n.kind === 'skill' && n.data === gate.rule)
      if (item) g.found.push(item.id)
      stand(g, { x: gate.x - dir * gate.dx * 1.45, z: gate.z - dir * gate.dz * 1.45 })
      g.aim = Math.atan2(dir * gate.dx, dir * gate.dz)
      g.select(gate.rule)
      g.fling()
      assert.ok(g.doors[id], id + ' ' + dir)
    }
  }
})
