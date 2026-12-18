import { useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brush,
  Check,
  ChevronRight,
  CircleHelp,
  Clock,
  FileText,
  Droplets,
  Flame,
  FlaskConical,
  Footprints,
  Gem,
  Hammer,
  Heart,
  LampCeiling,
  LockKeyhole,
  Map,
  Medal,
  Milestone,
  Mouse,
  Navigation,
  PaintBucket,
  RadioTower,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Sunrise,
  Users,
  Waves,
  Wind,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { skills, nodes, zones } from '../levels/castle'
import { rooms } from '../levels/layout'
import type { Shift } from '../game/shift'
import { WorldMap } from './WorldMap'
import { parcels } from '../game/parcels'
import { tubes } from '../game/hatches'

type Props = { game: Shift }
const icons: Record<string, LucideIcon> = {
  glue: PaintBucket,
  water: Droplets,
  fire: Flame,
  frost: Snowflake,
  spark: Zap,
  wind: Wind,
  acid: FlaskConical,
  echo: Waves,
  slam: Hammer,
  hook: Navigation,
  guard: Shield,
  dash: Footprints,
  lamp: LampCeiling,
}
export function SkillIcon({ id, size = 20 }: { id: string; size?: number }) {
  const Icon = icons[id] ?? Brush
  return <Icon size={size} strokeWidth={2.3} />
}
export const tint = (color: string) => ({ '--tone': color }) as CSSProperties
const stations = nodes.filter((n) => n.kind === 'station')
const friends = nodes.filter((n) => n.kind === 'friend')
const seals = Object.keys(zones).length - 1
const countRooms = (game: Shift) => rooms.filter((r) => game.visited.includes(r.id)).length

const controls = [
  ['WASD', '移动 · 也可用方向键'],
  ['鼠标', '转身瞄准'],
  ['F', '挥扫 · 鼠标左键'],
  ['E', '互动 / 继续对话'],
  ['Space', '翻滚闪避'],
  ['Q', '甩出 · 鼠标右键'],
  ['1–8', '切换元素 · 也可用滚轮'],
  ['M', '巡查地图'],
  ['Tab', '员工手册'],
  ['Esc', '暂停 / 返回'],
]
export function Controls() {
  return (
    <div className="control-sheet">
      {controls.map(([key, text]) => (
        <span key={key}>
          <kbd>{key}</kbd>
          {text}
        </span>
      ))}
    </div>
  )
}

function ShiftStats({ game: g, final = false }: Props & { final?: boolean }) {
  const time = Math.floor((final && g.finishTime) || g.time)
  const stats: [LucideIcon, string, string | number][] = [
    [Map, '房间', countRooms(g) + ' / ' + rooms.length],
    [Medal, '复生印', g.crests.length + ' / ' + seals],
    [Users, '工友', g.rescued + ' / ' + friends.length],
    [RadioTower, '站点', stations.filter((s) => g.found.includes(s.id)).length + ' / ' + stations.length],
    [Skull, '倒下', g.deaths + ' 次'],
    [
      Clock,
      final ? '交班用时' : '值班时间',
      Math.floor(time / 60) + '′ ' + String(time % 60).padStart(2, '0') + '″',
    ],
  ]
  return (
    <div className="shift-stats">
      {stats.map(([Icon, title, value]) => (
        <div key={title}>
          <span>
            <Icon size={14} />
            {title}
          </span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function Records({ game: g }: Props) {
  const entries = nodes.filter(
    (n) => (n.kind === 'friend' || n.kind === 'letter') && g.found.includes(n.id),
  )
  const [id, select] = useState(entries[0]?.id)
  const item = entries.find((n) => n.id === id)
  return (
    <div className="records">
      <div className="record-list">
        {entries.map((n) => (
          <button key={n.id} aria-pressed={n === item} onClick={() => select(n.id)}>
            {n.kind === 'friend' ? <Users size={16} /> : <FileText size={16} />}
            {n.label}
          </button>
        ))}
      </div>
      {item ? (
        <blockquote>
          <small>{rooms.find((r) => r.id === item.room)?.name}</small>
          <h2>{item.label}</h2>
          <p>{item.data}</p>
        </blockquote>
      ) : (
        <>
          <small>记录簿还是空的</small>
          <p>沿途读过的便条、接回的工友留下的话，都会收在这里。</p>
        </>
      )}
    </div>
  )
}

function Handbook({ game: g }: Props) {
  const [page, setPage] = useState<'skills' | 'controls' | 'records'>('skills')
  const [focus, setFocus] = useState<string>(g.has(g.element) ? g.element : 'mop')
  const selected = skills.find((s) => s.id === focus)
  const slot = skills.findIndex((s) => s.id === focus)
  const isElement = slot >= 0 && slot < 8
  const unlocked = !selected || g.has(focus)
  const color = !unlocked ? '#98b6b6' : (selected?.color ?? '#ffd45c')
  return (
    <div className="book-body">
      <div className="manual">
        <nav className="switcher">
          <button aria-pressed={page === 'skills'} onClick={() => setPage('skills')}>
            能力图鉴
          </button>
          <button aria-pressed={page === 'records'} onClick={() => setPage('records')}>
            夜班记录
          </button>
          <button aria-pressed={page === 'controls'} onClick={() => setPage('controls')}>
            操作说明
          </button>
        </nav>
        {page === 'records' ? (
          <Records game={g} />
        ) : page === 'controls' ? (
          <>
            <Controls />
            <p>
              <Mouse size={16} /> 移动鼠标即可独立瞄准。移动时也能向身后挥扫。
            </p>
            <p>
              <RadioTower size={16} /> 点亮传送站后，打开地图，点击亮起的站点即可传送。
            </p>
            <p>
              <Heart size={16} /> 扫起污泥怪留下的紫胶可以恢复体力。
            </p>
            {g.complete && (
              <p>
                错投件已签收 {g.delivered} / {parcels.length}，每送回三件增加一点体力上限。已疏通洗衣管{' '}
                {tubes.filter((t) => g.changes[t.id] === 'open').length} / {tubes.length}。
              </p>
            )}
          </>
        ) : (
          <>
            <div className="skill-grid">
              {[{ id: 'mop', name: '棉线拖把', key: 'F', color: '#ffd45c' }, ...skills].map((s, i) => {
                const known = i === 0 || g.has(s.id)
                const label = known ? s.name : '尚未获得'
                return (
                  <button
                    key={s.id}
                    style={tint(known ? s.color : '#83a2a7')}
                    className={known ? '' : 'unknown'}
                    title={label}
                    onClick={() => setFocus(s.id)}
                    aria-pressed={focus === s.id}
                    aria-label={label + ' ' + s.key}
                  >
                    {known ? <SkillIcon id={s.id} size={24} /> : <LockKeyhole size={16} />}
                    <span>{known ? s.name : '未获得'}</span>
                    {known && g.element === s.id && <Check className="current-skill" size={14} />}
                  </button>
                )
              })}
            </div>
            <div className="ability" style={tint(color)}>
              <div className="ability-title">
                {unlocked ? <SkillIcon id={focus} size={23} /> : <CircleHelp />}
                {unlocked ? (selected?.name ?? '棉线拖把') : '未登记的能力'}
                {unlocked && <kbd>{selected?.key || 'F'}</kbd>}
              </div>
              <p>
                {unlocked
                  ? (selected?.desc ??
                    '挥扫能击退污泥怪、打回迎面飞来的泡泡，也能收起工牌、清掉紫胶。靠近回收斗按 E 送回工友。')
                  : '继续寻找城里的检修设备。获得这项能力后，操作和用途会记在这里。'}
              </p>
              {isElement && unlocked && (
                <div className="equip">
                  <span>{focus === 'glue' ? '按 F 吸附紫胶' : '能量自动恢复'} · 按 Q 甩出</span>
                  <button disabled={g.element === focus} onClick={() => g.select(focus)}>
                    {g.element === focus ? (
                      <>
                        <Check size={16} /> 已装配
                      </>
                    ) : (
                      <>
                        装配 <ArrowUpRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <aside className="brief">
        <small>
          <Milestone size={17} /> 值班指引
        </small>
        <h2>{g.goal}</h2>
        {g.guidance !== g.goal && (
          <details>
            <summary>查看路线提示</summary>
            <p>{g.guidance}</p>
          </details>
        )}
        <button className="atlas-link" onClick={() => g.setPhase('map')}>
          <Map size={17} /> {g.location} <ChevronRight size={16} />
        </button>
        <ShiftStats game={g} />
        <div className="brief-foot">
          <Gem size={16} /> 攻击力 {g.power} <Heart size={16} /> 体力 {g.hp} / {g.maxHp}
        </div>
        {g.finished && (
          <button className="atlas-link" onClick={() => g.setPhase('end')}>
            <Sunrise size={16} /> 查看交班记录 <ChevronRight size={16} />
          </button>
        )}
      </aside>
    </div>
  )
}

export function Ledger({ game: g }: Props) {
  const isMap = g.phase === 'map'
  return (
    <section
      className={'ledger ' + (isMap ? 'atlas' : 'handbook')}
      aria-label={isMap ? '巡查地图' : '员工手册'}
    >
      <header>
        <button aria-pressed={isMap} onClick={() => g.setPhase('map')}>
          <Map /> 巡查地图 <kbd>M</kbd>
        </button>
        <button aria-pressed={!isMap} onClick={() => g.setPhase('book')}>
          <BookOpen /> 员工手册 <kbd>Tab</kbd>
        </button>
        <button
          className="exit-book"
          title="返回值班 Esc"
          aria-label="返回值班"
          onClick={() => g.setPhase('play')}
        >
          <X />
        </button>
      </header>
      {isMap ? <WorldMap game={g} /> : <Handbook game={g} />}
    </section>
  )
}

export function ShiftEnd({ game: g }: Props) {
  const all = g.finished && g.signedIn >= friends.length
  return (
    <section className={'report' + (all ? ' perfect' : '')}>
      <small>{g.finished ? '夜班组　/　交班记录' : '序章　/　复生管道'}</small>
      <div className="stamp">
        {all ? <Sparkles /> : g.finished ? <Sunrise /> : <Check />}
        {all ? '全员到齐' : g.finished ? '已交班' : '已完工'}
      </div>
      <h2>{!g.finished ? '两位门卫，到岗！' : all ? '一张工牌都没少' : '天亮了，桶仔'}</h2>
      {!g.finished ? (
        <p>老栓推开了大厅南门。门后还有一整座城，和一群等你接回来的工友。带上拖把，往南走吧。</p>
      ) : all ? (
        <p>
          末班车上，早班组长点了三遍名。第一次，整座魔王城的工友都答了「到」。桶仔刚要溜走，工友们把他抬进了合影正中央。
        </p>
      ) : (
        <p>
          上次交班时还空着 {friends.length - g.signedIn} 个名字。等工友到齐，再回大厅的回收斗交一次班吧。
        </p>
      )}
      {g.finished && <ShiftStats game={g} final />}
      <button className="primary" onClick={() => g.setPhase('play')}>
        {g.finished ? '自由探索' : '继续值班'} <ArrowRight />
      </button>
      {g.finished && (
        <button className="minor" onClick={() => g.setPhase('title')}>
          保存并打卡下班
        </button>
      )}
    </section>
  )
}
