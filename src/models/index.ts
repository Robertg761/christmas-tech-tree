import { sculpt, type Mesh } from './voxel'
import { paint, type Painter } from './paint'
import type { Finish, Kind } from '../lib/devices'
import { desktop, display, gpu, keyboard, laptop, mobile, mouse } from './computers'
import { controller, consoleModel, drone, handheld, other, vr } from './gaming'
import { minipc, cpu, ram, ssd, printer } from './hardware'
import { camera, earbuds, headphones, microphone, speaker, watch } from './accessories'

import { kindOf, type Variant } from '../lib/identity'
import { isProduct, type Shape } from '../lib/products'
import { canFold, foldingModel, phone, type Folding } from './phones'
import { allInOne, notebook, slate } from './notebooks'
import { portable, classicHandheld, playStation, xbox, gamepad, headset } from './play'
import { wrist, glasses, ring, tracker } from './wear'
import { cans, buds, smartSpeaker, bluetooth } from './audio'
import { smallComputer, board, pointer, pad, graphics, drive, battery, maker, miniDrone, photo } from './gear'

const build: Record<Kind, (p: Painter) => void> = {
  phone: (p) => mobile(p, 'phone'),
  tablet: (p) => mobile(p, 'tablet'),
  ereader: (p) => mobile(p, 'ereader'),
  laptop,
  desktop,
  display,
  keyboard,
  mouse,
  gpu,
  minipc,
  cpu,
  ram,
  ssd,
  printer,
  console: consoleModel,
  handheld,
  controller,
  vr,
  drone,
  other,
  camera,
  earbuds,
  headphones,
  watch,
  speaker,
  microphone,
  glasses: (p) => glasses(p, false),
  ring: (p) => ring(p, false),
  tracker: (p) => tracker(p, false),
  keypad: (p) => pad(p, false),
  powerbank: (p) => battery(p, false),
}

function draw(p: Painter, shape: Exclude<Shape, Folding>, variant: Variant) {
  if (!isProduct(shape)) {
    if (shape === 'keyboard' && variant) return board(p, shape, variant)
    if (shape === 'display' && variant === 'wide') {
      display(p)
      p.box(-5, 6, 4, 70, 31, 4, p.base)
      p.box(0, 0, 3, 60, 6, 5, 0)
      p.screen(-3, 8, 8, 66, 27, 'ice')
      return
    }
    return build[shape](p)
  }
  switch (shape) {
    case 'iAir':
    case 'iMax':
    case 'iPro':
    case 'iPlus':
    case 'iMini':
    case 'iSE':
    case 'iE':
    case 'iBase':
    case 'sUltra':
    case 'sGalaxy':
    case 'aGalaxy':
    case 'pixelXL':
    case 'pixelPro':
    case 'pixelPhone':
    case 'nothing':
    case 'onePlus':
      return phone(p, shape, variant)
    case 'mbAir':
    case 'mbPro':
    case 'mbNeo':
    case 'thinkpad':
    case 'xps':
    case 'zephyrus':
    case 'legion':
    case 'surfaceLaptop':
      return notebook(p, shape, variant)
    case 'ipad':
    case 'ipadAir':
    case 'ipadPro':
    case 'ipadMini':
    case 'galaxyTab':
    case 'surfacePro':
    case 'paperwhite':
    case 'scribe':
    case 'libra':
    case 'colorsoft':
      return slate(p, shape, variant)
    case 'switch2':
    case 'switchLite':
    case 'switchOled':
    case 'switchOne':
    case 'deckOled':
    case 'steamDeck':
    case 'ally':
    case 'legionGo':
    case 'portal':
      return portable(p, shape, variant)
    case 'ps5':
    case 'ps5Slim':
    case 'ps5Pro':
      return playStation(p, shape, variant)
    case 'dualsense':
    case 'xboxPad':
    case 'proPad':
      return gamepad(p, shape)
    case 'quest3':
    case 'quest3s':
    case 'vision':
      return headset(p, shape)
    case 'airMax':
    case 'sonyXM':
    case 'boseQC':
    case 'beats':
    case 'arctis':
      return cans(p, shape)
    case 'airPro':
    case 'airBuds':
    case 'galaxyBuds':
    case 'pixelBuds':
      return buds(p, shape)
    case 'appleWatch':
    case 'watchSE':
    case 'watchUltra':
    case 'fenix':
    case 'galaxyWatch':
    case 'pixelWatch':
    case 'fitbit':
      return wrist(p, shape)
    case 'keychron':
    case 'magicKeys':
    case 'wooting':
      return board(p, shape, variant)
    case 'macStudio':
    case 'macMini':
    case 'steamMachine':
      return smallComputer(p, shape)
    case 'mxMaster':
    case 'g502':
    case 'superlight':
      return pointer(p, shape)
    case 'hero':
    case 'insta360':
    case 'instax':
    case 'x100':
    case 'alpha':
    case 'osmo':
      return photo(p, shape)
    case 'imac':
      return allInOne(p)
    case 'gameBoy':
      return classicHandheld(p)
    case 'seriesX':
    case 'seriesS':
      return xbox(p, shape === 'seriesX')
    case 'homeMini':
    case 'echoDot':
      return smartSpeaker(p, shape === 'homeMini')
    case 'jblFlip':
    case 'jblCharge':
      return bluetooth(p, shape === 'jblCharge')
    case 'rayBan':
      return glasses(p, true)
    case 'oura':
      return ring(p, true)
    case 'airTag':
      return tracker(p, true)
    case 'streamDeck':
      return pad(p, true)
    case 'rtx':
    case 'radeon':
      return graphics(p, shape === 'rtx')
    case 'samsungT':
      return drive(p)
    case 'anker':
      return battery(p, true)
    case 'bambuA':
    case 'bambuP':
      return maker(p, shape === 'bambuA')
    case 'djiMini':
      return miniDrone(p)
    default: {
      const unhandled: never = shape
      throw new Error('Missing model for ' + unhandled)
    }
  }
}
const cache = new Map<string, Mesh>()
export function model(shape: Shape, finish: Finish, variant: Variant = '') {
  const key = shape + '-' + finish + '-' + variant
  let mesh = cache.get(key)
  if (!mesh) {
    mesh = canFold(shape)
      ? foldingModel(shape, finish)
      : sculpt((pen) => draw(paint(pen, finish), shape, variant))
    // Leave some breathing room around the smaller physical sizes.
    if (['iMini', 'ipadMini', 'switchLite', 'watchSE', 'mbNeo', 'iSE'].includes(shape)) mesh.radius *= 1.12
    else if (['mbPro', 'mbAir', 'ipadAir', 'ipadPro', 'galaxyTab'].includes(shape) && variant !== 'large')
      mesh.radius *= 1.075
    if (cache.size >= 36) cache.delete(cache.keys().next().value!)
    cache.set(key, mesh)
  }
  return mesh
}

