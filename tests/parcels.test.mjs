import test from 'node:test'
import assert from 'node:assert/strict'
import { parcels, parcelAt, parcelPrompt, sweepParcel, blowParcel, slide } from '../src/game/parcels.ts'
import { Shift } from '../src/game/shift.ts'
import { nodes, spawns, terrainAt } from '../src/levels/castle.ts'
import { areaAt } from '../src/levels/layout.ts'
import { blocked } from '../src/game/collision.ts'

const moves = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }
// Lower-case steps use the air current. Capitals are single mop strokes.
const routes = {
  vault: 'RRRDDR',
  bathI: 'RRdLD',
  forgeP: 'rLdR',
  gardenP: 'ur',
  mineB: 'rDDl',
  iceK: 'rDrdLDL',
}
const key = (p) => 'parcel:' + p.room
function open(p) {
  const g = new Shift()
  g.phase = 'play'
  g.complete = true
  g.room = p.room
  g.save = () => {}
  g.dead = spawns.filter((s) => s.room === p.room).map((s) => s.id)
  g.found = nodes.filter((n) => n.data === 'wind' && n.kind === 'skill').map((n) => n.id)
  g.hp = 1
  return g
}

test('all six parcels have accessible controls and the blue channels require wind on the five outlying boards', () => {
  assert.equal(parcels.length, 6)
  for (const p of parcels) {
    const g = open(p)
    for (let i = 0; i < p.cells.length; i++) {
      g.changes[key(p)] = String(i)
      const box = parcelAt(g, p)
      assert.equal(areaAt(box.x, box.z)?.id, p.room)
      assert.ok(!blocked(box.x, box.z, g.doors), p.room)
      for (const t of terrainAt(p.room)) {
        assert.ok(Math.abs(t.x - box.x) > t.w / 2 + 0.4 || Math.abs(t.z - box.z) > t.d / 2 + 0.4, p.room)
      }
    }
    for (const point of [p.note, p.reset]) {
      assert.equal(areaAt(point.x, point.z)?.id, p.room)
      assert.ok(!blocked(point.x, point.z, g.doors), p.room)
    }
    const seen = new Set([p.start])
    for (const i of seen) {
      for (const [dx, dz] of Object.values(moves)) seen.add(slide(p, i, dx, dz, false))
    }
    assert.equal(seen.has(p.cells.indexOf('*')), p.room === 'vault', p.room)
  }
})

test('the six manual routes can be played from legal standing positions and stamp once', () => {
  for (const p of parcels) {
    const g = open(p)
    for (const letter of routes[p.room]) {
      const box = parcelAt(g, p)
      const [dx, dz] = moves[letter.toUpperCase()]
      Object.assign(g.player, { x: box.x - 0.92 * dx, z: box.z - 0.92 * dz, facing: Math.atan2(dx, dz) })
      g.aim = g.player.facing
      assert.ok(!blocked(g.player.x, g.player.z, g.doors), p.room + ' ' + letter)
      if (letter === letter.toUpperCase()) assert.equal(sweepParcel(g), true, p.room)
      else assert.equal(blowParcel(g, box, 'wind'), true, p.room)
      assert.notEqual(parcelAt(g, p).index, box.index, p.room + ' ' + letter)
    }
    assert.equal(g.changes[key(p)], 'done', p.room)
    assert.equal(g.hp, g.maxHp)
    assert.ok(g.dialogue)
    assert.equal(sweepParcel(g), false)
    assert.equal(blowParcel(g, parcelAt(g, p), 'wind'), false)
    assert.equal(parcelPrompt(g), null)
  }
})

test('no delivery before the prologue ends or during combat, and every unstamped position can be reset', () => {
  for (const p of parcels) {
    const g = open(p)
    Object.assign(g.player, p.note)
    g.complete = false
    assert.equal(parcelPrompt(g), null)
    assert.equal(sweepParcel(g), false)
    assert.equal(blowParcel(g, parcelAt(g, p), 'wind'), false)
    g.complete = true
    g.getPrompt().action()
    assert.ok(g.dialogue.lines.includes(p.memo))
    g.dialogue = null
    Object.assign(g.player, p.reset)
    for (let i = 0; i < p.cells.length; i++) {
      if ('#~*'.includes(p.cells[i])) continue
      g.changes[key(p)] = String(i)
      g.getPrompt().action()
      assert.equal(parcelAt(g, p).index, p.start)
    }
    Object.assign(g.player, { x: p.x - 0.8, z: p.z })
    assert.equal(blowParcel(g, parcelAt(g, p), 'fire'), false)
    if (!g.dead.length) continue
    g.dead = []
    assert.equal(sweepParcel(g), false)
    assert.equal(blowParcel(g, parcelAt(g, p), 'wind'), false)
  }
})

test('sweep and wind delivery callbacks award one stamina container every three signatures', () => {
  const g = open(parcels[0])
  g.dead = spawns.map((s) => s.id)
  g.element = 'wind'
  g.deliveries = 2
  const before = g.maxHp
  for (const [i, p] of parcels.entries()) {
    g.room = p.room
    for (const letter of routes[p.room]) {
      const box = parcelAt(g, p)
      const [dx, dz] = moves[letter.toUpperCase()]
      Object.assign(g.player, { x: box.x - 0.92 * dx, z: box.z - 0.92 * dz, swing: 0 })
      g.aim = Math.atan2(dx, dz)
      g.charge = 100
      if (letter === letter.toUpperCase()) g.sweep()
      else g.fling()
      for (let frame = 0; frame < 30 && g.player.swing > 0 && !g.dialogue; frame++) g.tick(1 / 60)
      assert.notEqual(parcelAt(g, p).index, box.index, p.room + ' ' + letter)
    }
    assert.equal(g.delivered, i + 1)
    assert.equal(g.maxHp, before + Math.floor((i + 1) / 3))
    assert.equal(g.hp, g.maxHp)
    assert.match(g.dialogue.lines.at(-1), /体力上限/)
    g.dialogue = null
  }
})
