import { areaAt, type Area } from '../../levels/layout'
import { Masonry } from './instances'
import { lantern, leaves, mushrooms, parcels, pennant, valve, windowArch } from './details'
import { crest, fringe, wallPanel, type District } from './landmarks'

type Style = {
  tiles: string[]
  border: string
  wall: string
  trim: string
  cloth: string
  light: string
}

const styles = {
  lobby: {
    tiles: ['#e3bf8e', '#dcb481', '#dfb983', '#edc99a'],
    border: '#bd875e',
    wall: '#48716f',
    trim: '#c88b4d',
    cloth: '#bb443c',
    light: '#ffe594',
  },
  drain: {
    tiles: ['#548682', '#60918a', '#58908e', '#619792'],
    border: '#36635f',
    wall: '#315956',
    trim: '#b37445',
    cloth: '#188472',
    light: '#95ffdf',
  },
  tools: {
    tiles: ['#ba7450', '#b56e4d', '#c57b55', '#c38159'],
    border: '#895746',
    wall: '#7c5043',
    trim: '#e3a755',
    cloth: '#1d8484',
    light: '#ffbf61',
  },
  pump: {
    tiles: ['#638896', '#72939d', '#61858f', '#7799a3'],
    border: '#416476',
    wall: '#2a5464',
    trim: '#ad815d',
    cloth: '#d25a49',
    light: '#88eaff',
  },
  vault: {
    tiles: ['#86748f', '#877b99', '#90809f', '#806e8e'],
    border: '#644d71',
    wall: '#4e435c',
    trim: '#ca9356',
    cloth: '#7a365d',
    light: '#ffbb9c',
  },
  cloister: {
    tiles: ['#95b575', '#9cb875', '#a4c484', '#a9c17d'],
    border: '#748d56',
    wall: '#4d8063',
    trim: '#c49e66',
    cloth: '#ff9550',
    light: '#ffef93',
  },
  bridge: {
    tiles: ['#798388', '#899193', '#738488', '#7a8888'],
    border: '#536673',
    wall: '#213742',
    trim: '#da9454',
    cloth: '#187681',
    light: '#ffe78c',
  },
  bath: {
    tiles: ['#6ab9bb', '#7bc4c3', '#7bc2be', '#79b9bd'],
    border: '#3c888e',
    wall: '#338893',
    trim: '#eabc75',
    cloth: '#269993',
    light: '#91fff1',
  },
  forge: {
    tiles: ['#aa5946', '#ae634b', '#b96e52', '#aa624e'],
    border: '#76443e',
    wall: '#543c44',
    trim: '#df7240',
    cloth: '#e79838',
    light: '#ff9830',
  },
  garden: {
    tiles: ['#99bd70', '#a4bf77', '#accc86', '#93b56e'],
    border: '#6d9b5b',
    wall: '#446959',
    trim: '#d69c58',
    cloth: '#ca6576',
    light: '#fff599',
  },
  mill: {
    tiles: ['#c9848c', '#ce8e97', '#c17b89', '#d88b92'],
    border: '#955266',
    wall: '#69415c',
    trim: '#dca473',
    cloth: '#c13852',
    light: '#ffcca8',
  },
  storm: {
    tiles: ['#515e95', '#5b699e', '#4e6299', '#565c90'],
    border: '#353b74',
    wall: '#36385d',
    trim: '#927ab3',
    cloth: '#384799',
    light: '#84dfff',
  },
  ice: {
    tiles: ['#abc8e0', '#9dc1dc', '#a2c9e9', '#99bddf'],
    border: '#6486ae',
    wall: '#5f80ad',
    trim: '#bcd7ed',
    cloth: '#2c669e',
    light: '#bdfaff',
  },
  mine: {
    tiles: ['#916743', '#9a6d48', '#986848', '#a0714c'],
    border: '#69493d',
    wall: '#554551',
    trim: '#b4804a',
    cloth: '#c9a55c',
    light: '#ffe293',
  },
  core: {
    tiles: ['#367778', '#387a78', '#478984', '#407e7b'],
    border: '#205058',
    wall: '#15454b',
    trim: '#e0bb69',
    cloth: '#277266',
    light: '#74ffd5',
  },
}

