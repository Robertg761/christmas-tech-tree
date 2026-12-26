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
  blue,
  mint,
  lavender,
} from './paint'
import type { Variant } from '../lib/identity'
import { tint } from './voxel'

type Notebook = 'mbAir' | 'mbPro' | 'mbNeo' | 'thinkpad' | 'xps' | 'zephyrus' | 'legion' | 'surfaceLaptop'

// Layered ribbons make the display readable even on a 50px ornament.
function ribbons(p: Painter, w: number, h: number, id: Notebook) {
  const pro = id === 'mbPro'
  const palette = pro
    ? [0x110e2a, 0x2a155a, 0x701948, 0xb53162, 0xff5c56, 0xffac52, 0xfff3a4]
    : id === 'mbAir'
      ? [0x091860, 0x143aaf, 0x0e76dc, 0x19bcdd, 0x51edeb, 0xacfff5, 0xeafff9]
      : [0x4c177c, 0xac37cf, 0xe85ba1, 0xff958d, 0xffbc52, 0xffea88, 0xfff5c5]
  for (let x = 2; x < w - 2; x++)
    for (let y = 2; y < h - 2; y++) {
      const u = x / w,
        v = y / h
      const line = pro
        ? Math.abs(v - 0.5) + (u < 0.5 ? -1 : 1) * 0.27 * Math.sin(5.6 * u + 0.7)
        : v - 0.29 * Math.sin(5.7 * u + v * 1.8) + u * 0.53
      const strength = pro ? 1 - Math.abs(((line * 4 + 5) % 2) - 1) : (line * 2.5 + 3) % 1
      const j = Math.max(0, Math.min(6, Math.floor(Math.pow(strength, pro ? 2 : 0.87) * 7)))
      p.pixel(x, y, 4, palette[j])
    }
  for (let i = 0; i < 7; i++)
    p.box(w / 2 - 10 + 3 * i, h - 5, 5, 2, 2, 1, [lightBlue, white, rose, mint, gold, lavender, blue][i])
}

