import type { Finish } from '../lib/devices'
import type { Shape } from '../lib/products'
import type { Variant } from '../lib/identity'
import {
  paint,
  type Painter,
  ink,
  inset,
  rubber,
  trim,
  chrome,
  white,
  gold,
  lightBlue,
  blue,
  rose,
} from './paint'
import { sculpt, tint, type Mesh } from './voxel'

export const foldables = [
  'duo',
  'surfaceDuo',
  'pixelFold',
  'galaxyFold',
  'galaxyFlip',
  'razr',
  'n3ds',
] as const
export type Folding = (typeof foldables)[number]
export function canFold(shape: Shape): shape is Folding {
  return (foldables as readonly string[]).includes(shape)
}

// An original panoramic wallpaper across the two leaves. Work in full display
// coordinates so the horizon and reflections meet even as the hinge turns.
function panorama(p: Painter, w: number, h: number, flip: boolean, side: number, duo: boolean, gap: boolean) {
  const W = flip ? w : 2 * w,
    H = flip ? 2 * h : h
  const sky = duo
    ? [0x252376, 0x4647bd, 0x7462e3, 0xbb77e3, 0xfc82ae, 0xff9669, 0xffcd67]
    : [0x141944, 0x203190, 0x174ab2, 0x177cd7, 0x16b6d6, 0x3be8d6, 0xffd5ad]
  const sunX = duo ? 0.64 : 0.37
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x + (flip ? 0 : side * w),
        Y = y + (flip ? side * h : 0)
      const edge = Math.min(X, W - 1 - X, Y, H - 1 - Y)
      if (
        edge < 1 ||
        Math.hypot(Math.max(0, 4 - Math.min(X, W - 1 - X)), Math.max(0, 4 - Math.min(Y, H - 1 - Y))) > 3.4
      )
        continue
      const u = X / W,
        v = Y / H
      const hinge = flip ? (side ? y : h - 1 - y) : side ? x : w - 1 - x
      let c = sky[Math.min(6, Math.floor(v * 11))]
      if (v < 0.35 && (13 * X + 31 * Y) % 89 === 7) c = white
      if (Math.hypot(X - sunX * W, Y - 0.425 * H) < Math.min(W, H) * 0.153)
        c = v > 0.45 && Y % 3 === 0 ? 0xffb372 : 0xfff2bb
      const ridge = 0.45 + 0.075 * Math.sin(20 * u) + 0.055 * Math.cos(9 * u) + 0.012 * (X % 3)
      if (v > ridge) c = duo ? 0x894ac4 : 0x2b68bf
      if (v > 0.53 + 0.12 * Math.sin(11 * u) + 0.014 * (X % 3)) c = duo ? 0x442779 : 0x11338b
      if (v > 0.64) c = Y % 3 === 0 || Y % 4 === 0 ? sky[2] : sky[1]
      if (v > 0.64 && Math.abs(u - sunX) < 0.05 + (Y % 3) * 0.04 && (X * 3 + Y * 7) % 8 < 4)
        c = duo ? 0xffb095 : lightBlue
      if (v > 0.61 + 0.41 * Math.sin(u * Math.PI) + 0.06 * Math.cos(24 * u)) c = ink
      if (hinge < 2) c = tint(c, side === 1 ? ink : white, side === 1 ? 0.33 : 0.12)
      if (hinge === 0 && gap) c = ink
      p.pixel(x, y, 0, c)
    }
}

function glass(p: Painter, x: number, y: number, z: number, r = 3) {
  p.disc(x, y, z + 1, r + 1, 2, p.low)
  p.disc(x, y, z, r, 2, ink)
  p.disc(x, y, z, Math.max(1, r - 1), 1, 0x213868)
  p.pixel(x, y, z, inset)
  p.pixel(x + 1, y - 1, z, lightBlue)
  p.pixel(x - 1, y + 1, z, 0x514b86)
}

