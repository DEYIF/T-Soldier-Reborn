import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Shift } from '../src/game/shift.ts'
import { blocked, distance } from '../src/game/collision.ts'
import { tubes } from '../src/game/hatches.ts'
import { crew } from '../src/game/crew.ts'
import { locks, nodes, seals } from '../src/levels/castle.ts'
import { intake, areaAt } from '../src/levels/layout.ts'

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
beforeEach(() => {
  const slots = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, value) },
  })
})
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'localStorage', original)
  else delete globalThis.localStorage
})

function afterPrologue() {
  const g = new Shift()
  g.startGame()
  g.finishStory()
  // Use the current game's hand-in and save format from the repaired pump onward.
  Object.assign(g, { deliveries: 2, firstBadge: 1, upgrade: true, repaired: true })
  Object.assign(g.doors, { west: true, stairs: true, service: true, shortcut: true })
  g.visited.push('west', 'drain', 'stairs', 'tools', 'service', 'pump', 'shortcut')
  g.spills.push({ x: -12, z: 0 })
  g.enemies[0].alive = g.enemies[2].alive = false
  g.player.loaded = true
  place(g, { x: intake.x, z: intake.z + 1.2 })
  g.interact()
  dismiss(g)
  assert.equal(g.phase, 'end')
  g.setPhase('play')
  return g
}
function resume() {
  const g = new Shift()
  g.startGame()
  assert.equal(g.phase, 'play')
  assert.equal(g.dialogue, null)
  return g
}
function place(g, { x, z }) {
  assert.ok(!blocked(x, z, g.doors))
  Object.assign(g.player, { x, z })
  g.tick(1 / 60)
  assert.equal(g.room, areaAt(x, z).id)
}
function until(g, done) {
  for (let i = 0; i < 900 && !done(); ++i) g.tick(1 / 60)
  assert.ok(done())
}
function use(g, action) {
  g[action]()
  assert.ok(g.player.swing > 0)
  until(g, () => !g.player.swing)
}
function dismiss(g) {
  for (let i = 0; g.dialogue && i < 12; i++) g.interact()
  assert.equal(g.dialogue, null)
}
function collect(g, n) {
  place(g, n)
  assert.equal(g.getPrompt()?.key, 'E')
  g.interact()
  dismiss(g)
  assert.ok(g.found.includes(n.id))
}

test('a completed prologue round-trips and restores access to the baths', () => {
  const game = afterPrologue()
  for (const g of [game, resume()]) {
    assert.equal(g.complete, true)
    assert.equal(g.finished, false)
    assert.equal(g.hp, g.maxHp)
    assert.ok(g.player.loaded && g.has('glue'))
    assert.ok(g.doors.shortcut && g.doors['lobby-bathB'])
    assert.ok(!g.doors.east && !g.doors['pump-coreK'])
    assert.ok(g.found.includes('station-lobby'))
    assert.equal(g.checkpoint, 'station-lobby')
    assert.equal(g.enemies[0].alive, false)
    assert.equal(g.enemies[1].alive, true)
    assert.equal(g.firstBadge, 1)
    assert.deepEqual(g.spills, [{ x: -12, z: 0 }])
    assert.equal(g.rescued, 0)
  }
  const loaded = resume()
  loaded.dz = 1
  until(loaded, () => loaded.room === 'bathB')
})

test('loading preserves low health, and a death returns to the station like a retry', () => {
  const g = afterPrologue()
  collect(
    g,
    nodes.find((n) => n.id === 'station-bathB'),
  )
  place(g, { x: -17.9, z: 1.5 })
  g.hp = 1
  g.setPhase('title')
  const low = resume()
  assert.equal(low.hp, 1)
  assert.equal(low.room, 'drain')
  until(low, () => low.phase === 'down')
  const loaded = resume()
  low.retry()
  for (const s of [loaded, low, resume()]) {
    assert.equal(s.deaths, low.deaths)
    assert.equal(s.hp, s.maxHp)
    assert.equal(s.room, 'bathB')
    assert.ok(s.doors.west)
  }
})

test('a fatal hit from a prologue monster counts once, including after reload', () => {
  const g = afterPrologue()
  place(g, { x: -17.9, z: 1.5 })
  g.hp = 1
  until(g, () => g.phase === 'down')
  assert.equal(g.deaths, 1)
  assert.equal(resume().deaths, 1)
})

test('the mill shortcut can only unlatch from inside the boss room', () => {
  const g = afterPrologue()
  const gate = locks.find((l) => [l.room, l.to].sort().join('/') === 'millB/millF')
  for (const [z, open] of [
    [gate.z + 1, false],
    [gate.z - 1, true],
  ]) {
    place(g, { x: gate.x, z })
    assert.equal(g.getPrompt()?.key, 'E')
    g.interact()
    assert.equal(Boolean(g.doors[gate.id]), open)
  }
})

