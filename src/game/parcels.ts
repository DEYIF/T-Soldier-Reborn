import type { Prompt, Shift } from './shift.ts'
import { clearLine, distance } from './collision.ts'
import { sound } from './audio.ts'
import type { Element } from '../levels/castle.ts'
import { rooms, type Point } from '../levels/layout.ts'

export const pitch = 0.82
// B 包裹、* 印章、# 挡板、~ 输水槽。挡板只挡件，不阻挡角色和攻击。
function board(room: string, dx: number, dz: number, rows: string[], memo: string, receipt: string) {
  const bounds = rooms.find((r) => r.id === room)!
  const x = (bounds.x0 + bounds.x1) / 2 + dx,
    z = (bounds.z0 + bounds.z1) / 2 + dz,
    width = rows[0].length
  const cells = rows.join('')
  const bottom = z + rows.length * pitch
  return {
    room,
    x,
    z,
    width,
    cells,
    start: cells.indexOf('B'),
    memo,
    receipt,
    note: { x, z: bottom },
    reset: { x: x + (width - 1) * pitch, z: bottom },
  }
}

export const parcels = [
  board(
    'vault',
    -2.4,
    -0.2,
    ['B...#', '#.#.#', '#.#.*'],
    '贴近，从包裹背后按 F。送到金色印章上，别指望木箱会自己拐弯。',
    '签收人是失物库。里面装着上次丢的签收章。',
  ),
  board(
    'bathI',
    -5,
    -2.55,
    ['B..', '#.~', '##~', '...', '.*#'],
    '蓝槽只通水。到织厂找到风琴杆后，从最右一列的上方吹过去。',
    '毛巾收到了。浴场退件理由是「已经干了」。',
  ),
  board(
    'forgeP',
    -1,
    -1.4,
    ['B~..#', '##..#', '#.~##', '...*.'],
    '转弯前得停对列。你能从两条水槽的另一端找出落脚格吗？',
    '请把面包机送还厨房。它在洗衣房烤出了三打叠好的吐司。',
  ),
  board(
    'gardenP',
    -6,
    1.32,
    ['..~.*', '.#.##', '.##..', 'B..##'],
    '包裹比水轻，左侧干路能让它对准最上面那道长槽。',
    '花盆里长出了第七只袜子。温室主管表示还会再长一只。',
  ),
  board(
    'mineB',
    0.2,
    -2,
    ['B.~..#', '###..#', '#*.~.#', '####.#'],
    '一阵风可以送到底。先用右端的挡板刹车，再找盖章的那一行。',
    '包裹里只有一声「谢谢」。矿井传回了另外九声。',
  ),
  board(
    'iceK',
    -2,
    -2,
    ['B~.##', '#..~.', '#.##~', '#.~..', '##*.#'],
    '从右上角绕一圈。不希望滑过头的时候，换回拖把推一格。',
    '冰块按时签收。收件人备注「目前为一袋水」。',
  ),
]
export type Parcel = (typeof parcels)[number]
const byRoom = new Map(parcels.map((p) => [p.room, p]))
const key = (p: Parcel) => 'parcel:' + p.room
export function parcelAt(g: Shift, p: Parcel) {
  const saved = g.changes[key(p)]
  const index = saved === 'done' ? p.cells.indexOf('*') : Number(saved ?? p.start)
  return {
    index,
    x: p.x + (index % p.width) * pitch,
    z: p.z + Math.floor(index / p.width) * pitch,
    done: saved === 'done',
  }
}

// 推一步，或顺风直达边界。停在槽上时退回原处，可从另一条线重新试。
export function slide(p: Parcel, start: number, dx: number, dz: number, wind: boolean) {
  if (Math.abs(dx) + Math.abs(dz) !== 1) return start
  let index = start
  for (;;) {
    const column = (index % p.width) + dx
    const next = index + dx + dz * p.width
    if (column < 0 || column >= p.width || !p.cells[next] || p.cells[next] === '#') break
    index = next
    if (!wind) break
  }
  return p.cells[index] === '~' ? start : index
}

function deliver(g: Shift, p: Parcel, wind: boolean) {
  const box = parcelAt(g, p)
  const x = wind ? Math.sin(g.player.facing) : box.x - g.player.x
  const z = wind ? Math.cos(g.player.facing) : box.z - g.player.z
  if (Math.hypot(x, z) < 0.14) {
    g.note('退半步，站在想推的方向背后。')
    return
  }
  const lateral = Math.abs(x) > Math.abs(z)
  const to = slide(p, box.index, lateral ? Math.sign(x) : 0, lateral ? 0 : Math.sign(z), wind)
  if (to === box.index) {
    const next = box.index + (lateral ? Math.sign(x) : Math.sign(z) * p.width)
    g.note(p.cells[next] === '~' ? '蓝槽得用风琴杆吹过去，落点要干燥。' : '挡板挡住了，试试从另一面推。')
    return
  }
  const done = p.cells[to] === '*'
  g.changes[key(p)] = done ? 'done' : String(to)
  g.burst(parcelAt(g, p), done ? '#ffe19a' : '#9effde')
  if (done) {
    g.hp = g.maxHp
    sound.chestFanfare()
    const count = g.delivered
    const bonus =
      count % 3 === 0 ? '满三件，体力上限 +1，体力已回满！' : '体力已回满。每送满三件，体力上限 +1。'
    g.talk('洗衣房签收单 · ' + count + ' / ' + parcels.length, p.receipt, bonus)
  } else sound.cleanPop()
  g.progress()
}

function pending(g: Shift) {
  const p = byRoom.get(g.room)
  if (g.complete && p && g.changes[key(p)] !== 'done') return p
}

export function sweepParcel(g: Shift) {
  const p = pending(g)
  if (!p || g.combat.busy(g)) return false
  const box = parcelAt(g, p)
  if (distance(box, g.player) > 1.35 || !clearLine(g.player, box, g.doors)) return false
  if (g.aim !== null && Math.cos(Math.atan2(box.x - g.player.x, box.z - g.player.z) - g.aim) < 0.5)
    return false
  deliver(g, p, false)
  return true
}

export function blowParcel(g: Shift, point: Point, el: Element) {
  const p = pending(g)
  if (!p || el !== 'wind' || distance(point, parcelAt(g, p)) > 0.47 || !g.has('wind') || g.combat.busy(g))
    return false
  deliver(g, p, true)
  return true
}

export function parcelPrompt(g: Shift): Prompt | null {
  const p = pending(g)
  if (!p) return null
  const near = (point: Point) => distance(g.player, point) < 1.04
  if (near(p.note))
    return {
      key: 'E',
      label: '读错投便条',
      action: () =>
        g.talk(
          '洗衣房 · 错投件',
          '清掉屋里的怪物，再把包裹送到金色印格。贴近按 F 推一格，按 6 选风琴杆后用 Q 吹到挡板。红钮复位。',
          p.memo,
        ),
    }
  if (near(p.reset))
    return {
      key: 'E',
      label: '复位包裹',
      action: () => {
        delete g.changes[key(p)]
        g.note('包裹已退回发件格。')
        g.progress()
      },
    }
  if (distance(g.player, parcelAt(g, p)) < 1.35 && !g.combat.busy(g))
    return { key: 'F', label: '推错投件 · 金印签收' }
  return null
}