function foldLeaf(p: Painter, id: Folding, w: number, h: number, side: number, flip: boolean) {
  const { box, panel, base, low, hi, screen, pixel, disc } = p
  const innerEdge = side ? 0 : (flip ? h : w) - 1
  const thickness = id === 'duo' ? 3 : 4
  const back = -thickness
  panel(0, 0, back, w, h, thickness, 4, base)
  panel(0, 0, -1, w, h, 1, 4, hi)
  panel(0, 0, 0, w, h, 1, 4, ink)
  if (flip) {
    box(0, side ? 0 : h - 4, back, w, 4, thickness, base)
    box(0, side ? 0 : h - 4, 0, w, 4, 1, ink)
    box(0, innerEdge, back - 1, w, 1, thickness, low)
  } else {
    box(side ? 0 : w - 4, 0, back, 4, h, thickness, base)
    box(side ? 0 : w - 4, 0, 0, 4, h, 1, ink)
    box(innerEdge, 0, back - 1, 1, h, thickness, low)
    box(innerEdge, 3, back - 1, 1, h - 6, 1, hi)
  }
  if (id === 'n3ds') {
    if (side === 0) {
      panel(1, 1, 0, w - 2, h - 2, 1, 3, ink)
      screen(7, 3, 1, w - 14, h - 6, 'ice')
      disc(w / 2, 1, 0, 1, 1, trim)
      for (const x of [5, w - 6]) disc(x, 4, back - 1, 1, 1, ink)
    } else {
      panel(0, 0, 0, w, h, 2, 3, base)
      box(13, 2, 1, w - 26, h - 6, 1, ink)
      screen(14, 3, 2, w - 28, h - 8)
      p.plus(6, 17, 2, ink, 1)
      disc(6, 7, 2, 3, 1, chrome)
      for (const [dx, dy, c] of [
        [0, -3, gold],
        [0, 3, blue],
        [3, 0, rose],
        [-3, 0, 0x67fb9a],
      ])
        disc(w - 7 + dx, 10 + dy, 2, 1, 2, c)
      box(22, h - 3, 2, 8, 1, 1, low)
    }
    return
  }
  panorama(p, w, h, flip, side, id === 'duo', id === 'surfaceDuo')
  if (side === 0) {
    if (id === 'surfaceDuo') {
      for (const x of [w / 2 - 5, w / 2 + 1])
        for (const y of [h / 2 - 5, h / 2 + 1]) box(x, y, back - 1, 5, 5, 1, low)
    } else if (flip) {
      const z = back - 1
      panel(1, 2, z, w - 2, h - 4, 1, 3, ink)
      screen(3, 4, z - 1, w - 6, h - 8, id === 'razr' ? 'sunset' : 'ice')
      glass(p, 7, 7, z - 3, 2)
      glass(p, 14, 7, z - 3, 2)
      pixel(19, 7, z - 3, white)
      disc(w / 2, 2, 1, 1, 1, ink)
    } else {
      panel(0, 0, back - 1, w, h, 1, 4, ink)
      screen(2, 2, back - 2, w - 4, h - 4, id === 'duo' ? 'night' : 'ice')
      if (id === 'duo') panel(w / 2 - 4, 2, back - 3, 8, 2, 1, 1, ink)
      else disc(w / 2, 3, back - 3, 1, 1, ink)
      box(w / 2 - 4, h - 4, back - 3, 8, 1, 1, white)
    }
  } else if (!flip) {
    if (id === 'duo') {
      panel(1, 2, back - 2, w - 2, 11, 3, 3, low)
      panel(2, 2, back - 2, w - 4, 10, 1, 3, base)
      glass(p, w - 7, 7, back - 4)
      glass(p, w - 16, 7, back - 4)
      disc(6, 6, back - 3, 1, 1, white)
      pixel(6, 9, back - 3, ink)
    } else if (id === 'pixelFold') {
      panel(2, 3, back - 2, w - 4, 15, 3, 3, hi)
      for (const y of [7, 13]) panel(7, y - 2, back - 3, w - 11, 5, 1, 2, ink)
      for (const [x, y] of [
        [10, 7],
        [w - 7, 7],
        [w - 7, 13],
      ])
        glass(p, x, y, back - 5, 2)
      disc(5, 8, back - 3, 1, 1, white)
    } else if (id === 'galaxyFold') {
      panel(w - 11, 2, back - 2, 10, 27, 3, 4, low)
      for (const y of [7, 15, 23]) glass(p, w - 6, y, back - 4)
      disc(w - 13, 10, back - 2, 1, 1, white)
    } else {
      panel(w - 13, 2, back - 2, 12, 17, 3, 2, rubber)
      glass(p, w - 7, 7, back - 4)
      glass(p, w - 7, 14, back - 4, 2)
    }
    disc(Math.round(w * 0.65), 3, 1, 1, 1, ink)
    pixel(Math.round(w * 0.65), 3, 1, trim)
  }
  if (side === 1) {
    box(w, 6, -2, 1, 6, 2, hi)
    box(w, 15, -2, 1, 4, 2, low)
    box(w / 2 - 2, h - 1, back + 1, 4, 1, 1, ink)
  }
}