const iron = '#283945'
const brass = '#dca05a'
const quarter = Math.PI / 2

function grate(b: Masonry, x: number, z: number) {
  b.add('block', '#936c49', x, 0.003, z, 0.78, 0.02, 0.65)
  b.add('box', '#21333a', x, 0.016, z, 0.65, 0.01, 0.53)
  for (let f = -2; f <= 2; f++) b.add('box', '#6d7b73', x + f * 0.128, 0.026, z, 0.056, 0.013, 0.53)
}

function floor(b: Masonry, r: Area, style: Style, hall: boolean, zone: District, variant: number) {
  const w = r.x1 - r.x0 + 1
  const d = r.z1 - r.z0 + 1
  const midX = (r.x0 + r.x1) / 2
  const midZ = (r.z0 + r.z1) / 2
  const lateral = w > d || (w === d && !!areaAt(r.x0 - 1, midZ))
  b.add('box', '#152532', midX, -0.83, midZ, w - 0.03, 1.42, d - 0.03)
  b.add('box', style.trim, midX, -0.38, midZ, w + 0.02, 0.073, d + 0.02)
  b.add('box', style.border, midX, -0.203, midZ, w, 0.29, d)
  for (let x: number = r.x0; x <= r.x1; x++) {
    for (let z: number = r.z0; z <= r.z1; z++) {
      const edge = x === r.x0 || x === r.x1 || z === r.z0 || z === r.z1
      const border =
        edge && (!areaAt(x + 1, z) || !areaAt(x - 1, z) || !areaAt(x, z - 1) || !areaAt(x, z + 1))
      const seed = Math.abs(x * 5591 + z * 4567 + x * z * 113)
      const alt = (x + z + variant) & 1
      let color = border ? style.border : style.tiles[seed % style.tiles.length]
      if (zone === 'bath' && !border && alt) color = '#a1ccc2'
      if (zone === 'mill' && Math.abs(x - midX) < 1.6 && !border) color = alt ? '#aa5266' : '#b1596e'
      const wood = zone === 'mine' || zone === 'mill'
      b.add('tile', color, x, -0.09, z, 0.988, 1, wood ? 0.966 : 0.988)
      if (wood) b.add('box', style.border, x, 0.002, z, 0.99, 0.004, 0.019)
      if (
        (r.id === 'drain' && x === midX - 2 && z % 3 !== 0) ||
        (r.id === 'pump' && Math.abs(x - midX) === 3 && Math.abs(z - midZ) === 2) ||
        (border && !hall && Math.abs(x - midX) === 3 && z === r.z1 && r.id !== 'cloister' && zone === 'hub')
      ) {
        grate(b, x, z)
      } else if ((r.id === 'cloister' || zone === 'garden') && (border || seed % 7 === 0)) {
        for (const i of [-1, 0, 1]) {
          const offset = ((seed % 5) - 2) * 0.083
          const petal = i === 0 && seed % 3 === 0
          b.add(
            'ball',
            petal ? '#ffc981' : i ? '#66994b' : '#b5d684',
            x + 0.18 * i - offset,
            0.012,
            z + offset * i,
            0.19,
            0.023,
            0.085,
            0,
            i + seed * 0.7,
          )
        }
      } else if (!hall && !edge && zone === 'hub' && x % 3 === 0 && z % 3 === 0) {
        b.add('box', style.border, x - 0.5, 0.002, z - 0.5, 0.164, 0.015, 0.164, 0, Math.PI / 4)
        b.add('box', style.trim, x - 0.5, 0.011, z - 0.5, 0.077, 0.013, 0.077, 0, Math.PI / 4)
      }
      if (zone !== 'hub' && !hall) crest(b, zone, x, z, midX, midZ, seed, border, variant)
      if (hall) {
        if (lateral ? z === midZ : x === midX) continue
        for (const sign of [-1, 1]) {
          const dx = lateral ? sign * 0.32 : 0
          const dz = lateral ? 0 : sign * 0.32
          b.add('tube', '#bea07a', x + dx, 0.009, z + dz, 0.092, 0.022, 0.092)
        }
      }
    }
  }
}

