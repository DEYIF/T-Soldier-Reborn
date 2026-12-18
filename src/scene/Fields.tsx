import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { terrain, type Terrain } from '../levels/castle'
import { Masonry, ScreenBatches } from './architecture/instances'

type FieldState = {
  player: { x: number; z: number }
  room: string
  fieldKind: (field: Terrain) => string
}

const pitch = 12
const slots = new Map<string, Terrain[]>()
for (const t of terrain) {
  const key = Math.floor(t.x / pitch) + ':' + Math.floor(t.z / pitch)
  const list = slots.get(key) ?? []
  list.push(t)
  slots.set(key, list)
}

function around(x: number, z: number) {
  const local: Terrain[] = []
  for (let i = x - 2; i <= x + 2; i++) {
    for (let j = z - 2; j <= z + 2; j++) {
      const list = slots.get(i + ':' + j)
      if (list) local.push(...list)
    }
  }
  return local
}

const inlay: Record<string, [string, string]> = {
  pool: ['#146488', '#219ed2'],
  ice: ['#48b6ce', '#86edff'],
  flame: ['#6c3531', '#ff5621'],
  arc: ['#252950', '#403c79'],
  spike: ['#332538', '#5d4b5d'],
  vine: ['#513e39', '#365e3c'],
  fog: ['#506735', '#7eae3a'],
}
const slate = ['#565962', '#706875', '#556571', '#655e66']

function model(t: Terrain, kind: string) {
  const { x, z, w, d } = t
  const b = new Masonry()
  if (kind === 'stone') {
    b.add('block', '#343947', x, 0.15, z, w, 0.31, d)
  } else if (kind !== 'clear') {
    const [edge, face] = inlay[kind]
    b.add('block', edge, x, 0.032, z, w, 0.071, d)
    b.add('block', face, x, 0.066, z, w - 0.09, 0.044, d - 0.09)
  }
  const dots: { x: number; z: number; phase: number }[] = []
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      const px = x + i - (w - 1) / 2
      const pz = z + j - (d - 1) / 2
      const n = i + w * j
      const flip = n % 2 ? 1 : -1
      const phase = (Math.abs(px * 0.43 + pz * 0.71) + n * 0.618) % 1
      if (kind !== 'stone' && kind !== 'clear') dots.push({ x: px, z: pz, phase })
      switch (kind) {
        case 'stone': {
          const h = 0.58 + phase * 0.16
          b.add('block', slate[n % 4], px, 0.26 + h / 2, pz, 0.986, h, 0.986)
          b.add('block', '#8c8581', px, h + 0.24, pz, 0.84, 0.13, 0.84)
          b.add('box', '#635960', px - 0.13, h + 0.308, pz + 0.15, 0.35, 0.01, 0.036, 0, flip * 0.52)
          b.add('ball', '#a49985', px + 0.17, h + 0.294, pz - 0.18, 0.16, 0.05, 0.13)
          break
        }
        case 'pool':
          b.add('ball', '#4dd8f5', px - 0.11, 0.09, pz + 0.18, 0.52, 0.033, 0.074)
          b.add('ball', '#9aeaff', px + 0.21, 0.09, pz - 0.14, 0.19, 0.038, 0.07)
          break
        case 'ice':
          for (const k of [-1, 1]) {
            b.add(
              'box',
              k === 1 ? '#c1fbff' : '#e7fcff',
              px + k * 0.089,
              0.096,
              pz,
              k === 1 ? 0.57 : 0.84,
              0.007,
              0.048,
              0,
              0.92,
            )
          }
          b.add('gem', '#dafcff', px + 0.25, 0.115, pz + 0.27, 0.26, 0.08, 0.17)
          break
        case 'flame':
          b.add('ball', '#ffbd27', px, 0.085, pz, 0.68, 0.052, 0.48)
          b.add('halo', '#fe5616', px, 0.17, pz, 1.8, 1.76, 1, -Math.PI / 2)
          for (const k of [-1, 1])
            b.add(
              'cone',
              '#ff7121',
              px + k * 0.22,
              0.24,
              pz - 0.09,
              0.27,
              k === 1 ? 0.47 : 0.38,
              0.36,
              0,
              0,
              -0.2 * k,
            )
          break
        case 'vine':
          for (const k of [-1, 1]) {
            b.add('ball', '#25402f', px, 0.147, pz, 0.19, 0.22, 1.13, 0, 0.79 * k)
            b.add('ball', '#6fac41', px + k * 0.24, 0.21, pz - 0.17, 0.21, 0.13, 0.39, 0, k * 0.64)
            b.add('cone', '#ffe091', px + k * 0.27, 0.26, pz + 0.27, 0.19, 0.34, 0.19, 0, 0, -0.41 * k)
          }
          b.add('ball', '#c23554', px, 0.265, pz, 0.32, 0.25, 0.32)
          b.add('cone', '#ffad85', px, 0.42, pz, 0.19, 0.3, 0.19)
          break
        case 'spike':
          for (const u of [-0.214, 0.214])
            for (const v of [-0.214, 0.214]) {
              b.add('tube', '#362533', px + u, 0.104, pz + v, 0.384, 0.04, 0.384)
              b.add('cone', '#dbdfeb', px + u, 0.342, pz + v, 0.324, 0.48, 0.324)
            }
          break
        case 'arc':
          for (const side of [-1, 1]) {
            b.add('box', '#9e7e5d', px + side * 0.314, 0.094, pz, 0.035, 0.018, 0.74)
            b.add('tube', '#d8a450', px + side * 0.314, 0.122, pz, 0.17, 0.09, 0.17)
            b.add('glass', '#ffee83', px + side * 0.314, 0.17, pz, 0.114, 0.019, 0.114)
            b.add('box', '#ffe54b', px + side * 0.105, 0.15, pz, 0.11, 0.045, 0.52, 0, -0.64)
          }
          b.add('box', '#fff598', px, 0.151, pz, 0.33, 0.047, 0.086)
          break
        case 'fog':
          b.add('ball', '#4b872a', px, 0.116, pz, 0.74, 0.08, 0.71)
          b.add('halo', '#a4df18', px, 0.23, pz, 1.5, 1.4, 1, -0.82)
          break
        case 'clear':
          b.add('ball', '#9a896d', px + 0.24 * flip, 0.017, pz + 0.2, 0.28, 0.024, 0.14, 0, -0.4)
          b.add('ball', '#ad9d73', px + 0.07 * flip, 0.018, pz + 0.28, 0.099, 0.02, 0.089)
          break
      }
    }
  return { b, kind, dots, bounds: new T.Sphere(new T.Vector3(x, 0.48, z), 0.6 * Math.hypot(w, d) + 0.53) }
}

