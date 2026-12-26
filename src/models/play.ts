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
} from './paint'
import type { Variant } from '../lib/identity'
import { consoleModel, controller, vr } from './gaming'
import { tint } from './voxel'

type Portable =
  | 'switch2'
  | 'switchLite'
  | 'switchOled'
  | 'switchOne'
  | 'deckOled'
  | 'steamDeck'
  | 'ally'
  | 'legionGo'
  | 'portal'
function stick({ disc, pixel }: Painter, x: number, y: number, z: number, edge = ink) {
  disc(x, y, z, 3, 1, edge)
  disc(x, y, z + 1, 2, 2, rubber)
  disc(x, y, z + 3, 2, 1, inset)
  pixel(x - 1, y - 1, z + 3, trim)
}
function four({ disc }: Painter, x: number, y: number, z: number, distance = 3, colored = false) {
  for (const [dx, dy, c] of [
    [0, -1, gold],
    [1, 0, rose],
    [0, 1, mint],
    [-1, 0, blue],
  ]) {
    const X = x + dx * distance,
      Y = y + dy * distance
    disc(X, Y, z, 1, 1, rubber)
    if (colored) disc(X, Y, z + 1, 1, 1, c)
  }
}

export function portable(p: Painter, id: Portable, variant: Variant) {
  const { box, panel, pixel, screen, disc, base, low, hi, finish, plus } = p
  const sw = id.startsWith('switch'),
    lite = id === 'switchLite',
    two = id === 'switch2',
    portal = id === 'portal'
  const deck = id === 'steamDeck' || id === 'deckOled',
    oled = id === 'deckOled' || id === 'switchOled' || variant === 'oled'
  const w = lite ? 53 : sw ? 62 : 70,
    h = lite ? 25 : id === 'legionGo' ? 34 : portal ? 28 : sw ? 29 : 31
  const edge = sw ? 10 : portal ? 14 : deck ? 16 : 13
  const bezel = id === 'switchOne' && !oled ? 3 : lite ? 2 : sw ? 2 : 1
  panel(0, 0, 0, w, h, 6, 6, lite ? base : ink)
  box(edge, 0, 1, w - 2 * edge, h, 5, lite ? base : ink)
  const n = edge + bezel
  box(n - 1, bezel, 6, w - 2 * n + 2, h - 2 * bezel, 1, rubber)
  screen(
    n,
    bezel + 1,
    7,
    w - 2 * n,
    h - 2 * bezel - 2,
    deck || lite ? 'sunset' : two || id === 'ally' ? 'night' : 'ice',
  )
  for (const right of [false, true]) {
    const x = right ? w - edge : 0,
      sign = right ? 1 : -1
    const ex = right ? w - edge : edge - 1
    const center = right ? w - 6 : 5
    const accent = right ? (two ? 0xff6638 : rose) : blue
    const shell = id === 'switchOne' && finish === 'ice' && right && !oled ? rose : base
    panel(x, 0, -1, edge, h, 8, sw ? 5 : 6, shell)
    box(right ? x : x + edge - 5, 0, -1, 5, h, 8, shell)
    if (!sw) {
      for (let y = 0; y < (portal ? 20 : 15); y++) {
        const dx = Math.round(((portal ? 4 : 2) * y) / 15)
        const ww = 12 - Math.round((y / 20) ** 2 * 5)
        box(center + dx * sign - ww / 2, 16 + y, -5, ww, 1, 11, low)
        box(center + dx * sign - ww / 2, 16 + y, 1, ww, 1, 6, base)
      }
    }
    box(x + 2, -1, -2, edge - 3, 2, 4, rubber)
    box(x + 3, 3, -3, edge - 6, h - 8, 2, low)
    if (sw && !lite) box(ex, 1, 1, 1, h - 2, 7, two ? accent : ink)
    const ring = two || id === 'legionGo' ? accent : deck && oled ? 0xff6b20 : ink
    if (deck) {
      stick(p, center - sign * 6, 7, 7, ring)
      if (right) four(p, center + 1, 9, 7, 2)
      else plus(center - 1, 9, 7, ink, 1)
      panel(x + 3, 16, 7, 10, 10, 1, 2, rubber)
      box(x + 4, 17, 8, 8, 8, 1, inset)
      for (let k = 0; k < 4; k++) box(x + 3 + k * 3, 28, 7, 1, 2, 1, ink)
    } else {
      const y = right || portal ? h - 10 : 8
      stick(p, portal ? center - sign * 4 : center, y, 7, ring)
      const buttons = portal ? 9 : right ? 8 : h - 10
      if (right || (sw && !lite)) four(p, center, buttons, 7, 3, !sw)
      else plus(center, buttons, 7, ink, 1)
      if (id === 'ally') for (let k = 0; k < 3; k++) box(x + 4, 25 + k * 2, 7, 6, 1, 1, trim)
      if (id === 'legionGo' && right) panel(x + 2, 27, 7, 9, 5, 1, 1, rubber)
    }
    if (!deck) pixel(center, h - 4, 7, hi)
  }
  if (sw) {
    if (oled) box(edge + 1, 8, 0, w - 2 * edge - 2, h - 9, 1, inset)
    else if (two) {
      box(edge + 3, 4, 0, w - 2 * edge - 6, h - 7, 1, trim)
      box(edge + 6, 4, 0, w - 2 * edge - 12, h - 10, 1, rubber)
    } else if (!lite) box(edge + 2, 5, 0, 7, h - 6, 1, inset)
    else box(edge, 1, 0, w - 2 * edge, h - 2, 1, base)
    for (let i = 0; i < 5; i++) box(w / 2 - 5 + 2 * i, 0, 2, 1, 1, 3, inset)
  } else {
    box(edge, 0, 0, w - 2 * edge, h, 1, low)
    for (let x = edge + 3; x < w - edge - 3; x += 2) box(x, 4, 0, 1, 7, 1, rubber)
    disc(w / 2, h * 0.64, -1, 4, 1, inset)
    if (oled) box(w / 2 + 8, -1, 1, 5, 1, 3, 0xff6638)
  }
}

