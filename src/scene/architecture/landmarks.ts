import type { Zone } from '../../levels/castle'
import { leaves, mushrooms, pennant, windowArch } from './details'
import type { Masonry } from './instances'

export type District = Zone
const gold = '#e8b967'
const dark = '#243044'
const half = Math.PI / 2
const yarns = ['#e26664', '#efb456', '#52979a', '#a36ba1', '#78b59a']
const blooms = ['#ef6375', '#ffb231', '#fff2c4', '#ff98c9']
const ores = ['#db82c7', '#79dace', '#e99e55', '#9d91e6']

function waterfall(b: Masonry, x: number, z: number) {
  b.add('tube', gold, x, 1.58, z, 0.83, 0.29, 0.83, half)
  b.add('tube', dark, x, 1.58, z + 0.08, 0.68, 0.23, 0.68, half)
  b.add('light', '#83f8ff', x, 1.58, z + 0.16, 0.49, 0.46, 0.39)
  for (let k = -1; k <= 1; k++) {
    b.add('tube', k ? '#59d7ef' : '#8cf2f9', x + k * 0.14, 0.98, z + 0.26, 0.19, 1.23, 0.17)
    b.add('ball', '#e4ffff', x + k * 0.17, 0.34, z + 0.26, 0.32, 0.17 + 0.09 * (k + 1), 0.31)
  }
  b.add('block', '#abe3d8', x, 0.21, z + 0.23, 0.95, 0.24, 0.53)
  b.add('tube', gold, x, 0.12, z + 0.25, 0.53, 1, 0.53, 0, 0, half)
  b.add('halo', '#3bffff', x, 0.69, z + 0.39, 1.4, 1.9, 1)
}

function kiln(b: Masonry, x: number, z: number, chimney: boolean) {
  if (chimney) {
    b.add('tube', dark, x, 2.63, z - 0.26, 0.61, 1.04, 0.61)
    b.add('tube', '#aa5b3b', x, 2.4, z - 0.26, 0.72, 0.22, 0.72)
    b.add('tube', gold, x, 3.16, z - 0.26, 0.72, 0.09, 0.72)
    b.add('glass', '#ff762d', x, 3.21, z - 0.26, 0.53, 0.026, 0.53)
    b.add('halo', '#ff5b00', x, 3.31, z - 0.25, 2.4, 1.8, 1, -0.6)
  }
  b.add('block', dark, x, 0.88, z, 0.99, 0.94, 0.36)
  b.add('tube', dark, x, 1.34, z, 0.99, 0.36, 0.99, half)
  b.add('glass', '#ff6424', x, 1.29, z + 0.16, 0.73, 0.089, 0.73, half)
  b.add('glass', '#ff9833', x, 0.9, z + 0.2, 0.75, 0.79, 0.06)
  b.add('light', '#ffdf68', x, 0.73, z + 0.23, 0.52, 0.53, 0.12)
  for (const dx of [-0.23, 0, 0.23]) b.add('box', dark, x + dx, 1.04, z + 0.31, 0.063, 1.2, 0.076)
  b.add('block', '#ad673e', x, 0.49, z + 0.28, 0.98, 0.16, 0.31)
  b.add('halo', '#ff5b00', x, 1, z + 0.35, 2.65, 2.53, 1)
  b.add('halo', '#ff521b', x, 0.038, z + 1.04, 2.58, 3, 1, -half)
}

function flower(b: Masonry, x: number, y: number, z: number, tint: string) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    b.add(
      'ball',
      tint,
      x + 0.21 * Math.cos(a),
      y + 0.18 * Math.sin(a),
      z - 0.11 * Math.sin(a),
      0.35,
      0.23,
      0.16,
      -0.56,
      0,
      a,
    )
  }
  b.add('ball', '#ffc43a', x, y + 0.048, z + 0.066, 0.32, 0.29, 0.27)
}

