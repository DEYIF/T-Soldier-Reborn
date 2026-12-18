import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { assemble, copper, brass, ink, cream, teal } from './machines/parts'
import { pipes } from '../game/knocks'
import type { Shift } from '../game/shift'
const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.41, metalness: 0.21 })
const pipeParts = pipes.map((pipe, i) =>
  assemble((p) => {
    const radius = i ? 0.225 : 0.345
    const h = i ? 1.46 : 1.1
    p.drum(ink, [0, 0.13, 0], 0.415, 0.25, undefined, 0.445, 8)
    p.drum(i ? teal : copper, [0, h / 2, 0], radius, h)
    for (const y of [0.31, h - 0.24]) p.ring(brass, [0, y, 0], radius, 0.05)
    p.ring(pipe.tint, [0, h, 0], radius, 0.06)
    p.drum(ink, [0, h + 0.01, 0], radius - 0.051, 0.01)
    for (const s of [-1, 1]) p.ball(cream, [s * 0.13, h - 0.23, radius], [0.038, 0.041, 0.035])
    p.box(ink, [0, 0.6, radius + 0.025], [0.34, 0.23, 0.06])
    for (let j = 0; j < 2 + i; j++)
      p.box(pipe.tint, [(j - (1 + i) / 2) * 0.105, 0.6, radius + 0.07], [0.055, 0.105, 0.03])
  }),
)
function Pipe({ game, index }: { game: Shift; index: number }) {
  const pipe = pipes[index]
  const mesh = useRef<T.Mesh>(null!)
  useFrame(() => {
    const wave = game.particles.find((p) => p.x === pipe.x && p.z === pipe.z && p.color === pipe.tint)
    const t = wave ? wave.time : 0
    mesh.current.scale.y = 1 + t * 0.35 * Math.sin(40 * t)
  })
  return (
    <mesh
      ref={mesh}
      position={[pipe.x, 0, pipe.z]}
      geometry={pipeParts[index]}
      material={metal}
      castShadow
      dispose={null}
    />
  )
}
export function KnockPipes({ game }: { game: Shift }) {
  return (
    <>
      <Pipe game={game} index={0} />
      <Pipe game={game} index={1} />
      {!game.doors.shortcut && (
        <group position={[3, 0.035, -3.81]}>
          {Array.from({ length: 4 }, (_, i) => (
            <mesh key={i} position={[(i - 1.5) * 0.39, 0, 0]}>
              <cylinderGeometry args={[0.126, 0.156, 0.06, 12]} />
              <meshBasicMaterial color={pipes.find((p) => p.name === game.knocks[i])?.tint ?? '#385158'} />
            </mesh>
          ))}
        </group>
      )}
    </>
  )
}