export function notebook(p: Painter, id: Notebook, variant: Variant) {
  const { box, panel, pixel, base, low, hi, screen, accent } = p
  const mac = id === 'mbAir' || id === 'mbPro' || id === 'mbNeo'
  const pro = id === 'mbPro',
    air = id === 'mbAir'
  const gaming = id === 'legion' || id === 'zephyrus'
  const large = variant === 'large'
  const w = large ? 64 : gaming ? 60 : pro ? 56 : id === 'mbNeo' ? 48 : 52
  const h = large ? 40 : gaming ? 36 : pro ? 36 : id === 'surfaceLaptop' ? 37 : 33
  const d = Math.round(w * 0.64)
  const thick = air || id === 'xps' ? 2 : pro || gaming ? 5 : 3
  const y = h + 1
  // Lid, display and bezel. A narrow lip over the hinge catches the light.
  panel(0, 0, 0, w, h, 3, 3, low)
  panel(0, 0, 0, w, h - 1, 2, 3, base)
  panel(1, 1, 3, w - 2, h - 1, 1, 2, ink)
  box(2, h, 1, w - 4, 1, 4, ink)
  if (mac) {
    ribbons(p, w, h, id)
    if (id !== 'mbNeo' && variant !== 'wedge' && variant !== 'touch') panel(w / 2 - 4, 1, 5, 8, 3, 1, 1, ink)
    pixel(w / 2, 2, 6, trim)
    for (let n = -4; n <= 4; n++) {
      const l = 1 + Math.floor((4 - Math.abs(n)) * 0.58)
      box(w / 2 - l, h / 2 + n, -1, 2 * l, 1, 1, low)
    }
    box(w / 2 + 2, h / 2 - 5, -1, 2, 2, 1, hi)
  } else {
    screen(2, 2, 4, w - 4, h - 5, gaming ? 'night' : id === 'surfaceLaptop' ? 'ice' : 'sunset')
    if (id === 'thinkpad') box(w / 2 - 5, -1, 0, 10, 3, 4, rubber)
    pixel(w / 2, 1, 4, trim)
    if (id === 'surfaceLaptop')
      for (const a of [-5, 1]) for (const b of [-5, 1]) box(w / 2 + a, h / 2 + b, -1, 4, 4, 1, hi)
    if (id === 'thinkpad') {
      box(w - 16, 5, -1, 12, 2, 1, chrome)
      pixel(w - 9, 4, -1, rose)
    }
    if (id === 'xps') p.disc(w / 2, h / 2, -1, 4, 1, low)
    if (gaming) for (let i = 0; i < 28; i++) box(i + 15, 5 + i * 0.94, -1, 3, 1, 1, i % 4 ? chrome : accent)
  }
  box(0, y, 1, w, thick, d, low)
  box(0, y, 1, w, thick - 1, d, base)
  box(1, y, d, w - 2, 1, 1, hi)
  if (variant === 'wedge') box(0, y + 1, d / 2, w, 1, d / 2 + 1, 0)
  if (mac) box(w / 2 - 5, y, d, 10, 1, 1, low)
  const margin = pro || gaming ? (large ? 9 : 6) : large ? 9 : 3
  const gaps = pro || gaming
  const keys = Math.floor((w - margin * 2) / 3)
  const start = Math.floor((w - (keys * 3 - 1)) / 2)
  const startZ = large ? 7 : 5
  box(start - 1, y, startZ - 1, keys * 3 + 1, 1, 16, gaps ? ink : base)
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < keys; col++) {
      const x = start + col * 3
      const key = gaming
        ? tint(rubber, [blue, lavender, rose, gold, mint][Math.floor((col * 5) / keys)], 0.35)
        : id === 'mbNeo'
          ? hi
          : id === 'xps'
            ? low
            : gaps
              ? inset
              : rubber
      const bar = row === 4 && Math.abs(col - keys / 2) < 3
      box(x, y - 1, startZ + row * 3, bar ? 3 : 2, 1, 2, key)
      if (gaming) pixel(x, y - 1, startZ + row * 3, [blue, lightBlue, lavender, rose][col % 4])
    }
  }
  if (gaps && variant !== 'touch')
    for (const x of [2, w - 5])
      for (let i = 0; i < 15; i++) {
        box(x, y, startZ + i, 3, 1, 1, i % 2 ? low : trim)
        pixel(x + 1, y, startZ + i, ink)
      }
  if (variant === 'touch') {
    box(start, y - 1, startZ, w - 2 * start, 1, 2, ink)
    for (let i = start + 2; i < w - start - 1; i += 3) pixel(i, y - 1, startZ, i % 2 ? blue : rose)
  }
  if (id === 'thinkpad') {
    box(w / 2 - 1, y - 2, startZ + 7, 2, 2, 2, rose)
    box(w / 2 - 7, y - 1, startZ + 16, 14, 1, 2, ink)
    for (const x of [w / 2 - 7, w / 2 + 2]) box(x, y - 1, startZ + 16, 5, 1, 1, rose)
  }
  const pad = pro ? 23 : air ? 19 : id === 'thinkpad' ? 13 : 16
  const padZ = startZ + (id === 'thinkpad' ? 19 : 16)
  const padX = Math.round((w - pad) * 0.5) - (id === 'legion' ? 6 : 0)
  if (id !== 'xps') {
    box(padX, y, padZ, pad, 1, d - padZ - 1, low)
    box(padX + 1, y, padZ + 1, pad - 2, 1, d - padZ - 3, base)
  }
  if (mac) {
    for (const z of [9, 14]) box(0, y + 1, z, 1, 1, 3, ink)
    if (id !== 'mbNeo' && variant !== 'wedge') box(0, y + 1, 3, 1, 1, 4, rubber)
    if (pro) {
      box(w - 1, y + 1, 4, 1, 2, 5, ink)
      box(w - 1, y + 1, 12, 1, 1, 3, ink)
      box(w - 1, y + 2, 18, 1, 1, 9, ink)
      for (const x of [0, w - 1]) box(x, y + thick - 1, 4, 1, 1, 14, rubber)
    }
    pixel(pro ? 0 : w - 1, y + 1, pro ? 20 : 6, ink)
  } else {
    for (const z of [5, 10, 16]) box(0, y + 1, z, 1, 1, 3, ink)
    box(w - 1, y + 1, 7, 1, 1, 5, ink)
  }
  if (gaming) {
    box(0, y, -3, w, thick, 5, rubber)
    for (let i = 2; i < w - 3; i += 2) box(i, y + 1, -3, 1, 2, 1, ink)
    if (id === 'legion')
      for (let i = 0; i < 5; i++)
        box(2 + i * 11, y + 2, d, 11, 1, 1, [lightBlue, blue, lavender, rose, gold][i])
  }
  for (const x of [3, w - 6]) for (const z of [3, d - 5]) box(x, y + thick, z, 3, 1, 3, rubber)
}

type Slate =
  | 'ipad'
  | 'ipadAir'
  | 'ipadPro'
  | 'ipadMini'
  | 'galaxyTab'
  | 'surfacePro'
  | 'paperwhite'
  | 'scribe'
  | 'libra'
  | 'colorsoft'
