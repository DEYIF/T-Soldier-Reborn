import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  Compass,
  Crosshair,
  DoorOpen,
  Expand,
  Heart,
  Inbox,
  LockKeyhole,
  Minus,
  Plus,
  RadioTower,
  Skull,
  Sparkles,
  UserRound,
} from 'lucide-react'
import type { Shift } from '../game/shift'
import { tubes } from '../game/hatches'
import { gates, halls, rooms, tool, intake, stash } from '../levels/layout'
import { locks, nodes, zones, type Zone } from '../levels/castle'

type Rect = { id: string; x0: number; x1: number; z0: number; z1: number }
type View = { x: number; z: number; scale: number }
const center = (r: Rect) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const bounds = (areas: Rect[]) => ({
  left: Math.min(...areas.map((r) => r.x0)) - 3,
  right: Math.max(...areas.map((r) => r.x1)) + 3,
  top: Math.min(...areas.map((r) => r.z0)) - 3,
  bottom: Math.max(...areas.map((r) => r.z1)) + 3,
})
const adjacent = (a: Rect, b: Rect) =>
  a.x0 <= b.x1 + 1 && b.x0 <= a.x1 + 1 && a.z0 <= b.z1 + 1 && b.z0 <= a.z1 + 1
const passages = halls.map((h) => ({ hall: h, ends: rooms.filter((r) => adjacent(r, h)) }))
const sectors = (Object.keys(zones) as Zone[]).map((id) => ({
  id,
  ...zones[id],
  areas: rooms.filter((r) => r.zone === id),
}))
const oldGates: Record<string, string> = {
  west: '沉泥池西门',
  stairs: '传动轮栅门',
  service: '工坊制动门',
  shortcut: '泵房南门',
  east: '东侧制动门',
  back: '失物库门闩',
}
const allLocks = [...gates.map((g) => ({ ...g, label: oldGates[g.id] ?? '检修门' })), ...locks]
const mapSymbols = {
  heart: Heart,
  friend: UserRound,
  skill: Sparkles,
  boss: Skull,
  station: RadioTower,
  tube: ArrowLeftRight,
  intake: Inbox,
}

function zoom(v: View, factor: number, px = 0, py = 0) {
  const scale = clamp(v.scale * factor, 0.6, 28)
  const delta = 1 / v.scale - 1 / scale
  return { x: v.x + px * delta, z: v.z + py * delta, scale }
}

