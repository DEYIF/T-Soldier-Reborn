import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { models } from './battle/models'
import { paint, type Foe, type Hazard } from '../game/combat'
import type { Shift } from '../game/shift'

const clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.06 })
const solid = new T.MeshBasicMaterial({ toneMapped: false })
const ghost = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  toneMapped: false,
})
const effects: Record<string, [T.BufferGeometry, T.Material]> = {
  dot: [new T.SphereGeometry(1, 12, 8), solid],
  hoop: [new T.RingGeometry(0.925, 1, 48).rotateX(-Math.PI / 2), solid],
  wash: [new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), ghost],
  lane: [new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ghost],
  strip: [new T.BoxGeometry(1, 1, 1), solid],
}
const gold = '#ffce5d',
  danger = '#ff483f',
  safe = '#60ffd8',
  hot = '#fffabc'
const tint = new T.Color()
const matrix = new T.Object3D()
type Pools = Record<string, T.InstancedMesh>
function piece(
  pools: Pools,
  key: string | number,
  color: string | T.Color,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  yaw = 0,
  tilt = 0,
  roll = 0,
) {
  const batch = pools[key]
  const i = batch.count++
  matrix.position.set(x, y, z)
  matrix.scale.set(sx, sy, sz)
  matrix.rotation.set(tilt, yaw, roll, 'YXZ')
  matrix.updateMatrix()
  batch.setMatrixAt(i, matrix.matrix)
  batch.setColorAt(i, color instanceof T.Color ? color : tint.set(color))
}

function showEnemy(pools: Pools, f: Foe, time: number) {
  if (f.hp <= 0) return
  const { x, z, facing } = f
  const charge = Math.min(1, f.windup * 6)
  const hit = f.hurt / 0.23
  const beat = time * 3.83 + f.offset
  const spring = f.stun ? 0 : Math.sin(beat * 3) * f.move
  const tired = Math.min(1, f.exposed * 5)
  const tall = 1 + Math.sin(beat) * 0.028 + spring * 0.064 - charge * 0.11 - hit * 0.135 - tired * 0.13
  const wide = 1 / Math.sqrt(tall)
  const y =
    0.019 +
    Math.max(0, spring) * 0.129 +
    (f.kind === 4 || f.zone === 'mill' ? 0.086 * Math.sin(beat) + 0.122 : 0)
  const status = f.frozen
    ? paint.frost
    : f.glued
      ? paint.glue
      : f.acid
        ? paint.acid
        : f.wet
          ? paint.water
          : f.burn
            ? paint.fire
            : f.stun
              ? paint.echo
              : ''
  tint.set(status || '#ffffff').lerp(white, 0.38)
  if (f.phase) tint.multiply(redHot)
  if (charge) tint.multiplyScalar(1.2 + Math.sin(time * 36) * 0.26)
  if (hit) tint.setRGB(1 + 2 * hit, 1 - hit * 0.61, 1 - hit * 0.68)
  piece(
    pools,
    f.boss ? f.zone : f.kind,
    tint,
    x,
    y,
    z,
    wide,
    tall,
    wide,
    facing,
    -0.103 - hit * 0.174,
    f.stun ? Math.sin(beat * 11) * 0.09 : spring * 0.036,
  )

  if (f.boss && (f.zone === 'core' || f.zone === 'mill')) {
    const top = f.zone === 'mill'
    const along = top ? -0.17 : 0.761
    const spin = time * (5 + f.phase * 3 + 13 * charge)
    piece(
      pools,
      'fan',
      white,
      x + Math.sin(facing) * along,
      y + tall * (top ? 1.768 : 0.925),
      z + Math.cos(facing) * along,
      top ? 2.05 : 1,
      top ? 2.05 : 1,
      1,
      facing,
      top ? Math.PI / 2 : -0.103,
      spin,
    )
  }
  if (status || f.phase || charge) {
    const r = f.boss ? 0.95 : 0.507
    piece(pools, 'hoop', status || (f.phase ? danger : gold), x, 0.097, z, r, 1, r)
  }
  if (tired && !status) {
    for (let i = 0; i < 3; ++i) {
      const a = time * 6 + i * 2.094
      const r = 0.069 * tired
      piece(pools, 'dot', safe, x + Math.sin(a) * 0.415, y + 1.24, z + Math.cos(a) * 0.415, r, r, r)
    }
  }
  if (status) {
    const r = f.boss ? 0.85 : 0.464
    for (const phase of [0, Math.PI]) {
      piece(
        pools,
        'dot',
        status,
        x + Math.sin(beat + phase) * r,
        y + (f.boss ? 1.38 : 0.83),
        z + Math.cos(beat + phase) * r,
        0.08,
        0.08,
        0.08,
      )
    }
  }
  if (!f.boss && f.hp < f.maxHp) {
    const ratio = f.hp / f.maxHp
    piece(pools, 'strip', '#312033', x, y + 1.105, z, 0.698, 0.071, 0.057)
    piece(pools, 'strip', gold, x + 0.327 * (ratio - 1), y + 1.132, z + 0.027, 0.654 * ratio, 0.05, 0.041)
  }
}

