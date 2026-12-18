import { useEffect, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Castle,
  Check,
  ChevronRight,
  Skull,
  Heart,
  Map,
  Moon,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { skills, zones } from '../levels/castle'
import { Controls, Ledger, ShiftEnd, SkillIcon, tint } from './FieldBook'
import './ledger.css'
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
function Keys({ game: g }: Props) {
  const list = ['WASD 移动', 'F 挥扫', 'E 互动', '空格 翻滚']
  if (g.has(g.element)) list.push('Q 甩出')
  if (skills.slice(1, 8).some((s) => g.has(s.id))) list.push('1–8 切换')
  for (const [id, label] of [
    ['slam', 'R 震地'],
    ['hook', 'X 钩索'],
    ['guard', 'C 护盾'],
  ]) {
    if (g.has(id)) list.push(label)
  }
  list.push('M 地图', 'Tab 手册')
  return (
    <div className="keys">
      {list.map((label) => (
        <span key={label}>
          <kbd>{label.split(' ')[0]}</kbd>
          {label.split(' ')[1]}
        </span>
      ))}
    </div>
  )
}

function Title({ game: g }: Props) {
  const saved = g.readSave()
  const [view, set] = useState<'front' | 'keys' | 'reset' | 'south'>('front')
  useEffect(() => {
    if (view === 'front') return
    function guard(e: KeyboardEvent) {
      if (e.code === 'Escape') set('front')
      // Keep the global Enter shortcut behind the handbook and reset dialog.
      if (e.code === 'Enter') e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', guard, true)
    return () => window.removeEventListener('keydown', guard, true)
  }, [view])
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
        <p>天亮之前，把工友们带回来。</p>
        <div className="menu">
          <button className="primary" onClick={() => g.begin(!!saved)}>
            {saved ? '继续值班' : '打卡上班'}
            <ArrowRight />
          </button>
          {saved ? (
            <button className="minor" onClick={() => set('reset')}>
              重新开班
            </button>
          ) : (
            <button className="minor" onClick={() => set('south')}>
              从南门出发
            </button>
          )}
          <button className="minor" onClick={() => set('keys')}>
            <BookOpen size={18} /> 员工手册
          </button>
        </div>
      </div>
      {view !== 'front' && (
        <div className="veil">
          <section className={view === 'keys' ? 'training' : ''}>
            <button className="close" onClick={() => set('front')} aria-label="关闭">
              <X />
            </button>
            {view === 'keys' ? (
              <>
                <small>夜班组 · 岗前培训</small>
                <h2>员工手册</h2>
                <p>
                  你是夜班清洁工桶仔。先扫起大厅里的发光工牌，送到复生舱旁的黄铜回收斗。工友复生后，别忘了问问他们城里的事。
                </p>
                <Controls />
                <p>沿途找到的新工具会记在手册里。点亮传送站，就能从地图返回。进度自动保存在本机。</p>
                <button className="primary" onClick={() => set('front')}>
                  知道了
                  <Check />
                </button>
              </>
            ) : view === 'south' ? (
              <>
                <small>已玩过序章？</small>
                <h2>从南门出发</h2>
                <p>
                  跳过复生管道的第一张工单。桶仔已领到拧水夹，大厅的南门已经打开。失物库和东边的花圃依然可以探索。
                </p>
                <button className="primary" onClick={() => g.begin(false, true)}>
                  前往月泉浴场 <ArrowRight />
                </button>
                <button className="minor" onClick={() => set('front')}>
                  返回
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
                <button className="minor" onClick={() => g.begin(false, true)}>
                  重置并从南门出发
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

function Modal({ game: g }: Props) {
  return (
    <div className="veil">
      {g.phase === 'map' || g.phase === 'book' ? (
        <Ledger game={g} />
      ) : g.phase === 'end' ? (
        <ShiftEnd game={g} />
      ) : (
        <section>
          {g.phase === 'pause' && (
            <>
              <small>魔王城 · 夜班组</small>
              <h2>休息一下</h2>
              <p>{g.goal}</p>
              <Controls />
              <div className="pause-links">
                <button className="minor" onClick={() => g.setPhase('map')}>
                  <Map size={16} /> 巡查地图
                </button>
                <button className="minor" onClick={() => g.setPhase('book')}>
                  <BookOpen size={16} /> 员工手册
                </button>
              </div>
              <button className="primary" onClick={() => g.setPhase('play')}>
                继续值班
                <ArrowRight />
              </button>
              <button className="minor" onClick={() => g.setPhase('title')}>
                保存并回到标题
              </button>
            </>
          )}
          {g.phase === 'down' && (
            <>
              <small>工伤受理处</small>
              <h2>这次轮到你复生了。</h2>
              <p>医务室把你的拖把也捞了回来。领到的工具和已开启的通路都会保留。</p>
              <button className="primary" onClick={() => g.retry()}>
                {g.checkpoint ? '回维修站' : '回大厅'}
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
  const equipped = skills.find((s) => s.id === g.element && g.has(s.id))
  const boss = g.combat.boss
  const powered = skills.slice(1, 8).some((s) => g.has(s.id))
  const tag = g.carrying
    ? '工友 × 1'
    : g.player.loaded && g.element === 'glue'
      ? '已吸附紫胶'
      : (equipped?.name ?? '棉线拖把')
  return (
    <div className="hud">
      <div className="player-gauges">
        <div className="status">
          <div className="health" aria-label={`体力 ${g.hp}/${g.maxHp}`}>
            {Array.from({ length: g.maxHp }, (_, i) => (
              <Heart
                size={g.maxHp > 9 ? 16 : 19}
                key={i}
                fill={g.hp > i ? '#ff775d' : '#34454b'}
                color={g.hp > i ? '#ffab7f' : '#687d80'}
              />
            ))}
          </div>
          <span>{tag}</span>
          {powered && (
            <div className="charge" title={'蓄能 ' + Math.round(g.charge) + '%'}>
              <i style={{ width: g.charge + '%' }} />
            </div>
          )}
        </div>
        {powered && !g.dialogue && (
          <div className="hotbar">
            {skills
              .slice(0, 8)
              .filter((s) => g.has(s.id))
              .map((s) => (
                <button
                  key={s.id}
                  aria-label={s.name}
                  aria-pressed={s.id === g.element}
                  title={s.key + ' · ' + s.name}
                  style={tint(s.color)}
                  onClick={() => g.select(s.id)}
                >
                  <SkillIcon id={s.id} size={17} />
                  <b>{s.key}</b>
                </button>
              ))}
          </div>
        )}
      </div>
      {boss && boss.hp > 0 ? (
        <div className="task boss-bar">
          <strong>
            <Skull size={17} /> {boss.name}
          </strong>
          <div>
            <i style={{ width: Math.min(100, (boss.hp / boss.maxHp) * 100) + '%' }} />
          </div>
        </div>
      ) : (
        <div className="task" title={g.guidance}>
          <strong style={{ color: zones[g.zone].color }}>{g.location}</strong>
          <span>{g.ringing > 0 ? '音叉余响 · ' + Math.ceil(g.ringing) + ' 秒' : g.goal}</span>
        </div>
      )}
      {!g.dialogue && (
        <>
          <div className="tools">
            <button className="sq" title="地图 M" aria-label="地图" onClick={() => g.setPhase('map')}>
              <Map />
              <b>M</b>
            </button>
            <button
              className="sq"
              title="员工手册 Tab"
              aria-label="员工手册"
              onClick={() => g.setPhase('book')}
            >
              <BookOpen />
              <b>Tab</b>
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
            <Keys game={g} />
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
