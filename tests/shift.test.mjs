import test, { beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Shift } from '../src/game/shift.ts'
import { blocked, clearLine, distance } from '../src/game/collision.ts'
import { gates, intake, rotors, shortcut, souls, sources, stash, tool } from '../src/levels/layout.ts'

// Never touch a real browser or Node save slot.
const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
beforeEach(() => {
  const slots = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, value) },
  })
})
afterEach(() => {
  if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
  else delete globalThis.localStorage
})

const rotor = (id) => rotors.find((r) => r.id === id)
const offset = ({ x, z }, dx, dz) => ({ x: x + dx, z: z + dz })

function dismiss(game) {
  for (let i = 0; game.dialogue && i < 20; i++) game.advance()
  assert.equal(game.dialogue, null)
}

function start(resume = false) {
  const game = new Shift()
  game.begin(resume)
  dismiss(game)
  return game
}

function until(game, done, message) {
  // The budget prevents deadlocks. Completion depends on simulation state.
  for (let i = 0; i < 1200 && !done(); ++i) game.tick(1 / 60)
  assert.ok(done(), message)
}

function place(game, at) {
  assert.ok(!blocked(at.x, at.z, game.doors))
  Object.assign(game.player, { x: at.x, z: at.z })
  game.tick(1 / 60)
}

function walk(game, ...points) {
  for (const target of points) {
    const p = game.player
    const step = () => {
      game.dx = target.x - p.x
      game.dz = target.z - p.z
      return distance(p, target) < 0.11
    }
    until(game, step, `Cannot reach ${target.x}, ${target.z} from ${game.room}`)
    game.dx = game.dz = 0
  }
}

function swing(game, action = 'sweep') {
  game[action]()
  assert.ok(game.player.swing > 0)
  until(game, () => !game.player.swing, 'Mop swing never finished')
}

function deliver(game) {
  walk(game, offset(intake, 0, 1.2))
  game.interact()
  dismiss(game)
  assert.equal(game.carrying, false)
}

function openWest(game) {
  assert.equal(game.mode, 'idle')
  for (const [i, soul] of souls.entries()) {
    walk(game, soul)
    swing(game)
    assert.ok(game.carrying)
    assert.equal(game.doors.west, false)
    deliver(game)
    assert.equal(game.deliveries, i + 1)
    assert.equal(game.porter.alive, true)
    assert.equal(game.foreman.alive, false)
  }
  assert.equal(game.mode, 'blocked')
  assert.equal(game.doors.west, true)
}

function reachWorkshop(game) {
  openWest(game)
  walk(game, { x: -13, z: 0 }, rotor('stairs'))
  assert.equal(game.room, 'drain')
  assert.equal(game.isStuck('stairs'), true)
  swing(game)
  assert.equal(game.isStuck('stairs'), false)
  assert.equal(game.player.loaded, false)
  walk(game, { x: -16, z: -12 })
  assert.equal(game.room, 'tools')
}

function equip(game) {
  walk(game, tool)
  game.interact()
  dismiss(game)
  assert.ok(game.upgrade)
  walk(game, sources[0])
  swing(game)
  assert.ok(game.player.loaded)
}

test('full shift follows the connected route, repairs the pump and returns through the shortcut', () => {
  const game = start()
  reachWorkshop(game)
  equip(game)
  walk(game, offset(rotor('service'), -0.4, -1.25))
  swing(game, 'fling')
  assert.equal(game.player.loaded, false)
  assert.equal(game.doors.service, true)
  walk(game, { x: -11, z: -13 }, { x: 3, z: -13 }, shortcut)
  assert.equal(game.room, 'pump')
  game.interact()
  assert.equal(game.doors.shortcut, false)
  walk(game, rotor('pump'))
  swing(game)
  assert.equal(game.mode, 'fixed')
  assert.equal(game.foreman.alive, false)
  walk(game, shortcut)
  game.interact()
  assert.ok(game.doors.shortcut)
  walk(game, { x: 3, z: 0 })
  assert.equal(game.room, 'lobby')
  deliver(game)
  assert.equal(game.phase, 'end')
  assert.ok(game.complete && game.foreman.alive)
  assert.equal(game.bonus, false)
  assert.equal(game.doors.east, false)
  const saved = start(true)
  assert.ok(saved.complete && saved.foreman.alive && saved.doors.shortcut)
  assert.equal(saved.mode, 'fixed')
})