function spool(b: Masonry, x: number, y: number, z: number, tint: string, horizontal: boolean) {
  const tilt = horizontal ? half : 0
  b.add('tube', tint, x, y, z, 0.53, 0.63, 0.53, 0, 0, tilt)
  for (const end of [-1, 1]) {
    b.add(
      'tube',
      '#e7ad65',
      x + (horizontal ? 0.35 : 0) * end,
      y + (horizontal ? 0 : 0.35) * end,
      z,
      0.64,
      0.088,
      0.64,
      0,
      0,
      tilt,
    )
    b.add(
      'tube',
      '#6e493b',
      x + (horizontal ? 0.4 : 0) * end,
      y + (horizontal ? 0 : 0.4) * end,
      z,
      0.18,
      0.023,
      0.18,
      0,
      0,
      tilt,
    )
  }
  b.add('tube', '#ffdfae', x, y, z, 0.54, 0.045, 0.54, 0, 0, tilt - 0.24)
}

function clock(b: Masonry, x: number, z: number, v: number) {
  b.add('tube', gold, x, 1.3, z + 0.095, 0.98, 0.25, 0.98, half)
  b.add('glass', '#fff4b6', x, 1.3, z + 0.22, 0.83, 0.02, 0.83, half)
  for (let h = 0; h < 4; h++) {
    b.add(
      'box',
      dark,
      x + 0.33 * Math.cos(h * half),
      1.3 + 0.33 * Math.sin(h * half),
      z + 0.25,
      0.092,
      0.039,
      0.027,
      0,
      0,
      h * half,
    )
  }
  for (const a of [v * 0.524, 4.52]) {
    b.add(
      'box',
      dark,
      x + 0.143 * Math.cos(a),
      1.3 + 0.143 * Math.sin(a),
      z + 0.268,
      0.295,
      0.043,
      0.04,
      0,
      0,
      a,
    )
  }
  b.add('ball', '#bf473d', x, 1.3, z + 0.296, 0.096, 0.096, 0.09)
  b.add('box', gold, x, 0.63, z + 0.092, 0.057, 0.45, 0.063)
  b.add('tube', gold, x, 0.52, z + 0.096, 0.3, 0.084, 0.3, half)
}

function coil(b: Masonry, x: number, z: number, height: number) {
  b.add('tube', dark, x, height / 2, z, 0.24, height, 0.24)
  for (let i = 0; i < 4; i++) {
    const y = height * (0.25 + 0.14 * i)
    b.add('tube', '#bc8156', x, y, z, 0.55, height * 0.082, 0.55)
    b.add('glass', '#84cfff', x, y + height * 0.058, z, 0.36, height * 0.037, 0.36)
  }
  b.add('tube', gold, x, height - 0.15, z, 0.44, 0.13, 0.44)
  b.add('light', '#b8efff', x, height, z, 0.42, 0.42, 0.42)
  b.add('halo', '#228aff', x, height, z + 0.2, 1.9, 1.9, 1, -0.52)
}

function crystal(b: Masonry, x: number, y: number, z: number, color: string) {
  b.add('ball', '#4e425b', x, y, z, 0.82, 0.36, 0.55)
  for (const k of [-1, 1, 0]) {
    b.add(
      'gem',
      color,
      x + k * 0.21,
      y + (k ? 0.18 : 0.34),
      z,
      k ? 0.32 : 0.43,
      k ? 0.77 : 1.27,
      0.28,
      0,
      0.43 * k,
      -0.47 * k,
    )
  }
  b.add('halo', color, x, y + 0.58, z + 0.12, 1.64, 1.64, 1, -0.45)
}

