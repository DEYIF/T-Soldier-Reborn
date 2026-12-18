import test from 'node:test'
import assert from 'node:assert/strict'
import { Shift } from '../src/game/shift.ts'
import { fixtures, roomById, terrainAt } from '../src/levels/castle.ts'
import { hitTrap, reach, traps, trapPose, updateTraps } from '../src/game/traps.ts'

function placed(t, time) {
  const g = new Shift()
  g.phase = 'play'
  g.room = t.room
  g.time = time
  const pos = trapPose(t, time)
  Object.assign(g.player, { x: pos.x, z: pos.z })
  return g
}

test('moving devices leave every doorway clear and avoid stations, guardians and existing obstacles', () => {
  assert.equal(new Set(traps.map((t) => t.room)).size, traps.length)
  for (const t of traps) {
    const r = roomById[t.room]
    assert.ok(r && r.zone !== 'hub')
    const rx =
      t.kind === 'brush' && !t.vertical
        ? 2 + reach.brush
        : t.kind === 'belt' && t.vertical
          ? 0.76
          : reach[t.kind]
    const rz =
      t.kind === 'brush' && t.vertical
        ? 2 + reach.brush
        : t.kind === 'belt' && !t.vertical
          ? 0.76
          : reach[t.kind]
    assert.ok(t.x - rx > r.x0 + 0.5 && t.x + rx < r.x1 - 0.5, t.id)
    assert.ok(t.z - rz > r.z0 + 0.5 && t.z + rz < r.z1 - 0.5, t.id)
    for (const f of fixtures(t.room)) {
      assert.ok(!['boss', 'station', 'relay'].includes(f.kind), f.id)
      assert.ok(Math.abs(t.x - f.x) > rx + 0.4 || Math.abs(t.z - f.z) > rz + 0.4, f.id)
    }
    for (const f of terrainAt(t.room)) {
      assert.ok(Math.abs(t.x - f.x) > rx + f.w / 2 || Math.abs(t.z - f.z) > rz + f.d / 2, t.id)
    }
  }
})

test('each device warns before activation, affects its live footprint and can be rolled through', () => {
  for (const t of traps) {
    for (const [time, rolling] of [
      [1.65, false],
      [2.75, true],
      [2.75, false],
    ]) {
      const g = placed(t, time)
      const p = { ...g.player }
      if (rolling) g.player.roll = 0.6
      const pose = trapPose(t, time)
      assert.equal(pose.warning, time === 1.65)
      assert.equal(pose.active, time === 2.75)
      updateTraps(g, 1 / 60)
      const moved = Math.hypot(g.player.x - p.x, g.player.z - p.z) > 0
      const hit = pose.active && !rolling
      assert.equal(g.hp, hit && t.kind !== 'belt' ? 4 : 5, t.id)
      assert.equal(moved, hit && t.kind === 'belt', t.id)
    }
  }
})

test('the moving arc and brush leave the previous position safe', () => {
  for (const t of traps.filter((t) => ['brush', 'arc'].includes(t.kind))) {
    const g = placed(t, 2.2)
    if (t.kind === 'arc') g.player.x += 1.5
    g.time = 3.42
    updateTraps(g, 1 / 60)
    assert.equal(g.hp, 5, t.id)
  }
})

test('countering a device is local, permanent, persisted, and idempotent', () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const slots = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => slots.get(k) ?? null, setItem: (k, v) => slots.set(k, v) },
  })
  try {
    for (const t of traps) {
      const g = placed(t, 2.4)
      const counter = { brush: 'water', vent: 'water', arc: 'spark', belt: 'wind' }[t.kind]
      const p = { ...g.player }
      let changes = 0
      g.onChange = () => {
        changes++
      }
      assert.equal(hitTrap(g, p, 'echo'), false)
      assert.equal(hitTrap(g, { x: t.x + 5, z: t.z }, counter), false)
      assert.equal(hitTrap(g, p, counter), true)
      assert.ok(changes > 0)
      assert.equal(hitTrap(g, t, counter), false)
      const restored = new Shift()
      restored.begin(true)
      assert.equal(restored.changes['trap:' + t.id], 'clear')
      updateTraps(restored, 1 / 60)
      assert.equal(restored.hp, 5)
      assert.equal(restored.player.x, p.x)
      assert.equal(restored.player.z, p.z)
    }
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    else delete globalThis.localStorage
  }
})