function northWall(b: Masonry, r: Area, s: Style, zone: District, variant: number) {
  const z = r.z0 - 0.82
  const garden = r.id === 'cloister'
  const workshop = r.id === 'tools' || r.id === 'pump' || r.id === 'drain'
  const h = garden ? 1.24 : zone === 'garden' ? 1.55 : 2.12
  for (let x: number = r.x0; x <= r.x1; x++) {
    if (areaAt(x, r.z0 - 1)) continue
    const i = x - r.x0
    const end = x === r.x0 || x === r.x1
    b.add('box', iron, x, h / 2 - 0.09, z - 0.06, 1, h + 0.39, 0.54)
    for (let n = 0; n < 3; n++) {
      b.add('block', s.wall, x, (h * (n + 0.5)) / 3, z, 0.988, h / 3 - 0.012, 0.58)
    }
    b.add('block', iron, x, h + 0.03, z, 0.993, 0.2, 0.72)
    b.add('block', s.trim, x, h - 0.095, z + 0.29, 1, 0.062, 0.08)
    b.add('block', iron, x, 0.15, z + 0.21, 0.996, 0.3, 0.4)
    b.add('shade', '#0e0515', x, 0.03, z + 0.74, 1, 1, 1.02)
    if (end) {
      b.add('block', s.wall, x + (x === r.x0 ? -0.72 : 0.72), 0.2, z, 0.51, 0.96, 0.61)
      b.add('block', s.wall, x, h + 0.3, z, 0.73, 0.42, 0.63)
      lantern(b, x, h + 0.51, z, s.light)
    }
    if (zone !== 'hub') {
      wallPanel(b, zone, x, z + 0.24, i, variant, end)
    } else if (garden) {
      leaves(b, x, h + 0.16, z, 1 + (i % 3) * 0.32, i % 2 === 1)
      if (i % 3 === 1) leaves(b, x, 0.3, z + 0.37, 0.9, true)
    } else if (r.id === 'vault' && i % 4 !== 1 && !end) {
      parcels(b, x, z + 0.41)
    } else if (workshop && i % 4 === 2) {
      valve(b, x, z + 0.48, 2.26)
    } else if (i % 4 === 1 || (r.id === 'lobby' && i === 7)) {
      windowArch(b, x, z + 0.27, s.light)
    } else if (i % 4 === 3 && !end) {
      pennant(b, x, z + 0.38, s.cloth)
    } else if (!end) {
      b.add('block', s.wall, x, h + 0.22, z, 0.54, 0.34, 0.54)
      if (workshop) {
        b.add('tube', s.trim, x, 1.04, z + 0.34, 0.25, 2.22, 0.25)
        b.add('tube', brass, x, 0.52, z + 0.34, 0.34, 0.13, 0.34)
      }
    }
  }
}

