import { writeFileSync } from 'node:fs'
import { rooms, halls, gates } from '../src/levels/layout.ts'
import { locks, nodes, zones } from '../src/levels/castle.ts'
import { tubes } from '../src/game/hatches.ts'
import { parcels } from '../src/game/parcels.ts'
import { bossNames } from '../src/game/combat.ts'

// One cell per named chamber. Use the same adjacency check as the in-game atlas.
const cols = [...new Set(rooms.map((r) => r.x0 + r.x1))].sort((a, b) => a - b)
const rows = [...new Set(rooms.map((r) => r.z0 + r.z1))].sort((a, b) => a - b)
const at = (r) => [135 + cols.indexOf(r.x0 + r.x1) * 176, 240 + rows.indexOf(r.z0 + r.z1) * 116]
const ink = '#0e2630',
  gold = '#ffd379',
  paper = '#fff6db',
  teal = '#80e6da'
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="2030" height="1470" viewBox="0 0 2030 1470" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif">',
]
function box(x, y, w, h, fill, stroke = 'none', r = 14) {
  svg.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  )
}
function label(x, y, txt, size, color = paper, align = 'middle', weight = 600) {
  svg.push(
    `<text x="${x}" y="${y}" text-anchor="${align}" font-weight="${weight}" font-size="${size}" fill="${color}">${txt}</text>`,
  )
}
box(0, 0, 2030, 1470, ink, 'none', 0)
label(62, 75, '魔王城夜班', 50, gold, 'start', 900)
label(349, 72, '全城检修图    /    含探索线索', 26, paper, 'start')
label(
  1968,
  69,
  rooms.length + ' 间房  ·  ' + halls.length + ' 条通道  ·  ' + tubes.length + ' 条洗衣管      ↑ 北',
  23,
  teal,
  'end',
)
Object.values(zones).forEach((z, i) => {
  const x = 66 + i * 214
  box(x, 117, 18, 18, z.color, 'none', 6)
  label(x + 30, 134, z.name, 21, z.color, 'start')
})
for (const h of halls) {
  const ends = rooms.filter(
    (r) => h.x0 <= r.x1 + 1 && h.x1 >= r.x0 - 1 && h.z0 <= r.z1 + 1 && h.z1 >= r.z0 - 1,
  )
  if (ends.length !== 2) throw Error(h.id)
  const [[x, y], [a, b]] = ends.map(at)
  const lock = locks.find((l) => l.id === h.id)
  const latch = lock?.rule === 'lever'
  const gate = lock || gates.some((g) => g.id === h.id)
  const cx = (x + a) / 2,
    cy = (y + b) / 2
  svg.push(
    `<path d="M${x} ${y}L${a} ${b}" stroke="${gate ? gold : '#609092'}" stroke-width="${gate ? 6 : 9}"/>`,
  )
  if (latch) {
    const rot = (Math.atan2(lock.dz, lock.dx) * 180) / Math.PI
    svg.push(
      `<path d="M-9 -11L11 0L-9 11Z" transform="translate(${cx} ${cy}) rotate(${rot})" fill="${gold}" stroke="${ink}" stroke-width="2"/>`,
    )
  } else if (gate) {
    box(cx - 8, cy - 8, 16, 16, ink, gold, 4)
  }
}
for (const r of rooms) {
  const [x, y] = at(r),
    color = zones[r.zone].color
  const items = nodes.filter((n) => n.room === r.id)
  const of = (k) => items.find((n) => n.kind === k)
  const title = []
  if (r.id === 'tools') title.push('拧水夹')
  if (r.id === 'lobby') title.push('起点')
  if (r.id === 'vault' || of('heart')) title.push('心')
  if (of('skill')) title.push(of('skill').label)
  if (of('boss')) title.push(bossNames[r.zone])
  if (of('friend')) title.push(of('friend').label)
  if (of('station')) title.push('站')
  if (parcels.some((n) => n.room === r.id)) title.push('件')
  tubes.forEach(({ a, b }, i) => {
    if (a.room === r.id || b.room === r.id) title.push('管' + (i + 1))
  })
  const important = of('boss') || r.id === 'lobby'
  box(x - 67, y - 36, 134, 72, important ? color : '#193943', color)
  label(x, y + (title.length ? -4 : 7), r.name, 19, important ? ink : paper)
  if (title.length)
    label(x, y + 21, title.join(' · '), title.join(' · ').length > 10 ? 12 : 14, important ? ink : color)
}
box(60, 1362, 1910, 69, '#183e48')
label(92, 1406, '金框线标记门禁，箭头从插销侧指出。实色房间为起点或首领。', 20, gold, 'start')
label(
  1938,
  1406,
  '站 / 维修站       心 / 体力上限       件 / 错投包裹       管 / 同号管口互通',
  20,
  paper,
  'end',
)
svg.push('</svg>')
writeFileSync('docs/castle-map.svg', svg.join('\n') + '\n')
