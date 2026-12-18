import {
  locks,
  nodes,
  patterns,
  zones,
  skills,
  elements,
  terrainAt,
  type Element,
  type Fixture,
  type Lock,
  type Terrain,
  type Zone,
} from '../levels/castle.ts'
import type { Shift, Prompt } from './shift.ts'
import { blocked, distance, clearLine, move } from './collision.ts'
import { sound } from './audio.ts'
import { rinse } from './hatches.ts'
import { hitTrap, updateTraps } from './traps.ts'
import { blowParcel } from './parcels.ts'
import type { Point } from '../levels/layout.ts'

const hints: Record<Zone, [string, string]> = {
  hub: [
    '从大厅南门去月泉浴场',
    '泵房北面的总闸要七枚复生印。南门已开，先到浴场前台，东边的水池藏着涌泉刷。',
  ],
  bath: [
    '找到泡沫王座',
    '东边浴池领涌泉刷，沿鲸鱼喷泉往南走。用水甩向高温闸门，再冲洗东溢洪道的两台检修台。',
  ],
  forge: [
    '接近厨房的领班',
    '从西溢洪道北上洗衣转盘，再往西冲掉高温门。去厨师长宿舍领炉芯灯，从试火间向东到木炭坡，北上值夜窗口，再往西到红铜灶台。',
  ],
  garden: ['找到食虫礼堂', '从玻璃水槽往东，绕过青苔回梯去酸橙苗圃取柠酸瓶。溶解东边的锈栓，穿过菌丝渠。'],
  mine: [
    '让空心矿石唱歌',
    '从排烟井北上，去矿轨终点领空响铃。朝三座音叉各敲一次，或试试厨房找到的铸铁桶底。',
  ],
  mill: ['从织厂背面接近风箱', '露珠大棚北边是送风平台。找到绞盘露台的风琴杆，沿下层绕到次品仓。'],
  ice: ['解冻霜糖王庭', '从废票亭往北，沿冰窖南边往西，到退货坡再往北去冷风机房领霜绒套。留意冰面的惯性。'],
  storm: ['让钟楼再响一次', '从次品仓北上，在上弦室领引雷针。先绕到西北角，给钟台的联锁送电。'],
  core: [
    '找回两张底片',
    '开总闸后到缺勤登记处，去西北角和东北角接白纸和档案员。在漂白中枢完成最后的联锁。',
  ],
}
export function guide(g: Shift, detail = false) {
  const want = (z: Zone) => hints[z][detail ? 1 : 0]
  if (g.finished)
    return g.signedIn === followers.length
      ? '全员到齐 · 自由巡查'
      : g.rescued === followers.length
        ? '人齐了 · 回大厅再交一次班'
        : '找回失踪工友，再到大厅交班'
  if (g.crests.includes('core')) return '回大厅的回收斗交班'
  if (!g.crests.includes('bath')) return want(g.zone === 'hub' ? 'hub' : 'bath')
  if (g.crests.length >= 7) return g.zone === 'core' ? want('core') : '七印齐全 · 去回流泵房北门'
  const west: Zone[] = ['forge', 'mine', 'ice'],
    east: Zone[] = ['garden', 'mill', 'storm']
  const w = west.find((z) => !g.crests.includes(z)),
    e = east.find((z) => !g.crests.includes(z))
  const next = west.includes(g.zone) ? w : east.includes(g.zone) ? e : undefined
  if (next) return want(next)
  if (w && e)
    return detail ? want(w) + '\n' + want(e) : '西线 · ' + zones[w].name + '　东线 · ' + zones[e].name
  return want(w ?? e!)
}
export function unlocked(g: Shift) {
  for (const l of locks) {
    const ok =
      (l.rule === 'start' && g.complete) ||
      (l.rule === 'all' && g.crests.length >= 7) ||
      (l.rule.startsWith('seal:') && g.crests.includes(l.rule.slice(5) as Zone))
    if (ok) g.doors[l.id] = true
  }
}
export const followers = nodes.filter((n) => n.kind === 'friend')
export function finish(g: Shift) {
  if (!g.finished) g.finishTime = g.time
  g.finished = true
  g.signedIn = g.rescued
  sound.victoryFanfare()
  g.talk(
    '清晨六点 · 最后一张工单',
    '回收斗吐出了一张纸。上面写着：「积压工单已清零。员工人数……正在重新点名。」',
    g.rescued === followers.length
      ? '一个都没少。豆丁刚想说两句，所有人就把他连同桶仔一起抬上了末班车。'
      : '还有几副空碗。桶仔把灯留着。下次出发，沿地图上的岔路找找他们。',
  )
  if (g.dialogue) g.dialogue.onClose = () => g.setPhase('end')
  g.progress()
}
export function unlock(g: Shift, l: Lock) {
  if (g.doors[l.id]) return
  g.doors[l.id] = true
  sound.healChime()
  g.burst(l)
  g.note(l.rule === 'lever' ? '插销抽开了，这条路以后可以直走。' : l.label + ' · 已解除')
  g.progress()
}
export const relayNodes = (room: string) => nodes.filter((n) => n.kind === 'relay' && n.room === room)
export function relay(g: Shift, n: Fixture, el: Element) {
  const pat = patterns[n.room],
    seq = relayNodes(n.room)
  if (g.found.includes(n.id)) return
  if (n.room === 'coreE' && !(g.found.includes('friend-coreA') && g.found.includes('friend-coreC'))) {
    g.note('先从西北、东北救回白纸与档案员。')
    return
  }
  const next = seq.find((item) => !g.found.includes(item.id))
  if (n.data !== el || (!pat.timed && n !== next)) {
    g.note('第 ' + (seq.indexOf(next!) + 1) + ' 台 · ' + skills.find((s) => s.id === next?.data)?.name)
    return
  }
  if (pat.timed && !g.ringing) g.ringing = 8
  g.found.push(n.id)
  sound.cleanPop()
  g.burst(n)
  if (seq.every((item) => g.found.includes(item.id))) {
    g.ringing = 0
    const l = locks.find((l) => l.rule === 'relay' && l.room === n.room)
    if (l) unlock(g, l)
  } else g.progress()
}
function frontOf(g: Shift, l: Lock) {
  return (g.player.x - l.x) * l.dx + (g.player.z - l.z) * l.dz < 0
}
const matches: Record<string, string[]> = {
  glue: ['glue', 'frost'],
  water: ['water', 'frost'],
  fire: ['fire'],
  wind: ['wind'],
  acid: ['acid'],
  spark: ['spark'],
  echo: ['echo'],
  frost: ['frost'],
}
export function strikeLock(g: Shift, l: Lock, el: Element) {
  if (!g.doors[l.id] && matches[l.rule]?.includes(el)) unlock(g, l)
}
function checkDoor(g: Shift, l: Lock) {
  if (l.rule === 'lever') {
    if (frontOf(g, l)) unlock(g, l)
    else g.note('插销在对面，得从另一边绕过来。')
  } else if (l.rule === 'relay')
    g.talk(l.label, patterns[l.room].hint, '可以直接甩向检修台。靠近按 E，也能用当前工具操作。')
  else if (l.rule === 'battle') {
    if (g.combat.busy(g)) g.note('隔离警报未解除。清掉附近的污泥怪。')
    else unlock(g, l)
  } else if (l.rule === 'all') g.note('需要七枚复生印 · 已取得 ' + g.crests.length + ' 枚')
  else if (l.rule.startsWith('seal:')) g.note('守卫还在运转。先取得' + l.label + '。')
  else if (l.rule === 'start') g.note('压力过高。先把两位门卫送回复生舱，疏通回流泵。')
  else {
    const s = skills.find((s) => s.id === l.rule)!
    g.note(
      g.has(s.id)
        ? matches[s.id]
          ? '滚轮切换到' + s.name + '，对准这里点右键。'
          : '试试用 ' + s.key + ' ' + s.name
        : '门上刻着「' + s.name + '」',
    )
  }
}
function useNode(g: Shift, n: Fixture) {
  if (n.kind === 'station') {
    if (!g.found.includes(n.id)) g.found.push(n.id)
    g.checkpoint = n.id
    g.hp = g.maxHp
    g.charge = 100
    g.invulnerable = 1.6
    sound.healChime()
    g.burst(n)
    g.note('已休整 · M 地图可前往已点亮的站点')
  } else if (n.kind === 'relay') {
    if (g.has(g.element)) relay(g, n, g.element)
    else g.note(patterns[n.room].hint)
    return
  } else if (n.kind === 'post') {
    g.note('朝金环按 X，卷索会把你拉过去。')
    return
  } else if (n.kind === 'source') {
    g.sweep()
    return
  } else {
    if (!g.found.includes(n.id)) g.found.push(n.id)
    if (n.kind === 'skill') {
      const s = skills.find((s) => s.id === n.data)!
      if (elements.includes(n.data as Element)) g.element = n.data as Element
      sound.chestFanfare()
      g.charge = 100
      g.talk('领到 ' + s.name + ' · ' + (elements.includes(n.data as Element) ? '右键使用' : s.key), s.desc)
    } else if (n.kind === 'heart') {
      g.hp = g.maxHp
      sound.healChime()
      g.note('扩容饭盒 · 体力上限 +1')
    } else if (n.kind === 'friend') {
      g.hp = Math.min(g.hp + 2, g.maxHp)
      sound.healChime()
      g.talk(n.label + ' · 已接回 ' + g.rescued + ' / ' + followers.length, n.data)
    } else g.talk(n.label, n.data)
    g.burst(n, '#ffce6c')
  }
  g.progress()
}
export function nearby(g: Shift): Prompt | null {
  const p = g.player
  let n: Fixture | undefined,
    d = 1.62
  for (const v of nodes) {
    if (v.kind === 'boss' || (v.room === 'lobby' && !g.complete) || Math.abs(p.x - v.x) > 2) continue
    if (v.kind !== 'station' && v.kind !== 'letter' && g.found.includes(v.id)) continue
    const dist = distance(v, p)
    if (dist < d && clearLine(p, v, g.doors)) {
      d = dist
      n = v
    }
  }
  if (n) {
    const code = n.kind === 'source' ? 'F' : 'E'
    const label =
      n.kind === 'relay'
        ? n.label + ' · ' + skills.find((s) => s.id === n?.data)?.name
        : n.kind === 'station'
          ? g.found.includes(n.id)
            ? '在此休整'
            : '点亮维修站'
          : n.kind === 'friend'
            ? '接回 ' + n.label
            : n.label
    return { key: code, label, action: () => useNode(g, n) }
  }
  const l = locks.find((l) => !g.doors[l.id] && distance(l, p) < 2.42)
  if (l)
    return {
      key: 'E',
      label: l.rule === 'lever' && frontOf(g, l) ? '拔出插销' : l.label,
      action: () => checkDoor(g, l),
    }
  return null
}
export function transfer(g: Shift, n: Fixture) {
  const p = g.player
  Object.assign(p, { x: n.x, z: n.z, y: 0, roll: 0, swing: 0, hurt: 0, move: 0 })
  g.room = n.room
  if (!g.visited.includes(n.room)) g.visited.push(n.room)
  g.invulnerable = 2
  g.charge = 100
  g.hp = g.maxHp
  g.checkpoint = n.id
  g.iceX = 0
  g.iceZ = 0
  g.combat.reset()
}
export function fieldStep(g: Shift, dt: number) {
  updateTraps(g, dt)
  if (g.water.length) {
    if (g.water.some((drop) => drop.until <= g.time || drop.room !== g.room)) {
      g.water = g.water.filter((drop) => drop.until > g.time && drop.room === g.room)
    }
    for (const f of g.combat.nearby) {
      if (f.room === g.room && g.water.some((d) => distance(d, f) < 0.63)) f.wet = Math.max(f.wet, 1.5)
    }
  }
  const p = g.player
  let speed = 1
  if (g.ringing) {
    const last = Math.ceil(g.ringing)
    g.ringing = Math.max(0, g.ringing - dt)
    if (Math.ceil(g.ringing) !== last) g.onChange()
    if (!g.ringing) {
      const ids = relayNodes('mineG').map((t) => t.id)
      g.found = g.found.filter((s) => !ids.includes(s))
      g.note('余音散去了。再敲一次，或用 R 同时敲响。')
    }
  }
  for (const t of terrainAt(g.room)) {
    if (Math.abs(p.x - t.x) > t.w / 2 || Math.abs(p.z - t.z) > t.d / 2) continue
    const k = g.fieldKind(t)
    if (k === 'ice' && !g.has('dash')) {
      g.iceX += dt * 6 * (g.dx - g.iceX)
      g.iceZ += dt * 6 * (g.dz - g.iceZ)
      move(p, g.iceX * dt * 3, g.iceZ * dt * 3, g.doors)
      speed = 0.68
    } else if (k === 'pool' || k === 'fog') speed = 0.55
    if (!p.roll && ['spike', 'flame', 'arc', 'vine'].includes(k)) g.damage(1)
  }
  return speed
}

