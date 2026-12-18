import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Sludge } from '../game/sludge'

// The lane starts at the body and shortens as the monster travels. Its end
// stays fixed in world space even when the player changes direction.
export function SludgeWarning({ enemy: e }: { enemy: Sludge }) {
  const root = useRef<T.Group>(null!)
  const lane = useRef<T.Group>(null!)
  const arrow = useRef<T.Group>(null!)
  const ring = useRef<T.Mesh<T.RingGeometry, T.MeshBasicMaterial>>(null!)
  const stars = useRef<T.Group>(null!)
  const tip = useRef<T.Mesh<T.RingGeometry, T.MeshBasicMaterial>>(null!)
  const radius = e.style.radius
  useFrame(({ clock }) => {
    root.current.visible = e.alive && !!(e.run || e.recovery || e.trapped)
    if (!root.current.visible) return
    root.current.position.set(e.x, 0.113, e.z)
    root.current.rotation.y = e.facing
    const hot = e.wind < 0.24
    ring.current.material.color.set(
      e.trapped ? '#db83ff' : e.recovery ? '#69ffce' : hot ? '#ff4638' : '#ffca55',
    )
    lane.current.visible = arrow.current.visible = tip.current.visible = e.run > 0
    if (e.run) {
      lane.current.scale.z = e.run
      arrow.current.position.z = e.run * (1 - e.wind / e.style.wind)
      tip.current.position.z = e.run
      tip.current.material.color.copy(ring.current.material.color)
    }
    stars.current.visible = e.recovery > 0
    stars.current.rotation.y = clock.elapsedTime * 6
    stars.current.scale.setScalar(Math.min(1, e.recovery * 6))
  })
  return (
    <group ref={root} visible={false}>
      <mesh ref={ring} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius - 0.057, radius, 32]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <group ref={lane}>
        <mesh position={[0, -0.012, 0.5]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[2 * radius, 1]} />
          <meshBasicMaterial
            color="#ff4e28"
            transparent
            opacity={0.31}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * radius, 0, 0.5]}>
            <boxGeometry args={[0.044, 0.023, 1]} />
            <meshBasicMaterial color="#ff5238" toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group ref={arrow}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.19, 0.018, -0.12]} rotation-y={-side * 0.97}>
            <boxGeometry args={[0.091, 0.03, 0.48]} />
            <meshBasicMaterial color="#fffaac" toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh ref={tip} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius - 0.065, radius, 24, 1, Math.PI, Math.PI]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <group ref={stars} position-y={1.1}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.4 * Math.sin(2.094 * i), 0.06 * i, 0.4 * Math.cos(2.094 * i)]}>
            <octahedronGeometry args={[0.1]} />
            <meshBasicMaterial color="#7cffd1" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
