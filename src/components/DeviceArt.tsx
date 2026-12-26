import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { RotateCcw, Move3D, BookOpen, Book } from 'lucide-react'
import { angle, model } from '../models'
import { renderer, framing, type View } from '../models/renderer'
import { shapeOf, formFactor, modelName, type Look } from '../lib/identity'
import { canFold } from '../models/phones'
import { Icon } from './Icon'

export function Sprite({
  device,
  resolution = 72,
  interactive = false,
}: {
  device: Look
  resolution?: number
  interactive?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { finish } = device
  const shape = shapeOf(device)
  const variant = formFactor(device, shape)
  useLayoutEffect(() => {
    const mesh = model(shape, finish, variant)
    const view = angle(shape)
    const canvas = ref.current!
    const draw = renderer(canvas.getContext('2d')!)
    const home = { ...view, zoom: framing(mesh, view.yaw, view.pitch, view.roll) }
    draw(mesh, home)
    const button = canvas.closest('button')
    if (!interactive || !button) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let amount = 0,
      target = 0,
      frame = 0
    function animate() {
      amount += (target - amount) * 0.16
      if (Math.abs(amount - target) < 0.003) amount = target
      draw(mesh, {
        yaw: home.yaw * (1 - amount * (home.yaw > 2 ? 0.85 : 1.44)),
        fold: mesh.hinge ? mesh.hinge.rest * (1 - 0.76 * amount) : undefined,
        pitch: home.pitch + 0.1 * amount,
        roll: home.roll * (1 - amount),
        zoom: home.zoom * (1 - 0.06 * amount),
      })
      frame = amount === target ? 0 : requestAnimationFrame(animate)
    }
    function hover(e: globalThis.PointerEvent) {
      if (e.pointerType === 'touch') return
      target = e.type === 'pointerenter' && !reduce.matches ? 1 : 0
      if (!frame && target !== amount) frame = requestAnimationFrame(animate)
    }
    if (button.matches(':hover') && !reduce.matches && matchMedia('(hover:hover)').matches) {
      target = 1
      frame = requestAnimationFrame(animate)
    }
    button.addEventListener('pointerenter', hover)
    button.addEventListener('pointerleave', hover)
    return () => {
      cancelAnimationFrame(frame)
      button?.removeEventListener('pointerenter', hover)
      button?.removeEventListener('pointerleave', hover)
    }
  }, [shape, finish, variant, resolution, interactive])
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      data-model={shape}
      data-variant={variant}
      width={resolution}
      height={resolution}
      className="sprite"
    />
  )
}
export function ModelViewer({ device, small = false }: { device: Look; small?: boolean }) {
  const { finish } = device
  const shape = shapeOf(device)
  const variant = formFactor(device, shape)
  const ref = useRef<HTMLCanvasElement>(null)
  const start = useRef<View>({ ...angle(shape), zoom: 1 })
  const view = useRef({ ...start.current })
  const draw = useRef(() => {})
  const drag = useRef(new Map<number, { x: number; y: number }>())
  const [grabbing, setGrabbing] = useState(false)
  const [spin, setSpin] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [closed, setClosed] = useState(false)
  const hinge = useRef<number | undefined>(undefined)
  const previousShape = useRef(shape)
  const resolution = small ? 164 : 264
  function scale(factor: number) {
    const z = Math.max(0.65, Math.min(1.65, view.current.zoom * factor))
    view.current.zoom = z
    setZoom(z)
    draw.current()
  }
  function turn(dx: number, dy: number) {
    view.current.yaw += dx
    view.current.pitch = Math.min(1.54, Math.max(-1.54, view.current.pitch + dy))
    draw.current()
  }
  function reset() {
    setSpin(false)
    setClosed(false)
    view.current = { ...start.current }
    setZoom(1)
    draw.current()
  }
  useLayoutEffect(() => {
    if (shape !== previousShape.current) {
      start.current = { ...angle(shape), zoom: 1 }
      view.current = { ...start.current }
      setZoom(1)
      setClosed(false)
      previousShape.current = shape
    }
    const mesh = model(shape, finish, variant)
    hinge.current = mesh.hinge?.rest
    const paint = renderer(ref.current!.getContext('2d')!)
    draw.current = () => paint(mesh, view.current)
    draw.current()
  }, [shape, variant, finish, resolution])
  useEffect(() => {
    const rest = hinge.current
    if (rest === undefined) return
    const from = view.current.fold ?? rest
    const to = closed ? 1 : rest
    if (from === to) return
    const started = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let id = 0
    function animate(time: number) {
      const t = reduced ? 1 : Math.max(0, Math.min(1, (time - started) / 590))
      view.current.fold = from + (to - from) * t * t * (3 - 2 * t)
      draw.current()
      if (t < 1) id = requestAnimationFrame(animate)
    }
    animate(started)
    return () => cancelAnimationFrame(id)
  }, [closed, shape])
  useEffect(() => {
    if (!spin) return
    let id = 0,
      last = performance.now()
    function animate(now: number) {
      if (now - last >= 1000 / 36) {
        turn(Math.min(80, now - last) * 0.00087, 0)
        last = now
      }
      id = requestAnimationFrame(animate)
    }
    id = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(id)
  }, [spin])
  useEffect(() => {
    const canvas = ref.current!
    const onWheel = (e: WheelEvent) => {
      if (small || e.ctrlKey) return
      e.preventDefault()
      scale(Math.exp(-e.deltaY * 0.0018))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [small])
  const release = (e: PointerEvent) => {
    drag.current.delete(e.pointerId)
    setGrabbing(drag.current.size > 0)
  }
  return (
    <div className={'viewer' + (small ? ' compact' : '')}>
      <canvas
        className={grabbing ? 'grabbing' : ''}
        ref={ref}
        width={resolution}
        height={resolution}
        role="img"
        data-model={shape}
        data-variant={variant}
        tabIndex={0}
        aria-label={
          'Interactive 3D model of ' +
          (device.name || modelName(shape)) +
          '. Drag or use arrow keys to rotate. Use plus and minus to zoom and Home to reset.'
        }
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          setGrabbing(true)
          setSpin(false)
        }}
        onPointerMove={(e) => {
          const previous = drag.current.get(e.pointerId)
          if (!previous) return
          const x = e.clientX,
            y = e.clientY
          if (drag.current.size === 2) {
            const other = Array.from(drag.current.values()).find((p) => p !== previous)!
            const dist = Math.hypot(previous.x - other.x, previous.y - other.y)
            if (dist > 0) scale(Math.hypot(x - other.x, y - other.y) / dist)
          } else {
            const d = 5 / e.currentTarget.clientWidth
            turn((x - previous.x) * d, (y - previous.y) * d)
          }
          drag.current.set(e.pointerId, { x, y })
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', '+', '=', '-'].includes(e.key))
            return
          e.preventDefault()
          e.stopPropagation()
          setSpin(false)
          if (e.key === 'Home') reset()
          else if (e.key === '+' || e.key === '=') scale(1.15)
          else if (e.key === '-') scale(1 / 1.15)
          else
            turn(
              e.key === 'ArrowLeft' ? -0.25 : e.key === 'ArrowRight' ? 0.25 : 0,
              e.key === 'ArrowUp' ? -0.22 : e.key === 'ArrowDown' ? 0.22 : 0,
            )
        }}
      />
      {canFold(shape) && (
        <button
          type="button"
          className="fold-control"
          onClick={() => {
            setClosed((v) => !v)
            setSpin(false)
          }}
        >
          {closed ? <BookOpen size={15} /> : <Book size={15} />}
          {closed ? 'Unfold' : 'Fold'}
        </button>
      )}
      <div className="rotate-copy">
        <Move3D size={15} strokeWidth={2.2} />
        Drag to rotate
      </div>
      {!small && (
        <div className="model-controls">
          <button
            className="tool"
            aria-label={spin ? 'Pause rotation' : 'Auto-rotate'}
            title={spin ? 'Pause rotation' : 'Auto-rotate'}
            aria-pressed={spin}
            onClick={() => setSpin((v) => !v)}
          >
            <Icon name={spin ? 'pause' : 'play'} size={15} />
          </button>
          <button
            className="tool"
            aria-label="Zoom out"
            title="Zoom out"
            disabled={zoom <= 0.65}
            onClick={() => scale(1 / 1.15)}
          >
            <Icon name="minus" size={15} />
          </button>
          <button
            className="tool"
            aria-label="Zoom in"
            title="Zoom in"
            disabled={zoom >= 1.65}
            onClick={() => scale(1.15)}
          >
            <Icon name="plus" size={15} />
          </button>
          <button className="tool" aria-label="Reset view" title="Reset view" onClick={reset}>
            <RotateCcw size={16} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  )
}
