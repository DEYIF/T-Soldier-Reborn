import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Shift } from '../game/shift'
import type { Point } from '../levels/layout'

const aim = new T.Object3D()
const color = new T.Color()
export function VfxLayer({ game }: { game: Shift }) {
  const particles = useRef<T.InstancedMesh>(null!)
  useFrame(() => {
    const mesh = particles.current
    let n = 0
    for (const f of game.particles) {
      let t = 0.46 - f.time
      for (let i = 0; i < 11 && n < 256; i++) {
        const v = 2 + (i % 3),
          a = 5.12 * i
        aim.position.set(
          f.x + Math.cos(a) * t * v,
          0.15 + Math.sin(t * 6.82) * (v - 0.2) * 0.33,
          f.z + Math.sin(a) * t * v,
        )
        aim.rotation.set(2 * t, i * 1.23, 4 * t)
        aim.scale.setScalar(0.14 * f.time + 0.025)
        aim.updateMatrix()
        mesh.setMatrixAt(n, aim.matrix)
        mesh.setColorAt(n++, color.set(f.color))
      }
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={particles} args={[undefined, undefined, 256]} frustumCulled={false}>
      <octahedronGeometry />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

export function Spot({ point, height = 1.1 }: { point: Point; height?: number }) {
  const marker = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    marker.current.position.y = height + 0.09 * Math.sin(clock.elapsedTime * 4)
    marker.current.rotation.y = clock.elapsedTime
  })
  return (
    <group ref={marker} position={[point.x, height, point.z]}>
      <mesh scale={[0.14, 0.21, 0.14]}>
        <octahedronGeometry />
        <meshBasicMaterial color="#ffdf58" toneMapped={false} />
      </mesh>
      <mesh scale={[0.175, 0.25, 0.175]}>
        <octahedronGeometry />
        <meshBasicMaterial side={T.BackSide} color="#784522" />
      </mesh>
      <mesh position={[0, -0.34, 0]}>
        <sphereGeometry args={[0.047, 8, 6]} />
        <meshBasicMaterial color="#ffef83" />
      </mesh>
    </group>
  )
}

export function Spill({
  point,
  soul = false,
  source = false,
}: {
  point: Point
  soul?: boolean
  source?: boolean
}) {
  const dye = soul ? '#30d9bc' : '#994ae9'
  return (
    <group position={[point.x, 0.045, point.z]}>
      {source && (
        <mesh>
          <cylinderGeometry args={[0.76, 0.76, 0.067, 12]} />
          <meshStandardMaterial color="#9c6538" />
        </mesh>
      )}
      {[
        [0, 0, 0.54],
        [0.46, 0.25, 0.21],
        [-0.26, -0.31, 0.29],
        [0.06, 0.46, 0.15],
        [-0.69, 0.13, 0.1],
      ].map(([x, z, r], i) => (
        <mesh key={i} scale={[r * 1.12, 0.042 + r * 0.14, r]} position={[x, 0.008, z]}>
          <sphereGeometry args={[1, 14, 7]} />
          <meshStandardMaterial color={dye} emissive={dye} emissiveIntensity={0.24} roughness={0.21} />
        </mesh>
      ))}
      {soul && (
        <group rotation={[0, 0.44, 0]} position={[0, 0.18, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.095, 0.52]} />
            <meshStandardMaterial color="#ffe070" metalness={0.34} />
          </mesh>
          <mesh position={[0, 0.055, 0.03]}>
            <boxGeometry args={[0.26, 0.02, 0.21]} />
            <meshBasicMaterial color="#b77132" />
          </mesh>
          <mesh position={[0, 0.054, -0.17]}>
            <boxGeometry args={[0.09, 0.02, 0.074]} />
            <meshBasicMaterial color="#583521" />
          </mesh>
        </group>
      )}
      <mesh position={[0.19, 0.133, 0.12]} scale={[0.106, 0.015, 0.047]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color={soul ? '#dffff3' : '#f5bcff'} />
      </mesh>
    </group>
  )
}