test('the bath boss cannot be damaged for free from the connecting passage', () => {
  const g = afterPrologue()
  collect(
    g,
    nodes.find((n) => n.kind === 'skill' && n.data === 'water'),
  )
  g.select('water')
  g.doors['bathL-bathK'] = true
  place(g, { x: 6.6, z: 70 })
  assert.equal(g.room, 'bathL-bathK')
  const boss = g.combat.foes.find((f) => f.boss && f.zone === 'bath')
  g.aim = -Math.PI / 2
  use(g, 'fling')
  assert.equal(boss.hp, boss.maxHp)
  place(g, { x: 5.9, z: 70 })
  use(g, 'fling')
  assert.ok(boss.hp < boss.maxHp)
})

function handIn(g) {
  place(g, { x: intake.x, z: intake.z + 1.2 })
  g.interact()
  assert.ok(g.dialogue)
  const lines = [...g.dialogue.lines]
  dismiss(g)
  assert.ok(g.finished && g.finishTime > 0)
  assert.equal(g.phase, 'end')
  return lines
}

test('free exploration after the ordinary ending can complete the 14-person roster and change the ending', () => {
  const g = afterPrologue()
  const friends = nodes.filter((n) => n.kind === 'friend')
  assert.equal(friends.length, 14)
  // Start from the final hand-in with one of the optional rescues outstanding.
  g.crests = [...Object.keys(seals), 'core']
  for (const n of friends.slice(1)) collect(g, n)
  assert.equal(g.rescued, 13)
  const ordinary = handIn(g)
  assert.equal(g.signedIn, 13)
  const firstTime = g.finishTime
  g.setPhase('play')
  collect(g, friends[0])
  const full = resume()
  assert.equal(full.rescued, 14)
  assert.equal(full.signedIn, 13)
  assert.ok(full.goal.includes('再交'))
  assert.notDeepEqual(handIn(full), ordinary)
  assert.equal(full.signedIn, 14)
  assert.equal(full.finishTime, firstTime)
})

test('rescued staff return to distinct reachable jobs in the six original rooms', () => {
  const g = afterPrologue()
  assert.equal(crew.length, 14)
  assert.equal(new Set(crew.map((c) => c.room)).size, 6)
  for (const c of crew)
    collect(
      g,
      nodes.find((n) => n.id === c.id),
    )
  const back = resume()
  for (const c of crew) {
    place(back, c)
    assert.equal(back.getPrompt()?.label, '和' + c.name + '说话')
    back.interact()
    assert.equal(back.dialogue.lines[0], c.line)
    dismiss(back)
  }
})

test('the optional passages cannot bypass the prologue', () => {
  const g = new Shift()
  g.begin()
  dismiss(g)
  // Even a restored tool must not silently skip the opening objective.
  collect(
    g,
    nodes.find((n) => n.kind === 'skill' && n.data === 'lamp'),
  )
  for (const t of tubes) {
    const entry = [t.a, t.b].find((p) => p.room === 'lobby')
    if (!entry) continue
    place(g, entry)
    use(g, 'sweep')
    g.interact()
    assert.equal(g.room, 'lobby')
    assert.ok(!g.changes[t.id])
  }
})

test('an optional passage requires discovery and remains usable in both directions after reload', () => {
  const g = afterPrologue()
  const t = tubes[0]
  collect(
    g,
    nodes.find((n) => n.kind === 'skill' && n.data === 'water'),
  )
  place(g, t.a)
  use(g, 'sweep')
  assert.ok(!g.changes[t.id])
  g.aim = 0
  use(g, 'fling')
  assert.equal(g.changes[t.id], 'wet')
  use(g, 'sweep')
  assert.equal(g.changes[t.id], 'open')
  assert.equal(g.getPrompt()?.key, 'E')
  g.interact()
  assert.equal(g.room, t.b.room)
  assert.ok(g.visited.includes(t.b.room))
  const restored = resume()
  assert.equal(restored.room, t.b.room)
  restored.interact()
  assert.equal(restored.room, t.a.room)
  assert.ok(distance(restored.player, t.a) < 0.01)
})

test('all optional routes land on traversable tiles and the last one respects seal progression', () => {
  const g = afterPrologue()
  collect(
    g,
    nodes.find((n) => n.kind === 'skill' && n.data === 'lamp'),
  )
  const late = tubes.find((t) => [t.a, t.b].some((p) => p.room.startsWith('core')))
  place(
    g,
    [late.a, late.b].find((p) => p.room === 'lobby'),
  )
  use(g, 'sweep')
  assert.ok(!g.changes[late.id])
  g.crests = Object.keys(seals)
  for (const t of tubes) {
    place(g, t.a)
    use(g, 'sweep')
    g.interact()
    assert.equal(g.room, t.b.room)
    assert.ok(!blocked(g.player.x, g.player.z, g.doors))
    g.interact()
    assert.equal(g.room, t.a.room)
    assert.ok(!blocked(g.player.x, g.player.z, g.doors))
  }
})