function sideWalls(b: Masonry, r: Area, s: Style, zone: District, variant: number) {
  const garden = r.id === 'cloister'
  const copper = r.id === 'tools' || r.id === 'drain'
  for (const sign of [-1, 1]) {
    const side = sign === -1 ? r.x0 : r.x1
    const x = side + 0.76 * sign
    for (let z: number = r.z0; z <= r.z1; z++) {
      if (areaAt(side + sign, z)) continue
      b.add('block', s.wall, x, -0.23, z, 0.53, 1.45, 0.986)
      b.add('block', iron, x, 0.53, z, 0.64, 0.17, 0.998)
      b.add('shade', '#100a26', x - 0.58 * sign, 0.034, z, 1, 1, 0.7, 0, -quarter * sign)
      const post = z === r.z0 || z === r.z1 || !!areaAt(side + sign, z - 1) || !!areaAt(side + sign, z + 1)
      if (post) {
        b.add('block', s.wall, x, 0.75, z, 0.53, 0.46, 0.58)
        b.add('block', s.trim, x, 0.96, z, 0.59, 0.12, 0.62)
        if (z !== r.z1 || zone !== 'hub') lantern(b, x, 1.02, z, s.light)
        else mushrooms(b, x, 1, z, '#eb7153')
      } else if (zone === 'hub' && (garden || z === r.z0 + 1 || z === r.z1 - 1)) {
        leaves(b, x, 0.61, z, 0.94, garden || z === r.z0 + 1)
      } else if (zone === 'hub' && z % 3 === 0) mushrooms(b, x, 0.6, z, '#ff9464')
      if (zone !== 'hub') {
        fringe(b, zone, x, z, sign, post, z - r.z0 + variant)
        continue
      }
      const out = x + 0.49 * sign
      const tube = copper ? '#ad6840' : '#247174'
      const end = z === r.z1 || !!areaAt(side + sign, z + 1)
      const start = z === r.z0 || !!areaAt(side + sign, z - 1)
      b.add(
        'tube',
        tube,
        out,
        0.12,
        z + (start ? 0.12 : end ? -0.12 : 0),
        0.58,
        post ? 0.76 : 1,
        0.58,
        quarter,
      )
      if (post) {
        const elbow = z + (start ? -0.26 : 0.26)
        b.add('ball', tube, out, 0.12, elbow, 0.59, 0.59, 0.59)
        b.add('tube', tube, out, -0.67, elbow, 0.58, 1.58, 0.58)
        b.add('tube', brass, out, -0.36, elbow, 0.67, 0.12, 0.67)
      }
      if (z % 2 === 0) b.add('tube', brass, out, 0.12, z, 0.67, 0.145, 0.67, quarter)
    }
  }
}

function roll(b: Masonry, x: number, z: number, vertical: boolean, band: boolean) {
  const rx = vertical ? quarter : 0
  const rz = vertical ? 0 : quarter
  b.add('tube', '#916042', x, -0.045, z, 0.33, 1, 0.33, rx, 0, rz)
  if (band) b.add('tube', brass, x, -0.045, z, 0.415, 0.13, 0.415, rx, 0, rz)
}

function railings(b: Masonry, r: Area, hall: boolean) {
  for (let x: number = r.x0; x <= r.x1; x++) {
    if (!areaAt(x, r.z1 + 1)) roll(b, x, r.z1 + 0.64, false, x % 2 === 0)
    if (!hall) continue
    if (!areaAt(x, r.z0 - 1)) roll(b, x, r.z0 - 0.64, false, x % 2 === 0)
  }
  if (!hall) return
  for (let z: number = r.z0; z <= r.z1; z++) {
    if (!areaAt(r.x0 - 1, z)) roll(b, r.x0 - 0.64, z, true, z % 2 === 0)
    if (!areaAt(r.x1 + 1, z)) roll(b, r.x1 + 0.64, z, true, z % 2 === 0)
  }
}

export function buildRoom(area: Area, hall: boolean) {
  const b = new Masonry()
  const zone: District = area.zone
  const variant = Math.abs(Math.round(area.x0 * 37 + area.z1 * 11)) % 13
  const hubStyle = area.id in styles ? styles[area.id as keyof typeof styles] : styles.lobby
  const style = zone === 'hub' ? (hall ? styles.bridge : hubStyle) : styles[zone]
  floor(b, area, style, hall, zone, variant)
  if (!hall) {
    northWall(b, area, style, zone, variant)
    sideWalls(b, area, style, zone, variant)
  }
  railings(b, area, hall)
  return b
}