function cocoon(b: Masonry, x: number, z: number) {
  b.add('tube', '#22314f', x, 1.21, z, 0.84, 0.25, 0.84, half)
  b.add('wheel', gold, x, 1.21, z + 0.15, 0.96, 0.96, 0.95)
  b.add('light', '#d2bcff', x, 1.18, z + 0.2, 0.47, 0.55, 0.39)
  b.add('wheel', '#dbbf8f', x, 1.54, z + 0.2, 0.36, 0.36, 0.31, -1.12)
  for (const dx of [-1, 1]) {
    b.add('ball', dark, x + 0.076 * dx, 1.22, z + 0.394, 0.052, 0.085, 0.05)
    b.add('ball', '#c6a8ff', x + dx * 0.205, 1.11, z + 0.26, 0.14, 0.18, 0.11, 0, 0, 0.35 * dx)
  }
  b.add('halo', '#ba75ff', x, 1.18, z + 0.42, 2, 2, 1, -0.3)
}

// 日常用品放在墙上，给外形相似的岔路留下不同的记忆点。
function shelf(b: Masonry, zone: Outer, x: number, z: number, v: number) {
  b.add('block', zone === 'ice' ? '#d8efff' : '#c68a51', x, 0.78, z, 0.99, 0.14, 0.51)
  b.add('block', dark, x, 0.62, z, 0.48, 0.18, 0.34)
  switch (zone) {
    case 'bath':
      b.add('ball', '#ffc11c', x, 1.056, z, 0.81, 0.47, 0.51)
      b.add('ball', '#ffd137', x + 0.09, 1.36, z, 0.53, 0.49, 0.48)
      b.add('ball', '#ed6f23', x + 0.13, 1.295, z + 0.231, 0.285, 0.117, 0.23)
      for (const k of [-1, 1])
        b.add('ball', dark, x + 0.11 + k * 0.11, 1.415, z + 0.208, 0.06, 0.084, 0.047)
      break
    case 'forge':
      b.add('block', '#95471c', x, 1.04, z, 0.75, 0.37, 0.43)
      b.add('ball', '#e59a44', x, 1.22, z, 0.82, 0.47, 0.47)
      for (const k of [-1, 0, 1])
        b.add('box', '#fff0bc', x + k * 0.19, 1.359, z + 0.175, 0.048, 0.14, 0.055, -0.7, 0, -0.32)
      break
    case 'garden':
      leaves(b, x, 0.92, z, 0.89, false)
      mushrooms(b, x, 1.17, z + 0.13, '#ef6762')
      flower(b, x + 0.12, 1.8, z + 0.1, blooms[v % 4])
      break
    case 'mill':
      b.add('ball', '#ba385f', x, 1, z, 0.79, 0.39, 0.48)
      for (const k of [-1, 0, 1]) {
        b.add('tube', '#e3ead0', x + k * 0.146, 1.32, z, 0.039, 0.69, 0.039, 0, 0, -0.57 * k)
        b.add('ball', yarns[k + 2], x + k * 0.33, k ? 1.61 : 1.66, z, 0.155, 0.155, 0.155)
      }
      break
    case 'ice':
      b.add('ball', '#83c4e4', x - 0.03, 1.32, z, 0.7, 0.47, 0.31)
      b.add('cone', '#66abd4', x + 0.33, 1.32, z, 0.43, 0.38, 0.43, 0, 0, half)
      b.add('ball', dark, x - 0.2, 1.35, z + 0.13, 0.087, 0.087, 0.048)
      b.add('block', '#eefbff', x, 0.916, z, 0.81, 0.135, 0.43)
      break
    case 'mine':
      crystal(b, x, 1.14, z - 0.03, ores[v % 4])
      b.add('block', '#9e6c4d', x, 1.14, z, 0.84, 0.34, 0.47)
      for (const k of [-1, 1]) b.add('tube', dark, x + k * 0.242, 0.955, z + 0.19, 0.207, 0.24, 0.207, half)
      break
    case 'storm':
      clock(b, x, z + 0.09, v)
      break
    case 'core':
      for (let k = 0; k < 4; k++) {
        b.add('block', '#eee0cf', x, 0.92 + k * 0.106, z, 0.79, 0.095, 0.4, 0, Math.cos(k + v) * 0.21)
      }
      b.add('block', '#fff7bd', x, 1.59, z, 0.78, 0.5, 0.112)
      b.add('box', '#bd3749', x, 1.57, z + 0.08, 0.17, 0.17, 0.052, 0, 0.08, 0.78)
      break
  }
}

