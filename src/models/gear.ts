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
  lavender,
} from './paint'
import { gpu, mouse } from './computers'
import { minipc, printer } from './hardware'
import { camera } from './accessories'
import { drone } from './gaming'
import type { Variant } from '../lib/identity'

export function smallComputer(p: Painter, id: 'macMini' | 'macStudio' | 'steamMachine') {
  const { box, base, low, hi, indicator, pixel } = p
  if (id === 'steamMachine') {
    box(0, 0, 0, 38, 38, 38, base)
    box(1, 1, 38, 36, 36, 2, low)
    box(2, 2, 40, 34, 34, 1, base)
    for (const x of [4, 10]) box(x, 32, 41, 4, 2, 1, ink)
    box(18, 32, 41, 9, 1, 1, lightBlue)
    indicator(32, 32, 41)
    for (let y = 3; y < 36; y += 2) box(0, y, 0, 38, 1, 1, ink)
    for (let x = 4; x < 36; x += 6) box(x, 24, 0, 4, 3, 1, rubber)
    box(4, 38, 3, 30, 2, 31, rubber)
  } else {
    minipc(p)
    box(13, 0, 12, 19, 1, 18, base)
    for (let i = -5; i < 6; i++) box(17 + Math.abs(i) / 2, 0, 22 + i, 11 - Math.abs(i), 1, 1, low)
    box(23, 0, 14, 3, 1, 3, low)
    if (id === 'macStudio') {
      for (let z = 0; z < 44; z++) {
        const m = Math.round(7 - Math.sqrt(49 - Math.max(0, 6.5 - Math.min(z, 43 - z)) ** 2))
        box(m, 12, z, 44 - 2 * m, 10, 1, base)
        box(m, 22, z, 44 - 2 * m, 1, 1, low)
        pixel(m, 0, z, hi)
      }
      box(24, 6, 43, 10, 4, 1, base)
      box(24, 8, 43, 10, 1, 1, ink)
      for (let x = 6; x < 39; x += 2) for (let y = 13; y < 22; y += 2) pixel(x, y, 0, inset)
      box(4, 23, 4, 36, 1, 36, ink)
    } else {
      box(34, 6, 43, 2, 2, 1, base)
      pixel(36, 7, 43, mint)
    }
  }
}

export function board(p: Painter, id: 'keychron' | 'magicKeys' | 'wooting' | 'keyboard', variant: Variant) {
  const { box, base, hi, low } = p
  const mac = id === 'magicKeys',
    led = id === 'wooting'
  const compact = variant === 'mini' || (!variant && led)
  const cols = variant === 'full' ? 18 : compact ? 13 : 15
  const rows = compact ? 5 : 6
  const w = 4 * cols + 2,
    d = 4 * rows + 2
  const thickness = mac ? 2 : 4
  box(0, 2, 0, w, thickness, d, low)
  box(0, 2, 0, w, 1, d, mac ? chrome : base)
  box(1, 2, 1, w - 2, 1, d - 2, mac ? chrome : ink)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i * 4,
        y = j * 4,
        bar = j === rows - 1 && i > 2 && i < 9
      const accent = [rose, 0xff7854, gold, mint, blue, lavender][Math.floor((i * 6) / cols)]
      const edge = i < 2 || i > cols - 3 || j === 0 || j === rows - 1
      let cap = mac ? base : edge ? base : hi
      if (led) cap = base
      if (id === 'keychron' && (i + j === 0 || (j === 3 && i === cols - 1))) cap = 0xff6938
      if (led) box(1 + x, 2, 1 + y, 4, 1, 4, accent)
      box(x + 1, mac ? 1 : 0, y + 1, bar ? 4 : 3, mac ? 2 : 3, 3, cap)
      if (!bar) box(x + 2, mac ? 1 : 0, y + 2, 1, 1, 1, led ? accent : mac ? trim : edge ? chrome : rubber)
    }
  if (id === 'keychron') box(3, 3, 0, 4, 2, 1, ink)
  if (mac) box(2, 4, 1, w - 4, 1, 3, rubber)
}