// A trail lasts for this visit only. Walls and sealed doors separate circuits.
function wet(g: Shift, point: Point) {
  const hit = g.water.find((w) => w.room === g.room && distance(w, point) < 0.36)
  if (hit) hit.until = g.time + 12
  else {
    if (g.water.length >= 80) g.water.shift()
    g.water.push({ ...point, until: g.time + 12, room: g.room })
  }
}
export function absorb(g: Shift) {
  const count = g.water.length
  if (!count) return
  g.water = g.water.filter((d) => distance(g.player, d) > 1.85 || !clearLine(g.player, d, g.doors))
  if (g.water.length !== count) {
    g.charge = Math.min(100, g.charge + 12)
    g.burst(g.player, '#5cdfff')
    g.onChange()
  }
}
function conduct(g: Shift, p: Point) {
  const seed = g.water.find((w) => w.room === g.room && distance(w, p) < 0.65 && clearLine(w, p, g.doors))
  if (!seed) return
  const chain = new Set([seed])
  for (const drop of chain) {
    for (const n of g.water) {
      if (n.room !== g.room || chain.has(n) || distance(drop, n) > 1.13 || !clearLine(drop, n, g.doors))
        continue
      chain.add(n)
    }
    hitTrap(g, drop, 'spark')
    g.burst(drop, '#ffe256')
  }
  const onLine = (n: Point) => [...chain].some((d) => distance(d, n) < 1.06 && clearLine(d, n, g.doors))
  for (const l of locks) if (l.rule === 'spark' && onLine(l)) strikeLock(g, l, 'spark')
  for (const n of relayNodes(g.room)) {
    if (n.data === 'spark' && !g.found.includes(n.id) && onLine(n)) relay(g, n, 'spark')
  }
  g.water = g.water.filter((w) => !chain.has(w))
}

