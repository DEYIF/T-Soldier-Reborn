import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Frustum, Matrix4 } from 'three'
import { areaAt, halls, rooms, type Area } from '../levels/layout'
import { Masonry } from './architecture/instances'
import { lantern, leaves, mushrooms, parcels, pennant, valve, windowArch } from './architecture/details'

type Style = {
  tiles: string[]
  border: string
  wall: string
  trim: string
  cloth: string
  light: string
}

const styles: Record<typeof rooms[number]['id'] | 'bridge', Style> = {
  lobby: {
    tiles: ['#e3bf8e', '#dcb481', '#dfb983', '#edc99a'], border: '#bd875e',
    wall: '#48716f', trim: '#c88b4d', cloth: '#bb443c', light: '#ffe594',
  },
  drain: {
    tiles: ['#548682', '#60918a', '#58908e', '#619792'], border: '#36635f',
    wall: '#315956', trim: '#b37445', cloth: '#188472', light: '#95ffdf',
  },
  tools: {
    tiles: ['#ba7450', '#b56e4d', '#c57b55', '#c38159'], border: '#895746',
    wall: '#7c5043', trim: '#e3a755', cloth: '#1d8484', light: '#ffbf61',
  },
  pump: {
    tiles: ['#638896', '#72939d', '#61858f', '#7799a3'], border: '#416476',
    wall: '#2a5464', trim: '#ad815d', cloth: '#d25a49', light: '#88eaff',
  },
  vault: {
    tiles: ['#86748f', '#877b99', '#90809f', '#806e8e'], border: '#644d71',
    wall: '#4e435c', trim: '#ca9356', cloth: '#7a365d', light: '#ffbb9c',
  },
  cloister: {
    tiles: ['#95b575', '#9cb875', '#a4c484', '#a9c17d'], border: '#748d56',
    wall: '#4d8063', trim: '#c49e66', cloth: '#ff9550', light: '#ffef93',
  },
  bridge: {
    tiles: ['#798388', '#899193', '#738488', '#7a8888'], border: '#536673',
    wall: '#213742', trim: '#da9454', cloth: '#187681', light: '#ffe78c',
  },
}

const iron = '#283945'
const brass = '#dca05a'
const quarter = Math.PI / 2

function grate(b: Masonry, x: number, z: number) {
  b.add('block', '#936c49', x, .003, z, .78, .02, .65)
  b.add('box', '#21333a', x, .016, z, .65, .01, .53)
  for (let f = -2; f <= 2; f++) b.add('box', '#6d7b73', x + f * .128, .026, z, .056, .013, .53)
}

