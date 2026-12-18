import * as T from 'three'
import type { Zone } from '../../levels/castle'
import { Sculpt } from '../actors/clay'

const brass = '#ffb642',
  iron = '#31465e',
  black = '#301932',
  cream = '#ffedca'
const mint = '#69e4d6',
  red = '#f35246',
  white = '#fff7e8'
const sides = [-1, 1]
const turn = Math.PI * 2

function eyes(m: Sculpt, y: number, z: number, size: number, color = '#fff7ab') {
  for (const side of sides) {
    const x = side * size * 0.97
    m.ball(black, [x, y, z], [size, size * 0.76, size * 0.36], [-0.27, side * 0.23, side * 0.26])
    m.ball(
      color,
      [x, y + 0.07 * size, z + 0.27 * size],
      [0.62 * size, 0.44 * size, 0.19 * size],
      [-0.26, side * 0.23, side * 0.29],
    )
    m.ball(black, [x, y + 0.11 * size, z + 0.445 * size], [0.15 * size, 0.29 * size, 0.09 * size])
  }
}

function wheel(m: Sculpt, x: number, y: number, z: number, radius: number) {
  m.add(new T.CylinderGeometry(radius, radius, radius * 0.75, 14), iron, [x, y, z], [0, 0, Math.PI / 2])
  m.ball(brass, [x + Math.sign(x) * 0.36 * radius, y, z], [radius * 0.2, radius * 0.51, radius * 0.51])
}

function minion(kind: number) {
  const m = new Sculpt()
  switch (kind) {
    case 0: // soap crab
      m.ball('#fa6847', [0, 0.36, 0], [0.365, 0.325, 0.32], undefined, 16)
      for (const s of sides) {
        m.ball('#ff9965', [s * 0.37, 0.41, 0.15], [0.135, 0.147, 0.119])
        m.ball(cream, [s * 0.41, 0.53, 0.16], [0.045, 0.083, 0.071], [0, 0, s * 0.34])
        m.ball('#be4546', [s * 0.202, 0.093, 0], [0.123, 0.092, 0.167])
      }
      m.ball(white, [0, 0.68, -0.02], [0.141, 0.084, 0.128])
      m.ball(white, [0.11, 0.711, -0.06], [0.063, 0.065, 0.057])
      eyes(m, 0.467, 0.28, 0.125)
      break
    case 1: // runaway trolley
      m.box('#d28245', [0, 0.408, 0], [0.68, 0.534, 0.68], 0.102)
      m.box(brass, [0, 0.661, 0], [0.69, 0.087, 0.69], 0.034)
      for (const s of sides) {
        for (const z of [-0.191, 0.191]) wheel(m, s * 0.332, 0.136, z, 0.136)
        m.add(new T.ConeGeometry(0.092, 0.239, 9), cream, [s * 0.189, 0.419, 0.405], [1.21, 0, 0])
      }
      m.box(iron, [0, 0.71, 0], [0.43, 0.109, 0.439], 0.049)
      eyes(m, 0.552, 0.335, 0.125)
      break
    case 2: // leaky kettle
      m.ball('#2ab7b8', [0, 0.4, 0], [0.357, 0.374, 0.345])
      m.add(new T.TorusGeometry(0.218, 0.039, 8, 16), iron, [0, 0.714, -0.074])
      m.add(new T.CylinderGeometry(0.195, 0.24, 0.084, 12), brass, [0, 0.718, 0])
      m.add(new T.CylinderGeometry(0.14, 0.072, 0.242, 12), brass, [0, 0.359, 0.391], [1.38, 0, 0])
      m.ball(black, [0, 0.386, 0.51], [0.109, 0.112, 0.026])
      eyes(m, 0.555, 0.284, 0.12)
      break
    case 3: // mould
      m.ball('#9dcf38', [0, 0.324, 0], [0.318, 0.314, 0.304])
      m.ball('#783286', [0, 0.62, 0], [0.453, 0.229, 0.4], undefined, 16)
      for (let i = 0; i < 5; i++)
        m.ball(
          '#e5fd6e',
          [0.298 * Math.sin((i * turn) / 5), 0.773, 0.268 * Math.cos((i * turn) / 5)],
          [0.066, 0.046, 0.061],
        )
      m.ball('#ffbce6', [0, 0.852, 0], [0.103, 0.035, 0.097])
      eyes(m, 0.346, 0.283, 0.114)
      break
    case 4: // lint moth
      for (const s of sides) {
        m.ball('#ee86ca', [s * 0.328, 0.592, -0.038], [0.193, 0.336, 0.094], [0, 0, -s * 0.63])
        m.ball(white, [s * 0.399, 0.677, 0.029], [0.079, 0.113, 0.043], [0, 0, -s * 0.63])
        m.ball('#9346c2', [s * 0.292, 0.32, -0.038], [0.131, 0.129, 0.084])
      }
      m.ball('#552561', [0, 0.486, 0], [0.247, 0.337, 0.274])
      m.ball('#ffca64', [0, 0.236, 0], [0.165, 0.047, 0.182])
      eyes(m, 0.587, 0.219, 0.119, '#86faff')
      break
    default: // bell imp
      m.turn('#ffd26d', [
        [0, 0.087],
        [0.381, 0.087],
        [0.38, 0.177],
        [0.258, 0.306],
        [0.225, 0.574],
        [0.153, 0.713],
        [0, 0.745],
      ])
      m.turn('#854038', [
        [0.27, 0.241],
        [0.345, 0.218],
        [0.335, 0.257],
        [0.258, 0.297],
      ])
      m.add(new T.TorusGeometry(0.081, 0.036, 7, 12), iron, [0, 0.763, 0])
      for (const s of sides) m.ball(red, [s * 0.245, 0.484, 0], [0.107, 0.16, 0.133], [0, 0, -s * 0.32])
      eyes(m, 0.458, 0.221, 0.109)
  }
  return m.bake()
}

