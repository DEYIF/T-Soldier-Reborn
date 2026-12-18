import type { Masonry } from './instances'

const quarter = Math.PI / 2
const iron = '#243845'
const gold = '#e9ae56'

export function lantern(b: Masonry, x: number, y: number, z: number, light: string) {
  b.add('tube', iron, x, y + .08, z, .34, .16, .34)
  b.add('glass', light, x, y + .3, z, .235, .33, .235)
  b.add('halo', light, x, y + .36, z + .12, 1.55, 1.55, 1, -.78)
  b.add('tube', gold, x, y + .47, z, .34, .065, .34)
  b.add('ball', iron, x, y + .5, z, .33, .17, .33)
  b.add('ball', gold, x, y + .6, z, .1, .1, .1)
  for (const dx of [-.105, .105]) {
    b.add('box', iron, x + dx, y + .295, z + .07, .027, .31, .027)
  }
}

// 各处使用同样的圆拱和菱形徽饰，使工厂与王城有共同的建筑语言。
export function windowArch(b: Masonry, x: number, z: number, light: string) {
  b.add('block', iron, x, .9, z, .83, .91, .26)
  b.add('tube', iron, x, 1.34, z, .83, .26, .83, quarter)
  b.add('tube', gold, x, 1.34, z + .055, .73, .19, .73, quarter)
  b.add('box', gold, x, .93, z + .143, .73, .82, .04)
  b.add('glass', light, x, 1.34, z + .168, .59, .032, .59, quarter)
  b.add('glass', light, x, .96, z + .167, .59, .76, .06)
  b.add('halo', light, x, 1.1, z + .34, 2.7, 2.4, 1, -.35)
  b.add('halo', light, x, .035, z + .86, 2.5, 3, 1, -quarter)
  b.add('box', iron, x, 1.06, z + .209, .045, 1.11, .04)
  b.add('box', iron, x, 1.03, z + .207, .61, .056, .04)
  b.add('box', '#fff3b9', x, 1.03, z + .239, .14, .14, .05, 0, 0, Math.PI / 4)
  b.add('block', '#92704c', x, .48, z + .12, .96, .16, .33)
}

export function pennant(b: Masonry, x: number, z: number, cloth: string) {
  b.add('tube', gold, x, 1.97, z, .09, 1.02, .09, 0, 0, quarter)
  b.add('box', cloth, x, 1.36, z + .04, .79, 1.22, .067)
  b.add('box', cloth, x, .76, z + .04, .557, .557, .06, 0, 0, Math.PI / 4)
  for (const dx of [-.32, .32]) {
    b.add('box', gold, x + dx, 1.37, z + .08, .028, 1.18, .025)
  }
  b.add('box', gold, x, 1.29, z + .09, .29, .29, .033, 0, 0, Math.PI / 4)
  b.add('box', '#fff0bc', x, 1.29, z + .112, .14, .14, .025, 0, 0, Math.PI / 4)
  b.add('box', gold, x, .86, z + .085, .105, .105, .025, 0, 0, Math.PI / 4)
}

export function valve(b: Masonry, x: number, z: number, height: number) {
  b.add('tube', iron, x, .12, z, .56, .31, .56)
  b.add('tube', '#b36b43', x, height / 2, z, .47, height, .47)
  b.add('tube', gold, x, height * .3, z, .52, .09, .52)
  b.add('tube', iron, x, height * .7, z + .24, .32, .29, .32, quarter)
  b.add('wheel', '#e45234', x, height * .7, z + .41, .83, .83, .83)
  for (const angle of [-.78, .78]) {
    b.add('box', '#b8412a', x, height * .7, z + .41, .63, .073, .09, 0, 0, angle)
  }
  b.add('tube', gold, x, height * .7, z + .47, .18, .11, .18, quarter)
  b.add('tube', gold, x, height, z, .57, .12, .57)
  b.add('tube', '#1b2426', x, height + .065, z, .4, .012, .4)
}

export function leaves(b: Masonry, x: number, y: number, z: number, size: number, flower: boolean) {
  b.add('ball', '#205746', x, y, z, .8 * size, .34 * size, .58 * size)
  for (let n = -2; n <= 2; n++) {
    const blade = n % 2 === 0
    b.add('ball', blade ? '#69a957' : '#35896a',
      x + n * .135 * size, y + (.24 - Math.abs(n) * .048) * size,
      z + (blade ? .04 : -.12) * size,
      .235 * size, (blade ? .6 : .86) * size, .215 * size, .21 * n, 0, -.48 * n)
  }
  if (flower) {
    b.add('ball', '#f27b60', x + .13, y + .36 * size, z + .15, .28 * size, .25 * size, .28 * size)
    b.add('ball', '#ffde77', x + .13, y + .44 * size, z + .232, .15 * size, .14 * size, .14 * size)
  }
}

export function mushrooms(b: Masonry, x: number, y: number, z: number, cap: string) {
  for (const i of [0, 1]) {
    const h = i === 0 ? .19 : .32
    const dx = x + (i ? .08 : -.13)
    const dz = z + (i ? -.08 : .08)
    b.add('tube', '#ffe3ba', dx, y + h * .42, dz, h * .43, h, h * .43)
    b.add('ball', cap, dx, y + h, dz, h * 1.21, h * .76, h * 1.21)
    b.add('ball', '#ffefc6', dx - .04, y + h * 1.32, dz + .033, .07, .055, .07)
  }
}

export function parcels(b: Masonry, x: number, z: number) {
  b.add('box', '#39293a', x, .96, z, .97, 1.84, .44)
  for (let n = 0; n < 3; n++) {
    const y = .24 + n * .585
    b.add('block', '#aa6744', x, y, z + .064, 1, .085, .55)
    const tint = ['#c89468', '#9e637c', '#79a494'][n]
    b.add('block', tint, x, y + .24, z + .063, .74, .41, .48)
    b.add('box', '#d8b676', x + .1, y + .24, z + .307, .12, .4, .02)
    b.add('box', '#deceb0', x - .127, y + .25, z + .328, .21, .135, .022)
  }
}
