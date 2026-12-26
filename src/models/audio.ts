import { type Painter, ink, rubber, inset, trim, chrome, white, lightBlue, blue, rose, mint } from './paint'
import { headphones, earbuds } from './accessories'
import { tint } from './voxel'

export function cans(p: Painter, id: 'airMax' | 'sonyXM' | 'boseQC' | 'beats' | 'arctis') {
  const { box, base, hi, low, accent, pixel } = p
  if (id === 'sonyXM' || id === 'arctis' || id === 'boseQC') {
    headphones(p)
    for (const side of [-1, 1]) {
      const x = 20 + 19 * side
      if (id === 'arctis') {
        box(x - 2, 14, -1, 5, 7, 13, rubber)
        for (let i = 0; i < 2 * Math.PI; i += 0.04)
          pixel(x + side * 7, 32 + 8 * Math.sin(i), 6 + 8 * Math.cos(i), blue)
      }
      if (id === 'boseQC') {
        box(x - 1, 15, -4, 4, 11, 4, trim)
        box(x - 1, 17, -4, 4, 2, 18, chrome)
        box(x + side * 7, 32, 2, 1, 1, 8, low)
      }
      if (id === 'sonyXM') {
        box(x - 1, 18, 1, 4, 6, 11, low)
        box(x + side * 6, 25, 3, 1, 1, 5, chrome)
        box(x + side * 6, 35, 1, 1, 2, 8, base)
      }
    }
    if (id === 'arctis') {
      for (let i = 0; i < 18; i++) box(-4 + i * 0.37, 35 + i * 0.32, 12 + i, 2, 2, 2, ink)
      box(1, 39, 28, 6, 4, 6, rubber)
      box(2, 40, 33, 4, 1, 1, rose)
      for (let i = 0; i < 34; i++) box(4 + i, 9 + 4 * Math.sin(i / 10), 0, 1, 2, 13, trim)
    }
    return
  }
  const max = id === 'airMax'
  for (let i = 0; i < Math.PI; i += 0.035) {
    const x = 20 + 21 * Math.cos(i),
      y = 23 - 22 * Math.sin(i)
    box(x - 1, y - 1, 1, 3, 3, 13, max ? low : base)
    box(x - 1, y - 2, 0, 3, 3, 3, hi)
    box(x - 1, y - 2, 12, 3, 3, 3, base)
    if (max && Math.round(i * 30) % 2) box(x, y - 2, 3, 1, 1, 9, base)
  }
  for (const side of [-1, 1]) {
    const x = 20 + side * 20
    box(x - 1, 16, 6, 3, 13, 3, chrome)
    for (let i = -12; i <= 12; i++) {
      const dz = max
        ? Math.round(9 * Math.sqrt(1 - (i / 12.4) ** 4))
        : Math.round(11 * Math.sqrt(1 - (i / 12.5) ** 2))
      const y = 34 + i
      box(x - 4 * side - 4, y, 7 - dz, 8, 1, 2 * dz + 1, low)
      box(x - 8 * side, y, 7 - dz + 3, 1, 1, Math.max(1, 2 * dz - 5), Math.abs(i) < 9 ? rubber : hi)
      box(x - 2, y, 7 - dz, 6, 1, 2 * dz + 1, base)
      if (dz >= 5) box(x + 4 * side, y, 9 - dz, 1, 1, dz * 2 - 3, max ? tint(base, white, 0.2) : low)
      if (dz > 7 && i < 3) pixel(x + 4 * side, y, 10 - dz, hi)
    }
    if (max) {
      box(x - 1, 20, 10, 4, 3, 3, trim)
      box(x - 1, 21, 3, 3, 2, 3, hi)
      box(x + 4 * side, 25, 6, 1, 1, 3, low)
    } else {
      box(x - 2, 15, 4, 6, 19, 7, base)
      box(x - 2, 18, 4, 6, 2, 7, chrome)
      for (let i = 0; i < Math.PI * 2; i += 0.06)
        box(x + side * 5, 34 + 5 * Math.cos(i), 7 + 5 * Math.sin(i), 1, 2, 2, white)
      box(x + side * 5, 25, 2, 1, 10, 2, white)
      pixel(x + side * 5, 34, 7, accent)
    }
  }
}

