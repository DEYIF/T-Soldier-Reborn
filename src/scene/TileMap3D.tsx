import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box3, Camera, Frustum, Matrix4, Vector3 } from 'three'
import { halls, rooms, type Area } from '../levels/layout'
import { Masonry, ScreenBatches } from './architecture/instances'
import { buildRoom } from './architecture/room'

type Site = { area: Area; hall: boolean; bounds: Box3 }

// 索引只存区域坐标和类型。房间与通道共用索引，长走廊跨格时只建一份。
const cell = 12
const index = new Map<string, Site[]>()
function cells(box: Box3, visit: (key: string) => void) {
  for (let x = Math.floor(box.min.x / cell); x <= Math.floor(box.max.x / cell); x++) {
    for (let z = Math.floor(box.min.z / cell); z <= Math.floor(box.max.z / cell); z++) visit(x + ':' + z)
  }
}
function register(area: Area, hall: boolean) {
  const bounds = new Box3(
    new Vector3(area.x0 - 2, -2, area.z0 - 2),
    new Vector3(area.x1 + 2, 4.4, area.z1 + 1.1),
  )
  const site = { area, hall, bounds }
  cells(bounds, key => {
    const bucket = index.get(key) ?? []
    bucket.push(site)
    index.set(key, bucket)
  })
}
rooms.forEach(area => register(area, false))
halls.forEach(area => register(area, true))

export class CastleView {
  readonly batches = new ScreenBatches()
  private readonly active = new Map<Site, Masonry>()
  private readonly nearby = new Set<Site>()
  private readonly view = new Frustum()
  private readonly clip = new Matrix4()
  private readonly matrix = new Matrix4()
  private readonly region = new Box3()
  private readonly ray = new Vector3()
  private readonly eye = new Vector3()
  private readonly corners = [-1, 1]

  update(camera: Camera, distance: number) {
    camera.updateMatrixWorld()
    this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (this.matrix.equals(this.clip)) return
    this.clip.copy(this.matrix)
    this.view.setFromProjectionMatrix(this.clip)

    // 用屏幕四角的射线与台基底面求交。低机位朝向地平线时由雾的远端限距。
    const { eye, region, ray } = this
    eye.setFromMatrixPosition(camera.matrixWorld)
    region.makeEmpty().expandByPoint(eye)
    for (const x of this.corners) {
      for (const y of this.corners) {
        ray.set(x, y, .5).unproject(camera).sub(eye).normalize()
        const reach = ray.y < 0 ? Math.min(distance, (-2 - eye.y) / ray.y) : distance
        region.expandByPoint(ray.multiplyScalar(reach).add(eye))
      }
    }
    // 沿边界来回移动时短暂保留离屏房间，传送时直接释放旧缓存。
    region.min.y = -2
    region.max.y = 5
    region.expandByScalar(3)
    this.nearby.clear()
    cells(region, key => {
      const sites = index.get(key)
      if (sites) for (const site of sites) this.nearby.add(site)
    })
    for (const site of this.active.keys()) {
      if (!region.intersectsBox(site.bounds)) this.active.delete(site)
    }
    for (const site of this.nearby) {
      if (!region.intersectsBox(site.bounds) || !this.view.intersectsBox(site.bounds)) continue
      let geometry = this.active.get(site)
      if (!geometry) {
        geometry = buildRoom(site.area, site.hall)
        this.active.set(site, geometry)
      }
      this.batches.include(geometry, this.view)
    }
    this.batches.flush()
  }

  dispose() {
    this.active.clear()
    this.nearby.clear()
    this.clip.identity()
    this.batches.dispose()
  }
}

export function TileMap3D() {
  const castle = useMemo(() => new CastleView(), [])
  useEffect(() => () => castle.dispose(), [castle])
  useFrame(({ camera, scene }) => {
    const { fog } = scene
    castle.update(camera, fog && 'far' in fog ? fog.far + 3 : 38)
  })
  return <primitive object={castle.batches} />
}