const white = new T.Color('#ffffff')
const redHot = new T.Color(1.4, 0.74, 0.74)
function showAttack(pools: Pools, h: Hazard) {
  if (h.spent || !h.source.hp) return
  const { x, z, age, angle, radius, length, kind } = h
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const primed = age < 0
  const t = Math.min(1, Math.max(0, 1 + age / h.delay))
  const color = primed ? (t > 0.72 ? danger : gold) : hot
  if (kind === 'orb') {
    if (primed) {
      // Individual spokes preview gaps in the fan before the bubbles launch.
      const r = 0.68 + t * 0.69
      piece(pools, 'strip', color, x + r * sin, 0.165, z + r * cos, 0.042, 0.035, 0.466, angle)
    } else {
      const y = 0.433 + Math.sin(age * 13) * 0.043
      piece(pools, 'dot', h.reflected ? safe : danger, x, y, z, radius, radius, radius)
      piece(pools, 'dot', hot, x - 0.04, y + 0.113, z + 0.119, 0.073, 0.073, 0.073)
      piece(pools, 'hoop', h.reflected ? safe : danger, x, 0.12, z, 0.231, 1, 0.231)
    }
  } else if (kind === 'beam' || kind === 'charge') {
    const traveled = kind === 'charge' && !primed ? Math.min(length, age * h.speed) : 0
    const cx = x + ((length + traveled) * sin) / 2,
      cz = z + ((length + traveled) * cos) / 2
    piece(pools, 'lane', danger, cx, 0.115, cz, radius * 2, 1, length - traveled, angle)
    for (const side of [-1, 1]) {
      piece(
        pools,
        'strip',
        color,
        cx + side * radius * cos,
        0.123,
        cz - side * radius * sin,
        0.053,
        0.035,
        length - traveled,
        angle,
      )
    }
    if (kind === 'charge') {
      piece(pools, 'hoop', color, x + sin * length, 0.119, z + cos * length, radius, 1, radius)
      if (primed)
        piece(
          pools,
          'strip',
          hot,
          x + sin * length * t,
          0.13,
          z + cos * length * t,
          radius * 1.8,
          0.03,
          0.07,
          angle,
        )
    }
    if (!primed && kind === 'beam')
      piece(pools, 'strip', hot, cx, 0.264, cz, radius * 0.55, 0.18, length, angle)
  } else if (kind === 'ring') {
    const r = primed ? 1.47 - t * 0.72 : Math.max(0.17, age * h.speed)
    piece(pools, 'hoop', primed ? gold : danger, x, 0.133, z, r + 0.121, 1, r + 0.121)
    piece(pools, 'hoop', color, x, 0.141, z, r, 1, r)
  } else if (kind === 'vacuum') {
    for (let i = 0; i < 3; i++) {
      const r = ((2 - age * 1.18 + i / 3) % 1) * radius
      piece(pools, 'hoop', '#d5afff', x, 0.135, z, r, 1, r)
    }
  } else {
    piece(pools, 'wash', danger, x, 0.11, z, radius, 1, radius)
    piece(pools, 'hoop', color, x, 0.127, z, radius, 1, radius)
    if (primed) piece(pools, 'hoop', danger, x, 0.124, z, radius * t, 1, radius * t)
    else piece(pools, 'wash', hot, x, 0.122, z, radius, 1, radius)
  }
}

/** One batch per silhouette or visual effect. No React updates for projectiles. */
export function Battle({ game }: { game: Shift }) {
  const batches = useRef<Pools>({})
  useFrame(() => {
    const pools = batches.current
    for (const key in pools) pools[key].count = 0
    for (const f of game.combat.nearby) showEnemy(pools, f, game.time)
    for (const h of game.combat.hazards) showAttack(pools, h)
    for (const key in pools) {
      const batch = pools[key]
      batch.visible = batch.count > 0
      if (!batch.visible) continue
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  })
  return (
    <group>
      {[...Object.keys(models), ...Object.keys(effects)].map((key) => (
        <instancedMesh
          key={key}
          ref={(mesh) => {
            if (mesh) batches.current[key] = mesh
          }}
          args={models[key] ? [models[key], clay, 32] : [effects[key][0], effects[key][1], 448]}
          castShadow={!!models[key]}
          frustumCulled={false}
        />
      ))}
    </group>
  )
}