const orientation: Partial<Record<Shape, [number, number, number]>> = {
  duo: [-0.31, 0.37, -0.12],
  pixelFold: [0.38, 0.31, 0.12],
  galaxyFold: [-0.35, 0.33, -0.13],
  surfaceDuo: [0.32, 0.27, 0.15],
  galaxyFlip: [-0.65, 0.25, 0.16],
  razr: [0.55, 0.31, -0.12],
  n3ds: [0.42, 0.31, -0.07],
  mbAir: [0.48, 0.39, 0.035],
  mbPro: [-0.48, 0.4, -0.04],
  mbNeo: [0.36, 0.4, 0.02],
  surfacePro: [0.45, 0.29, 0],
  galaxyTab: [-0.36, 0.16, -0.08],
  ring: [-0.56, 0.52, -0.1],
  tracker: [0.5, 0.3, -0.25],
  keypad: [-0.53, 0.46, 0.14],
  glasses: [0.38, 0.3, -0.22],
  homeMini: [-0.43, 0.54, 0],
  echoDot: [-0.38, 0.36, 0.02],
  streamDeck: [0.35, 0.35, -0.15],
  seriesX: [-0.56, 0.39, 0],
  seriesS: [-0.49, 0.27, 0],
  laptop: [0.43, 0.33, 0.02],
  headphones: [-0.55, 0.21, 0.18],
  handheld: [0.25, 0.22, -0.15],
  camera: [-0.52, 0.28, 0.07],
  phone: [-0.47, 0.18, 0.24],
  keyboard: [-0.24, 0.83, 0.05],
  controller: [0.27, 0.27, -0.18],
  watch: [0.42, 0.23, -0.24],
  mouse: [0.55, 0.98, 0.06],
  desktop: [0.74, 0.3, 0],
  console: [-0.61, 0.27, 0],
  drone: [-0.45, 0.59, 0],
  minipc: [0.58, 0.45, 0.02],
  cpu: [-0.55, 0.48, 0.39],
  ram: [0.28, 0.37, -0.24],
  ssd: [-0.25, 0.45, 0.4],
  printer: [-0.5, 0.29, 0],
  gpu: [0.3, 0.32, -0.18],
  tablet: [0.46, 0.18, -0.15],
}
export function angle(shape: Shape) {
  const kind = kindOf(shape)
  // The camera array is the most identifiable side of a slab phone.
  const [yaw, pitch, roll] = orientation[shape] ??
    (kind === 'phone' ? [Math.PI - 0.45, 0.24, -0.19] : orientation[kind]) ?? [-0.42, 0.22, 0.04]
  return { yaw, pitch, roll }
}
