import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Shift } from '../game/shift'
import { zones, type Lock, type Zone } from '../levels/castle'
import { gates } from '../levels/layout'
import { assemble, brass, copper, cream, deep, flat, ink, mint, red, teal } from './machines/parts'

const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.08 })
const glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const upright: [number, number, number] = [0, 0, 0]
const tau = Math.PI * 2
const pair = [-1, 1]

function Part({ geo, lit = false }: { geo: T.BufferGeometry; lit?: boolean }) {
  return (
    <mesh
      geometry={geo}
      material={lit ? glow : enamel}
      castShadow={!lit}
      receiveShadow={!lit}
      dispose={null}
    />
  )
}

// The chamfered brass rim and clip match the badges on the floor.
const reader = assemble((p) => {
  p.box(deep, [0, 0, -0.12], [0.86, 1.1, 0.28], 0.11)
  p.box(copper, [0, 0, 0.015], [0.83, 1.035, 0.14], 0.09)
  p.box(brass, [0, 0, 0.07], [0.76, 0.99, 0.11], 0.08)
  p.box(ink, [0, 0.056, 0.115], [0.65, 0.772, 0.084], 0.048)
  p.box('#638c88', [0, 0.065, 0.152], [0.484, 0.592, 0.033], 0.034)
  p.box(ink, [0, 0.234, 0.171], [0.18, 0.076, 0.022])
  p.box(ink, [0, 0.006, 0.172], [0.3, 0.2, 0.022])
  p.box(deep, [0, -0.395, 0.144], [0.5, 0.12, 0.084])
  for (const s of pair) p.box(teal, [0.308 * s, -0.196, 0.19], [0.104, 0.282, 0.14])
})
const badge = assemble((p) => {
  p.box('#ffdf58', [0, 0.057, 0.191], [0.5, 0.625, 0.068], 0.047)
  p.box('#975328', [0, 0.225, 0.233], [0.161, 0.073, 0.025])
  p.box(cream, [0, -0.043, 0.23], [0.353, 0.272, 0.035])
  p.ball(teal, [0, 0.004, 0.257], [0.076, 0.077, 0.035])
  p.ball(teal, [0, -0.117, 0.256], [0.132, 0.053, 0.035])
})
const lamp = assemble((p) => {
  p.box('#71ffd6', [0, -0.395, 0.19], [0.399, 0.079, 0.058])
  for (const s of pair) p.box('#64fbbb', [0.309 * s, 0.177, 0.188], [0.058, 0.426, 0.045])
})
const west = gates.find((g) => g.id === 'west')!

export function LobbyHardware({ game }: { game: Shift }) {
  if (Math.abs(game.player.x - west.x) > 16 || Math.abs(game.player.z - west.z) > 12) return null
  return (
    <group position={[west.x, 0, west.z]}>
      {pair.map((s, i) => (
        <group key={s} position={[0.45, 1.14, 1.5 * s]} rotation={[-0.84, 0.22, 0]}>
          <Part geo={reader} />
          {game.deliveries > i && (
            <>
              <Part geo={badge} />
              <Part geo={lamp} lit />
            </>
          )}
        </group>
      ))}
    </group>
  )
}