test('an unupgraded mop can knock a sludge creature onto the service brake', () => {
  const game = start()
  reachWorkshop(game)
  const brake = rotor('service')
  const enemy = game.enemies.find((e) => distance(e.home, brake) < 3)
  // Lure the creature in, circle past it during its wind-up and knock it east.
  walk(game, offset(brake, 0.6, 0))
  until(game, () => enemy.wind > 0, 'The workshop creature did not follow')
  walk(game, offset(brake, -1.47, 0))
  swing(game)
  assert.ok(enemy.alive)
  assert.equal(game.doors.service, false)
  swing(game)
  assert.ok(!enemy.alive)
  assert.ok(distance(enemy, brake) < 1)
  assert.ok(game.doors.service && game.isStuck('service'))
  assert.equal(game.upgrade, false)
  assert.equal(game.player.loaded, false)
  walk(game, { x: -5, z: -13 })
  assert.equal(game.room, 'pump')
  const saved = start(true)
  assert.ok(saved.doors.service)
  assert.equal(saved.enemies[game.enemies.indexOf(enemy)].alive, false)
})

test('locked gates block rolls and line of sight in both directions', () => {
  for (const gate of gates) {
    for (const sign of [-1, 1]) {
      const game = start()
      const dx = gate.side ? sign : 0
      const dz = gate.side ? 0 : sign
      const from = offset(gate, -dx, -dz)
      const to = offset(gate, dx, dz)
      place(game, from)
      assert.equal(clearLine(from, to, game.doors), false, gate.id)
      game.dx = dx
      game.dz = dz
      game.roll()
      assert.ok(game.player.roll > 0)
      until(game, () => !game.player.roll, gate.id)
      assert.ok(distance(game.player, from) < 1, gate.id)
    }
  }
})

test('the optional eastern loop grants one extra heart and unlocks the vault from inside', () => {
  const game = start()
  reachWorkshop(game)
  equip(game)
  walk(game, { x: -16, z: -12 }, { x: -16, z: 0 }, offset(rotor('east'), -1.25, 0))
  swing(game, 'fling')
  assert.equal(game.doors.east, true)
  walk(game, { x: 15, z: 0 }, { x: 15, z: -13 }, stash)
  assert.equal(game.room, 'vault')
  const initialHp = game.maxHp
  game.interact()
  dismiss(game)
  game.interact()
  assert.equal(game.maxHp, initialHp + 1)
  assert.ok(game.bonus)
  assert.equal(game.doors.back, false)
  walk(game, { x: 15, z: -13 }, { x: 11, z: -13 })
  game.interact()
  assert.equal(game.doors.back, true)
  walk(game, { x: 5, z: -13 })
  assert.equal(game.room, 'pump')
  const saved = start(true)
  assert.ok(saved.bonus && saved.doors.east && saved.doors.back)
  assert.equal(saved.maxHp, initialHp + 1)
  assert.ok(saved.visited.includes('cloister') && saved.visited.includes('vault'))
  // The vault route should let us finish with the workshop door still closed.
  walk(saved, rotor('pump'))
  swing(saved)
  walk(saved, shortcut)
  saved.interact()
  walk(saved, { x: 3, z: 0 })
  deliver(saved)
  assert.equal(saved.phase, 'end')
  assert.equal(saved.doors.service, false)
})

test('a fall and retry return the player to the lobby without resetting unlocked routes', () => {
  const game = start()
  openWest(game)
  walk(game, { x: -12, z: 0 })
  until(game, () => game.phase === 'down', 'Enemies never downed the player')
  assert.equal(game.hp, 0)
  game.retry()
  assert.equal(game.phase, 'play')
  assert.equal(game.room, 'lobby')
  assert.equal(game.hp, game.maxHp)
  assert.ok(game.porter.alive && game.doors.west)
  assert.equal(game.deliveries, 2)
  assert.equal(start(true).room, 'lobby')
})