function boss(zone: Zone) {
  const m = new Sculpt()
  switch (zone) {
    case 'bath': {
      // A wheeled porcelain tub carrying a triumphant heap of suds.
      m.turn('#3fa7c3', [
        [0, 0.21],
        [0.462, 0.21],
        [0.575, 0.27],
        [0.71, 0.754],
        [0.69, 0.838],
        [0, 0.838],
      ])
      m.turn(cream, [
        [0.64, 0.759],
        [0.733, 0.756],
        [0.753, 0.859],
        [0.68, 0.903],
        [0.59, 0.825],
      ])
      m.ball('#73e5ef', [0, 1.08, 0], [0.58, 0.638, 0.55], undefined, 20)
      for (let i = 0; i < 9; i++) {
        const a = (i * turn) / 9
        m.ball(
          i % 2 ? white : '#c9f6f4',
          [0.512 * Math.sin(a), 0.936, 0.512 * Math.cos(a)],
          [0.178, 0.152, 0.17],
        )
      }
      for (const s of sides) {
        wheel(m, s * 0.431, 0.17, 0, 0.17)
        m.ball(white, [s * 0.48, 1.385, 0], [0.147, 0.16, 0.14])
      }
      m.turn(brass, [
        [0, 1.592],
        [0.276, 1.582],
        [0.303, 1.719],
        [0, 1.69],
      ])
      for (let i = 0; i < 5; i++) {
        const a = (i * turn) / 5
        m.add(new T.ConeGeometry(0.144, 0.222, 6), brass, [0.238 * Math.sin(a), 1.766, 0.238 * Math.cos(a)])
      }
      m.ball(red, [0, 1.674, 0.298], [0.065, 0.06, 0.033])
      eyes(m, 1.276, 0.477, 0.193)
      break
    }
    case 'forge':
      m.box('#a13c31', [0, 0.738, 0], [1.333, 1.287, 1.13], 0.155)
      m.box(iron, [0, 0.52, 0.565], [1.082, 0.565, 0.124], 0.078)
      m.box('#ff6738', [0, 0.518, 0.624], [0.907, 0.417, 0.086], 0.043)
      for (let i = -2; i <= 2; i++) {
        m.box(
          i % 2 === 0 ? brass : '#fff593',
          [i * 0.163, 0.451, 0.679],
          [0.106, 0.239 + Math.cos(i * 2) * 0.115, 0.044],
          0.021,
        )
      }
      for (const s of sides) {
        m.turn(
          iron,
          [
            [0.144, 1.331],
            [0.19, 1.334],
            [0.157, 1.635],
            [0.213, 1.699],
            [0.212, 1.776],
            [0.126, 1.777],
            [0.12, 1.538],
          ],
          [s * 0.36, 0, -0.088],
        )
        m.ball('#ff9748', [s * 0.36, 1.7, -0.088], [0.119, 0.034, 0.119])
        wheel(m, s * 0.634, 0.253, -0.01, 0.253)
        m.ball('#e07936', [s * 0.685, 1.046, -0.02], [0.168, 0.236, 0.269])
      }
      m.box(brass, [0, 1.267, 0.563], [1.207, 0.071, 0.093], 0.027)
      eyes(m, 1.018, 0.572, 0.252)
      break
    case 'garden':
      m.turn('#c26544', [
        [0, 0],
        [0.386, 0.01],
        [0.483, 0.438],
        [0.543, 0.452],
        [0.543, 0.583],
        [0, 0.582],
      ])
      for (const s of sides)
        m.ball('#74c637', [s * 0.454, 0.628, 0], [0.187, 0.469, 0.237], [0, 0, -s * 1.093])
      for (let i = 0; i < 9; i++) {
        const a = (i * turn) / 9
        m.ball(
          i % 2 ? '#fa4063' : '#ff8a65',
          [0.587 * Math.sin(a), 1.233 + 0.532 * Math.cos(a), -0.087],
          [0.24, 0.38, 0.188],
          [0, 0, -a],
        )
        m.ball('#ffe785', [0.633 * Math.sin(a), 1.233 + 0.598 * Math.cos(a), 0.083], [0.065, 0.067, 0.042])
      }
      m.ball('#a6d844', [0, 1.206, 0], [0.591, 0.589, 0.542], undefined, 18)
      m.ball(black, [0, 1.04, 0.5], [0.34, 0.163, 0.079])
      for (const s of sides)
        m.add(new T.ConeGeometry(0.07, 0.147, 8), white, [s * 0.163, 1.059, 0.577], [Math.PI, 0, 0])
      eyes(m, 1.412, 0.457, 0.219)
      break
    case 'mill':
      m.ball('#ad4776', [0, 0.798, 0], [0.54, 0.661, 0.48])
      for (let i = 0; i < 4; i++)
        m.add(
          new T.TorusGeometry(0.488, 0.056, 8, 24),
          i % 2 ? '#ffd79a' : red,
          [0, 0.55 + i * 0.17, 0],
          [Math.PI / 2, 0, 0],
        )
      m.ball('#ffbd81', [0, 1.217, 0], [0.562, 0.367, 0.536])
      for (const s of sides) {
        m.ball('#ee8bb5', [s * 0.741, 0.884, -0.096], [0.231, 0.663, 0.135], [0, 0, -s * 0.432])
        m.ball(cream, [s * 0.803, 1.017, 0.022], [0.084, 0.326, 0.048], [0, 0, -s * 0.432])
      }
      m.add(new T.CylinderGeometry(0.06, 0.059, 0.24, 10), iron, [0, 1.645, 0])
      eyes(m, 1.305, 0.494, 0.204)
      break
    case 'storm':
      m.turn('#eba634', [
        [0, 0.1],
        [0.703, 0.116],
        [0.74, 0.244],
        [0.558, 0.484],
        [0.503, 1.203],
        [0.395, 1.396],
        [0.221, 1.503],
        [0, 1.532],
      ])
      m.turn(iron, [
        [0.54, 0.365],
        [0.648, 0.369],
        [0.596, 0.455],
        [0.549, 0.455],
      ])
      for (let i = 0; i < 6; i++) {
        const a = (i * turn) / 6
        m.ball(iron, [0.549 * Math.sin(a), 0.643, 0.549 * Math.cos(a)], [0.069, 0.074, 0.067])
      }
      for (const s of sides) {
        m.line(iron, 0.065, [
          [s * 0.427, 0.91, 0],
          [s * 0.747, 1.09, 0],
          [s * 0.737, 1.504, 0],
        ])
        m.ball(mint, [s * 0.737, 1.512, 0], [0.134, 0.143, 0.144])
      }
      m.add(new T.TorusGeometry(0.173, 0.069, 9, 18), iron, [0, 1.573, 0])
      eyes(m, 1.045, 0.47, 0.21, '#68fff5')
      break
    case 'ice':
      m.box('#64c2ff', [0, 0.887, 0], [1.19, 1.55, 1.073], 0.14)
      m.box(white, [0, 1.577, 0], [1.237, 0.207, 1.118], 0.087)
      m.box('#3699b4', [0, 0.798, 0.509], [1.125, 0.068, 0.108], 0.027)
      m.box(iron, [0.389, 0.532, 0.554], [0.113, 0.347, 0.085], 0.041)
      for (const s of sides) {
        m.ball(iron, [s * 0.394, 0.13, 0], [0.191, 0.13, 0.32])
        m.add(new T.ConeGeometry(0.157, 0.443, 6), mint, [s * 0.411, 1.822, -0.184], [0, 0, -s * 0.42])
      }
      m.star(cream, [0, 1.697, 0], 0.333, [-Math.PI / 2, 0, 0])
      eyes(m, 1.166, 0.541, 0.236, '#8df6ff')
      break
    case 'mine':
      m.ball('#aa6742', [0, 0.788, 0], [0.651, 0.657, 0.554])
      m.turn(brass, [
        [0, 1.134],
        [0.669, 1.136],
        [0.686, 1.233],
        [0.539, 1.25],
        [0.407, 1.432],
        [0, 1.47],
      ])
      m.box(iron, [0, 1.323, 0.417], [0.426, 0.231, 0.317], 0.088)
      m.ball('#fff3c4', [0, 1.35, 0.566], [0.142, 0.107, 0.068])
      for (const s of sides) wheel(m, s * 0.559, 0.335, -0.056, 0.335)
      m.add(new T.ConeGeometry(0.292, 0.667, 12), iron, [0, 0.57, 0.752], [Math.PI / 2, 0, 0])
      for (let i = 0; i < 3; i++)
        m.add(new T.TorusGeometry(0.24 - i * 0.065, 0.036, 7, 14), brass, [0, 0.57, 0.556 + i * 0.133])
      eyes(m, 0.965, 0.499, 0.201)
      break
    case 'core':
      m.box('#8a73b4', [0, 1.049, 0], [1.566, 1.791, 1.306], 0.196)
      m.box('#d6cff6', [0, 1.315, 0.566], [1.502, 1.24, 0.258], 0.117)
      m.add(new T.TorusGeometry(0.474, 0.092, 10, 28), iron, [0, 0.839, 0.694])
      m.ball('#261d44', [0, 0.839, 0.663], [0.457, 0.457, 0.071], undefined, 18)
      m.box('#514272', [0, 1.63, 0.691], [1.185, 0.39, 0.092], 0.057)
      eyes(m, 1.625, 0.75, 0.23, '#ff6757')
      for (const s of sides) {
        wheel(m, s * 0.593, 0.237, 0, 0.237)
        m.ball(brass, [s * 0.502, 1.633, 0.736], [0.064, 0.067, 0.051])
        m.line(iron, 0.118, [
          [s * 0.692, 1.441, 0],
          [s * 1.06, 1.12, 0.217],
          [s * 1.1, 0.533, 0.372],
        ])
        m.turn(
          '#ff655f',
          [
            [0, 0.182],
            [0.29, 0.188],
            [0.28, 0.26],
            [0.126, 0.54],
            [0, 0.545],
          ],
          [s * 1.1, 0, 0.372],
        )
      }
      m.turn(iron, [
        [0, 1.927],
        [0.227, 1.927],
        [0.227, 2],
        [0, 2],
      ])
      m.ball(red, [0, 2.013, 0], [0.182, 0.162, 0.182])
      break
  }
  return m.bake()
}

function spinner() {
  const m = new Sculpt()
  for (let i = 0; i < 5; i++) {
    const a = (i * turn) / 5
    m.ball(
      i % 2 ? white : mint,
      [0.223 * Math.sin(a), 0.223 * Math.cos(a), 0],
      [0.076, 0.166, 0.056],
      [0, 0, -a - 0.46],
    )
  }
  m.ball(brass, [0, 0, 0], [0.093, 0.093, 0.086])
  return m.bake()
}

export const models: Record<string, T.BufferGeometry> = {
  0: minion(0),
  1: minion(1),
  2: minion(2),
  3: minion(3),
  4: minion(4),
  5: minion(5),
  bath: boss('bath'),
  forge: boss('forge'),
  garden: boss('garden'),
  mill: boss('mill'),
  storm: boss('storm'),
  ice: boss('ice'),
  mine: boss('mine'),
  core: boss('core'),
  fan: spinner(),
}
