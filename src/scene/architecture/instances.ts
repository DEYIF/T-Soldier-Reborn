import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function bevel(depth: number, radius: number) {
  const shape = new RoundedBoxGeometry(1, depth, 1, 1, radius)
  shape.deleteAttribute('uv')
  const geometry = mergeVertices(shape)
  // 地砖下半部分埋在台基里，不提交不可见的三角形。
  if (depth < 1) {
    const index = geometry.getIndex()!
    const normal = geometry.getAttribute('normal')
    const top: number[] = []
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      if (normal.getY(a) + normal.getY(b) + normal.getY(c) > 0) top.push(a, b, c)
    }
    geometry.setIndex(top)
  }
  return geometry
}

// 贴墙处的柔和阴影和灯火光晕由带渐变的薄片模拟，不增加实时光源。
const shade = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
shade.setAttribute('color', new THREE.Float32BufferAttribute([
  1, 1, 1, .38, 1, 1, 1, .38, 1, 1, 1, 0, 1, 1, 1, 0,
], 4))
const halo = new THREE.PlaneGeometry(1, 1, 10, 10)
const fade: number[] = []
const positions = halo.getAttribute('position')
for (let i = 0; i < positions.count; i++) {
  const r = Math.hypot(positions.getX(i), positions.getY(i))
  fade.push(1, 1, 1, .5 * Math.max(0, 1 - r * 2) ** 2)
}
halo.setAttribute('color', new THREE.Float32BufferAttribute(fade, 4))

const brick = bevel(1, .11)
const tube = new THREE.CylinderGeometry(.5, .5, 1, 12)
const shapes = {
  tile: bevel(.18, .055), block: brick, box: new THREE.BoxGeometry(),
  tube, ball: new THREE.SphereGeometry(.5, 10, 6),
  wheel: new THREE.TorusGeometry(.42, .08, 5, 16),
  gem: new THREE.OctahedronGeometry(.5), cone: new THREE.ConeGeometry(.5, 1, 8),
  glass: tube, halo, shade, light: new THREE.SphereGeometry(.5, 9, 6),
}

type Part = keyof typeof shapes
const clay = new THREE.MeshStandardMaterial({ roughness: .74 })
const metal = new THREE.MeshStandardMaterial({ roughness: .41, metalness: .16 })
const glow = new THREE.MeshBasicMaterial({ toneMapped: false })
const soft = new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false })
const add = soft.clone()
add.blending = THREE.AdditiveBlending
const materials = { tile: clay, box: clay, block: clay, tube: metal, ball: clay, wheel: metal,
  gem: metal, cone: clay, glass: glow, halo: add, shade: soft, light: glow }

type Block = { matrix: THREE.Matrix4, color: THREE.Color, bounds: THREE.Sphere }

// 房间缓存只包含 CPU 数据。被移除时不会遗留一份材质、几何体或 GPU 缓冲区。
export class Masonry {
  readonly groups = new Map<Part, Block[]>()
  private pose = new THREE.Object3D()

  add(kind: Part, color: string, x: number, y: number, z: number,
      w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    this.pose.position.set(x, y, z)
    this.pose.rotation.set(rx, ry, rz)
    this.pose.scale.set(w, h, d)
    this.pose.updateMatrix()
    let instances = this.groups.get(kind)
    if (!instances) {
      instances = []
      this.groups.set(kind, instances)
    }
    const bounds = new THREE.Sphere(this.pose.position.clone(), .5 * Math.hypot(w, h, d))
    // 视野边缘多留出一段投影距离，避免灯柱或高墙的阴影突然消失。
    bounds.radius += .18 + h * .48
    instances.push({ matrix: this.pose.matrix.clone(), color: new THREE.Color(color), bounds })
  }
}

// 全部可见分区共用一个实例池。镜头走过几百个房间也只保留单屏峰值的容量。
export class ScreenBatches extends THREE.Group {
  private pools = new Map<Part, { mesh?: THREE.InstancedMesh, items: Block[], count: number, dirty: boolean }>()

  include(chunk: Masonry, view: THREE.Frustum) {
    for (const [kind, blocks] of chunk.groups) {
      let pool = this.pools.get(kind)
      if (!pool) {
        pool = { items: [], count: 0, dirty: false }
        this.pools.set(kind, pool)
      }
      for (const item of blocks) {
        if (!view.intersectsSphere(item.bounds)) continue
        if (pool.items[pool.count] !== item) {
          pool.items[pool.count] = item
          pool.dirty = true
        }
        pool.count++
      }
    }
  }

  flush() {
    for (const [kind, pool] of this.pools) {
      const { items, count } = pool
      items.length = count
      let mesh = pool.mesh
      if (count && (!mesh || mesh.instanceMatrix.count < count)) {
        if (mesh) {
          this.remove(mesh)
          mesh.dispose()
        }
        const material = materials[kind]
        const capacity = THREE.MathUtils.ceilPowerOfTwo(Math.max(64, count))
        mesh = new THREE.InstancedMesh(shapes[kind], material, capacity)
        mesh.frustumCulled = false
        mesh.receiveShadow = material === metal || material === clay
        mesh.castShadow = mesh.receiveShadow && kind !== 'tile' && kind !== 'box'
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        this.add(mesh)
        pool.mesh = mesh
        pool.dirty = true
      }
      if (mesh) {
        mesh.count = count
        mesh.visible = count > 0
        if (pool.dirty) {
          for (let n = 0; n < count; n++) {
            mesh.setMatrixAt(n, items[n].matrix)
            mesh.setColorAt(n, items[n].color)
          }
          mesh.instanceMatrix.needsUpdate = true
          mesh.instanceColor!.needsUpdate = true
        }
      }
      pool.count = 0
      pool.dirty = false
    }
  }

  dispose() {
    for (const pool of this.pools.values()) pool.mesh?.dispose()
    this.clear()
    this.pools.clear()
  }
}