// Thick return pipes, whistling relief valves and an over-pressure gauge.
const boiler = assemble((p) => {
  p.box('#283d46', [0, 0.937, 0.12], [2.77, 1.49, 0.27], 0.12)
  p.box('#39777a', [0, 0.936, 0.252], [2.68, 1.29, 0.12], 0.08)
  p.box(copper, [0, 0.399, 0.32], [2.67, 0.139, 0.113])
  for (const s of pair) {
    const x = s * 1.061
    p.pipe(copper, 0.133, [
      [0.25 * s, 0.63, 0.405],
      [x, 0.63, 0.405],
      [x, 1.06, 0.396],
      [x, 1.73, 0.28],
    ])
    p.box(brass, [x, 1.366, 0.311], [0.427, 0.36, 0.393], 0.072)
    p.box(red, [x, 1.366, 0.329], [0.437, 0.17, 0.399], 0.046)
    p.drum(brass, [x, 1.735, 0.28], 0.204, 0.16)
    p.drum(ink, [x, 1.822, 0.28], 0.14, 0.019)
    for (const y of [0.4, 1.59]) p.drum(brass, [s * 1.272, y, 0.374], 0.051, 0.1, flat, 0.051, 6)
    for (let i = 0; i < 3; i++) {
      p.box(brass, [(i * 0.28 + 0.25) * s, 0.409, 0.393], [0.132, 0.182, 0.056], 0.019, [0, 0, -0.44 * s])
    }
  }
})
const gauge = assemble((p) => {
  p.drum(deep, [0, 0, -0.083], 0.699, 0.423, flat)
  p.ring(copper, [0, 0, 0.103], 0.627, 0.115, upright)
  p.ring(brass, [0, 0, 0.14], 0.603, 0.069, upright)
  p.drum(cream, [0, 0, 0.137], 0.57, 0.08, flat)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.408
    p.box(
      i < -2 ? teal : i > 1 ? red : deep,
      [0.443 * Math.sin(a), 0.443 * Math.cos(a), 0.186],
      [i > 1 ? 0.139 : 0.063, i > 1 ? 0.169 : 0.121, 0.028],
      0.013,
      [0, 0, -a],
    )
  }
  p.box(deep, [0, -0.322, 0.192], [0.32, 0.109, 0.049])
  p.box(red, [0, -0.317, 0.225], [0.23, 0.048, 0.035])
})
const needle = assemble((p) => {
  p.box('#d42427', [0, 0.143, 0.249], [0.087, 0.628, 0.055], 0.022)
  p.drum(ink, [0, 0, 0.274], 0.116, 0.078, flat)
  p.drum(brass, [0, 0, 0.327], 0.061, 0.05, flat)
})
function PressureGate() {
  const dial = useRef<T.Group>(null!)
  const vapour = useRef<T.InstancedMesh>(null!)
  const matrix = useRef(new T.Matrix4())
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    dial.current.rotation.z = -1.29 + 0.067 * Math.sin(t * 21) + 0.114 * Math.sin(t * 3)
    for (let i = 0; i < 8; ++i) {
      const s = i < 4 ? -1 : 1
      const u = (t * 0.87 + i * 0.25 + s * 0.18 + 1) % 1
      const r = (0.08 + 0.189 * u) * Math.sin(u * Math.PI)
      matrix.current
        .makeScale(r, r * 0.89, r)
        .setPosition(s * (1.061 + 0.21 * u + 0.086 * Math.sin(t * 9 + i)), 1.874 + u * 1.36, 0.28 + u * 0.143)
      vapour.current.setMatrixAt(i, matrix.current)
    }
    vapour.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <Part geo={boiler} />
      <group position={[0, 1.476, 0.561]} rotation-x={-0.808}>
        <Part geo={gauge} />
        <group ref={dial}>
          <Part geo={needle} />
        </group>
      </group>
      <instancedMesh ref={vapour} args={[undefined, undefined, 8]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 7]} />
        <meshBasicMaterial transparent depthWrite={false} color="#d9ffff" opacity={0.52} />
      </instancedMesh>
    </>
  )
}

