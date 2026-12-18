import { Canvas } from '@react-three/fiber'
import { useLayoutEffect, useReducer, useState } from 'react'
import { Shift } from './game/shift'
import { useInputController } from './game/useInputController'
import { GameWorld } from './scene/GameWorld'
import { GameHUD } from './components/GameHUD'

export function App() {
  const [game] = useState(() => new Shift())
  const [revision, refresh] = useReducer((i: number) => i + 1, 0)
  useLayoutEffect(() => {
    game.onChange = refresh
    return () => {
      game.onChange = () => {}
    }
  }, [game])
  useInputController(game)
  return (
    <main
      onClick={(e) => {
        if (e.target instanceof HTMLElement) e.target.blur()
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.55]}
        camera={{ fov: 35, near: 0.1, far: 70, position: [0, 10, 9] }}
        gl={{ antialias: true, alpha: false }}
      >
        <GameWorld game={game} revision={revision} />
      </Canvas>
      <GameHUD game={game} />
    </main>
  )
}
