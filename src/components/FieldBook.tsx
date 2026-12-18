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
  ['WASD', '移动'],
  ['空格', '翻滚闪避'],
  ['E', '互动 / 继续对话'],
  ['M', '巡查地图'],
  ['Tab', '员工手册'],
  ['Esc', '暂停 / 返回'],
]

// One mouse drawing for the reference panel and the smaller in-world prompts.
type Button = 'left' | 'right' | 'wheel' | 'all'
function MouseBody({ active }: { active: Button }) {
  const paint = (key: Button, color: string) => (active === 'all' || active === key ? color : '#44717a')
  return (
    <g stroke="#0d2933" strokeWidth="2.4" strokeLinejoin="round">
      <rect x="1" y="3" width="58" height="79" rx="28" fill="#47737a" />
      <rect x="1" y="1" width="58" height="76" rx="28" fill="#eef3dc" />
      <path d="M30 1 Q1 1 1 30 V38 H30Z" fill={paint('left', '#ffce57')} />
      <path d="M30 1 Q59 1 59 30 V38 H30Z" fill={paint('right', '#ff9581')} />
      <rect x="24" y="10" width="12" height="24" rx="6" fill={paint('wheel', '#66f1ce')} />
      <path d="M28 19h4m-4 5h4" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="m30 47 2.4 5.5 6 .6-4.5 4 1.3 5.9-5.2-3.1-5.2 3.1 1.3-5.9-4.5-4 6-.6Z"
        fill="#78a4a0"
        stroke="none"
      />
    </g>
  )
}
export function MouseKey({ active }: { active: Exclude<Button, 'all'> }) {
  return (
    <svg viewBox="0 0 60 84" width="19" height="27" aria-hidden="true">
      <MouseBody active={active} />
    </svg>
  )
}

function MouseGuide() {
  return (
    <svg
      className="mouse-guide"
      viewBox="0 0 380 126"
      role="img"
      aria-label="移动鼠标瞄准，左键挥扫，右键甩出，滚轮切换工具"
    >
      <g transform="translate(160,30)">
        <MouseBody active="all" />
      </g>
      <g fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M129 44h17l9 9h18" stroke="#ffce57" />
        <path d="M251 44h-17l-9 9h-18" stroke="#ff9581" />
        <path d="M190 48V18h22" stroke="#66f1ce" />
      </g>
      <g fill="#0d2933">
        <circle cx="173" cy="53" r="3" />
        <circle cx="207" cy="53" r="3" />
        <circle cx="190" cy="48" r="3" />
      </g>
      <g fontWeight="800" fontSize="17">
        <text x="119" y="50" textAnchor="end" fill="#ffce57">
          左键
        </text>
        <text x="261" y="50" fill="#ff9581">
          右键
        </text>
        <text x="220" y="24" fill="#66f1ce">
          滚轮{' '}
          <tspan fontSize="15" fill="#eef3dc">
            切换工具
          </tspan>
        </text>
      </g>
      <g fontSize="15" fill="#eef3dc">
        <text x="119" y="74" textAnchor="end">
          挥扫 · 吸附
        </text>
        <text x="261" y="74">
          甩出
        </text>
        <text x="119" y="22" textAnchor="end" fill="#b6d6d2">
          移动鼠标瞄准
        </text>
      </g>
    </svg>
  )
}

export function Controls() {
  return (
    <>
      <MouseGuide />
      <div className="control-sheet">
        {controls.map(([key, text]) => (
          <span key={key}>
            <kbd>{key}</kbd>
            {text}
          </span>
        ))}
      </div>
    </>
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
            <p>也可用方向键移动，F 挥扫，Q 甩出，数字键 1–8 切换工具。</p>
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
              {[{ id: 'mop', name: '棉线拖把', key: '左键', color: '#ffd45c' }, ...skills].map((s, i) => {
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
                    aria-label={label}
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
                {unlocked && <kbd>{isElement ? '右键' : (selected?.key ?? '左键')}</kbd>}
              </div>
              <p>
                {unlocked
                  ? focus === 'glue'
                    ? '用左键从铜盘或怪物残骸上吸附紫胶。甩出的胶能粘住追兵、卡住齿轮。'
                    : (selected?.desc ??
                      '挥扫能击退污泥怪、打回迎面飞来的泡泡，也能收起工牌、清掉紫胶。靠近回收斗按 E 送回工友。')
                  : '继续寻找城里的检修设备。获得这项能力后，操作和用途会记在这里。'}
              </p>
              {isElement && unlocked && (
                <div className="equip">
                  <span>滚轮切换工具 · 也可按 {selected?.key}</span>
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