type Outer = Exclude<District, 'hub'>

// 北墙上留出与出入口相同的间隙，所有景片均不产生碰撞。
export function wallPanel(
  b: Masonry,
  zone: Outer,
  x: number,
  z: number,
  i: number,
  variant: number,
  end: boolean,
) {
  const v = i + variant
  const key = v % 4
  if (!end && (i === 2 + (variant % 3) || v % 11 === 3)) {
    shelf(b, zone, x, z + 0.17, v)
    return
  }
  switch (zone) {
    case 'bath':
      if (key === 1 || (key === 3 && variant % 2)) waterfall(b, x, z)
      else if (key === 2) windowArch(b, x, z, '#c4ffff')
      else {
        b.add('block', '#e4dcaf', x, 1.04, z + 0.09, 0.3, 1.86, 0.18)
        b.add('block', gold, x, 1.92, z + 0.11, 0.48, 0.21, 0.25)
        if (!end) leaves(b, x, 2.28, z - 0.21, 0.92, true)
      }
      break
    case 'forge':
      if (key % 2) kiln(b, x, z, !end && key === 1)
      else {
        b.add('tube', '#984f39', x, 1.09, z + 0.11, 0.38, 2, 0.38)
        for (const y of [0.55, 1.64]) b.add('tube', gold, x, y, z + 0.1, 0.51, 0.11, 0.51)
        b.add('block', '#33283d', x, 1.12, z + 0.23, 0.55, 0.48, 0.2)
        b.add('gem', '#f86934', x, 1.12, z + 0.37, 0.32, 0.39, 0.14)
      }
      break
    case 'garden':
      if (!end) leaves(b, x, 1.74, z - 0.11, 0.87 + key * 0.19, true)
      if (key === 1 || key === 2) {
        b.add('box', '#4c4633', x, 1.41, z + 0.13, 0.05, 0.85, 0.05)
        b.add('cone', '#cf7455', x, 0.96, z + 0.17, 0.63, 0.51, 0.6, Math.PI)
        leaves(b, x, 1.21, z + 0.18, 0.73, false)
        flower(b, x, 1.45, z + 0.32, blooms[variant % 4])
      } else {
        b.add('box', '#a48752', x, 0.9, z + 0.11, 0.084, 1.52, 0.084)
        leaves(b, x, 0.3, z + 0.18, 0.85, true)
      }
      break
    case 'mill':
      if (key === 1) pennant(b, x, z + 0.14, yarns[v % yarns.length])
      else {
        for (const n of [0, 1]) {
          b.add('block', '#925c48', x, 0.31 + n * 0.88, z + 0.08, 1, 0.116, 0.51)
          spool(b, x, 0.72 + 0.88 * n, z + 0.12, yarns[(v + n * 2) % yarns.length], true)
        }
      }
      break
    case 'storm':
      if (key === 0) clock(b, x, z, v)
      else if (key === 2 && !end) coil(b, x, z + 0.07, variant % 2 ? 2.88 : 3.17)
      else {
        b.add('tube', '#84674d', x, 1.23, z + 0.04, 0.065, 1.44, 0.065)
        b.add('ball', '#c98134', x, 0.91, z + 0.12, 0.55, 0.72, 0.55)
        b.add('tube', gold, x, 0.7, z + 0.12, 0.74, 0.16, 0.74)
        b.add('ball', '#ffdf69', x, 0.56, z + 0.12, 0.18, 0.18, 0.18)
      }
      break
    case 'ice':
      if (key === 1 || key === 3) windowArch(b, x, z, '#83defb')
      else crystal(b, x, 0.34, z + 0.14, '#a0e9ff')
      for (const k of [-0.19, 0.23]) {
        const length = 0.4 + 0.28 * (1 + Math.sin(k * 7 + v))
        b.add(
          'cone',
          k > 0 ? '#a3dcff' : '#c2f5ff',
          x + k,
          2.15 - length * 0.5,
          z + 0.22,
          0.28,
          length,
          0.29,
          Math.PI,
        )
      }
      b.add('ball', '#e4f5ff', x, 2.23, z - 0.1, 1.3, 0.35, 0.88)
      break
    case 'mine':
      if (!key) {
        b.add('block', '#754331', x, 1.14, z, 0.34, 1.98, 0.45)
        for (const h of [0.46, 1.73]) b.add('block', '#3d3940', x, h, z, 0.37, 0.18, 0.48)
      } else {
        b.add('gem', '#695159', x, 1.02, z - 0.06, 1.18, 2.19, 0.72, 0.1, 0.43, Math.sin(v) * 0.34)
        if (key === 2 || variant % 3 === 1) crystal(b, x, 0.36, z + 0.18, ores[variant % 4])
      }
      b.add('block', '#a46442', x, 1.96, z + 0.06, 0.995, 0.25, 0.39)
      break
    case 'core':
      if (key === 0 || (key === 2 && variant % 2)) cocoon(b, x, z)
      else if (key === 2) windowArch(b, x, z, '#ddb9fc')
      else {
        b.add('tube', '#d9be95', x, 1.12, z + 0.07, 0.33, 1.83, 0.33)
        for (const y of [0.42, 1.79]) b.add('tube', gold, x, y, z + 0.07, 0.55, 0.25, 0.55)
        if (!end) {
          b.add('gem', '#c397ea', x, 2.63, z - 0.12, 0.36, 0.87, 0.41)
          b.add('halo', '#ddccff', x, 2.68, z + 0.03, 1.2, 1.2, 1, -0.48)
        }
      }
      break
  }
}

