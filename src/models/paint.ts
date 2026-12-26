import { finishes, type Finish } from '../lib/devices'
import { rgb, tint, type Pen } from './voxel'

export const ink = 0x12142b,
  rubber = 0x24243e,
  inset = 0x353853,
  trim = 0x636d8f
export const chrome = 0xbccae4,
  white = 0xf6fbff,
  lightBlue = 0x87eeff,
  gold = 0xffbd39
export const rose = 0xff455c,
  blue = 0x2bbff9,
  mint = 0x44efaa,
  lavender = 0xb487ff
export function paint(pen: Pen, finish: Finish) {
  const base = rgb(finishes[finish][1])
  const low = tint(base, ink, 0.4),
    hi = tint(base, white, 0.5)
  const contrast = finish === 'graphite' || finish === 'forest' ? chrome : ink
  const accent = finish === 'pearl' || finish === 'silver' ? blue : base
  const { box, pixel } = pen
  function plus(x: number, y: number, z: number, c = rubber, size = 2) {
    box(x - 1, y - size - 1, z, 3, 3 + size * 2, 2, c)
    box(x - size - 1, y - 1, z, 3 + size * 2, 3, 2, c)
    pixel(x, y, z + 2, inset)
  }
  // Tiny original wallpapers. Each screen pixel is a colored voxel, so it
  // stays part of the device as the camera moves.
  function screen(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    theme: 'sunset' | 'ice' | 'night' = 'sunset',
  ) {
    const sky =
      theme === 'sunset'
        ? [0x342578, 0x6945c5, 0xaf5ddd, 0xed70c5, 0xff8599, 0xffb675, 0xffcf89]
        : theme === 'ice'
          ? [0x112459, 0x103e93, 0x186cbd, 0x1ba2cd, 0x35cae5, 0x64eed4, 0xaffbc9]
          : [0x24104e, 0x3c1974, 0x6c36dc, 0x904bf4, 0xbd6cfa, 0xdb79fc, 0xffa1fb]
    const light = theme === 'ice' ? 0x80edff : 0xffc5ad
    const horizon = Math.round(h * 0.735)
    for (let j = 0; j < h; j++) {
      const k = Math.floor((j / horizon) * 7)
      box(x, y + j, z, w, 1, 1, j >= horizon ? tint(sky[2], ink, 0.3) : sky[k])
    }
    const sun = Math.round(w * 0.61),
      r = Math.max(2.5, Math.min(w, h) * 0.2)
    for (let i = 0; i < w; i++) {
      const u = i / w
      const ridge = Math.round(
        horizon - h * (0.14 + 0.08 * Math.sin(13 * u) + 0.08 * Math.sin(22 * u) + (i % 4) * 0.016),
      )
      for (let j = 0; j < h; j++) {
        const d = Math.hypot(i - sun, j - h * 0.45)
        if (d < r) pixel(x + i, y + j, z, j > h * 0.44 && j % 3 === 0 ? light : 0xfff9c7)
        if (j >= ridge && j <= horizon) pixel(x + i, y + j, z, tint(sky[0], 0x120d34, 0.28))
        if (j > horizon && (i + j * 12) % 9 < 3 && Math.abs(i - sun) < r * ((j % 3) + 1) * 0.7)
          pixel(x + i, y + j, z, light)
      }
      const shore = Math.min(
        h,
        Math.round(h * (0.45 + Math.sin(u * Math.PI) * 0.83 + 0.07 * Math.sin(44 * u))),
      )
      if (shore < h) box(x + i, y + shore, z, 1, h - shore, 1, ink)
    }
    for (let i = 0; i < Math.ceil(w / 6); i++)
      pixel(x + ((i * 13 + 2) % w), y + ((i * 3 + 1) % Math.max(2, Math.floor(h * 0.3))), z, white)
  }
  const indicator = (x: number, y: number, z: number) => {
    box(x, y, z, 2, 2, 1, mint)
    pixel(x, y, z, white)
  }
  return { ...pen, base, low, hi, contrast, accent, finish, plus, screen, indicator }
}
export type Painter = ReturnType<typeof paint>
