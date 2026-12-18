import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Castle,
  ChevronRight,
  Skull,
  Heart,
  Map,
  Moon,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { skills, zones } from '../levels/castle'
import { Controls, Ledger, MouseKey, ShiftEnd, SkillIcon, tint } from './FieldBook'
import './ledger.css'
import { Opening } from './Opening'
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

function Title({ game: g }: Props) {
  return (
    <div className="title">
      <div className="badge">
        <Castle size={20} /> 魔王城环境卫生部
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
          <button className="primary" onClick={() => g.startGame()}>
            开始游戏 <ArrowRight />
          </button>
          <button className="minor" onClick={() => g.startStory(true)}>
            <BookOpen size={18} /> 查看背景故事
          </button>
        </div>
      </div>
    </div>
  )
}

function PauseMenu({ game: g }: Props) {
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (!confirming) return
    function cancel(e: KeyboardEvent) {
      if (e.code !== 'Escape') return
      e.stopImmediatePropagation()
      setConfirming(false)
    }
    window.addEventListener('keydown', cancel, true)
    return () => window.removeEventListener('keydown', cancel, true)
  }, [confirming])
  if (confirming)
    return (
      <div role="alertdialog" aria-labelledby="restart-title" aria-describedby="restart-note">
        <small>魔王城 · 交班室</small>
        <h2 id="restart-title">从头开始值班？</h2>
        <p id="restart-note">重新开始会覆盖本机存档。已探索的房间、领到的工具和接回的工友都会重置。</p>
        <button className="primary" onClick={() => setConfirming(false)}>
          取消，保留进度
        </button>
        <button className="minor restart" onClick={() => g.startStory(false)}>
          <RotateCcw size={16} /> 确认重新开始
        </button>
      </div>
    )
  return (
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
        继续值班 <ArrowRight />
      </button>
      <div className="pause-links">
        <button className="minor" onClick={() => g.setPhase('title')}>
          保存并回到标题
        </button>
        <button className="minor restart" onClick={() => setConfirming(true)}>
          <RotateCcw size={16} /> 重新开始
        </button>
      </div>
    </>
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
        <section className={g.phase === 'pause' ? 'pause-room' : ''}>
          {g.phase === 'pause' && <PauseMenu game={g} />}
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

function WheelHint({ count, talking }: { count: number; talking: boolean }) {
  // A loaded save or an overlay remount isn't a new unlock.
  const before = useRef(count)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (talking) return
    if (before.current < 2 && count >= 2) setVisible(true)
    before.current = count
  }, [count, talking])
  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(() => setVisible(false), 4600)
    return () => window.clearTimeout(timer)
  }, [visible])
  return visible && !talking ? (
    <div className="wheel-hint">
      <MouseKey active="wheel" />
      滚动滚轮切换工具
    </div>
  ) : null
}

function PromptKey({ code }: { code: string }) {
  if (code !== 'F' && code !== 'Q') return <kbd>{code}</kbd>
  return (
    <span className="mouse-key">
      <MouseKey active={code === 'F' ? 'left' : 'right'} />
      {code === 'F' ? '左键' : '右键'}
    </span>
  )
}

export function GameHUD({ game: g }: Props) {
  if (g.phase === 'title') return <Title game={g} />
  if (g.phase === 'story') return <Opening game={g} />
  if (g.phase !== 'play') return <Modal game={g} />
  const equipped = skills.find((s) => s.id === g.element && g.has(s.id))
  const boss = g.combat.boss
  const available = skills.slice(0, 8).filter((s) => g.has(s.id))
  const powered = available.some((s) => s.id !== 'glue')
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
            {available.map((s) => (
              <button
                key={s.id}
                aria-label={s.name}
                aria-pressed={s.id === g.element}
                title={s.name + ' · 滚轮切换'}
                style={tint(s.color)}
                onClick={() => g.select(s.id)}
              >
                <SkillIcon id={s.id} size={17} />
              </button>
            ))}
          </div>
        )}
        <WheelHint count={available.length} talking={!!g.dialogue} />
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
              <PromptKey code={g.prompt.key} />
              {g.prompt.label}
            </button>
          )}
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