// 侧面的水渠、熔沟和料架沿墙铺设，不在门槛附近放突出物。
export function fringe(
  b: Masonry,
  zone: Outer,
  x: number,
  z: number,
  sign: number,
  post: boolean,
  v: number,
) {
  const out = x + sign * 0.47
  switch (zone) {
    case 'bath':
    case 'forge': {
      const heat = zone === 'forge'
      b.add('block', dark, out + sign * 0.22, -0.46, z, 0.16, 1.42, 1)
      b.add('box', heat ? '#d75227' : '#2dabc3', out, 0.088, z, 0.47, 0.13, 1)
      b.add(
        'light',
        heat ? '#ffbb39' : '#95f9ff',
        out,
        0.16,
        z,
        heat ? 0.26 : 0.21,
        0.047,
        v % 2 ? 0.26 : 0.63,
      )
      if (!post && v % 3 === 1) {
        if (heat) b.add('tube', '#8a5647', x, 0.67, z, 0.41, 0.14, 0.41)
        else leaves(b, x, 0.63, z, 0.7, true)
      }
      if (heat) b.add('halo', '#fa5923', out, 0.24, z, 1.2, 2.1, 1, -half)
      break
    }
    case 'garden':
      if (post) return
      leaves(b, x, 0.7, z, 1.04, true)
      if (v % 3 === 1) flower(b, x, 1.13, z, blooms[v % 4])
      else if (v % 2 === 0) mushrooms(b, x, 0.63, z + 0.26, '#e26d65')
      break
    case 'mill':
      if (!post) spool(b, x, 1, z, yarns[v % yarns.length], false)
      break
    case 'storm':
      if (!post && v % 3 === 1) coil(b, x, z, 1.62)
      b.add('tube', '#94704d', out, 0.17, z, 0.35, 1, 0.35, half)
      b.add('glass', '#ffe578', out, 0.17, z, 0.39, 0.076, 0.39, half)
      break
    case 'ice':
      b.add('ball', '#e5f7ff', x, 0.66, z, 0.84, 0.29, 1.28)
      if (!post && v % 3 === 1) crystal(b, x, 0.72, z, '#83dcff')
      break
    case 'mine':
      b.add('block', '#77482e', x, 0.6, z, 0.54, 0.15, 0.97)
      if (!post && v % 4 === 0) crystal(b, x, 0.7, z, ores[Math.floor(v / 4) % 4])
      else if (!post) b.add('gem', '#65515a', x, 0.65, z, 0.63, 0.41, 0.79, 0.15, 0.37, 0.22)
      break
    case 'core':
      b.add('block', gold, x, 0.62, z, 0.52, 0.12, 0.99)
      if (!post) b.add('gem', v % 3 ? '#bf99e2' : '#e5cf7c', x, 0.91, z, 0.34, 0.61, 0.35, 0, 0.54)
      break
  }
}

