import { useState, useEffect } from 'react'
import { ChevronLeft, ArrowRight } from 'lucide-react'
import type { Shift } from '../game/shift'
import { sound } from '../game/audio'
import { code } from '../game/knocks'
import { Illustration } from './Illustration'
import './opening.css'

const leaves = [
  ['傍晚六点，魔王城打烊。', '勇者捡走最后一枚金币，心满意足地回家了。'],
  ['这时候，桶仔才刚上班。', '魔王城环境卫生部，夜班清洁工。值班范围包括地板、墙角，以及地板上的同事。'],
  ['门卫每天都得复生一次。', '照例，把工牌和残骸一起扫进回收斗。等一声「叮」，工友就能走着去吃夜宵。'],
  [
    '可今晚，花名册在自己擦字。',
    '维修班的名字一个接一个地消失。大厅里还躺着两位门卫，北门的铜管忽然响了。',
  ],
]
export function Opening({ game: g }: { game: Shift }) {
  const [page, set] = useState(0)
  const last = page === leaves.length - 1
  function turn(delta = 1) {
    if (delta === 1 && last) {
      g.finishStory()
      return
    }
    if (page === 0 && delta < 0) return
    sound.uiBlip()
    set(page + delta)
  }
  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
      if (e.code === 'Escape') {
        g.finishStory()
        return
      }
      if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(e.code)) return
      if (['Enter', 'Space', 'ArrowRight', 'KeyE', 'ArrowLeft'].includes(e.code)) {
        e.preventDefault()
        turn(e.code === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', navigate)
    const timers = last
      ? [...code].map((letter, i) => window.setTimeout(() => sound.knock(letter === '叮'), 370 + 440 * i))
      : []
    if (page === 2) timers.push(window.setTimeout(() => sound.healChime(), 350))
    return () => {
      window.removeEventListener('keydown', navigate)
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [page, g])
  return (
    <div className="opening" role="dialog" aria-label="魔王城夜班 · 序幕">
      <div className="folio">
        <div className="folio-nav">
          <span>
            魔王城 <i /> 夜班交接簿
          </span>
          <button onClick={() => g.finishStory()}>
            {g.storyReplay ? '返回标题' : '跳过序幕'} <kbd>Esc</kbd>
          </button>
        </div>
        <div className="comic-paper">
          <div key={page} className="leaf" onClick={() => turn()}>
            <Illustration page={page} />
            <div className="narrator" aria-live="polite">
              <b>{leaves[page][0]}</b>
              <p>{leaves[page][1]}</p>
            </div>
          </div>
        </div>
        <div className="folio-controls">
          <button aria-label="上一页" disabled={!page} onClick={() => turn(-1)}>
            <ChevronLeft size={21} />
            上一页
          </button>
          <div className="page-tally" aria-label={'第' + (page + 1) + '页，共四页'}>
            {leaves.map((_, i) => (
              <i key={i} className={i === page ? 'here' : ''} />
            ))}
          </div>
          <button className="turn-page" onClick={() => turn()}>
            {last ? (g.storyReplay ? '返回标题' : '打卡上班') : '下一页'}
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
    </div>
  )
}