export function classicHandheld(p: Painter) {
  const { box, panel, base, hi, screen, disc, pixel, plus } = p
  panel(0, 0, 0, 29, 48, 8, 4, base)
  panel(2, 2, 8, 25, 23, 1, 3, rubber)
  screen(5, 5, 9, 19, 16, 'ice')
  pixel(3, 9, 9, rose)
  box(11, 22, 9, 7, 1, 1, chrome)
  plus(7, 33, 8)
  for (const [x, y] of [
    [19, 34],
    [24, 31],
  ])
    disc(x, y, 8, 2, 2, ink)
  for (const x of [10, 16]) box(x, 41, 8, 4, 1, 2, rubber)
  for (let i = 0; i < 4; i++) box(20 + i * 2, 39 + i, 8, 1, 4, 1, hi)
  box(3, 3, -1, 23, 13, 2, inset)
  box(5, 25, -1, 19, 16, 1, hi)
}

export function playStation(p: Painter, id: 'ps5' | 'ps5Pro' | 'ps5Slim', variant: Variant) {
  const { box, base, low, hi, panel } = p
  consoleModel(p)
  const digital = variant === 'digital' || (!variant && id === 'ps5Pro')
  if (digital) box(18, 23, 0, 6, 26, 32, 0)
  for (let z = 0; z < 30; z++) {
    for (const x of [0, 14]) {
      if (id === 'ps5') box(x, 16, z, 4, 1, 1, base)
      if (id === 'ps5Slim') box(x, 17, z, 4, 1, 1, ink)
      if (id === 'ps5Pro') {
        box(x, 15, z, 4, 9, 1, ink)
        for (let i = 0; i < 3; i++) box(x - 1, 15 + i * 3, z, 6, 1, 1, inset)
      }
    }
  }
  if (id === 'ps5Pro') box(0, 47, -2, 20, 4, 34, 0)
  if (id === 'ps5Slim') {
    box(0, 47, -2, 20, 4, 34, 0)
    for (const x of [1, 14]) panel(x, 46, 1, 3, 3, 25, 1, low)
    box(0, -1, 0, 18, 4, 30, 0)
    box(0, 3, 0, 4, 1, 30, hi)
    box(14, 3, 0, 4, 1, 30, hi)
  }
}

