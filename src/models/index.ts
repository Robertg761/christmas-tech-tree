import { sculpt, type Mesh } from './voxel'
import { paint, type Painter } from './paint'
import type { Finish, Kind } from '../lib/devices'
import { desktop, display, gpu, keyboard, laptop, mobile, mouse } from './computers'
import { controller, consoleModel, drone, handheld, other, vr } from './gaming'
import { minipc, cpu, ram, ssd, printer } from './hardware'
import { camera, earbuds, headphones, microphone, speaker, watch } from './accessories'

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
}
const cache = new Map<string, Mesh>()
export function model(kind: Kind, finish: Finish) {
  const key = kind + '-' + finish
  let mesh = cache.get(key)
  if (!mesh) {
    mesh = sculpt((pen) => build[kind](paint(pen, finish)))
    if (cache.size >= 36) cache.delete(cache.keys().next().value!)
    cache.set(key, mesh)
  }
  return mesh
}

const orientation: Partial<Record<Kind, [number, number, number]>> = {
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
export function angle(kind: Kind) {
  const [yaw, pitch, roll] = orientation[kind] ?? [-0.42, 0.22, 0.04]
  return { yaw, pitch, roll }
}
