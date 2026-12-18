import { useEffect } from 'react'
import type { Shift } from './shift'
import { elements } from '../levels/castle'

export function useInputController(game: Shift) {
  useEffect(() => {
    const held = new Set<string>()
    const axis = (a: string, b: string) => Number(held.has(a) || held.has(b))
    function sync() {
      game.dx = axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft')
      game.dz = axis('KeyS', 'ArrowDown') - axis('KeyW', 'ArrowUp')
    }
    function clear() {
      held.clear()
      sync()
      game.aim = null
    }
    function down(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (game.phase === 'story') return
      if (e.code === 'Tab' && game.phase !== 'title') e.preventDefault()
      if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return
      const k = e.code
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(k)) e.preventDefault()
      if (e.repeat) return
      if (game.phase === 'title') {
        if (k === 'Enter') game.startGame()
        return
      }
      if (game.dialogue) {
        if (['KeyE', 'Enter', 'Space', 'Escape', 'KeyF'].includes(k)) game.advance()
        return
      }
      if (game.phase === 'end' || game.phase === 'down') {
        if (k === 'Enter') game.phase === 'down' ? game.retry() : game.setPhase('play')
        return
      }
      if (k === 'Escape' || k === 'KeyM' || k === 'Tab') {
        clear()
        const next = k === 'KeyM' ? 'map' : k === 'Tab' ? 'book' : 'pause'
        game.setPhase(game.phase === next || (k === 'Escape' && game.phase !== 'play') ? 'play' : next)
        return
      }
      if (game.phase !== 'play') return
      held.add(k)
      sync()
      if (k === 'KeyF' || k === 'KeyJ') game.sweep()
      if (k === 'KeyQ') game.fling()
      if (/^Digit[1-8]$/.test(k)) game.select(elements[Number(k[5]) - 1])
      if (k === 'KeyR') game.action('slam')
      if (k === 'KeyX') game.action('hook')
      if (k === 'KeyC') game.action('guard')
      if (k === 'KeyE' || k === 'Enter') game.interact()
      if (k === 'Space' || k === 'ShiftLeft') game.roll()
    }
    function up(e: KeyboardEvent) {
      held.delete(e.code)
      sync()
    }
    function blur() {
      clear()
      if (game.phase === 'play' && !game.dialogue) game.setPhase('pause')
    }
    function save() {
      game.save()
    }
    function wheel(e: WheelEvent) {
      if (game.phase === 'play' && !game.dialogue && e.deltaY) game.wheel(Math.sign(e.deltaY))
    }
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    window.addEventListener('pagehide', save)
    return () => {
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      window.removeEventListener('pagehide', save)
    }
  }, [game])
}