export function xbox({ box, disc, pixel, base, low, hi }: Painter, x: boolean) {
  if (x) {
    box(0, 0, 0, 26, 53, 26, base)
    box(1, 0, 1, 24, 1, 24, low)
    for (let i = 2; i < 25; i += 3)
      for (let j = 2; j < 25; j += 3)
        box(i, 0, j, 2, 1, 2, Math.hypot(i - 13, j - 13) < 10 ? tint(mint, ink, 0.32) : rubber)
    box(3, 53, 3, 20, 2, 20, ink)
    box(3, 30, 26, 1, 18, 1, ink)
    box(21, 42, 26, 2, 4, 1, ink)
    disc(4, 5, 26, 2, 1, ink)
    pixel(4, 5, 27, white)
    for (const y of [6, 37]) for (let i = 1; i < 25; i += 2) box(i, y, 0, 1, 9, 1, ink)
    for (const i of [4, 10, 15, 20]) box(i, 27, 0, 3, 2, 1, ink)
    box(25, 0, 0, 1, 51, 1, hi)
  } else {
    box(0, 0, 0, 27, 46, 12, base)
    disc(13, 13, 12, 12, 1, ink)
    for (let x = 3; x < 25; x += 2)
      for (let y = 3; y < 25; y += 2) if (Math.hypot(x - 13, y - 13) < 11) pixel(x, y, 13, inset)
    for (let i = 2; i < 45; i += 2) for (let z = 2; z < 11; z += 2) pixel(26, i, z, low)
    box(0, 36, 5, 1, 5, 2, rubber)
    box(0, 4, 4, 1, 3, 3, ink)
    box(2, 45, 1, 23, 2, 10, low)
  }
}

export function gamepad(p: Painter, id: 'dualsense' | 'xboxPad' | 'proPad') {
  const { box, base, panel, low, hi, disc, pixel, plus } = p
  if (id === 'dualsense') {
    controller(p)
    panel(16, 4, 14, 18, 9, 1, 2, hi)
    box(16, 13, 14, 18, 1, 1, blue)
    for (const x of [4, 40]) box(x, 24, 17, 5, 1, 1, low)
    return
  }
  const xboxPad = id === 'xboxPad'
  panel(0, 0, 0, 50, 21, 11, 9, low)
  panel(0, 0, 3, 50, 20, 9, 8, base)
  for (const side of [-1, 1]) {
    const x = 25 + side * 16
    box(x - 5, -1, 0, 10, 3, 4, rubber)
    for (let y = 1; y <= 25; y++) {
      const w = Math.round(15 - y * 0.22 - Math.max(0, y - 22))
      box(x - w / 2 + side * y * 0.17, y + 5, 0, w, 1, 10, low)
      box(x - w / 2 + side * y * 0.17, y + 5, 5, w, 1, 7, xboxPad ? base : rubber)
    }
    box(x - 5, 7, 11, 11, 8, 1, base)
    box(22 + side * 5, 11, 12, 5, 2, 1, inset)
  }
  stick(p, 10, 9, 12)
  stick(p, 32, 18, 12)
  if (xboxPad) disc(18, 18, 12, 5, 1, low)
  plus(18, 18, 13)
  four(p, 40, 9, 12, 4, xboxPad)
  disc(25, 5, 12, 3, 1, ink)
  pixel(25, 5, 13, xboxPad ? white : mint)
  box(20, 4, -1, 10, 10, 1, low)
  box(23, 0, 4, 4, 1, 2, ink)
}

export function headset(p: Painter, id: 'quest3' | 'quest3s' | 'vision') {
  const { box, panel, disc, base, hi, low, pixel } = p
  vr(p)
  if (id === 'vision') {
    panel(0, 0, 29, 44, 24, 2, 7, chrome)
    panel(1, 1, 31, 42, 22, 3, 7, ink)
    for (let i = 0; i < 9; i++)
      panel(3 + i, 3 + i / 2, 34, 38 - i * 2, 17 - i, 1, 5, tint(0x29305f, 0x837cf2, i / 10))
    box(11, 4, 35, 18, 1, 1, lightBlue)
    box(36, -1, 22, 5, 2, 4, hi)
    for (let n = 0; n < 10; n++) box(4 + 4 * n, 7, -16, 2, 10, 1, chrome)
  } else {
    box(0, 0, 30, 44, 24, 6, 0)
    panel(0, 0, 30, 44, 24, 2, 7, base)
    if (id === 'quest3') {
      for (const x of [9, 22, 35]) {
        panel(x - 2, 5, 32, 5, 14, 1, 2, ink)
        for (const y of [8, 15]) disc(x, y, 33, 1, 1, trim)
        pixel(x, 9, 34, lightBlue)
      }
    } else {
      for (const x of [8, 35])
        for (const [dx, dy] of [
          [0, 4],
          [-3, -2],
          [3, -2],
        ]) {
          disc(x + dx, 11 + dy, 32, 2, 1, rubber)
          pixel(x + dx, 11 + dy, 33, blue)
        }
      box(20, 11, 32, 4, 2, 1, low)
    }
  }
}
