import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Castle,
  Check,
  ChevronRight,
  Heart,
  Map,
  Moon,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { gates, halls, rooms } from '../levels/layout'
import type { Shift } from '../game/shift'

type Props = { game: Shift }

function Sound({ game: g }: Props) {
  const title = g.muted ? '开启音效' : '关闭音效'
  return (
    <button className="sq" title={title} aria-label={title} onClick={() => g.toggleSound()}>
      {g.muted ? <VolumeX /> : <Volume2 />}
    </button>
  )
}
function Keys() {
  return (
    <div className="keys">
      {['WASD 移动', 'F 挥扫', 'E 互动', '空格 翻滚', 'Q 甩胶', 'M 地图'].map((s) => (
        <span key={s}>
          <kbd>{s.split(' ')[0]}</kbd>
          {s.split(' ')[1]}
        </span>
      ))}
    </div>
  )
}

function Title({ game: g }: Props) {
  const saved = g.readSave()
  const [view, set] = useState<'front' | 'keys' | 'reset'>('front')
  return (
    <div className="title">
      <div className="badge">
        <Castle size={20} /> 魔王城环境卫生部
      </div>
      <div className="tools">
        <Sound game={g} />
      </div>
      <div className="bill">
        <div className="eyebrow">
          <Moon size={17} fill="currentColor" /> NIGHT SHIFT <i /> 01
        </div>
        <h1>
          魔王城
          <br />
          <em>夜班</em>
          <Sparkles size="0.44em" strokeWidth={2.6} />
        </h1>
        <p>今晚，复生管道堵了。</p>
        <div className="menu">
          <button className="primary" onClick={() => g.begin(!!saved)}>
            {saved ? '继续值班' : '打卡上班'}
            <ArrowRight />
          </button>
          {saved && (
            <button className="minor" onClick={() => set('reset')}>
              重新开班
            </button>
          )}
          <button className="minor" onClick={() => set('keys')}>
            <BookOpen size={18} /> 员工手册
          </button>
        </div>
      </div>
      {view !== 'front' && (
        <div className="veil">
          <section>
            <button className="close" onClick={() => set('front')} aria-label="关闭">
              <X />
            </button>
            {view === 'keys' ? (
              <>
                <small>夜班组 · 岗前培训</small>
                <h2>员工手册</h2>
                <p>你是清洁工桶仔。把阵亡工友的残骸扫进拖把，送回大厅的黄铜斗。工友复生，就能接着上班。</p>
                <Keys />
                <p>
                  WASD 或方向键控制移动，鼠标控制朝向。左键或 F 挥扫，右键或 Q 甩胶。按 Esc
                  暂停，进度自动保存在本机。
                </p>
                <button className="primary" onClick={() => set('front')}>
                  知道了
                  <Check />
                </button>
              </>
            ) : (
              <>
                <small>考勤室</small>
                <h2>重新开班？</h2>
                <p>这会替换本机的本班进度，已打开的门和领到的工具都会重置。</p>
                <button className="primary" onClick={() => g.begin()}>
                  重新开始
                  <ArrowRight />
                </button>
                <button className="minor" onClick={() => set('front')}>
                  取消
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function Chart({ game: g }: Props) {
  const seen = (key: string) => g.visited.includes(key)
  return (
    <section className="chart">
      <button className="close" aria-label="收起地图" onClick={() => g.setPhase('play')}>
        <X />
      </button>
      <small>环境卫生部　/　管线巡查</small>
      <h2>检修地图</h2>
      <svg viewBox="-22 -19 44 25">
        {halls
          .filter((r) => seen(r.id))
          .map((r) => (
            <rect
              key={r.id}
              x={r.x0 - 0.6}
              y={r.z0 - 0.6}
              width={r.x1 - r.x0 + 1.2}
              height={r.z1 - r.z0 + 1.2}
              fill="#49706c"
            />
          ))}
        {rooms
          .filter((r) => seen(r.id))
          .map((r) => (
            <g key={r.id}>
              <rect
                x={r.x0 - 0.5}
                y={r.z0 - 0.5}
                width={r.x1 - r.x0 + 1}
                height={r.z1 - r.z0 + 1}
                rx=".64"
                strokeWidth=".12"
                stroke={g.room === r.id ? '#ffd26a' : '#779c95'}
                fill={g.room === r.id ? '#465e52' : '#28484c'}
              />
              <text
                x={(r.x0 + r.x1) / 2}
                y={r.z0 + 1.28}
                fill="#efeed3"
                textAnchor="middle"
                fontSize="1.04"
                fontWeight="bold"
              >
                {r.name}
              </text>
            </g>
          ))}
        {gates.map((d) => {
          const known = rooms.some(
            (r) => seen(r.id) && d.x >= r.x0 - 1 && d.x <= r.x1 + 1 && d.z >= r.z0 - 1 && d.z <= r.z1 + 1,
          )
          if (!known) return null
          return (
            <rect
              key={d.id}
              x={d.x - (d.side ? 0.22 : 1.1)}
              y={d.z - (d.side ? 1.1 : 0.22)}
              width={d.side ? 0.44 : 2.2}
              height={d.side ? 2.2 : 0.44}
              fill={g.doors[d.id] ? '#6de4b7' : '#ff8160'}
            />
          )
        })}
        <circle cx={g.player.x} cy={g.player.z} r=".52" stroke="#453a26" strokeWidth=".15" fill="#ffd056" />
      </svg>
      <div className="legend">
        <b>● 桶仔</b>
        <b>━ 已开</b>
        <b>━ 未开</b>
      </div>
      <p>{g.goal}</p>
    </section>
  )
}
function Modal({ game: g }: Props) {
  return (
    <div className="veil">
      {g.phase === 'map' ? (
        <Chart game={g} />
      ) : (
        <section>
          {g.phase === 'pause' && (
            <>
              <small>魔王城 · 夜班组</small>
              <h2>休息一下</h2>
              <p>{g.goal}</p>
              <Keys />
              <button className="primary" onClick={() => g.setPhase('play')}>
                继续值班
                <ArrowRight />
              </button>
              <button className="minor" onClick={() => g.setPhase('title')}>
                保存并回到标题
              </button>
            </>
          )}
          {g.phase === 'end' && (
            <>
              <small>复生管道　/　工单 01</small>
              <h2>两位工友，全部到岗！</h2>
              <p>北门已从里面打开。下次检修，能少跑半座城了。</p>
              <p>
                巡查 {rooms.filter((r) => g.visited.includes(r.id)).length} / {rooms.length} 区　·　
                {g.bonus ? '已领夜班补贴' : '夜班补贴待领'}
              </p>
              <button className="primary" onClick={() => g.setPhase('play')}>
                再逛一圈
                <ArrowRight />
              </button>
              <button className="minor" onClick={() => g.setPhase('title')}>
                打卡下班
              </button>
            </>
          )}
          {g.phase === 'down' && (
            <>
              <small>工伤受理处</small>
              <h2>这次轮到你复生了。</h2>
              <p>豆丁把你捞了起来。工具和已开启的通路都会保留。</p>
              <button className="primary" onClick={() => g.retry()}>
                回大厅
                <ArrowRight />
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export function GameHUD({ game: g }: Props) {
  if (g.phase === 'title') return <Title game={g} />
  if (g.phase !== 'play') return <Modal game={g} />
  const tag = g.carrying ? '工友 × 1' : g.player.loaded ? '紫胶已吸附' : g.upgrade ? '拧水夹' : '棉线拖把'
  return (
    <div className="hud">
      <div className="status">
        <div className="health">
          {Array.from({ length: g.maxHp }, (_, i) => (
            <Heart
              size={21}
              key={i}
              fill={g.hp > i ? '#ff775d' : '#34454b'}
              color={g.hp > i ? '#ffab7f' : '#687d80'}
            />
          ))}
        </div>
        <span>{tag}</span>
      </div>
      <div className="task">
        <strong>{g.location}</strong>
        <span>{g.goal}</span>
      </div>
      {!g.dialogue && (
        <>
          <div className="tools">
            <button className="sq" title="地图 M" aria-label="地图" onClick={() => g.setPhase('map')}>
              <Map />
            </button>
            <Sound game={g} />
            <button className="sq" title="暂停 Esc" aria-label="暂停" onClick={() => g.setPhase('pause')}>
              <Pause />
            </button>
          </div>
          {g.toast && <div className="toast">{g.toast}</div>}
          {g.prompt && (
            <button className="prompt" onClick={() => g.interact()}>
              <kbd>{g.prompt.key}</kbd>
              {g.prompt.label}
            </button>
          )}
          <div className="foot">
            <Keys />
          </div>
        </>
      )}
      {g.dialogue && (
        <div className="dialogue" onClick={() => g.advance()}>
          <div className="bubble">
            <b>{g.dialogue.speaker}</b>
            <p>{g.dialogue.lines[0]}</p>
            <div>
              <kbd>E</kbd> {g.dialogue.lines.length > 1 ? '继续' : '收起'}
              <ChevronRight size={16} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
