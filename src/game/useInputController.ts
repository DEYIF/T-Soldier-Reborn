import { useEffect } from 'react'
import type { Shift } from './shift'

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
      if (e.code === 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return
      const k = e.code
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(k)) e.preventDefault()
      if (e.repeat) return
      if (game.phase === 'title') {
        if (k === 'Enter') game.begin(!!game.readSave())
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
      if (k === 'Escape' || k === 'KeyM') {
        clear()
        game.setPhase(game.phase !== 'play' ? 'play' : k === 'KeyM' ? 'map' : 'pause')
        return
      }
      if (game.phase !== 'play') return
      held.add(k)
      sync()
      if (k === 'KeyF' || k === 'KeyJ') game.sweep()
      if (k === 'KeyQ') game.fling()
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
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    window.addEventListener('pagehide', save)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      window.removeEventListener('pagehide', save)
    }
  }, [game])
}