const dimensions: Record<Folding, [number, number, boolean, number]> = {
  duo: [30, 42, false, 0.34],
  surfaceDuo: [28, 40, false, 0.39],
  galaxyFold: [25, 52, false, 0.29],
  pixelFold: [27, 48, false, 0.32],
  galaxyFlip: [26, 27, true, 0.29],
  razr: [25, 27, true, 0.42],
  n3ds: [52, 26, true, 0.44],
}
export function foldingModel(id: Folding, finish: Finish): Mesh {
  const [w, h, flip, rest] = dimensions[id]
  const width = flip ? w : w * 2,
    height = flip ? h * 2 : h
  const leaf = (side: number) => sculpt((pen) => foldLeaf(paint(pen, finish), id, w, h, side, flip))
  return {
    faces: [],
    center: [0, 0, 0],
    size: [width, height, 8],
    radius: Math.hypot(width / 2, height / 2, 7),
    hinge: { axis: flip ? 1 : 0, rest, leaves: [leaf(0), leaf(1)] },
  }
}

type Slab =
  | 'iAir'
  | 'iMax'
  | 'iPro'
  | 'iPlus'
  | 'iMini'
  | 'iSE'
  | 'iE'
  | 'iBase'
  | 'sUltra'
  | 'sGalaxy'
  | 'aGalaxy'
  | 'pixelXL'
  | 'pixelPro'
  | 'pixelPhone'
  | 'nothing'
  | 'onePlus'
const sizes: Record<Slab, [number, number, number, number]> = {
  iAir: [25, 51, 3, 4],
  iMax: [28, 56, 5, 5],
  iPro: [26, 49, 5, 5],
  iPlus: [28, 55, 4, 5],
  iMini: [22, 42, 4, 4],
  iSE: [23, 44, 4, 4],
  iE: [25, 48, 4, 4],
  iBase: [25, 50, 4, 4],
  sUltra: [28, 56, 5, 2],
  sGalaxy: [25, 51, 4, 4],
  aGalaxy: [25, 53, 5, 4],
  pixelXL: [28, 55, 5, 5],
  pixelPro: [26, 49, 5, 5],
  pixelPhone: [25, 51, 4, 5],
  nothing: [26, 52, 5, 4],
  onePlus: [26, 54, 4, 4],
}

