import { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { parcels, parcelAt, pitch, type Parcel } from '../game/parcels'
import type { Shift } from '../game/shift'
import { assemble, brass, copper, deep, ink, teal, red, cream, mint } from './machines/parts'

const parcel = assemble((p) => {
  p.box('#c55c27', [0, 0.29, 0], [0.61, 0.56, 0.59], 0.061)
  p.box('#ec9542', [0, 0.49, 0], [0.64, 0.16, 0.62], 0.036)
  p.box(cream, [0, 0.29, 0], [0.091, 0.594, 0.638])
  p.box(cream, [0, 0.29, 0], [0.66, 0.584, 0.084])
  p.drum(red, [0, 0.611, 0], 0.098, 0.036)
  p.box('#fff6b6', [0.17, 0.296, 0.304], [0.147, 0.12, 0.02], 0.01, [0, 0, 0.18])
  p.box(copper, [0.17, 0.301, 0.318], [0.08, 0.019, 0.012])
})
const returned = assemble((p) => {
  p.drum(teal, [0, 0.01, 0], 0.28, 0.06)
  p.box(mint, [-0.092, 0.057, 0.035], [0.185, 0.025, 0.077], 0.009, [0, -0.79, 0])
  p.box(mint, [0.068, 0.057, 0.01], [0.307, 0.025, 0.077], 0.009, [0, 0.88, 0])
})
const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.54 })
function makeBoard(q: Parcel) {
  return assemble((p) => {
    const w = q.width * pitch,
      d = (q.cells.length / q.width) * pitch
    p.box(deep, [(w - pitch) / 2, 0.043, (d - pitch) / 2], [w + 0.078, 0.087, d + 0.078], 0.038)
    for (let i = 0; i < q.cells.length; i++) {
      const tag = q.cells[i],
        x = (i % q.width) * pitch,
        z = Math.floor(i / q.width) * pitch
      const tint = tag === '~' ? '#2086c1' : tag === '#' ? ink : tag === '*' ? brass : '#60817c'
      p.box(tint, [x, 0.085, z], [pitch - 0.026, 0.057, pitch - 0.026], 0.027)
      if (tag === '#') {
        p.box(ink, [x, 0.191, z], [0.74, 0.23, 0.71], 0.069)
        for (const k of [-1, 0, 1])
          p.box('#efaa46', [x + k * 0.2, 0.31, z], [0.083, 0.021, 0.482], 0.01, [0, -0.43, 0])
      } else if (tag === '~') {
        for (const k of [-1, 0, 1]) {
          p.box('#80dfff', [x + k * 0.066, 0.12, z + k * 0.179], [0.402, 0.021, 0.04], 0.01)
        }
      } else if (tag === '*') {
        p.drum('#924a28', [x, 0.129, z], 0.327, 0.031)
        p.ring('#fff098', [x, 0.157, z], 0.292, 0.033)
        p.box('#fff27c', [x, 0.163, z], [0.24, 0.026, 0.24], 0.013, [0, 0.785, 0])
      } else if (tag === 'B') p.ring('#b2e7cf', [x, 0.12, z], 0.225, 0.02)
      else p.drum('#9dbeb4', [x, 0.127, z], 0.047, 0.016)
    }
    const z = d,
      x = w - pitch
    p.box(deep, [0, 0.117, z], [0.56, 0.203, 0.456], 0.06)
    p.box(copper, [0, 0.409, z], [0.09, 0.579, 0.09])
    p.box(cream, [0, 0.625, z], [0.662, 0.46, 0.12], 0.035, [-0.26, 0, 0])
    p.ball(red, [0, 0.78, z + 0.035], [0.072, 0.065, 0.06])
    for (let k = 0; k < 3; k++)
      p.box(copper, [0, 0.667 - 0.078 * k, z + 0.074 + k * 0.02], [0.41 - k * 0.069, 0.026, 0.023])
    p.drum(ink, [x, 0.091, z], 0.347, 0.172)
    p.drum(brass, [x, 0.18, z], 0.285, 0.042)
    p.drum(red, [x, 0.253, z], 0.238, 0.122)
    p.ring(cream, [x, 0.322, z], 0.132, 0.018)
  })
}
function Table({ q, game }: { q: Parcel; game: Shift }) {
  const board = useMemo(() => makeBoard(q), [q])
  useEffect(() => () => board.dispose(), [board])
  const group = useRef<T.Group>(null!)
  const glow = useRef<T.Mesh>(null!)
  const dest = parcelAt(game, q)
  const target = q.cells.indexOf('*')
  useFrame(({ clock }, dt) => {
    const p = group.current.position
    const x = dest.x - q.x,
      z = dest.z - q.z
    p.x = T.MathUtils.damp(p.x, x, 19, dt)
    p.z = T.MathUtils.damp(p.z, z, 19, dt)
    p.y = 0.141 + Math.min(0.25, Math.hypot(p.x - x, p.z - z) * 0.24)
    if (glow.current) glow.current.scale.setScalar(0.95 + 0.085 * Math.sin(clock.elapsedTime * 5))
  })
  return (
    <group position={[q.x, 0, q.z]}>
      <mesh geometry={board} material={surface} castShadow receiveShadow />
      {!dest.done && (
        <mesh
          ref={glow}
          position={[(target % q.width) * pitch, 0.188, Math.floor(target / q.width) * pitch]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.295, 0.33, 32]} />
          <meshBasicMaterial color="#fff891" />
        </mesh>
      )}
      <group ref={group}>
        <mesh geometry={dest.done ? returned : parcel} material={surface} castShadow />
      </group>
    </group>
  )
}
export function Parcels({ game }: { game: Shift }) {
  if (!game.complete) return null
  return (
    <>
      {parcels.map((q) =>
        Math.abs(q.x - game.player.x) < 22 && Math.abs(q.z - game.player.z) < 18 ? (
          <Table game={game} q={q} key={q.room} />
        ) : null,
      )}
    </>
  )
}
