import {
  type Painter,
  ink,
  rubber,
  inset,
  trim,
  chrome,
  white,
  lightBlue,
  gold,
  rose,
  mint,
  blue,
} from './paint'
import { watch } from './accessories'
import { tint } from './voxel'

type Wrist = 'appleWatch' | 'watchSE' | 'watchUltra' | 'fenix' | 'galaxyWatch' | 'pixelWatch' | 'fitbit'
export function wrist(p: Painter, id: Wrist) {
  const { box, disc, pixel, panel, base, hi, low } = p
  const ultra = id === 'watchUltra',
    se = id === 'watchSE'
  if (id === 'appleWatch' || se || ultra) {
    watch(p)
    if (ultra) {
      panel(-2, 8, 16, 33, 35, 8, 5, chrome)
      panel(-1, 9, 24, 31, 33, 1, 5, trim)
      panel(0, 10, 25, 29, 31, 1, 5, ink)
      box(-3, 18, 18, 2, 13, 5, 0xff6526)
      box(30, 16, 18, 3, 18, 6, chrome)
      box(32, 17, 18, 2, 7, 6, 0xff7e21)
      for (let y = 2; y < 49; y += 3) box(6, y, 10, 17, 1, 6, low)
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30
        pixel(14 + 13 * Math.cos(a), 25 + 13 * Math.sin(a), 26, i % 5 ? chrome : gold)
      }
    } else if (se) {
      panel(1, 11, 26, 27, 29, 3, 6, ink)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        box(13 + 10 * Math.cos(a), 24 + 10 * Math.sin(a), 29, 2, 2, 1, white)
      }
      for (let i = 0; i < 7; i++) box(14 + i, 24 - i, 29, 2, 2, 1, hi)
      box(13, 18, 29, 2, 7, 1, rose)
    } else {
      for (let i = 0; i < 40; i++) pixel(14 + 5 * Math.cos(i / 7), 25 + 5 * Math.sin(i / 7), 26, rose)
      box(29, 17, 20, 2, 6, 4, chrome)
    }
    disc(14, 25, 15, 10, 3, rubber)
    disc(14, 25, 14, 6, 1, ink)
    for (const x of [11, 17]) for (const y of [22, 28]) disc(x, y, 13, 1, 1, mint)
    return
  }
  const slim = id === 'fitbit',
    sport = id === 'fenix'
  const width = slim ? 12 : 16
  for (let i = 0; i < 130; i++) {
    const a = (i * Math.PI) / 65
    const y = 25 + 23 * Math.cos(a),
      z = 5 + 16 * Math.sin(a)
    box(-width / 2, y, z, width, 3, 3, base)
    if (i % 5 === 0) box(-1, y, z, 3, 3, 3, low)
    if (sport && i % 2 === 0) box(-width / 2, y, z, width, 1, 3, inset)
  }
  if (slim) {
    panel(-7, 9, 16, 14, 32, 7, 6, hi)
    panel(-6, 10, 23, 12, 30, 1, 5, ink)
    box(-4, 15, 24, 8, 4, 1, mint)
    for (let j = 0; j < 4; j++) box(-4, 21 + j * 3, 24, 7 - j, 1, 1, j % 2 ? lightBlue : white)
    return
  }
  const r = sport ? 18 : 16
  disc(0, 25, 16, r, 7, sport ? inset : chrome)
  disc(0, 25, 23, r - 1, 1, sport ? trim : id === 'pixelWatch' ? rubber : low)
  disc(0, 25, 24, r - (sport ? 4 : 2), 1, ink)
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    if (sport || i % 5 === 0)
      pixel(Math.cos(a) * (r - 3), 25 + Math.sin(a) * (r - 3), 25, i % 5 ? trim : white)
    if (i < 36 && id === 'pixelWatch') box(Math.cos(a) * 10, 25 + Math.sin(a) * 10, 25, 2, 2, 1, mint)
  }
  if (id === 'pixelWatch') {
    box(15, 22, 18, 4, 6, 5, chrome)
    box(-6, 17, 25, 10, 4, 1, hi)
    box(-6, 23, 25, 13, 4, 1, white)
  } else {
    for (const y of [15, 28]) box(r - 3, y, 18, 5, 5, 4, y === 15 ? rose : trim)
    for (let i = 0; i < 9; i++) {
      box(-i, 24 - 0.5 * i, 25, 2, 2, 1, white)
      box(i, 24 - i, 25, 2, 2, 1, sport ? gold : blue)
    }
    if (sport) for (const y of [16, 23, 30]) box(-r - 1, y, 18, 5, 4, 4, trim)
    disc(0, 25, 26, 2, 1, rose)
  }
}

export function glasses({ box, panel, base, low, hi, disc, pixel }: Painter, ray: boolean) {
  for (const x of [0, 32]) {
    panel(x, 0, 15, 26, 21, 4, 6, base)
    panel(x + 2, 3, 15, 22, 16, 4, 5, 0x172336)
    panel(x + 4, 4, 18, 18, 12, 1, 4, 0x203459)
    for (let i = 0; i < 9; i++) box(x + 6 + i, 12 - i, 19, 3, 1, 1, i % 2 ? 0x4a71ae : 0x40598b)
    box(x, 0, 15, 26, 3, 4, low)
    box(x, 0, 18, 24, 1, 1, hi)
    const edge = x === 0 ? 1 : 54
    box(edge, 0, -12, 3, 6, 28, base)
    box(edge, 4, -12, 3, 2, 19, low)
    for (let i = 0; i < 7; i++) box(edge, 1 + i, -11 - i, 3, 4, 2, base)
    disc(edge + 1, 3, 19, 2, 2, ink)
    pixel(edge + 1, 2, 21, lightBlue)
    if (ray) box(edge, 1, 3, 3, 1, 6, hi)
  }
  box(24, 3, 15, 10, 3, 4, base)
  box(24, 3, 18, 10, 1, 1, hi)
}

export function ring({ box, base, hi, low, pixel }: Painter, smart: boolean) {
  for (let i = 0; i < 240; i++) {
    const a = (i * Math.PI) / 120
    for (let r = 14; r <= 18; r++) {
      const x = r * Math.cos(a),
        y = r * Math.sin(a)
      box(
        x,
        y,
        0,
        2,
        2,
        12,
        r === 14 ? inset : r === 15 ? low : tint(base, white, Math.max(0, 0.4 * Math.cos(a * 3))),
      )
      if (r > 15) pixel(x, y, 12, hi)
    }
  }
  for (const x of [-7, 0, 7]) box(x - 1, 12 - Math.abs(x) * 0.32, 5, 3, 3, 3, smart ? mint : trim)
}

export function tracker({ box, panel, disc, base, hi, low }: Painter, round: boolean) {
  if (round) {
    disc(0, 0, 0, 18, 6, base)
    disc(0, 0, 6, 16, 1, hi)
    disc(0, 0, 7, 14, 1, trim)
    disc(0, 0, 8, 13, 1, chrome)
    for (let i = 0; i < 5; i++) box(-8 + i, -8 + i * 2, 9, 2, 6, 1, white)
    for (let i = -4; i <= 4; i++) box(-3 + Math.abs(i) / 2, i, 9, 7 - Math.abs(i), 1, 1, low)
  } else {
    panel(0, 0, 0, 34, 34, 5, 6, base)
    disc(6, 6, 0, 3, 6, 0)
    disc(17, 17, 5, 9, 1, low)
    disc(17, 17, 6, 8, 1, hi)
  }
}