export function phone(p: Painter, id: Slab, variant: Variant) {
  const { box, panel, disc, pixel, screen, base, low, hi } = p
  const [w, h, d, r] = sizes[id]
  const iphone = id.startsWith('i')
  const isSE = id === 'iSE'
  panel(0, 0, 0, w, h, d, r, low)
  panel(0, 0, 1, w, h, d - 1, r, base)
  panel(1, 1, 0, w - 2, h - 2, 1, r, base)
  panel(0, 0, d, w, h, 1, r, ink)
  const edge = isSE ? 5 : 2
  screen(
    2,
    edge,
    d + 1,
    w - 4,
    h - 2 * edge,
    iphone ? (id === 'iAir' ? 'ice' : 'night') : id.startsWith('pixel') ? 'sunset' : 'ice',
  )
  if (isSE) disc(w / 2, h - 3, d + 1, 1, 1, chrome)
  else if (iphone) panel(w / 2 - 4, variant === 'notch' ? 1 : 3, d + 2, 8, 2, 1, 1, ink)
  else disc(w / 2, 3, d + 2, 1, 1, ink)
  if (!isSE) box(w / 2 - 5, h - 4, d + 2, 10, 1, 1, white)
  box(w, 11, 1, 1, 7, d - 2, hi)
  box(-1, 9, 1, 1, 4, d - 2, hi)
  box(-1, 15, 1, 1, 4, d - 2, hi)
  box(w / 2 - 2, h - 1, 1, 5, 1, d - 2, ink)
  for (const x of [4, 6, w - 7, w - 5]) pixel(x, h - 1, 1, inset)
  for (const y of [6, h - 7]) box(0, y, 1, w, 1, 1, hi)
  if (iphone) {
    const pro = id === 'iPro' || id === 'iMax'
    const wide = (pro && !variant) || id === 'iAir'
    if (wide) {
      panel(1, 2, -2, w - 2, pro ? 16 : 11, 2, 3, low)
      panel(1, 2, -2, w - 2, pro ? 15 : 10, 1, 3, base)
      if (pro) panel(3, 20, -1, w - 6, h - 23, 1, 4, tint(base, hi, 0.33))
    }
    if (pro) {
      if (!wide) panel(w - 18, 2, -2, 16, 16, 2, 4, low)
      for (const [x, y] of [
        [w - 6, 6],
        [w - 6, 14],
        [w - 14, 10],
      ])
        glass(p, x, y, -5, 3)
      disc(wide ? 5 : w - 14, 5, -3, 1, 1, white)
      disc(wide ? 5 : w - 14, 14, -3, 1, 1, rubber)
    } else if (id === 'iAir' || id === 'iSE' || id === 'iE') {
      glass(p, w - 6, isSE ? 5 : 7, -4, isSE ? 2 : 3)
      disc(wide ? 5 : w - 13, 6, -3, 1, 1, white)
    } else {
      const diagonal = variant !== ''
      panel(w - (diagonal ? 16 : 11), 2, -2, diagonal ? 14 : 10, diagonal ? 14 : 17, 2, 4, low)
      glass(p, w - 6, 6, -4)
      glass(p, w - (diagonal ? 12 : 6), diagonal ? 12 : 14, -4)
      disc(w - 13, diagonal ? 5 : 10, -2, 1, 1, white)
    }
    // A small pixel glint impressed into the back.
    const x = Math.floor(w / 2),
      y = Math.floor(h * 0.56)
    for (let i = -3; i <= 3; i++)
      box(
        x - Math.floor((3 - Math.abs(i)) / 2),
        y + i,
        -2,
        1 + 2 * Math.floor((3 - Math.abs(i)) / 2),
        1,
        1,
        low,
      )
    pixel(x - 1, y - 3, -2, hi)
  } else if (id.startsWith('pixel')) {
    panel(1, 5, -3, w - 2, 11, 3, 5, hi)
    panel(6, 6, -4, w - 9, 9, 2, 4, ink)
    const xs = id === 'pixelPhone' ? [10, w - 8] : [9, Math.round(w / 2) + 1, w - 6]
    for (const x of xs) glass(p, x, 10, -6, id === 'pixelPhone' ? 3 : 2)
    disc(4, 9, -4, 1, 1, white)
    if (id !== 'pixelPhone') disc(4, 13, -4, 1, 1, trim)
    panel(w / 2 - 2, h / 2, -1, 5, 5, 1, 2, low)
    pixel(w / 2, h / 2 + 2, -1, base)
  } else if (id === 'onePlus') {
    panel(w - 18, 2, -2, 16, 16, 3, 4, low)
    for (const x of [w - 14, w - 6])
      for (const y of [6, 14]) glass(p, x, y, -4, x === w - 14 && y === 6 ? 1 : 3)
    disc(w - 21, 8, -2, 1, 1, white)
  } else if (id === 'nothing') {
    for (const [x, y] of [
      [w - 6, 6],
      [w - 6, 15],
      [w - 15, 15],
    ])
      glass(p, x, y, -4)
    disc(7, 7, -2, 4, 2, ink)
    for (let i = -2; i < 3; i++) pixel(7 + i, 7, -3, white)
    disc(13, 32, -1, 11, 1, low)
    for (let i = 11; i >= 9; i--) disc(13, 32, -2, i, 1, i % 2 ? trim : chrome)
    disc(13, 32, -3, 8, 1, base)
    box(12, 44, -2, 3, 6, 2, white)
  } else {
    if (id === 'aGalaxy') panel(w - 11, 2, -2, 10, 24, 2, 4, low)
    if (id === 'sUltra') box(w - 6, h - 1, 1, 3, 1, 3, chrome)
    for (const y of [6, 15, 24]) {
      if (id === 'aGalaxy' && y === 24) continue
      glass(p, w - 6, y, -4, id === 'aGalaxy' ? 2 : 3)
    }
    disc(w - 14, 10, -2, 1, 1, white)
    if (id === 'sUltra') {
      for (const y of [5, 16]) glass(p, w - 14, y, -3, 2)
      disc(w - 14, 22, -2, 1, 1, ink)
    }
  }
}