const particle = new T.SphereGeometry(0.5, 8, 5)
const lights = new T.MeshBasicMaterial({ toneMapped: false })
const vapor = new T.MeshStandardMaterial({ transparent: true, opacity: 0.49, depthWrite: false })

// 光点和雾团各用一次实例化绘制。雾团半透明，维持角色的脚下轮廓可读。
function particles(material: T.Material) {
  const mesh = new T.InstancedMesh(particle, material, 256)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const pose = new T.Object3D()
  const color = new T.Color()
  let count = 0
  function drop(hex: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    if (count >= mesh.instanceMatrix.count) return
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    mesh.setMatrixAt(count, pose.matrix)
    mesh.setColorAt(count++, color.set(hex))
  }
  function flush() {
    mesh.visible = count > 0
    mesh.count = count
    if (count && mesh.instanceColor) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
    count = 0
  }
  return { mesh, drop, flush }
}

function makeEffects() {
  const light = particles(lights)
  const haze = particles(vapor)
  const map = new ScreenBatches()
  const view = new T.Frustum()
  const projection = new T.Matrix4()
  function update(fields: ReturnType<typeof model>[], camera: T.Camera, now: number) {
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const { b, kind, bounds, dots } of fields) {
      if (!view.intersectsSphere(bounds)) continue
      map.include(b, view)
      for (const { x, z, phase } of dots) {
        const p = (now * 0.82 + phase) % 1
        const wave = Math.sin(p * Math.PI)
        const dx = Math.sin(now * 2 + phase * 7)
        switch (kind) {
          case 'pool':
            light.drop('#d2ffff', x + 0.16 * dx, 0.127, z, 0.33 * wave, 0.032, 0.068)
            break
          case 'flame':
            light.drop('#ffe840', x + 0.07 * dx, 0.215, z, 0.32, 0.32 + 0.52 * wave, 0.28)
            light.drop(
              '#ff9229',
              x - 0.12 * dx,
              0.42 + p * 0.51,
              z + 0.075,
              0.08 * wave,
              0.14 * wave,
              0.08 * wave,
            )
            break
          case 'fog':
            haze.drop('#a1df44', x + 0.11 * dx, 0.23, z, 1, 0.42 + 0.26 * wave, 0.89)
            haze.drop('#d9f958', x - 0.17 * dx, 0.24 + p * 0.54, z, 0.55 * wave, 0.39 * wave, 0.48 * wave)
            light.drop(
              '#dbff75',
              x + 0.25 * dx,
              0.18 + p * 0.63,
              z,
              0.064 * wave,
              0.063 * wave,
              0.061 * wave,
            )
            break
          case 'arc':
            light.drop(
              '#ffffd3',
              x + dx * 0.23,
              0.17 + 0.22 * wave,
              z,
              0.42 * Math.abs(Math.sin(p * 15)),
              0.05,
              0.041,
            )
            break
          case 'vine':
            light.drop('#ffd299', x + 0.12 * dx, 0.46 + 0.11 * wave, z, 0.054, 0.043, 0.056)
            break
          case 'ice':
          case 'spike':
            light.drop(
              '#ffffff',
              x + 0.215,
              kind === 'ice' ? 0.163 : 0.59,
              z + 0.215,
              0.22 * wave ** 8,
              0.056,
              0.049,
            )
            break
        }
      }
    }
    map.flush()
    light.flush()
    haze.flush()
  }
  function dispose() {
    map.dispose()
    light.mesh.dispose()
    haze.mesh.dispose()
  }
  return { map, light, haze, update, dispose }
}

export function Fields({ game }: { game: FieldState }) {
  const x = Math.floor(game.player.x / pitch)
  const z = Math.floor(game.player.z / pitch)
  const local = useMemo(() => around(x, z), [x, z])
  // 交互时 Shift 会通知重绘。即使站在同一个房间也要响应融化、灭火与导电。
  const kinds = local.map((t) => game.fieldKind(t)).join(',')
  const fields = useMemo(() => {
    const names = kinds.split(',')
    return local.map((t, i) => model(t, names[i]))
  }, [local, kinds])
  const fx = useMemo(makeEffects, [])
  useEffect(() => () => fx.dispose(), [fx])
  useFrame(({ camera, clock }) => fx.update(fields, camera, clock.elapsedTime))
  return (
    <>
      <primitive object={fx.map} />
      <primitive object={fx.light.mesh} />
      <primitive object={fx.haze.mesh} />
    </>
  )
}
