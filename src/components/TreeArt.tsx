import { useLayoutEffect, useRef, useState } from 'react'
import { finishes, finishKeys, type Device } from '../lib/devices'
import { tile, tileAt, shapes } from '../lib/atlas'
import { shapeOf } from '../lib/identity'
import { type Camera, type Hanging, type Viewport, project } from '../lib/branches'

type Props = {
  view: Camera
  box: Viewport
  visible: Hanging[]
  count: number
  interactive: boolean
  raised: Set<string>
  distant: boolean
  latest?: string
}
const models = new WeakMap<Device, ReturnType<typeof tileAt>>()
function texture(d: Device) {
  let pos = models.get(d)
  if (!pos) {
    pos = tileAt(shapes.indexOf(shapeOf(d)) * finishKeys.length + finishKeys.indexOf(d.finish))
    models.set(d, pos)
  }
  return pos
}

function usePicture(path: string, enabled: boolean) {
  const [ready, setReady] = useState<HTMLImageElement>()
  useLayoutEffect(() => {
    if (!enabled || ready) return
    const image = new Image()
    image.onload = () => setReady(image)
    image.src = path
    return () => {
      image.onload = null
    }
  }, [enabled, path, ready])
  return ready
}

// Draw the visible part of the world only. Even a forest-sized canvas would
// exceed device limits if it were sized to the whole zoomed illustration.
export function TreeArt({ view, box, visible, count, interactive, raised, latest, distant }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tree = useRef<HTMLImageElement>(null)
  const detail = usePicture('/branches.png', view.scale > 4)
  const sheet = usePicture('/ornaments.png', !interactive && !distant && count > 0)
  const { x, y } = project({ x: 0, y: 0 }, view, box)
  const width = view.scale * 232,
    height = view.scale * 288
  useLayoutEffect(() => {
    const element = canvas.current!
    const density = Math.min(2, devicePixelRatio || 1, Math.sqrt(12_000_000 / (box.width * box.height)))
    const w = Math.round(box.width * density),
      h = Math.round(box.height * density)
    if (element.width !== w || element.height !== h) {
      element.width = w
      element.height = h
    }
    const ctx = element.getContext('2d')!
    ctx.setTransform(density, 0, 0, density, 0, 0)
    ctx.clearRect(0, 0, box.width, box.height)
    ctx.imageSmoothingEnabled = false
    function render() {
      if (!ctx) return
      if (tree.current?.naturalWidth && (count > 14 || view.scale > 4)) {
        ctx.save()
        // Only layer the fir canopy. The star and the parcels keep their light.
        ctx.beginPath()
        ctx.rect(x, y + view.scale * 45, width, view.scale * 192)
        ctx.clip()
        ctx.drawImage(tree.current, x, y, width, height)
        ctx.save()
        ctx.globalCompositeOperation = 'source-atop'
        if (detail && view.scale > 4) {
          const pattern = ctx.createPattern(detail, 'repeat')
          if (pattern)
            for (const level of [4, 12, 36, 108]) {
              if (view.scale <= level) break
              const k = view.scale / level
              ctx.save()
              ctx.globalAlpha = Math.min(1, (k - 1) * 1.8)
              ctx.translate(x, y)
              ctx.scale(k, k)
              ctx.fillStyle = pattern
              ctx.fillRect(-x / k, -y / k, box.width / k, box.height / k)
              ctx.restore()
            }
        }
        ctx.globalAlpha = distant ? 0.16 : Math.min(0.31, Math.max(0, (count - 9) / 160))
        ctx.fillStyle = '#02182a'
        ctx.fillRect(0, 0, box.width, box.height)
        ctx.restore()
        ctx.restore()
      }
      if (interactive) return
      for (const item of visible) {
        const { device } = item
        if (raised.has(device.id)) continue
        const size = item.size * view.scale
        const px = Math.round(x + item.x * view.scale),
          py = Math.round(y + item.y * view.scale)
        if (!distant && size >= 10 && sheet) {
          const { x: u, y: v } = texture(device)
          const a = Math.round(size)
          ctx.drawImage(sheet, u, v, tile, tile, Math.round(px - a / 2), Math.round(py - a / 2), a, a)
        } else {
          // A single finish-colored light per distant gift. Sparse highlights
          // leave the original painted lights and snowy fir needles visible.
          const bright = item.slot % 11 === 0
          const r = Math.max(1, Math.round(Math.min(6, size * (bright ? 0.32 : 0.2))))
          const l = px - Math.floor(r / 2),
            t = py - Math.floor(r / 2)
          const color = finishes[device.finish][1]
          ctx.globalAlpha = bright ? 0.97 : 0.51
          ctx.fillStyle = color
          ctx.fillRect(l, t, r, r)
          if (bright) {
            ctx.globalAlpha = 0.15
            ctx.fillRect(l - r, t - r, 3 * r, 3 * r)
            ctx.globalAlpha = 0.88
            ctx.fillStyle = '#fff9ca'
            ctx.fillRect(l, t, Math.ceil(r / 2), Math.ceil(r / 2))
          }
          ctx.globalAlpha = 1
        }
        if (device.id === latest && size < 35) {
          ctx.strokeStyle = '#ffdc5d'
          ctx.lineWidth = 2
          const half = Math.ceil(size / 2) + 3
          ctx.strokeRect(px - half, py - half, 2 * half, 2 * half)
        }
      }
    }
    render()
    const img = tree.current
    img?.addEventListener('load', render)
    return () => img?.removeEventListener('load', render)
  }, [view, box, detail, sheet, interactive, distant, visible, count, raised, latest, x, y, width, height])
  return (
    <>
      <div className="canopy" style={{ left: x, top: y, width, height }}>
        <img className="tree" ref={tree} src="/tree.png" alt="" draggable="false" />
        <img className="star" src="/star.png" alt="" draggable="false" />
        {view.scale <= 5 &&
          [
            [104, 56],
            [86, 90],
            [145, 116],
            [57, 158],
            [124, 156],
            [191, 186],
            [108, 219],
            [39, 225],
            [160, 227],
          ].map(([cx, cy], i) => (
            <i
              key={i}
              className="twinkle"
              style={{ left: cx / 2.32 + '%', top: cy / 2.88 + '%', animationDelay: -i * 1.7 + 's' }}
            />
          ))}
      </div>
      <canvas className="canopy-art" aria-hidden="true" ref={canvas} />
    </>
  )
}