export function glueAt(g: Shift, point: { x: number; z: number }) {
  for (const t of terrainAt(g.room)) {
    if (Math.abs(point.x - t.x) <= t.w / 2 && Math.abs(point.z - t.z) <= t.d / 2) react(g, t, 'glue')
  }
}
function react(g: Shift, t: Terrain, el: Element) {
  const kind = g.fieldKind(t)
  let next = ''
  if (
    (kind === 'flame' && (el === 'water' || el === 'frost')) ||
    (kind === 'vine' && (el === 'fire' || el === 'acid')) ||
    (kind === 'fog' && el === 'wind') ||
    (kind === 'arc' && el === 'frost') ||
    (kind === 'spike' && el === 'glue')
  )
    next = 'clear'
  if (kind === 'ice' && el === 'fire') next = 'pool'
  if (kind === 'pool' && el === 'frost') next = 'ice'
  if (kind === 'pool' && el === 'spark') {
    next = 'arc'
    g.combat.pulse(g, t, 4.5, 'spark')
    for (const l of locks) if (distance(l, t) < 6) strikeLock(g, l, 'spark')
  }
  if (next) {
    g.changes[t.id] = next
    g.burst(t)
    g.onChange()
  }
}
export const skillColor = (el: string) => skills.find((s) => s.id === el)?.color ?? '#ffe8a3'
function spend(g: Shift, n: number) {
  if (g.charge < n) {
    g.note('等拖把蓄满一点再来。')
    return false
  }
  g.charge -= n
  g.onChange()
  return true
}
export function cast(g: Shift) {
  const el = g.element,
    p = g.player
  if (!g.has(el) || !spend(g, 22)) return
  const candidates = [
    ...nodes.filter((n) => n.kind === 'relay' && !g.found.includes(n.id) && n.data === el),
    ...locks.filter((l) => !g.doors[l.id] && matches[l.rule]?.includes(el)),
  ]
  const facing =
    candidates.filter((n) => distance(n, p) < 6.8).sort((a, b) => distance(a, p) - distance(b, p))[0] ??
    g.combat.nearest(g, 6)
  p.facing = g.aim ?? (facing ? Math.atan2(facing.x - p.x, facing.z - p.z) : p.facing)
  p.swing = 1
  const tint = skillColor(el)
  const end = { x: p.x, z: p.z }
  const dx = Math.sin(p.facing) * 0.18,
    dz = Math.cos(p.facing) * 0.18
  sound.mopSweep()
  for (let i = 0; i < 36; i++) {
    if (blocked(end.x + dx, end.z + dz, g.doors, 0.09)) break
    end.x += dx
    end.z += dz
    if (i % 5 === 0) g.burst(end, tint)
    if (el === 'water' && i % 4 === 0) wet(g, end)
    if (el === 'spark' && g.water.length) conduct(g, end)
    rinse(g, end, el)
    if (hitTrap(g, end, el)) break
    if (blowParcel(g, end, el)) break
    const lock = locks.find((l) => !g.doors[l.id] && matches[l.rule] && distance(l, end) < 1.1)
    if (lock) {
      strikeLock(g, lock, el)
      break
    }
    const relayPoint = nodes.find(
      (n) => n.kind === 'relay' && !g.found.includes(n.id) && distance(n, end) < 0.82,
    )
    if (relayPoint && !(el === 'water' && relayPoint.data === 'spark')) {
      relay(g, relayPoint, el)
      break
    }
    for (const t of terrainAt(g.room)) {
      if (Math.abs(end.x - t.x) < t.w / 2 && Math.abs(end.z - t.z) < t.d / 2) react(g, t, el)
    }
    if (g.combat.splash(g, end, el)) break
    const foe = g.enemies.find((e) => e.alive && distance(e, end) < 0.7)
    if (foe) {
      foe.alive = false
      g.spill(foe)
      break
    }
    const brake = el === 'frost' && g.freezeBrake(end)
    if (brake) break
  }
  g.burst(end, tint)
}
export function action(g: Shift, id: string) {
  const p = g.player
  if (g.phase !== 'play' || g.dialogue || p.roll || p.swing || !g.has(id)) return
  if (id === 'slam' || id === 'guard') {
    const guard = id === 'guard'
    if (!spend(g, guard ? 55 : 46)) return
    const r = guard ? 2.9 : 4.2
    p.swing = 1
    g.combat.pulse(g, p, r, guard ? 'wind' : 'echo')
    g.shake = 0.2
    if (guard) g.invulnerable = 2.1
    for (let i = 0; i < 14; i++)
      g.burst({ x: p.x + Math.sin(i * 0.45) * r, z: p.z + Math.cos(i * 0.45) * r }, skillColor(id))
    if (!guard) {
      for (const l of locks) if (distance(l, p) < r && ['slam', 'echo'].includes(l.rule)) unlock(g, l)
      for (const n of relayNodes(g.room)) if (n.data === 'echo' && distance(p, n) < r) relay(g, n, 'echo')
    }
    sound.enemyHit()
  } else if (id === 'hook') {
    const point = [
      ...nodes.filter((n) => n.kind === 'post' || n.kind === 'station'),
      ...locks.filter((l) => l.rule === 'hook'),
    ]
      .filter((n) => {
        const a = Math.atan2(n.x - p.x, n.z - p.z)
        return distance(n, p) < 9 && (g.aim === null || Math.cos(a - g.aim) > 0.85)
      })
      .sort((a, b) => distance(p, a) - distance(p, b))[0]
    if (!point) {
      g.note('把鼠标对准金色吊环或维修站。')
      return
    }
    if (!spend(g, 28)) return
    if ('rule' in point) unlock(g, point)
    const dx = (point.x - p.x) / 40,
      dz = (point.z - p.z) / 40
    for (let i = 0; i < 40; i++) {
      if (blocked(p.x + dx, p.z + dz, g.doors)) break
      p.x += dx
      p.z += dz
      if (i % 5 === 0) g.burst(p, skillColor(id))
    }
    g.combat.pulse(g, p, 2, 'wind')
    g.invulnerable = 0.55
    sound.dodgeRoll()
  }
}