// A single baked part per rigid mechanism. Defer the less common models until their first room.
type Parts = Parameters<Parameters<typeof assemble>[0]>[0]
const designs: Record<string, (p: Parts) => void> = {
  fire(p) {
    for (const s of pair) {
      p.box('#359bcb', [s * 0.497, -0.136, 0], [0.51, 0.825, 0.398], 0.081, [0, 0, s * 0.25])
      p.drum('#9eefff', [s * 0.613, 0.343, 0.134], 0.02, 0.56, [0, 0, -s * 0.31], 0.209, 5)
      p.drum('#c1faff', [s * 0.45, -0.558, 0.234], 0.139, 0.479, undefined, 0.004, 6)
    }
    p.box('#4bc7fa', [0, 0, 0.092], [0.994, 1.031, 0.628], 0.16, [0, 0, -0.12])
    p.drum('#c8faff', [-0.071, 0.575, 0.171], 0.021, 0.524, [0, 0, 0.21], 0.26, 5)
    for (let i = 0; i < 3; ++i) {
      const a = (i * Math.PI) / 3
      p.box('#ebffff', [0, 0, 0.419], [0.092, 0.776, 0.05], 0.02, [0, 0, a])
    }
    p.drum('#e9ffff', [0, 0, 0.453], 0.124, 0.046, flat, 0.124, 6)
    p.box(cream, [-0.302, 0.337, 0.401], [0.218, 0.064, 0.05], 0.021, [0, 0, 0.537])
  },
  acid(p) {
    p.box('#693126', [0, 0.014, 0], [1.786, 0.36, 0.353], 0.085)
    for (const s of pair) {
      p.box('#c06834', [s * 0.556, 0, 0.054], [0.346, 0.757, 0.45], 0.063)
      p.drum('#7f3b2e', [s * 0.556, 0, 0.298], 0.149, 0.103, flat, 0.149, 6)
      p.box('#e2974c', [s * 0.556, 0, 0.36], [0.186, 0.06, 0.037], 0.016, [0, 0, s * 0.513])
      for (let i = 0; i < 3; i++) {
        p.ball(
          i % 2 ? '#833027' : '#dd662e',
          [s * (0.469 + 0.134 * i), 0.287 * s, 0.253],
          [0.125, 0.116, 0.092],
        )
      }
    }
    p.drum('#843f2d', [0, 0, 0.195], 0.424, 0.357, flat, 0.424, 6)
    p.drum('#d25f28', [0, 0, 0.391], 0.33, 0.101, flat, 0.33, 6)
    p.box('#6e362a', [0, 0, 0.455], [0.484, 0.107, 0.077], 0.019, [0, 0, -0.557])
    p.ball('#bddf58', [-0.226, -0.3, 0.423], [0.114, 0.168, 0.086])
    p.ball('#e7ff92', [-0.245, -0.295, 0.497], [0.035, 0.05, 0.034])
  },
  wind(p) {
    p.drum(deep, [0, 0, -0.136], 0.686, 0.235, flat)
    p.ring(brass, [0, 0, -0.019], 0.689, 0.067, upright)
    for (let i = 0; i < 5; ++i) {
      const a = (i * tau) / 5
      p.ball(
        i % 2 ? mint : '#6bf0bf',
        [0.391 * Math.sin(a), 0.391 * Math.cos(a), 0.048],
        [0.157, 0.302, 0.097],
        [0.195, 0.031, 0.47 - a],
      )
      p.ball(cream, [0.551 * Math.sin(a - 0.131), 0.551 * Math.cos(a - 0.131), 0.153], [0.062, 0.034, 0.024])
    }
    p.drum(copper, [0, 0, 0.1], 0.19, 0.19, flat)
    p.drum(brass, [0, 0, 0.205], 0.151, 0.114, flat, 0.151, 6)
  },
  glue(p) {
    p.ring(copper, [0, 0, -0.052], 0.414, 0.144, upright)
    p.ring(brass, [0, 0, 0.067], 0.456, 0.086, upright)
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10
      p.box(brass, [0.59 * Math.sin(a), 0.59 * Math.cos(a), 0.024], [0.183, 0.259, 0.197], 0.034, [0, 0, -a])
      if (i % 2 === 0)
        p.box(copper, [0.286 * Math.sin(a), 0.286 * Math.cos(a), 0.056], [0.109, 0.389, 0.142], 0.023, [
          0,
          0,
          -a,
        ])
    }
    p.drum(teal, [0, 0, 0.11], 0.191, 0.2, flat)
    p.drum(cream, [0, 0, 0.234], 0.114, 0.056, flat, 0.114, 6)
    p.box(ink, [0, 0, 0.266], [0.148, 0.042, 0.014])
  },
  echo(p) {
    p.box('#885663', [0, 0, -0.056], [1.475, 1.214, 0.308], 0.081)
    p.box('#d9aa90', [0, 0, 0.072], [1.394, 1.15, 0.247], 0.089)
    p.pipe(ink, 0.056, [
      [-0.246, 0.583, 0.195],
      [-0.077, 0.293, 0.195],
      [-0.176, 0.213, 0.195],
      [0.139, -0.087, 0.195],
      [0.03, -0.197, 0.195],
      [0.215, -0.587, 0.195],
    ])
    p.pipe(ink, 0.045, [
      [-0.07, 0.296, 0.195],
      [0.236, 0.325, 0.195],
      [0.487, 0.579, 0.195],
    ])
    p.pipe(ink, 0.045, [
      [0.052, -0.199, 0.195],
      [-0.379, -0.163, 0.195],
      [-0.552, -0.367, 0.195],
      [-0.701, -0.337, 0.195],
    ])
    for (const s of pair) {
      p.box('#a63264', [s * 0.542, 0.063, 0.231], [0.146, 0.441, 0.051], 0.066)
      p.box('#ffaddc', [s * 0.542, 0.063, 0.268], [0.081, 0.31, 0.041])
    }
  },
  spark(p) {
    p.box('#304361', [0, 0, 0.02], [1.448, 0.966, 0.374], 0.095)
    for (const s of pair) {
      p.drum('#8a4425', [s * 0.492, 0, 0.261], 0.153, 0.283, flat)
      p.drum(brass, [s * 0.492, 0, 0.406], 0.112, 0.046, flat, 0.112, 6)
      p.box(cream, [s * 0.492, 0, 0.438], [0.154, 0.049, 0.026])
      if (s > 0) p.box(cream, [s * 0.492, 0, 0.438], [0.049, 0.154, 0.026])
    }
    p.pipe('#ffdc31', 0.09, [
      [0.137, 0.483, 0.246],
      [-0.171, 0, 0.246],
      [0.159, 0.018, 0.246],
      [-0.148, -0.454, 0.246],
    ])
  },

  water(p) {
    p.box('#681f24', [0, -0.299, 0], [1.405, 0.473, 0.559], 0.106)
    for (const x of [-0.437, 0, 0.437]) {
      p.drum(copper, [x, -0.087, 0.016], 0.228, 0.233)
      p.drum(brass, [x, 0.005, 0.02], 0.231, 0.101)
      p.drum(red, [x, -0.273, 0.304], 0.118, 0.061, flat)
    }
  },
  frost(p) {
    p.drum('#91353c', [0, -0.281, 0], 0.68, 0.56, undefined, 0.516, 14)
    p.ring(brass, [0, -0.035, 0], 0.656, 0.081)
    p.drum('#43c6ed', [0, -0.029, 0], 0.601, 0.09)
    for (const s of pair) {
      p.pipe('#e1faff', 0.061, [
        [s * 0.29, 0.095, 0.256],
        [s * 0.215, 0.247, 0.157],
        [s * 0.326, 0.462, 0.084],
        [s * 0.208, 0.642, 0],
      ])
    }
    p.ball('#adf8ff', [0, 0.149, -0.15], [0.143, 0.156, 0.15])
    p.ball('#f0faff', [0.043, 0.571, 0.05], [0.096, 0.096, 0.096])
    p.box(brass, [0, -0.296, 0.62], [0.638, 0.099, 0.052])
  },
  slam(p) {
    p.box(deep, [0, 0, -0.085], [1.32, 1.12, 0.332], 0.112)
    p.box(copper, [0, -0.378, 0.137], [1.249, 0.231, 0.197], 0.067)
    for (const s of pair)
      p.box(cream, [s * 0.177, 0.052, 0.121], [0.154, 0.588, 0.127], 0.042, [0, 0, -s * 0.765])
    p.box(brass, [0, 0.299, 0.166], [0.221, 0.507, 0.159])
  },
  hook(p) {
    p.box(copper, [0, -0.445, 0], [0.872, 0.33, 0.435], 0.08)
    p.ring(brass, [0, 0.124, 0.172], 0.469, 0.129, upright)
    p.box(teal, [0, -0.341, 0.134], [0.343, 0.329, 0.345])
  },
  battle(p) {
    p.drum(deep, [0, -0.347, 0], 0.57, 0.33)
    p.drum(brass, [0, -0.147, 0], 0.521, 0.143)
    p.ball(red, [0, 0.058, 0], [0.462, 0.537, 0.46])
    p.box(cream, [0, 0.211, 0.444], [0.106, 0.32, 0.093], 0.04)
    p.ball(cream, [0, -0.027, 0.461], [0.071, 0.069, 0.067])
  },
  relay(p) {
    p.box(deep, [0, 0, -0.085], [1.661, 0.831, 0.416], 0.076)
    p.box(brass, [0, 0, 0.143], [1.55, 0.692, 0.126], 0.067)
    for (const x of [-0.493, 0, 0.493]) {
      p.drum(ink, [x, 0, 0.202], 0.209, 0.096, flat, 0.209, 6)
      p.add('#98f2eb', new T.OctahedronGeometry(0.175), [x, 0, 0.237])
    }
  },
  lever(p) {
    p.box(ink, [0, 0, 0.046], [1.782, 0.491, 0.262], 0.067)
    p.drum(copper, [0, 0, 0.211], 0.131, 1.754, [0, 0, Math.PI / 2])
    for (const s of pair) p.box(brass, [s * 0.597, 0, 0.227], [0.199, 0.524, 0.346], 0.06)
    p.drum(brass, [-0.157, 0.163, 0.237], 0.081, 0.427)
    p.ball(red, [-0.157, 0.44, 0.246], [0.195, 0.214, 0.195])
  },
}
const flame = assemble((p) => {
  for (const x of [-0.437, 0, 0.437]) {
    const h = x ? 0.439 : 0.72
    p.ball('#ff5625', [x, h * 0.35, 0.013], [0.187, h * 0.471, 0.145])
    p.drum('#ff5820', [x + 0.033, h * 0.77, 0.012], 0.013, 0.508, [0, 0, -0.331], 0.166, 7)
    p.ball('#ffdc43', [x, h * 0.26, 0.125], [0.103, h * 0.32, 0.061])
  }
})
function crest(p: Parts, rule: string) {
  const all = rule === 'all'
  const color = zones[rule.slice(5) as Zone]?.color ?? '#fff0a6'
  p.drum('#3e325c', [0, 0, -0.026], 0.669, 0.296, flat, 0.671, 10)
  p.ring(brass, [0, 0, 0.136], 0.611, 0.061, upright)
  if (all) {
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      p.drum(brass, [0.404 * Math.sin(a), 0.404 * Math.cos(a), 0.136], 0.101, 0.073, flat, 0.101, 6)
    }
  }
  p.add(color, new T.OctahedronGeometry(all ? 0.264 : 0.44), [0, 0, 0.162])
}
const geometry = new Map<string, T.BufferGeometry>()
function mechanism(rule: string) {
  let model = geometry.get(rule)
  if (!model) {
    model = assemble(designs[rule] ?? ((p) => crest(p, rule)))
    geometry.set(rule, model)
  }
  return model
}
function Movement({ rule }: { rule: string }) {
  const moving = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (rule === 'water') moving.current.scale.y = 0.93 + 0.111 * Math.sin(8 * t) + 0.075 * Math.sin(21 * t)
    else moving.current.rotation.z = rule === 'glue' ? t * 2.57 : 0.16 * Math.sin(t * 2.47)
  })
  return (
    <group ref={moving}>
      <Part geo={rule === 'water' ? flame : mechanism(rule)} lit={rule === 'water'} />
    </group>
  )
}

// The same angled bracket presents the mechanism on a north/south or east/west portcullis.
export function DoorParts({ door }: { door: Lock }) {
  const { rule, side } = door
  if (rule === 'start') return <PressureGate />
  const moving = rule === 'wind' || rule === 'glue'
  const x = rule === 'lever' ? -0.713 * door.dx : 0
  const z = rule === 'lever' && !side ? -0.463 * door.dz : side ? 0.241 : 0.528
  return (
    <group position={[x, side || z < 0 ? 1.931 : 1.411, z]} rotation-x={-0.849}>
      {!moving && <Part geo={mechanism(rule)} />}
      {(moving || rule === 'water') && <Movement rule={rule} />}
    </group>
  )
}
