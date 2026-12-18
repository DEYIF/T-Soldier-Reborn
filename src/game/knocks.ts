import { sound } from './audio.ts'
import { clearLine, distance } from './collision.ts'
import type { Shift, Prompt } from './shift.ts'

export const code = '咚叮叮咚'
export const pipes = [
  { x: 1.72, z: -3.64, name: '咚', tint: '#ffaf48' },
  { x: 4.28, z: -3.64, name: '叮', tint: '#6ff4e1' },
]
function reachable(g: Shift) {
  return pipes.filter((p) => distance(g.player, p) < 2.12 && clearLine(g.player, p, g.doors))
}
export function pipePrompt(g: Shift): Prompt | null {
  if (g.doors.shortcut || g.room !== 'lobby' || !reachable(g).length) return null
  return {
    key: 'E',
    label: '听听北门里的动静',
    action: () => {
      g.pipeReply = 0
      g.knocks = ''
      g.note('管子那头有人在敲。两只管口都留着拖把柄的划痕。')
    },
  }
}
export function playReply(g: Shift, dt: number) {
  if (g.pipeReply < 0) return
  if (g.room !== 'lobby' || g.doors.shortcut) {
    g.pipeReply = -1
    return
  }
  const beat = Math.floor(g.pipeReply / 0.5)
  g.pipeReply += dt
  if (beat === Math.floor(g.pipeReply / 0.5)) return
  const pipe = pipes.find((p) => p.name === code[beat])!
  sound.knock(pipe === pipes[1])
  g.burst(pipe, pipe.tint)
  if (beat === code.length - 1) g.pipeReply = -1
}
export function strikePipe(g: Shift) {
  if (g.room !== 'lobby' || g.doors.shortcut) return false
  const angle = (p: (typeof pipes)[number]) => Math.atan2(p.x - g.player.x, p.z - g.player.z)
  const score = (p: (typeof pipes)[number]) => Math.cos(g.player.facing - angle(p))
  const hit = reachable(g)
    .filter((p) => score(p) > 0.54)
    .sort((a, b) => score(b) - score(a))[0]
  if (!hit) return false
  g.pipeReply = -1
  sound.knock(hit === pipes[1])
  g.burst(hit, hit.tint)
  g.knocks = (g.knocks + hit.name).slice(-code.length)
  if (g.knocks === code) {
    g.doors.shortcut = true
    sound.healChime()
    g.note('「自己人！快进来。」北门开了。')
    g.progress()
  } else {
    g.note(g.knocks.split('').join('  ·  '))
  }
  return true
}
