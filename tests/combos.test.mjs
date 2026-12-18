import assert from 'node:assert/strict'
import test from 'node:test'
import { Shift } from '../src/game/shift.ts'
import { nodes, terrainAt, locks, roomById } from '../src/levels/castle.ts'
import { intake } from '../src/levels/layout.ts'

function afterPrologue() {
  const g = new Shift()
  g.save = () => {}
  g.begin()
  // Stage the return to the hopper. The real hand-in opens the south door.
  Object.assign(g, { deliveries: 2, upgrade: true, repaired: true })
  Object.assign(g.doors, { west: true, stairs: true, service: true, shortcut: true })
  g.visited.push('west', 'drain', 'stairs', 'tools', 'service', 'pump', 'shortcut')
  Object.assign(g.player, { x: intake.x, z: intake.z + 1.2 })
  g.interact()
  while (g.dialogue) g.advance()
  assert.equal(g.phase, 'end')
  g.setPhase('play')
  return g
}

function setup(room, ...skills) {
  const g = afterPrologue()
  const spot = roomById[room]
  Object.assign(g.player, { x: spot.x, z: spot.z })
  g.room = room
  g.dead.push(...g.combat.foes.filter((f) => f.room === room).map((f) => f.id))
  for (const s of skills) g.found.push(nodes.find((n) => n.kind === 'skill' && n.data === s).id)
  return g
}
function step(g, seconds = 0.36) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) g.tick(1 / 60)
}
function aim(g, el, point) {
  g.select(el)
  g.aim = Math.atan2(point.x - g.player.x, point.z - g.player.z)
  g.fling()
  assert.ok(g.player.swing)
  step(g)
}
const relayDoor = (room) => locks.find((l) => l.rule === 'relay' && l.room === room).id

test('the workshop route unlocks the south door and leaves both optional branches intact', () => {
  const g = afterPrologue()
  assert.ok(g.doors['lobby-bathB'] && g.complete && g.has('glue') && g.doors.shortcut)
  assert.ok(!g.has('water') && !g.doors.east && !g.doors.back && !g.bonus)
  assert.equal(g.visited.filter((id) => ['tools', 'lobby', 'drain', 'pump'].includes(id)).length, 4)
})

test('three ringing forks can time out, then be played in any order from the center', () => {
  const g = setup('mineG', 'echo')
  const forks = nodes.filter((n) => n.room === 'mineG' && n.kind === 'relay')
  aim(g, 'echo', forks[1])
  assert.ok(g.ringing > 7)
  step(g, 8.1)
  assert.equal(g.ringing, 0)
  assert.ok(!g.found.includes(forks[1].id))
  for (const i of [2, 1, 0]) aim(g, 'echo', forks[i])
  assert.ok(g.doors[relayDoor(g.room)])
  assert.equal(g.ringing, 0)
  step(g, 9)
  assert.ok(forks.every((n) => g.found.includes(n.id)))
})

test('the iron bucket can sound three forks in one strike', () => {
  const g = setup('mineG', 'slam')
  g.action('slam')
  assert.ok(g.doors[relayDoor(g.room)])
  assert.equal(g.charge, 54)
  assert.equal(g.ringing, 0)
})

test('two electrodes in one wet trail share a spark shot fired across the trail', () => {
  const g = setup('stormA', 'spark', 'water')
  const [first, second, third] = nodes.filter((n) => n.room === g.room && n.kind === 'relay')
  aim(g, 'water', first)
  Object.assign(g.player, { x: second.x, z: second.z - 1.4 })
  aim(g, 'water', third)
  assert.ok(g.found.includes(first.id) && !g.found.includes(second.id) && !g.found.includes(third.id))
  Object.assign(g.player, { x: second.x - 2, z: second.z + 2 })
  g.aim = Math.PI / 2
  g.select('spark')
  g.fling()
  assert.ok(g.found.includes(second.id) && g.found.includes(third.id))
  assert.ok(g.doors[relayDoor(g.room)])
})

test('water can be recovered, evaporates, and a mineral pool can freeze then melt', () => {
  const g = setup('bathF', 'water', 'frost', 'fire')
  const pool = terrainAt(g.room).find((t) => t.kind === 'pool')
  g.player.x -= 2
  aim(g, 'water', pool)
  const n = g.water.length
  assert.ok(n > 2)
  const initial = g.charge
  g.sweep()
  step(g, 0.15)
  assert.ok(g.water.length < n && g.water.length > 0)
  assert.ok(g.charge >= initial + 12)
  step(g, 12)
  assert.equal(g.water.length, 0)
  aim(g, 'frost', pool)
  assert.equal(g.fieldKind(pool), 'ice')
  aim(g, 'fire', pool)
  assert.equal(g.fieldKind(pool), 'pool')
})

test('purple residue safely covers spike tiles', () => {
  const g = setup('mineE')
  const t = terrainAt(g.room).find((t) => t.kind === 'spike')
  g.player.z = t.z
  g.player.x = t.x - 3.65
  g.aim = Math.PI / 2
  g.player.loaded = true
  g.fling()
  assert.equal(g.fieldKind(t), 'clear')
  Object.assign(g.player, { x: t.x, z: t.z })
  step(g, 2)
  assert.equal(g.hp, g.maxHp)
})