export function pointer(p: Painter, id: 'superlight' | 'mxMaster' | 'g502') {
  const { box, base, low, hi } = p
  mouse(p)
  if (id === 'mxMaster') {
    for (let i = 0; i < 24; i++) box(-7 * Math.sin(i * 0.13), 11, 10 + i, 12, 5, 1, low)
    box(-3, 6, 16, 4, 5, 7, trim)
    for (const z of [16, 18, 20, 22]) box(-3, 6, z, 4, 4, 1, chrome)
    for (let z = 6; z < 14; z += 2) box(10, 1, z, 4, 1, 1, chrome)
    for (let j = 0; j < 6; j++) box(5 + j, 1 + j * 0.6, 24 + j, 12, 1, 1, hi)
  } else if (id === 'g502') {
    for (let i = 0; i < 15; i++) box(-2 - i * 0.24, 10, 16 + i, 9, 6, 1, low)
    for (let i = 0; i < 6; i++) box(i + 1, 3 - i * 0.25, 9 + i, 2, 2, 3, i === 0 ? blue : low)
    box(-2, 8, 14, 2, 3, 4, rose)
    box(11, 0, 24, 4, 1, 4, blue)
  } else {
    box(-1, 9, 11, 1, 3, 6, 0)
    box(9, 1, 24, 5, 1, 5, base)
    box(10, 1, 26, 4, 1, 2, low)
    box(10, 0, 6, 4, 1, 7, ink)
  }
}

export function pad({ box, panel, base, low, hi, pixel }: Painter, stream: boolean) {
  const cols = stream ? 5 : 3
  panel(0, 0, 0, cols * 10 + 5, 35, 7, 3, low)
  panel(0, 0, 6, cols * 10 + 5, 35, 3, 3, base)
  for (let x = 0; x < cols; x++)
    for (let y = 0; y < 3; y++) {
      const a = x * 10 + 3,
        b = y * 10 + 3
      const c = [mint, blue, rose, lavender, gold][(x + 3 * y) % 5]
      panel(a, b, 9, 9, 9, 2, 2, rubber)
      panel(a + 1, b + 1, 11, 7, 7, 1, 1, stream ? c : hi)
      if (stream) {
        for (let j = 0; j < 4; j++) box(a + 2 + j, b + 3 + Math.sin((j + x + y) * 2), 12, 1, 3, 1, white)
      } else pixel(a + 4, b + 4, 12, c)
    }
  box(4, 25, -5, cols * 10 - 3, 8, 5, inset)
}

export function graphics(p: Painter, founders: boolean) {
  const { box, pixel, disc, base, hi, low } = p
  gpu(p)
  if (founders) {
    box(0, 0, 9, 62, 26, 6, 0)
    box(1, 0, 9, 60, 26, 1, ink)
    for (let x = 1; x < 60; x += 2) box(x, 1, 10, 1, 24, 1, rubber)
    for (const x of [14, 47]) {
      disc(x, 13, 11, 12, 1, low)
      disc(x, 13, 12, 11, 1, ink)
      for (let i = 0; i < 11; i++)
        for (let j = 3; j < 11; j++) {
          const a = (i * Math.PI * 2) / 11 + j * 0.074
          box(x - 1 + j * Math.sin(a), 12 + j * Math.cos(a), 13, 2, 2, 1, inset)
        }
      disc(x, 13, 13, 3, 2, trim)
      pixel(x - 1, 12, 15, chrome)
    }
    for (let j = 0; j < 26; j++) {
      box(22 + j * 0.6, j, 12, 3, 1, 2, base)
      box(37 - j * 0.6, j, 13, 3, 1, 2, hi)
    }
  } else {
    for (let i = 0; i < 3; i++) box(8 + i * 3, 1, 10, 2, 2, 1, rose)
    box(5, 0, 6, 50, 1, 1, rose)
    for (const x of [11, 31, 51]) disc(x, 13, 13, 2, 1, rubber)
  }
}