// 以地面镶嵌区分房间，所有装饰都贴在可行走层，边缘留给机关与战斗。
export function crest(
  b: Masonry,
  zone: Outer,
  x: number,
  z: number,
  midX: number,
  midZ: number,
  seed: number,
  border: boolean,
  variant: number,
) {
  const dx = Math.abs(x - midX)
  const dz = Math.abs(z - midZ)
  switch (zone) {
    case 'bath':
      if ((x + z) % 3 === 0 && !border) {
        b.add('box', '#cde5cc', x - 0.5, 0.009, z - 0.5, 0.28, 0.012, 0.28, 0, 0.785)
        b.add('box', '#3e8e9d', x - 0.5, 0.016, z - 0.5, 0.17, 0.01, 0.17, 0, 0.785)
      }
      break
    case 'forge':
      if (border || Math.max(dx, dz) === 3) {
        for (const k of [-0.36, 0.36]) b.add('tube', '#673f38', x + k, 0.008, z - 0.36, 0.094, 0.013, 0.094)
      }
      break
    case 'mill':
      if (dx === 1) {
        const sx = Math.sign(x - midX)
        b.add('box', '#e3ac80', x + 0.31 * sx, 0.008, z, 0.078, 0.012, 1)
        b.add('box', '#e3ac80', x + 0.13 * sx, 0.008, z, 0.105, 0.012, 0.105, 0, 0.785)
      }
      break
    case 'storm':
      if ((dx === 3 && dz < 4) || (dz === 4 && dx <= 3)) {
        if (dx === 3 && dz === 4) {
          b.add('box', '#b2926d', x - Math.sign(x - midX) * 0.25, 0.007, z, 0.5, 0.009, 0.067)
          b.add('box', '#b2926d', x, 0.007, z - Math.sign(z - midZ) * 0.25, 0.067, 0.009, 0.5)
        } else b.add('box', '#b2926d', x, 0.007, z, dx === 3 ? 0.067 : 1, 0.009, dx === 3 ? 1 : 0.067)
        if ((dx === 3 && dz % 2 === 0) || (dz === 4 && dx % 2 === 1))
          b.add('tube', '#edc77c', x, 0.014, z, 0.135, 0.014, 0.135)
      }
      break
    case 'ice':
      if (seed % 9 === 0) {
        for (let i = 0; i < 3; i++) b.add('box', '#c5e5f2', x, 0.008, z, 0.46, 0.013, 0.038, 0, i * 1.047)
      }
      break
    case 'mine':
      if (z === midZ + (variant % 2 ? -3 : 3)) {
        for (const dx of [-0.27, 0.27]) b.add('box', '#754636', x + dx, 0.009, z, 0.12, 0.013, 1)
        for (const dz of [-0.31, 0.31]) b.add('box', '#5f5551', x, 0.02, z + dz, 1, 0.012, 0.092)
      }
      break
    case 'core':
      if (dx + dz === 5 || (dx + dz === 3 && variant % 2)) {
        const angle = Math.sign((x - midX) * (z - midZ)) * 0.785
        if (!angle) b.add('box', '#d3ac66', x, 0.009, z, 0.21, 0.012, 0.21, 0, 0.785)
        else b.add('box', '#b49961', x, 0.009, z, 1.41, 0.012, 0.05, 0, angle)
      }
      break
  }
}
