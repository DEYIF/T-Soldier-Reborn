import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Shift } from '../game/shift'
import { off, reach, trapPose, traps, type Trap } from '../game/traps'
import { assemble, brass, cream, deep, ink, red, teal } from './machines/parts'

const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.47, metalness: 0.11 })
const glow = new T.MeshBasicMaterial({ vertexColors: true })
const vapor = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.76,
  color: '#efefed',
  depthWrite: false,
})

const track = assemble((p) => {
  p.box(ink, [0, 0.049, 0], [4.58, 0.093, 0.41])
  for (const i of [-1, 1]) {
    p.box(brass, [0, 0.093, 0.135 * i], [4.42, 0.045, 0.045])
    p.box(deep, [2.15 * i, 0.125, 0], [0.31, 0.21, 0.63])
  }
  p.drum(teal, [0, 0.107, 0], 0.27, 0.062)
  p.drum('#74e1ff', [0, 0.145, 0], 0.18, 0.027)
})
const sweeper = assemble((p) => {
  for (let n = 0; n < 12; n++) {
    const a = (Math.PI * n) / 6
    p.drum(
      n % 3 ? cream : '#56cdff',
      [0.442 * Math.sin(a), 0.19, 0.442 * Math.cos(a)],
      0.093,
      0.34,
      undefined,
      0.165,
      7,
    )
  }
  p.drum(ink, [0, 0.38, 0], 0.478, 0.16)
  p.drum(red, [0, 0.49, 0], 0.415, 0.135)
  p.drum(brass, [0, 0.58, 0], 0.235, 0.074)
  p.drum('#55d9ff', [0, 0.626, 0], 0.152, 0.025)
  for (const i of [-1, 1]) p.box(cream, [i * 0.326, 0.568, 0], [0.116, 0.031, 0.139])
})
const grate = assemble((p) => {
  p.drum(ink, [0, 0.065, 0], 0.52, 0.11)
  p.ring(brass, [0, 0.121, 0], 0.45, 0.057)
  for (let k = -2; k <= 2; k++)
    p.box('#ac7960', [k * 0.133, 0.125, 0], [0.063, 0.052, 0.78 - 0.088 * Math.abs(k)])
})
const steam = assemble((p) => {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    p.ball(cream, [0.58 * Math.sin(a), 0.29 + 0.056 * (i % 3), 0.58 * Math.cos(a)], [0.39, 0.37, 0.4])
  }
  p.ball(cream, [0, 0.66, 0], [0.5, 0.56, 0.5])
})
const terminal = assemble((p) => {
  p.drum(ink, [0, 0.086, 0], 0.4, 0.167)
  p.drum(teal, [0, 0.218, 0], 0.303, 0.148)
  p.drum(brass, [0, 0.362, 0], 0.24, 0.175)
  p.ball('#ffde6b', [0, 0.478, 0], [0.168, 0.172, 0.168])
})
const discharge = assemble((p) => {
  for (const sign of [-1, 1]) {
    p.pipe('#ffd634', 0.074, [
      [0, 0.36, 0],
      [sign * 0.65, 0.47, 0.09],
      [sign * 1.14, 0.26, -0.096],
      [sign * 1.64, 0.43, 0],
      [sign * reach.arc, 0.18, 0],
    ])
    p.pipe('#fff490', 0.041, [
      [0, 0.23, 0],
      [sign * 0.91, 0.17, -0.081],
      [sign * 1.24, 0.47, 0.11],
      [sign * reach.arc, 0.2, 0],
    ])
    p.ball('#fffbbe', [sign * reach.arc, 0.18, 0], [0.128, 0.128, 0.128])
  }
})
const belt = assemble((p) => {
  p.box(ink, [0, 0.05, 0], [reach.belt * 2, 0.1, 1.51])
  for (const side of [-1, 1]) {
    p.box(brass, [0, 0.098, side * 0.677], [reach.belt * 2, 0.053, 0.067])
    for (let i = -4; i <= 4; i++) p.box('#e0ad67', [i * 0.46, 0.113, side * 0.585], [0.22, 0.043, 0.062])
  }
  for (let i = -6; i <= 6; i++) p.box(deep, [i * 0.321, 0.102, 0], [0.27, 0.055, 1.036])
})
const chevrons = assemble((p) => {
  for (const x of [-1.18, 0, 1.18]) {
    for (const k of [-1, 1])
      p.box('#aaffde', [x, 0.162, k * 0.187], [0.116, 0.032, 0.521], 0.02, [0, -k * 0.71, 0])
  }
})