export function drive({ box, panel, base, low, hi, indicator }: Painter) {
  panel(0, 0, 0, 46, 30, 7, 4, low)
  panel(0, 0, 1, 46, 30, 5, 4, base)
  panel(2, 2, 7, 42, 26, 1, 3, base)
  for (let x = 3; x < 44; x += 3) for (let y = 3; y < 27; y += 4) box(x, y + (x % 2), 8, 1, 2, 1, low)
  box(15, 12, 9, 16, 5, 1, base)
  box(17, 14, 10, 12, 1, 1, hi)
  box(0, 12, 2, 1, 6, 3, ink)
  indicator(3, 15, 9)
}

export function battery({ box, panel, base, hi, low, screen }: Painter, prime: boolean) {
  panel(0, 0, 0, 24, 48, 19, 3, low)
  panel(0, 0, 2, 24, 47, 18, 3, base)
  panel(2, 2, 20, 20, prime ? 21 : 7, 1, 2, ink)
  if (prime) {
    screen(4, 4, 21, 16, 13, 'ice')
    for (let i = 0; i < 3; i++) box(4 + 6 * i, 19, 21, 4, 1, 1, mint)
    box(6, 39, 20, 12, 2, 1, hi)
  } else for (let x = 5; x < 20; x += 4) box(x, 4, 21, 2, 3, 1, mint)
  for (let i = 0; i < 2; i++) box(4 + 10 * i, 0, 7, 6, 1, 3, rubber)
  box(6, 0, 13, 12, 1, 4, ink)
  box(8, 0, 14, 8, 1, 2, blue)
  box(24, 13, 8, 1, 7, 5, hi)
}

export function maker(p: Painter, a1: boolean) {
  const { box, panel, base, hi, low, disc } = p
  if (a1) {
    printer(p)
    box(3, 44, 38, 20, 5, 1, hi)
    box(10, 46, 39, 7, 1, 1, low)
    box(7, 1, 14, 30, 2, 4, hi)
  } else {
    box(0, 0, 0, 44, 50, 39, base)
    box(1, 0, 3, 42, 1, 32, rubber)
    box(4, 3, 39, 36, 44, 1, ink)
    box(5, 6, 40, 34, 39, 1, 0x1c2947)
    box(6, 35, 41, 31, 2, 1, trim)
    box(6, 12, 41, 31, 2, 1, chrome)
    panel(17, 10, 42, 11, 9, 3, 2, inset)
    disc(22, 14, 45, 3, 1, low)
    box(21, 19, 42, 3, 3, 1, gold)
    for (let j = 0; j < 12; j++) box(22 - j * 0.5, j + 23, 42, j + 1, 1, 1, j % 3 ? mint : 0x18ad8b)
    panel(2, -2, 39, 18, 9, 3, 1, rubber)
    box(4, 0, 42, 9, 5, 1, lightBlue)
    box(38, 17, 41, 3, 13, 3, hi)
    for (let i = 0; i < 20; i++) box(7 + i, 8 + 1.2 * i, 43, 1, 2, 1, 0x4b5a80)
    for (let j = 0; j < 9; j++) box(43, 30 + j * 2, 6, 1, 1, 27, inset)
    disc(22, 25, -8, 16, 8, rubber)
    disc(22, 25, -9, 12, 1, mint)
    disc(22, 25, -10, 5, 2, inset)
  }
}

export function miniDrone(p: Painter) {
  drone(p)
  for (const x of [4, 50])
    for (const z of [2, 37]) {
      p.box(x - 2, 3, z - 2, 7, 5, 7, p.base)
      p.box(x - 1, 11, z - 1, 4, 4, 4, p.hi)
      p.box(x - 11, 0, z + (z === 2 ? 4 : -4), 2, 1, 2, 0xff7044)
    }
  p.box(22, 6, 34, 11, 3, 1, rubber)
  for (const x of [24, 30]) p.pixel(x, 7, 35, lightBlue)
}

