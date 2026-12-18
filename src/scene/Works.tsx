import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { Shift } from '../game/shift'
import { nodes, locks, skills, zones, type Fixture, type Lock } from '../levels/castle'
import { skillColor } from '../game/campaign'
import { areaAt } from '../levels/layout'
import { tubes } from '../game/hatches'
import { crew } from '../game/crew'
import { Gate, Toolbox } from './Machines'
import { Spot, Spill } from './VfxLayer'
import { assemble, brass, deep, teal, cream, ink, copper, red } from './machines/parts'

const stand = assemble((p) => {
  p.drum(deep, [0, 0.14, 0], 0.56, 0.26, undefined, 0.69, 8)
  p.drum(brass, [0, 0.28, 0], 0.53, 0.09, undefined, 0.58, 8)
  p.drum(teal, [0, 0.39, 0], 0.47, 0.14, undefined, 0.53)
  p.ring(copper, [0, 0.48, 0], 0.39, 0.054)
})
const desk = assemble((p) => {
  p.box(ink, [0, 0.15, 0], [1.08, 0.3, 0.82], 0.1)
  p.box(teal, [0, 0.75, 0], [0.89, 1.2, 0.71], 0.075)
  p.box(brass, [0, 1.29, 0], [1, 0.16, 0.8])
  p.box(ink, [0, 0.85, 0.36], [0.63, 0.4, 0.07])
  p.box(cream, [0, 0.79, 0.41], [0.43, 0.29, 0.03])
  for (const x of [-0.38, 0.38]) p.drum(copper, [x, 1.48, 0], 0.083, 0.36)
  p.box(cream, [0, 1.73, 0], [1.2, 0.27, 0.9], 0.08)
  for (let k = -2; k <= 2; k += 2) p.box(red, [k * 0.226, 1.74, 0], [0.23, 0.288, 0.93], 0.07)
  p.box(red, [0, 0.48, 0.36], [0.16, 0.32, 0.07])
  p.box(red, [0, 0.48, 0.36], [0.32, 0.15, 0.08])
})
const uniforms = [
  '#2bb9bb',
  '#f79371',
  '#ef633f',
  '#fdb649',
  '#77b447',
  '#ff90b6',
  '#b57a58',
  '#dc77ae',
  '#68bcec',
  '#80d6ff',
  '#e8ae32',
  '#d7ba59',
  '#a37cc6',
  '#7454aa',
]
const badges = uniforms.map((coat, i) =>
  assemble((p) => {
    p.drum(coat, [0, 0.31, 0], 0.45, 0.61, undefined, 0.53)
    p.ball(cream, [0, 0.87, 0], [0.5, 0.44, 0.46])
    p.ball(ink, [0, 0.92, 0.2], [0.47, 0.33, 0.36])
    if (i % 3 === 0) {
      p.ball(coat, [0, 1.24, 0], [0.43, 0.24, 0.4])
      p.ball(cream, [0.05, 1.5, 0], [0.12, 0.12, 0.12])
    } else if (i % 3 === 1) {
      for (const s of [-1, 1]) p.ball(coat, [0.28 * s, 1.3, 0], [0.115, 0.28, 0.105], [0, 0, -s * 0.33])
    } else {
      p.drum(coat, [0, 1.27, 0], 0.31, 0.25, undefined, 0.36)
      p.ring(brass, [0, 1.39, 0], 0.31, 0.052)
    }
    for (const x of [-0.15, 0.15]) p.ball(cream, [x, 0.92, 0.55], [0.062, 0.1, 0.039])
    for (const s of [-1, 1]) p.ball(coat, [s * 0.45, 0.53, 0.13], [0.16, 0.28, 0.18], [0.3, 0, s * 0.3])
    p.box(cream, [0, 0.46, 0.46], [0.34, 0.19, 0.15])
  }),
)
const note = assemble((p) => {
  p.drum(copper, [0, 0.4, 0], 0.1, 0.8)
  p.box(deep, [0, 0.86, 0], [1, 0.74, 0.15])
  p.box(cream, [0, 0.88, 0.08], [0.87, 0.63, 0.08])
  p.ball(red, [0, 1.15, 0.14], [0.07, 0.07, 0.05])
  for (let i = 0; i < 3; i++)
    p.box(copper, [-0.05, 0.98 - i * 0.145, 0.14], [i === 2 ? 0.33 : 0.61, 0.043, 0.022])
})
const post = assemble((p) => {
  p.drum(deep, [0, 0.44, 0], 0.2, 0.8, undefined, 0.3)
  p.drum(brass, [0, 0.27, 0], 0.36, 0.11)
  p.drum(brass, [0, 0.84, 0], 0.28, 0.18)
  p.ring(brass, [0, 1.12, 0], 0.32, 0.092, [1.05, 0, 0])
})
const heart = assemble((p) => {
  p.box(red, [0, 0.39, 0], [1, 0.62, 0.76], 0.13)
  p.box(cream, [0, 0.64, 0], [1.03, 0.09, 0.8], 0.1)
  p.box(ink, [0, 0.79, 0], [0.47, 0.18, 0.18])
  p.box(cream, [0, 0.39, 0.382], [0.43, 0.111, 0.04])
  p.box(cream, [0, 0.39, 0.382], [0.12, 0.4, 0.04])
})
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.47 })
function Model({ geo }: { geo: THREE.BufferGeometry }) {
  return <mesh geometry={geo} material={material} castShadow receiveShadow dispose={null} />
}
const decals = new Map<string, THREE.CanvasTexture>()
function Mark({ text, color, y = 1.86 }: { text: string; color: string; y?: number }) {
  const k = text + color
  let texture = decals.get(k)
  if (!texture) {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 112
    const c = canvas.getContext('2d')!
    c.font = 'bold 46px "Microsoft YaHei",sans-serif'
    const w = Math.min(304, c.measureText(text).width + 44)
    c.beginPath()
    c.roundRect(160 - w / 2, 14, w, 82, 26)
    c.fillStyle = '#142835'
    c.fill()
    c.lineWidth = 6
    c.strokeStyle = color
    c.stroke()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, 160, 58, 260)
    texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    decals.set(k, texture)
  }
  return (
    <sprite position={[0, y, 0]} scale={[2.28, 0.8, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
function Item({ n, done }: { n: Fixture; done: boolean }) {
  const kind = n.kind
  if (kind === 'source') return <Spill point={n} source />
  const s = skills.find((s) => s.id === n.data)
  return (
    <group position={[n.x, 0, n.z]}>
      {kind === 'station' ? (
        <>
          <Model geo={desk} />
          <Mark text={done ? '已点亮' : '维修站'} color={done ? '#83ffdd' : '#ffe8ad'} y={2.3} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position-y={0.045}>
            <ringGeometry args={[0.88, 0.96, 32]} />
            <meshBasicMaterial color={done ? '#77fbc6' : '#fce57c'} />
          </mesh>
        </>
      ) : kind === 'skill' ? (
        <>
          <Toolbox />
          <Mark text={n.label} color={s?.color ?? cream} y={1.35} />
        </>
      ) : kind === 'relay' ? (
        <>
          <Model geo={stand} />
          <mesh position-y={0.67}>
            <octahedronGeometry args={[0.35]} />
            <meshStandardMaterial
              color={done ? '#6fffd1' : s?.color}
              emissive={done ? '#15a686' : s?.color}
              emissiveIntensity={0.57}
            />
          </mesh>
          <Mark
            text={
              done
                ? '✓'
                : n.label.slice(-1) +
                  ' ' +
                  (
                    {
                      water: '水',
                      acid: '酸',
                      wind: '风',
                      spark: '电',
                      fire: '火',
                      frost: '冰',
                      echo: '鸣',
                    } as Record<string, string>
                  )[n.data]
            }
            color={done ? '#77ffe1' : (s?.color ?? cream)}
            y={1.43}
          />
        </>
      ) : kind === 'letter' ? (
        <Model geo={note} />
      ) : kind === 'post' ? (
        <Model geo={post} />
      ) : kind === 'friend' ? (
        <>
          <Model geo={badges[crew.findIndex((c) => c.id === n.id)]} />
          <Mark text={n.label} color="#aff8f3" />
        </>
      ) : (
        <>
          <Model geo={heart} />
          <Spot point={{ x: 0, z: 0 }} height={1.43} />
        </>
      )}
    </group>
  )
}
function LockModel({ door: l, open }: { door: Lock; open: boolean }) {
  const color = skills.find((s) => s.id === l.rule)?.color ?? (l.rule === 'lever' ? '#ffecbc' : '#ffe993')
  return (
    <group position={[l.x, 0, l.z]}>
      <group rotation={[0, l.side ? Math.PI / 2 : 0, 0]}>
        <Gate open={open} />
      </group>
      {!open && (
        <>
          {l.rule === 'hook' && (
            <group position={[0, 1.8, 0]} scale={0.6}>
              <Model geo={post} />
            </group>
          )}
          {l.rule === 'lever' && (
            <mesh position={[-l.dx * 0.46, 0.89, -l.dz * 0.46]}>
              <sphereGeometry args={[0.22, 12, 8]} />
              <meshStandardMaterial color="#f96b2e" />
            </mesh>
          )}
          <Mark text={l.label} color={color} y={2.45} />
          <mesh position-y={0.04} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[l.side ? 0.67 : 2.75, l.side ? 2.75 : 0.67]} />
            <meshBasicMaterial transparent opacity={0.5} color={color} />
          </mesh>
        </>
      )}
    </group>
  )
}

function WaterTrail({ game: g }: { game: Shift }) {
  const trail = useRef<THREE.InstancedMesh>(null!)
  const matrix = useRef(new THREE.Matrix4())
  useFrame(() => {
    const mesh = trail.current
    mesh.count = g.water.length
    for (const [i, drop] of g.water.entries()) {
      const r = Math.min(1, drop.until - g.time) * (0.46 + 0.035 * Math.cos(g.time * 4 + i))
      matrix.current.makeScale(r, 0.025, r).setPosition(drop.x, 0.094, drop.z)
      mesh.setMatrixAt(i, matrix.current)
    }
    if (mesh.count) mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={trail} args={[undefined, undefined, 80]} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 6]} />
      <meshStandardMaterial
        color="#27c0ff"
        emissive="#038acf"
        emissiveIntensity={0.34}
        transparent
        opacity={0.67}
        roughness={0.13}
        depthWrite={false}
      />
    </instancedMesh>
  )
}

function Aura({ game: g }: { game: Shift }) {
  const shield = useRef<THREE.Mesh>(null!)
  const target = useRef<THREE.Group>(null!)
  useFrame(() => {
    const p = g.player
    shield.current.visible = g.invulnerable > 0 && p.roll === 0
    shield.current.position.set(p.x, 0.78, p.z)
    target.current.position.set(p.x, 0.048, p.z)
    target.current.rotation.y = p.facing
  })
  const color = skillColor(g.element)
  return (
    <>
      <mesh ref={shield}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#afffff" transparent opacity={0.19} depthWrite={false} />
      </mesh>
      <group ref={target} visible={g.complete}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.67, 24]} />
          <meshBasicMaterial color={color} transparent opacity={0.68} />
        </mesh>
        <mesh position-z={0.85} rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.126, 0.27, 4]} />
          <meshBasicMaterial color={color} />
        </mesh>
        {g.has('lamp') && <pointLight position={[0, 1.92, 0]} intensity={2} color="#ffe293" distance={4} />}
      </group>
    </>
  )
}
export function Works({ game: g }: { game: Shift }) {
  const room = areaAt(g.player.x, g.player.z)
  const near = (s: { x: number; z: number }) =>
    room && s.x > room.x0 - 15 && s.x < room.x1 + 15 && s.z > room.z0 - 13 && s.z < room.z1 + 13
  const tint = zones[g.zone].color
  return (
    <>
      <Aura game={g} />
      <WaterTrail game={g} />
      {crew.map(
        (n, i) =>
          near(n) &&
          g.found.includes(n.id) && (
            <group key={'home-' + n.id} position={[n.x, 0, n.z]} rotation-y={n.x > 0 ? -0.39 : 0.39}>
              <Model geo={badges[i]} />
            </group>
          ),
      )}
      {g.complete &&
        tubes.flatMap((t) =>
          [t.a, t.b].filter(near).map((l) => {
            if (t.id === 'staff' && g.crests.length < 7) return null
            const state = g.changes[t.id]
            return (
              <group key={l.room + t.id} position={[l.x, 0.046, l.z]}>
                <mesh rotation-x={-Math.PI / 2}>
                  <circleGeometry args={[0.64, 24]} />
                  <meshStandardMaterial color={state === 'open' ? ink : state ? '#56bbbf' : '#896345'} />
                </mesh>
                <mesh rotation-x={-Math.PI / 2}>
                  <torusGeometry args={[0.59, 0.06, 6, 24]} />
                  <meshStandardMaterial color={state ? brass : copper} />
                </mesh>
                {!state ? (
                  [-1, 1].map((s) => (
                    <mesh key={s} position={[0.14 * s, 0.024, 0.14 * s]} scale={[0.11, 0.012, 0.185]}>
                      <sphereGeometry args={[1, 12, 8]} />
                      <meshStandardMaterial color="#dfbb81" />
                    </mesh>
                  ))
                ) : state === 'open' ? (
                  <mesh rotation-x={-Math.PI / 2}>
                    <torusGeometry args={[0.39, 0.042, 5, 20]} />
                    <meshBasicMaterial color="#87fada" />
                  </mesh>
                ) : (
                  <mesh position-y={0.08}>
                    <torusGeometry args={[0.19, 0.05, 6, 16]} />
                    <meshStandardMaterial color={brass} />
                  </mesh>
                )}
              </group>
            )
          }),
        )}
      {room && g.zone !== 'hub' && (
        <pointLight
          position={[(room.x0 + room.x1) / 2, 4, (room.z0 + room.z1) / 2]}
          color={tint}
          intensity={12}
          distance={10}
        />
      )}
      {nodes
        .filter((n) => n.kind !== 'boss' && near(n) && (n.room !== 'lobby' || g.complete))
        .map((n) => {
          const done = g.found.includes(n.id)
          if (done && !['relay', 'station', 'letter'].includes(n.kind)) return null
          return <Item key={n.id} n={n} done={done} />
        })}
      {locks.filter(near).map((l) => (
        <LockModel key={l.id} door={l} open={!!g.doors[l.id]} />
      ))}
    </>
  )
}