export function buds(p: Painter, id: 'airPro' | 'airBuds' | 'galaxyBuds' | 'pixelBuds') {
  const { box, panel, base, low, hi, disc, pixel, indicator } = p
  if (id === 'airBuds' || id === 'airPro') {
    earbuds(p)
    if (id === 'airPro') {
      for (const x of [15, 24]) {
        panel(x - 3, 6, 12, 6, 7, 4, 2, chrome)
        box(x - 1, 7, 16, 3, 4, 1, white)
      }
      for (const x of [9, 12, 26, 29]) box(x, 37, 6, 1, 1, 2, ink)
      box(38, 23, 8, 2, 6, 4, low)
    } else {
      for (const x of [9, 27]) box(x, 10, 15, 4, 7, 2, base)
      box(7, 36, 4, 25, 2, 10, hi)
    }
    return
  }
  const pod = id === 'pixelBuds'
  const body = pod ? white : base
  panel(0, 15, 0, 38, 24, 18, 8, body)
  panel(0, 1, -2, 38, 17, 6, 7, pod ? body : trim)
  panel(2, 3, 4, 34, 14, 2, 5, pod ? rubber : hi)
  panel(1, 16, 1, 36, 5, 15, 2, inset)
  for (const x of [10, 28]) {
    disc(x, 13, 7, 8, 6, low)
    disc(x, 12, 12, 7, 3, base)
    if (pod) {
      disc(x, 12, 15, 6, 1, hi)
      box(x - 2, 11, 16, 5, 3, 1, base)
      pixel(x - 3, 8, 16, rubber)
    } else {
      box(x - 2, 12, 14, 5, 11, 2, base)
      box(x - 1, 14, 16, 1, 7, 1, white)
      box(x - 2, 8, 15, 4, 1, 1, ink)
    }
  }
  if (pod) pixel(19, 26, 18, trim)
  else indicator(18, 25, 18)
  box(16, 38, 7, 6, 1, 3, ink)
}

export function smartSpeaker({ box, base, hi, low, pixel }: Painter, home: boolean) {
  const r = 18
  for (let y = -15; y <= 17; y++) {
    const a = r * Math.sqrt(1 - (y / 19) ** 2)
    for (let x = -a; x <= a; x++) {
      const z = Math.round(Math.sqrt(Math.max(0, a * a - x * x)))
      const color = (y + x * 2) % 4 < 1 ? base : low
      box(x, y, -z, 1, 1, 2 * z + 1, y === 17 ? rubber : color)
      if (y === -15) box(x, y, -z, 1, 1, 2 * z + 1, ink)
      if ((Math.round(x) + y * 3) % 5 === 0) pixel(x, y, z, hi)
    }
  }
  for (let i = 0; i < Math.PI * 2; i += 0.05) {
    if (home)
      box(
        8 * Math.cos(i),
        -16,
        8 * Math.sin(i),
        2,
        1,
        2,
        [mint, blue, lightBlue, rose, white][Math.floor(i * 0.79)],
      )
    else box(11 * Math.cos(i), 16, 11 * Math.sin(i), 2, 1, 2, i > 3 ? blue : lightBlue)
  }
  box(3, -16, -1, 4, 1, 1, white)
  box(5, -16, -3, 1, 1, 5, white)
  box(-7, -16, -1, 4, 1, 1, white)
  if (!home) box(-2, -16, 4, 3, 1, 3, white)
}

export function bluetooth({ box, base, hi, low, pixel }: Painter, large: boolean) {
  const r = large ? 13 : 10,
    w = large ? 52 : 48
  for (let i = -r; i <= r; i++) {
    const z = Math.round(Math.sqrt(r * r - i * i))
    box(0, i, -z, w, 1, 2 * z + 1, base)
    for (const x of [1, w - 4]) box(x, i, -z, 3, 1, 2 * z + 1, low)
    if (z > 2) for (const x of [-1, w]) box(x, i, 2 - z, 1, 1, z * 2 - 3, rubber)
    for (let x = 5 + (i % 2); x < w - 4; x += 3) pixel(x, i, z, low)
  }
  for (let k = 0; k < 4; k++) box(w / 2 - 10 + k * 6, -r - 1, -1, 3, 1, 3, k === 1 ? white : hi)
  box(w / 2 - 8, -4, r, 16, 9, 1, low)
  for (let i = 0; i < 3; i++) box(w / 2 - 6 + i * 5, -2, r + 1, 3, 5, 1, hi)
  if (large) box(6, r - 1, -4, w - 12, 3, 9, low)
  else
    for (let i = 0; i < Math.PI * 2; i += 0.08)
      box(-3 + 6 * Math.cos(i), -r + 3 + 7 * Math.sin(i), -2, 2, 2, 2, hi)
}