function floor(b: Masonry, r: Area, style: Style) {
  const w = r.x1 - r.x0 + 1
  const d = r.z1 - r.z0 + 1
  const midX = (r.x0 + r.x1) / 2
  const midZ = (r.z0 + r.z1) / 2
  const hall = style === styles.bridge
  b.add('box', '#152532', midX, -.83, midZ, w - .03, 1.42, d - .03)
  b.add('box', style.trim, midX, -.38, midZ, w + .02, .073, d + .02)
  b.add('box', style.border, midX, -.203, midZ, w, .29, d)
  for (let x: number = r.x0; x <= r.x1; x++) {
    for (let z: number = r.z0; z <= r.z1; z++) {
      const edge = x === r.x0 || x === r.x1 || z === r.z0 || z === r.z1
      const border = edge && (!areaAt(x + 1, z) || !areaAt(x - 1, z)
        || !areaAt(x, z - 1) || !areaAt(x, z + 1))
      const seed = Math.abs(x * 5591 + z * 4567 + x * z * 113)
      const color = border ? style.border : style.tiles[seed % style.tiles.length]
      b.add('tile', color, x, -.09, z, .988, 1, .988)
      if ((r.id === 'drain' && x === midX - 2 && z % 3 !== 0) ||
        (r.id === 'pump' && Math.abs(x - midX) === 3 && Math.abs(z - midZ) === 2) ||
        (border && !hall && Math.abs(x - midX) === 3 && z === r.z1 && r.id !== 'cloister')) {
        grate(b, x, z)
      } else if (r.id === 'cloister' && (border || seed % 6 === 0)) {
        for (const i of [-1, 0, 1]) {
          const offset = (seed % 5 - 2) * .083
          const petal = i === 0 && seed % 3 === 0
          b.add('ball', petal ? '#ffc981' : i ? '#66994b' : '#b5d684',
            x + .18 * i - offset, .012, z + offset * i, .19, .023, .085, 0, i + seed * .7)
        }
      } else if (!hall && !edge && x % 3 === 0 && z % 3 === 0) {
        b.add('box', style.border, x - .5, .002, z - .5, .164, .015, .164, 0, Math.PI / 4)
        b.add('box', style.trim, x - .5, .011, z - .5, .077, .013, .077, 0, Math.PI / 4)
      }
      if (hall) {
        const lateral = !!areaAt(r.x0 - 1, midZ)
        if (lateral ? z === midZ : x === midX) continue
        for (const sign of [-1, 1]) {
          const dx = lateral ? sign * .32 : 0
          const dz = lateral ? 0 : sign * .32
          b.add('tube', '#bea07a', x + dx, .009, z + dz, .092, .022, .092)
        }
      }
    }
  }
}

function northWall(b: Masonry, r: Area, s: Style) {
  const z = r.z0 - .82
  const garden = r.id === 'cloister'
  const workshop = r.id === 'tools' || r.id === 'pump' || r.id === 'drain'
  const h = garden ? 1.24 : 2.12
  for (let x: number = r.x0; x <= r.x1; x++) {
    if (areaAt(x, r.z0 - 1)) continue
    const i = x - r.x0
    const end = x === r.x0 || x === r.x1
    b.add('box', iron, x, h / 2 - .09, z - .06, 1, h + .39, .54)
    for (let n = 0; n < 3; n++) {
      b.add('block', s.wall, x, h * (n + .5) / 3, z, .988, h / 3 - .012, .58)
    }
    b.add('block', iron, x, h + .03, z, .993, .2, .72)
    b.add('block', s.trim, x, h - .095, z + .29, 1, .062, .08)
    b.add('block', iron, x, .15, z + .21, .996, .3, .4)
    b.add('shade', '#0e0515', x, .03, z + .74, 1, 1, 1.02)
    if (end) {
      b.add('block', s.wall, x + (x === r.x0 ? -.72 : .72), .2, z, .51, .96, .61)
      b.add('block', s.wall, x, h + .3, z, .73, .42, .63)
      lantern(b, x, h + .51, z, s.light)
    }
    if (garden) {
      leaves(b, x, h + .16, z, 1 + (i % 3) * .32, i % 2 === 1)
      if (i % 3 === 1) leaves(b, x, .3, z + .37, .9, true)
    } else if (r.id === 'vault' && i % 4 !== 1 && !end) {
      parcels(b, x, z + .41)
    } else if (workshop && i % 4 === 2) {
      valve(b, x, z + .48, 2.26)
    } else if (i % 4 === 1 || r.id === 'lobby' && i === 7) {
      windowArch(b, x, z + .27, s.light)
    } else if (i % 4 === 3 && !end) {
      pennant(b, x, z + .38, s.cloth)
    } else if (!end) {
      b.add('block', s.wall, x, h + .22, z, .54, .34, .54)
      if (workshop) {
        b.add('tube', s.trim, x, 1.04, z + .34, .25, 2.22, .25)
        b.add('tube', brass, x, .52, z + .34, .34, .13, .34)
      }
    }
  }
}