test('resume preserves a carried badge, then a loaded mop and its usable charge', () => {
  const game = start()
  walk(game, souls[0])
  swing(game)
  const resumed = start(true)
  assert.equal(resumed.carrying, true)
  deliver(resumed)
  assert.equal(resumed.deliveries, 1)
  place(resumed, tool)
  resumed.interact()
  dismiss(resumed)
  place(resumed, sources[0])
  swing(resumed)
  resumed.setPhase('pause')
  const reloaded = start(true)
  assert.equal(reloaded.upgrade, true)
  assert.equal(reloaded.player.loaded, true)
  place(reloaded, offset(rotor('east'), -1.4, 0))
  swing(reloaded, 'fling')
  assert.equal(reloaded.doors.east, true)
  assert.equal(reloaded.player.loaded, false)
})

test('either badge can start the shift and a reload preserves the choice', () => {
  const game = start()
  walk(game, souls[1])
  swing(game)
  assert.equal(game.carrying, true)
  const resumed = start(true)
  assert.deepEqual(resumed.remainingSouls, [souls[0]])
  deliver(resumed)
  walk(resumed, souls[0])
  swing(resumed)
  deliver(resumed)
  assert.equal(resumed.mode, 'blocked')
  assert.deepEqual(resumed.remainingSouls, [])
})

test('mouse aim turns through a full circle independently of strafing', () => {
  const game = start()
  const p = game.player
  const z = p.z
  game.dx = -1
  for (let i = -12; i <= 12; i++) {
    game.aim = (i * Math.PI) / 12
    const x = p.x
    game.tick(1 / 60)
    assert.ok(p.x < x)
    assert.equal(p.z, z)
    assert.ok(Math.cos(p.facing - game.aim) > 0.99999)
  }
})

test('F hits the aimed enemy while strafing past a closer enemy behind the player', () => {
  const game = start()
  const [behind, ahead] = game.enemies
  Object.assign(behind, offset(game.player, -1.4, 0))
  Object.assign(ahead, offset(game.player, 1.8, 0))
  const initial = [behind.hp, ahead.hp]
  const z = game.player.z
  game.dz = -1
  game.aim = Math.PI / 2
  swing(game)
  assert.ok(game.player.z < z)
  assert.equal(behind.hp, initial[0])
  assert.ok(ahead.hp < initial[1])
})

function besideBrake(gap = 1.5) {
  const game = start()
  game.upgrade = true
  game.player.loaded = true
  place(game, offset(rotor('east'), -gap, 0))
  return game
}

test('Q keeps mouse direction and full range beside an off-axis brake, including zero yaw', () => {
  // Include throwing out of the brake's own collision radius.
  for (const [gap, angle] of [[1.5, 0], [1.5, -Math.PI / 3], [0.3, -Math.PI / 2]]) {
    const game = besideBrake(gap)
    game.aim = angle
    swing(game, 'fling')
    assert.equal(game.player.loaded, false)
    assert.equal(game.doors.east, false)
    assert.equal(game.spills.length, 1)
    const expected = offset(game.player, 3.65 * Math.sin(angle), 3.65 * Math.cos(angle))
    assert.ok(distance(game.spills[0], expected) < 0.01)
  }
})

test('Q can still hit a brake aimed at directly', () => {
  const game = besideBrake()
  game.aim = Math.PI / 2
  swing(game, 'fling')
  assert.ok(game.doors.east)
  assert.equal(game.spills.length, 0)
})

test('without mouse aim, movement sets facing and F and Q retain keyboard assistance', () => {
  const game = besideBrake()
  assert.equal(game.aim, null)
  game.dx = -1
  game.tick(1 / 60)
  game.dx = 0
  assert.ok(Math.sin(game.player.facing) < -0.99999)
  swing(game, 'fling')
  assert.ok(game.doors.east)

  const combat = start()
  const enemy = combat.enemies[0]
  Object.assign(enemy, offset(combat.player, 0, -1.6))
  const hp = enemy.hp
  swing(combat)
  assert.ok(enemy.hp < hp)
})