const base = { brush: track, vent: grate, belt, arc: terminal }
const moving = { brush: sweeper, vent: steam, belt: chevrons, arc: discharge }
const alert = {
  brush: new T.PlaneGeometry(5.56, reach.brush * 2),
  belt: new T.PlaneGeometry(reach.belt * 2, 1.52),
  vent: new T.CircleGeometry(reach.vent, 36),
  arc: new T.RingGeometry(reach.arc - 0.112, reach.arc, 48),
}
const disk = new T.CircleGeometry(1, 28)
const strip = new T.PlaneGeometry(2 * reach.arc, 0.64)
const markerHeight = { brush: 0.15, vent: 0.162, arc: 0.093, belt: 0.146 }

function Device({ game, trap: t }: { game: Shift; trap: Trap }) {
  const part = useRef<T.Mesh>(null!)
  const area = useRef<T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>(null!)
  const beam = useRef<T.Group>(null!)
  const led = useRef<T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>(null!)
  useFrame(() => {
    const stopped = off(game, t)
    const pose = trapPose(t, game.time)
    const { kind } = t
    const arm = part.current
    const lamp = led.current
    const warn = area.current
    const pulse = 0.5 + 0.5 * Math.sin(game.time * 16)
    const live = pose.active && !stopped
    warn.visible = !stopped && (pose.warning || live)
    warn.material.color.set(live ? (kind === 'belt' ? '#48ffbe' : '#ff442b') : '#ffc51c')
    warn.material.opacity = live ? 0.55 : 0.23 + 0.5 * pulse
    lamp.material.color.set(stopped ? '#45ffb5' : live ? '#ff3926' : pose.warning ? '#ffcc29' : '#7d9caf')
    lamp.scale.setScalar(pose.warning && !stopped ? 0.11 + 0.16 * pulse : 0.149)
    arm.visible = !stopped && (kind === 'brush' || kind === 'belt' || live)
    if (kind === 'brush') {
      arm.position.x = t.vertical ? pose.z - t.z : pose.x - t.x
      arm.rotation.y = pose.progress * 4 * Math.PI * pose.direction
      beam.current.position.x = arm.position.x
      beam.current.visible = live
    } else if (kind === 'arc') {
      beam.current.visible = warn.visible
      arm.rotation.y = beam.current.rotation.y = -pose.angle
      arm.scale.y = 0.91 + 0.15 * pulse
    } else if (kind === 'vent') {
      arm.scale.y = 0.55 + 0.48 * pulse
      arm.rotation.y = pose.progress * Math.PI
      arm.scale.x = arm.scale.z = 1.16 + 0.19 * pulse
    } else {
      arm.rotation.y = pose.direction > 0 ? 0 : Math.PI
      arm.position.x = live ? 0.32 * Math.sin(pose.progress * 5 * Math.PI) * pose.direction : 0
    }
  })
  return (
    <group position={[t.x, 0, t.z]} rotation={[0, t.vertical ? -Math.PI / 2 : 0, 0]}>
      <mesh geometry={base[t.kind]} material={metal} castShadow receiveShadow />
      <mesh
        ref={area}
        geometry={alert[t.kind]}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, markerHeight[t.kind], 0]}
      >
        <meshBasicMaterial transparent depthWrite={false} />
      </mesh>
      <group ref={beam}>
        {(t.kind === 'arc' || t.kind === 'brush') && (
          <mesh
            geometry={t.kind === 'arc' ? strip : disk}
            position={[0, 0.175, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={t.kind === 'brush' ? reach.brush : 1}
          >
            <meshBasicMaterial transparent opacity={0.53} color="#ff4d24" depthWrite={false} />
          </mesh>
        )}
      </group>
      <mesh
        ref={part}
        geometry={moving[t.kind]}
        material={t.kind === 'brush' ? metal : t.kind === 'vent' ? vapor : glow}
        castShadow={t.kind === 'brush'}
      />
      <mesh
        ref={led}
        geometry={disk}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, t.kind === 'arc' ? 0.665 : 0.18, 0]}
      >
        <meshBasicMaterial />
      </mesh>
    </group>
  )
}

export function Traps({ game }: { game: Shift }) {
  const p = game.player
  return (
    <>
      {traps.map((t) =>
        Math.abs(t.x - p.x) < 25 && Math.abs(t.z - p.z) < 21 ? (
          <Device game={game} trap={t} key={t.id} />
        ) : null,
      )}
    </>
  )
}