function sideWalls(b: Masonry, r: Area, s: Style) {
  const garden = r.id === 'cloister'
  const copper = r.id === 'tools' || r.id === 'drain'
  for (const sign of [-1, 1]) {
    const side = sign === -1 ? r.x0 : r.x1
    const x = side + .76 * sign
    for (let z: number = r.z0; z <= r.z1; z++) {
      if (areaAt(side + sign, z)) continue
      b.add('block', s.wall, x, -.23, z, .53, 1.45, .986)
      b.add('block', iron, x, .53, z, .64, .17, .998)
      b.add('shade', '#100a26', x - .58 * sign, .034, z, 1, 1, .7, 0, -quarter * sign)
      const post = z === r.z0 || z === r.z1 ||
        !!areaAt(side + sign, z - 1) || !!areaAt(side + sign, z + 1)
      if (post) {
        b.add('block', s.wall, x, .75, z, .53, .46, .58)
        b.add('block', s.trim, x, .96, z, .59, .12, .62)
        if (z !== r.z1) lantern(b, x, 1.02, z, s.light)
        else mushrooms(b, x, 1, z, '#eb7153')
      } else if (garden || z === r.z0 + 1 || z === r.z1 - 1) {
        leaves(b, x, .61, z, .94, garden || z === r.z0 + 1)
      } else if (z % 3 === 0) mushrooms(b, x, .6, z, '#ff9464')
      const out = x + .49 * sign
      const tube = copper ? '#ad6840' : '#247174'
      const end = z === r.z1 || !!areaAt(side + sign, z + 1)
      const start = z === r.z0 || !!areaAt(side + sign, z - 1)
      b.add('tube', tube, out, .12, z + (start ? .12 : end ? -.12 : 0), .58, post ? .76 : 1, .58, quarter)
      if (post) {
        const elbow = z + (start ? -.26 : .26)
        b.add('ball', tube, out, .12, elbow, .59, .59, .59)
        b.add('tube', tube, out, -.67, elbow, .58, 1.58, .58)
        b.add('tube', brass, out, -.36, elbow, .67, .12, .67)
      }
      if (z % 2 === 0) b.add('tube', brass, out, .12, z, .67, .145, .67, quarter)
    }
  }
}

function roll(b: Masonry, x: number, z: number, vertical: boolean, band: boolean) {
  const rx = vertical ? quarter : 0
  const rz = vertical ? 0 : quarter
  b.add('tube', '#916042', x, -.045, z, .33, 1, .33, rx, 0, rz)
  if (band) b.add('tube', brass, x, -.045, z, .415, .13, .415, rx, 0, rz)
}

function railings(b: Masonry, r: Area, hall: boolean) {
  for (let x: number = r.x0; x <= r.x1; x++) {
    if (!areaAt(x, r.z1 + 1)) roll(b, x, r.z1 + .64, false, x % 2 === 0)
    if (!hall) continue
    if (!areaAt(x, r.z0 - 1)) roll(b, x, r.z0 - .64, false, x % 2 === 0)
  }
  if (!hall) return
  for (let z: number = r.z0; z <= r.z1; z++) {
    if (!areaAt(r.x0 - 1, z)) roll(b, r.x0 - .64, z, true, z % 2 === 0)
    if (!areaAt(r.x1 + 1, z)) roll(b, r.x1 + .64, z, true, z % 2 === 0)
  }
}

function build() {
  const b = new Masonry()
  for (const r of rooms) {
    const style = styles[r.id]
    floor(b, r, style)
    northWall(b, r, style)
    sideWalls(b, r, style)
    railings(b, r, false)
  }
  for (const r of halls) {
    floor(b, r, styles.bridge)
    railings(b, r, true)
  }
  return { batches: b.finish(), view: new Frustum(), matrix: new Matrix4() }
}

export function TileMap3D() {
  const { batches, view, matrix } = useMemo(build, [])
  useFrame(({ camera }) => {
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const batch of batches) batch.update(view)
  })
  return <group>{batches.map(({ mesh }) => <primitive key={mesh.uuid} object={mesh} />)}</group>
}
