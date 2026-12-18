import assert from 'node:assert/strict'
import test from 'node:test'
import { Shift } from '../src/game/shift.ts'
import { souls } from '../src/levels/layout.ts'

const oldKey = 'castle-nightshift.1'
const currentKey = 'castle-nightshift.2'

function storage(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const slots = new Map()
  const reads = []
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        reads.push(key)
        return slots.get(key) ?? null
      },
      setItem: (key, data) => slots.set(key, data),
      removeItem: (key) => slots.delete(key),
      clear: () => slots.clear(),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
    assert.ok(!reads.includes(oldKey), 'the retired slot must never be read')
  })
  return slots
}

function fresh(g) {
  assert.equal(g.phase, 'play')
  assert.equal(g.room, 'lobby')
  assert.equal(g.complete, false)
  assert.equal(g.carrying, false)
  assert.equal(g.deliveries, 0)
  assert.equal(g.has('glue'), false)
  assert.ok(!g.doors.west && !g.doors['lobby-bathB'])
  assert.deepEqual(g.visited, ['lobby'])
}

function saveWithBadge() {
  const g = new Shift()
  g.startGame()
  g.finishStory()
  Object.assign(g.player, souls[1])
  g.sweep()
  for (let i = 0; i < 60 && !g.carrying; ++i) g.tick(1 / 60)
  assert.ok(g.carrying)
  g.setPhase('pause')
  return g
}

test('first play waits for the story before creating a fresh save', (t) => {
  const slots = storage(t)
  const g = new Shift()
  g.startGame()
  assert.equal(g.phase, 'story')
  assert.equal(g.storyReplay, false)
  assert.equal(slots.size, 0)
  g.finishStory()
  fresh(g)
  assert.ok(slots.has(currentKey))
  const loaded = new Shift()
  loaded.startGame()
  fresh(loaded)
})

test('a finished .1 slot stays untouched when starting and resuming a .2 shift', (t) => {
  const slots = storage(t)
  const oldSave = JSON.stringify({
    x: 0.4,
    z: -0.7,
    doors: { west: true, stairs: true, service: true, shortcut: true },
    deliveries: 2,
    repaired: true,
    upgrade: true,
    complete: true,
    visited: ['lobby', 'west', 'drain', 'stairs', 'tools', 'service', 'pump', 'shortcut'],
    defeated: [true, false, true, false, false, false, false],
  })
  slots.set(oldKey, oldSave)
  const g = new Shift()
  g.startGame()
  assert.equal(g.phase, 'story')
  g.finishStory()
  fresh(g)
  g.setPhase('pause')
  g.startStory(false)
  g.finishStory()
  const loaded = new Shift()
  loaded.startGame()
  fresh(loaded)
  assert.equal(slots.get(oldKey), oldSave)
})

test('watching the story from the title never creates or replaces progress', (t) => {
  const slots = storage(t)
  const g = new Shift()
  g.startStory(true)
  g.finishStory()
  assert.equal(g.phase, 'title')
  assert.equal(slots.size, 0)
  saveWithBadge()
  const saved = slots.get(currentKey)
  g.startStory(true)
  assert.equal(g.phase, 'story')
  assert.ok(g.storyReplay)
  g.finishStory()
  assert.equal(g.phase, 'title')
  assert.equal(slots.get(currentKey), saved)
  g.startGame()
  assert.equal(g.phase, 'play')
  assert.ok(g.carrying)
  assert.equal(g.firstBadge, 1)
  assert.deepEqual(g.remainingSouls, [souls[0]])
})

test('a confirmed restart from pause plays the opening and replaces the previous shift', (t) => {
  const slots = storage(t)
  const g = saveWithBadge()
  const previous = slots.get(currentKey)
  g.startStory(false)
  assert.equal(g.phase, 'story')
  assert.equal(g.storyReplay, false)
  g.finishStory()
  fresh(g)
  assert.notEqual(slots.get(currentKey), previous)
  const loaded = new Shift()
  loaded.startGame()
  fresh(loaded)
})