export function slate(p: Painter, id: Slate, variant: Variant) {
  const { box, panel, base, hi, low, disc, screen, pixel } = p
  const reader = id === 'paperwhite' || id === 'scribe' || id === 'libra' || id === 'colorsoft'
  const landscape = id === 'galaxyTab' || id === 'surfacePro'
  const w = landscape
    ? variant === 'large'
      ? 63
      : 54
    : id === 'ipadMini'
      ? 29
      : id === 'libra' || variant === 'large'
        ? 42
        : id === 'scribe'
          ? 40
          : 36
  const h = landscape ? 36 : id === 'ipadMini' ? 42 : id === 'libra' ? 39 : variant === 'large' ? 55 : 48
  const d = id === 'ipadPro' ? 3 : id === 'surfacePro' ? 6 : 4
  panel(0, 0, 0, w, h, d, 3, base)
  panel(1, 1, d, w - 2, h - 2, 1, 3, ink)
  if (reader) {
    const x0 = id === 'scribe' ? 7 : 3
    const rw = id === 'libra' ? w - 12 : w - x0 - 3
    const rh = id === 'libra' ? h - 6 : h - 9
    box(x0, 3, d + 1, rw, rh, 1, 0xfff4db)
    if (id === 'colorsoft' || id === 'libra') {
      screen(x0 + 2, 5, d + 2, rw - 4, rh - 12, 'sunset')
      box(x0 + 3, rh - 5, d + 2, rw - 6, 2, 1, ink)
      box(x0 + 5, rh - 1, d + 2, rw - 10, 1, 1, trim)
    } else {
      box(x0 + 4, 6, d + 2, rw - 8, 2, 1, rubber)
      for (let i = 0; i < 10; i++)
        box(x0 + 3, 11 + i * 3, d + 2, rw - (i % 4 === 3 ? 13 : 6), 1, 1, i % 3 ? trim : rubber)
    }
    if (id === 'libra') {
      box(w - 8, 3, d, 7, h - 5, 1, base)
      for (const y of [12, 23]) box(w - 6, y, d + 1, 3, 6, 1, low)
    } else box(w / 2 - 4, h - 4, d + 1, 8, 1, 1, chrome)
  } else {
    const border = id === 'ipad' ? 4 : 2
    screen(
      border,
      border,
      d + 1,
      w - 2 * border,
      h - 2 * border,
      id === 'ipadPro' ? 'night' : id === 'ipad' ? 'sunset' : 'ice',
    )
    if (id === 'surfacePro') {
      box(0, h, 0, w, 2, 26, low)
      for (let x = 3; x < w - 3; x += 3) for (let z = 2; z < 15; z += 3) box(x, h - 1, z, 2, 1, 2, rubber)
      box(19, h, 17, 16, 1, 8, base)
      for (let n = 0; n < 18; n++) box(0, h / 2 + n, -1 - n * 0.72, w, 1, 2, hi)
      for (const a of [-4, 1]) for (const b of [-4, 1]) box(w / 2 + a, h / 2 + b, -1, 3, 3, 1, low)
    } else {
      if (id === 'ipadPro') panel(w - 12, 2, -1, 10, 10, 2, 2, low)
      disc(w - 6, 6, -2, 3, 2, ink)
      disc(w - 6, 6, -3, 1, 1, trim)
      if (id === 'galaxyTab') {
        disc(w - 6, 12, -2, 2, 2, ink)
        box(7, 5, -1, w - 20, 3, 1, low)
      }
      if (id === 'ipadAir' || id === 'ipadPro')
        for (let i = 0; i < 3; i++) pixel(w / 2 - 3 + i * 3, h - 4, -1, low)
      for (let i = -3; i <= 3; i++)
        box(
          w / 2 - Math.floor((3 - Math.abs(i)) / 2),
          h / 2 + i,
          -1,
          1 + 2 * Math.floor((3 - Math.abs(i)) / 2),
          1,
          1,
          low,
        )
    }
    box(w / 2 - 4, h - border - 2, d + 2, 8, 1, 1, white)
  }
  if (id === 'scribe' || id === 'ipadPro' || id === 'ipadAir' || id === 'galaxyTab') {
    const length = Math.min(h - 4, 37)
    box(w + 1, 4, 1, 2, length - 3, 2, id === 'scribe' ? trim : white)
    box(w + 1, length + 1, 1, 1, 3, 2, chrome)
    box(w + 1, 6, 1, 2, 1, 2, low)
  }
  box(4, -1, 1, 6, 1, 2, low)
  box(w, 8, 1, 1, 6, 2, hi)
}

export function allInOne({ box, panel, base, low, hi, screen, pixel }: Painter) {
  box(26, 15, -1, 10, 32, 3, low)
  box(17, 45, -4, 28, 2, 16, base)
  panel(0, 0, 1, 62, 40, 4, 2, base)
  panel(0, 0, 5, 62, 35, 1, 2, white)
  screen(2, 2, 6, 58, 31, 'ice')
  pixel(31, 1, 6, ink)
  box(2, 35, 5, 58, 4, 1, hi)
  box(24, 8, 0, 12, 10, 1, low)
  for (const x of [7, 11, 15, 19]) box(x, 33, 0, 2, 1, 1, ink)
}