export function photo(p: Painter, id: 'hero' | 'insta360' | 'instax' | 'x100' | 'alpha' | 'osmo') {
  const { box, panel, disc, screen, base, hi, low, pixel } = p
  function lens(x: number, y: number, z: number, r: number) {
    disc(x, y, z, r, 3, ink)
    disc(x, y, z + 3, r - 1, 1, trim)
    disc(x, y, z + 4, r - 2, 1, 0x203468)
    disc(x, y, z + 5, Math.max(1, r - 4), 1, ink)
    pixel(x - 1, y - 1, z + 6, lightBlue)
    pixel(x - 2, y - 1, z + 6, white)
  }
  if (id === 'insta360' || id === 'osmo') {
    const stick = id === 'osmo'
    panel(0, stick ? 19 : 0, 0, 20, stick ? 39 : 56, 13, 5, base)
    if (stick) {
      box(7, 12, 4, 6, 10, 5, trim)
      box(-2, 4, 3, 5, 12, 6, rubber)
      panel(1, 0, 0, 18, 16, 14, 4, low)
      lens(10, 8, 14, 6)
      panel(-4, 23, 12, 28, 18, 3, 2, ink)
      screen(-2, 25, 15, 24, 14, 'ice')
      disc(4, 46, 13, 2, 2, chrome)
    } else {
      lens(10, 10, 13, 9)
      disc(10, 10, -3, 9, 3, ink)
      disc(10, 10, -4, 6, 1, inset)
      panel(1, 22, 13, 18, 24, 1, 2, ink)
      screen(2, 24, 14, 16, 20, 'sunset')
    }
    disc(14, stick ? 46 : 50, 13, 2, 1, rose)
  } else if (id === 'hero') {
    panel(0, 0, 0, 45, 32, 18, 5, base)
    panel(23, 2, 18, 20, 19, 5, 3, rubber)
    lens(33, 11, 23, 8)
    panel(2, 7, 18, 19, 17, 1, 2, ink)
    screen(4, 9, 19, 15, 13, 'ice')
    box(6, -1, 3, 11, 2, 8, low)
    box(9, -1, 5, 5, 1, 4, rose)
    box(2, 3, -1, 41, 26, 1, ink)
    screen(4, 5, -2, 37, 22)
    pixel(5, 4, 19, rose)
  } else if (id === 'instax') {
    panel(0, 0, 0, 42, 42, 16, 7, base)
    panel(1, 12, 16, 11, 27, 5, 5, hi)
    disc(24, 24, 16, 13, 4, low)
    disc(24, 24, 20, 12, 4, hi)
    lens(24, 24, 24, 8)
    disc(8, 18, 21, 4, 2, low)
    disc(8, 18, 23, 3, 1, base)
    panel(31, 3, 16, 8, 8, 1, 2, low)
    box(33, 5, 17, 4, 4, 1, ink)
    box(14, 5, 16, 12, 4, 1, white)
    box(7, 0, 6, 28, 1, 3, ink)
    panel(5, 6, -1, 32, 32, 1, 2, low)
    box(6, 8, -2, 30, 29, 1, base)
  } else {
    camera(p)
    if (id === 'alpha') {
      disc(25, 21, 27, 12, 14, rubber)
      for (let i = 28; i < 40; i += 3) disc(25, 21, i, 12, 1, trim)
      lens(25, 21, 41, 12)
      panel(0, 8, 13, 10, 24, 13, 4, low)
      box(3, 4, 15, 5, 2, 8, ink)
    } else {
      box(14, -1, 0, 19, 5, 15, 0)
      box(14, 3, 0, 19, 2, 14, base)
      box(18, 3, 13, 16, 7, 2, base)
      panel(36, 4, 14, 9, 6, 2, 1, ink)
      box(38, 5, 16, 5, 4, 1, lightBlue)
      disc(25, 21, 21, 12, 2, chrome)
    }
  }
}