export function WorldMap({ game: g }: { game: Shift }) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, resize] = useState({ w: 800, h: 480 })
  const [view, setView] = useState<View>({
    x: g.player.x,
    z: g.player.z,
    scale: g.visited.length < 3 ? 19 : 12,
  })
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null)
  const [info, setInfo] = useState('')
  const [travel, setTravel] = useState(false)
  const known = new Set(g.visited)
  const visited = rooms.filter((r) => known.has(r.id))
  const routes = passages.filter((p) => known.has(p.hall.id) || p.ends.some((r) => known.has(r.id)))
  const areas = [...visited, ...routes.map((p) => p.hall)]
  const visibleLocks = allLocks.filter((d) => routes.some(({ hall }) => hall.id === d.id))
  const destinations = tubes
    .filter((t) => g.changes[t.id] === 'open')
    .flatMap((t) =>
      [
        [t.a, t.b],
        [t.b, t.a],
      ]
        .filter(([from]) => known.has(from.room))
        .map(([from, to]) => ({
          ...from,
          kind: 'tube',
          id: t.id + '-' + from.room,
          label: '洗衣管 → ' + (visited.find((r) => r.id === to.room)?.name ?? '去向不明'),
        })),
    )
  const returning = g.crests.includes('core')
  const localNodes = [
    ...nodes.filter((n) => n.room !== 'lobby' || g.complete),
    ...(!g.upgrade ? [{ ...tool, id: 'mop', room: 'tools', kind: 'skill', label: '检修箱' }] : []),
    ...(!g.bonus
      ? [{ ...stash, id: 'stash', room: 'vault', kind: 'heart', label: '夜班补贴 · 体力上限 +1' }]
      : []),
    ...destinations,
    {
      ...intake,
      id: 'intake',
      room: 'lobby',
      kind: 'intake',
      label: returning ? '回收斗 · 交回花名册' : '复生大厅 · 回收斗',
    },
    ...g.remainingSouls.map((s, i) => ({
      ...s,
      id: 'badge' + i,
      room: 'lobby',
      kind: 'friend',
      label: '工友的工牌',
    })),
  ]
  const stations = nodes.filter((n) => n.kind === 'station' && known.has(n.room) && g.found.includes(n.id))
  const { w, h } = size
  const k = view.scale
  const X = (x: number) => w / 2 + (x - view.x) * k
  const Y = (z: number) => h / 2 + (z - view.z) * k
  const show = (x: number, z: number) =>
    X(x) > -k * 12 && X(x) < w + k * 12 && Y(z) > -k * 10 && Y(z) < h + k * 10
  useLayoutEffect(() => {
    const el = stage.current!
    function measure() {
      resize({ w: el.clientWidth, h: el.clientHeight })
    }
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const factor = Math.exp(clamp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018), -0.55, 0.55))
      setView((v) => zoom(v, factor, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  function fit(group: Rect[]) {
    const b = bounds(group)
    setView({
      x: (b.left + b.right) / 2,
      z: (b.top + b.bottom) / 2,
      scale: clamp(Math.min((w - 54) / (b.right - b.left), (h - 60) / (b.bottom - b.top)), 0.6, 19),
    })
    setInfo('')
  }
  function pointerDown(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, view, moved: false }
  }
  function pointerMove(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    const b = bounds(areas)
    setView({
      x: clamp(d.view.x - dx / k, b.left, b.right),
      z: clamp(d.view.z - dy / k, b.top, b.bottom),
      scale: k,
    })
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    drag.current = null
    if (!d || d.moved) return
    const item = document.elementFromPoint(e.clientX, e.clientY)?.closest<SVGElement>('[data-info]')
    if (item?.dataset.station) {
      setInfo('')
      g.travel(item.dataset.station)
      return
    }
    setInfo(item?.dataset.info ?? '')
    const room = visited.find((r) => r.id === item?.dataset.room)
    if (room && k < 8) setView({ ...center(room), scale: 12 })
  }
  const sizeRect = (r: Rect) => ({
    x: X(r.x0 - 0.5),
    y: Y(r.z0 - 0.5),
    width: (r.x1 - r.x0 + 1) * k,
    height: (r.z1 - r.z0 + 1) * k,
  })
  const terse = k < 5
  const playerSize = clamp(k * 1.1, terse ? 6 : 8, 14)
  // Separate clustered symbols in the lobby, retaining a leader to each exact tile.
  const occupied = [{ x: X(g.player.x), y: Y(g.player.z), radius: playerSize + 3 }]
  function placeMarker(x: number, y: number, radius: number) {
    const spot = { x, y, radius }
    for (const d of [0, 12, 19, 26, 34]) {
      for (let i = 0; i < 8; i++) {
        spot.x = x + d * Math.sin((i * Math.PI) / 4)
        spot.y = y - d * Math.cos((i * Math.PI) / 4)
        if (occupied.every((p) => Math.hypot(spot.x - p.x, spot.y - p.y) > radius + p.radius + 1)) {
          occupied.push(spot)
          return spot
        }
      }
    }
    return { x, y, radius }
  }
  return (
    <>
      <div className="map-body">
        <aside className="directory">
          <div className="where">
            <small>
              <Compass size={15} /> {zones[g.zone].name}
            </small>
            <h2>{g.location}</h2>
            <p>
              {g.goal.split('　').map((s) => (
                <span key={s}>{s}</span>
              ))}
            </p>
          </div>
          <nav className="switcher">
            <button aria-pressed={!travel} onClick={() => setTravel(false)}>
              区域 {visited.length}/{rooms.length}
            </button>
            <button aria-pressed={travel} onClick={() => setTravel(true)}>
              传送 {stations.length}
            </button>
          </nav>
          <div className="map-list">
            {travel ? (
              stations.length ? (
                stations.map((s) => (
                  <button key={s.id} onClick={() => g.travel(s.id)} title={'传送至' + s.label}>
                    <RadioTower size={16} color="#79ffcf" />
                    {rooms.find((r) => r.id === s.room)?.name ?? s.label}
                    <ArrowUpRight size={15} />
                  </button>
                ))
              ) : (
                <p>找到传送站并点亮后，就能从这里出发。</p>
              )
            ) : (
              sectors.map((s) => {
                const group = s.areas.filter((r) => known.has(r.id))
                if (!group.length) return null
                return (
                  <button key={s.id} onClick={() => fit(group)} title={'查看' + s.name}>
                    <i style={{ background: s.color }} />
                    {s.name}
                    {g.crests.includes(s.id) && <Check size={14} color="#ffd45c" />}
                    <span>
                      {group.length} / {s.areas.length}
                    </span>
                  </button>
                )
              })
            )}
          </div>
          <p className="map-tips">
            拖动查看 · 滚轮缩放
            <br />
            点击亮起的站点传送
          </p>
        </aside>
        <div ref={stage} className="map-space">
          <svg
            aria-label="已探索区域与相邻出口"
            width="100%"
            height="100%"
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={release}
            onPointerCancel={() => {
              drag.current = null
            }}
          >
            <defs>
              <pattern
                id="dots"
                x={X(0)}
                y={Y(0)}
                width={clamp(k * 2, 16, 36)}
                height={clamp(k * 2, 16, 36)}
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1.5" cy="1.5" r="1" fill="#76b7ba" opacity=".26" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
            {routes.map(({ hall: r, ends }) => {
              const reached = known.has(r.id) || ends.every((t) => known.has(t.id))
              return (
                <rect
                  key={r.id}
                  {...sizeRect(r)}
                  fill={reached ? '#568580' : '#243f4b'}
                  stroke={reached ? '#80aca5' : '#adc8c7'}
                  strokeDasharray={reached ? '' : '4 4'}
                  strokeWidth="1.2"
                />
              )
            })}
            {visited.map((r) => {
              const c = center(r)
              if (!show(c.x, c.z)) return null
              const rect = sizeRect(r),
                here = g.room === r.id
              const hue = zones[r.zone].color
              const nameSize = Math.min(15, (rect.width - 12) / r.name.length)
              return (
                <g key={r.id} data-info={zones[r.zone].name + ' · ' + r.name} data-room={r.id}>
                  <title>{r.name}</title>
                  <rect {...rect} fill="#0c2933" rx={Math.min(8, k * 0.65)} />
                  <rect
                    {...rect}
                    rx={Math.min(8, k * 0.65)}
                    fill={hue}
                    fillOpacity={terse ? 0.58 : 0.25}
                    stroke={here ? '#ffda68' : hue}
                    strokeWidth={here ? 2.8 : 1.5}
                  />
                  {!terse && nameSize >= 11 && (
                    <text
                      textAnchor="middle"
                      x={X(c.x)}
                      y={rect.y + nameSize + 5}
                      fontSize={nameSize}
                      fill={here ? '#ffdd79' : '#f3f8ee'}
                    >
                      {r.name}
                    </text>
                  )}
                </g>
              )
            })}
            {!terse &&
              routes.map(({ hall, ends }) => {
                if (ends.every((r) => known.has(r.id))) return null
                if (visibleLocks.some((l) => !g.doors[l.id] && l.id === hall.id)) return null
                const c = center(hall)
                return (
                  <g key={hall.id} data-info="未探索的出口">
                    <CircleHelp x={X(c.x) - 9} y={Y(c.z) - 9} size={18} color="#dbede9" fill="#133442" />
                  </g>
                )
              })}
            {visibleLocks.map((d) => {
              const open = g.doors[d.id]
              if (!show(d.x, d.z)) return null
              return (
                <g
                  key={d.id}
                  data-info={d.label + (open ? ' · 已开' : ' · 未开')}
                  transform={`translate(${X(d.x)} ${Y(d.z)})`}
                >
                  <title>
                    {d.label} · {open ? '已开' : '未开'}
                  </title>
                  <rect
                    x="-3"
                    y={-k}
                    width="6"
                    height={k * 2}
                    rx="2"
                    transform={d.side ? '' : 'rotate(90)'}
                    fill={open ? '#73edbe' : '#ff8f68'}
                  />
                  {!open && !terse && (
                    <>
                      <circle r="11" fill="#ff976d" stroke="#102e38" strokeWidth="2" />
                      <LockKeyhole x="-6.5" y="-6.5" size={13} color="#40251d" strokeWidth={2.8} />
                    </>
                  )}
                </g>
              )
            })}
            {terse &&
              sectors.map((s) => {
                const group = s.areas.filter((r) => known.has(r.id))
                if (group.length < 3) return null
                const box = bounds(group)
                if ((box.right - box.left) * k < 76) return null
                const x = X((box.left + box.right) / 2)
                const y = Y((box.bottom + box.top) / 2)
                const offset = [0, -21, 21, -36, 36].find((d) =>
                  [...stations, ...destinations, g.player, intake].every(
                    (p) =>
                      Math.abs(X(p.x) - x) > s.name.length * 6.5 + 10 || Math.abs(Y(p.z) - (y + d)) > 21,
                  ),
                )
                if (offset === undefined) return null
                return (
                  <text
                    key={s.id}
                    x={x}
                    y={y + offset + 4}
                    textAnchor="middle"
                    fontSize={13}
                    fill="#fff5d7"
                  >
                    {s.name}
                  </text>
                )
              })}
            {localNodes.map((n) => {
              const active = n.kind === 'station' && g.found.includes(n.id)
              const tube = n.kind === 'tube'
              const drop = n.kind === 'intake'
              if (!known.has(n.room) || !show(n.x, n.z) || (!active && g.found.includes(n.id))) return null
              if (!active && !tube && !drop && k < 7) return null
              if (n.kind === 'boss' && g.dead.includes(n.id)) return null
              const Icon = mapSymbols[n.kind as keyof typeof mapSymbols]
              if (!Icon) return null
              const tone = tube
                ? '#e4aaff'
                : drop
                  ? '#ffd354'
                  : active
                    ? '#7affda'
                    : n.kind === 'boss'
                      ? '#ff987d'
                      : n.kind === 'station'
                        ? '#96a9b3'
                        : '#ffe3a0'
              const radius = terse ? (tube ? 7 : 9) : active ? clamp(k * 1.45, 10, 16) : 10
              const pos = placeMarker(X(n.x), Y(n.z), radius)
              return (
                <g
                  key={n.id}
                  data-info={n.label}
                  data-symbol={n.kind}
                  data-station={active ? n.id : undefined}
                  transform={`translate(${pos.x} ${pos.y})`}
                >
                  <title>
                    {active ? '传送至' : ''}
                    {n.label}
                  </title>
                  <line
                    x2={X(n.x) - pos.x}
                    y2={Y(n.z) - pos.y}
                    stroke={tone}
                    strokeWidth="1.3"
                    pointerEvents="none"
                  />
                  {returning && drop && (
                    <circle r={radius + 3} fill="none" stroke={tone} strokeWidth="1.5" />
                  )}
                  <circle
                    r={radius}
                    fill={active || drop ? tone : '#102939'}
                    stroke={tone}
                    strokeWidth="1.6"
                  />
                  <Icon
                    x={-radius * 0.72}
                    y={-radius * 0.72}
                    size={radius * 1.44}
                    color={active || drop ? '#062d37' : tone}
                  />
                </g>
              )
            })}
            <g pointerEvents="none" transform={`translate(${X(g.player.x)} ${Y(g.player.z)})`}>
              <circle r={playerSize + 4} stroke="#ffdd72" opacity=".6" strokeWidth="1.5" fill="none" />
              <circle r={playerSize} fill="#ffda64" stroke="#142933" strokeWidth="2.5" />
              <path
                d="M0 -7 L6 6 L0 3 L-6 6 Z"
                fill="#202e31"
                transform={`rotate(${180 - (g.player.facing * 180) / Math.PI}) scale(${playerSize / 12})`}
              />
            </g>
          </svg>
          <div className="north">
            北<Compass size={25} strokeWidth={1.6} />
          </div>
          <div className="zoom-controls">
            <button aria-label="放大" title="放大" onClick={() => setView((v) => zoom(v, 1.4))}>
              <Plus />
            </button>
            <button aria-label="缩小" title="缩小" onClick={() => setView((v) => zoom(v, 1 / 1.4))}>
              <Minus />
            </button>
            <button aria-label="全图" title="全图" onClick={() => fit(areas)}>
              <Expand />
            </button>
            <button
              aria-label="定位桶仔"
              title="定位桶仔"
              onClick={() => {
                setView({ x: g.player.x, z: g.player.z, scale: 13 })
                setInfo('')
              }}
            >
              <Crosshair />
            </button>
          </div>
          {info && <div className="map-tip">{info}</div>}
        </div>
      </div>
      <footer className="map-legend">
        <span>
          <i />
          桶仔
        </span>
        <span>
          <DoorOpen color="#73edbe" />
          已开
        </span>
        <span>
          <LockKeyhole color="#ff976d" />
          未开
        </span>
        <span>
          <CircleHelp color="#dbede9" />
          未探索
        </span>
        {g.complete && (
          <span>
            <RadioTower color="#7affda" />
            传送站
          </span>
        )}
        <span>
          <Inbox color="#ffd354" />
          回收斗
        </span>
        {!!destinations.length && (
          <span>
            <ArrowLeftRight color="#e4aaff" />
            洗衣管
          </span>
        )}
        {(g.complete || known.has('vault')) && (
          <span>
            <Heart color="#ffe3a0" />
            体力上限
          </span>
        )}
        <span>
          <Sparkles color="#ffe3a0" />
          能力
        </span>
        <span>
          <UserRound color="#ffe3a0" />
          工友
        </span>
        <span>
          <Skull color="#ff987d" />
          首领
        </span>
      </footer>
    </>
  )
}
