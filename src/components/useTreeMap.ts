import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type MouseEvent,
  type KeyboardEvent,
} from 'react'
import {
  center,
  constrain,
  detailSize,
  fit,
  spacing,
  unproject,
  zoomAt,
  type Camera,
  type Point,
} from '../lib/branches'
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

// One camera for touch, mouse, keyboard, the mini-map and "Show on tree".
// Positions are always in illustration pixels so a new gift never moves the view.
export function useTreeMap(count: number, dismiss: () => void, blocked: boolean) {
  const plane = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 232, height: 288 })
  const [camera, setCamera] = useState<Camera | null>(null)
  const expanded = !!camera
  const points = useRef(new Map<number, Point>())
  const down = useRef<Point | undefined>(undefined)
  const moved = useRef(false)
  const latest = useRef<Camera | null>(null)
  const frame = useRef(0)
  const home = { ...center, scale: fit(box) }
  const view = camera ? constrain(camera, box, count) : home
  useLayoutEffect(() => {
    const el = plane.current!
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      if (width && height)
        setBox((old) => (old.width === width && old.height === height ? old : { width, height }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  function update(next: Camera | null) {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    latest.current = null
    dismiss()
    setCamera(next)
  }
  function move(next: Camera) {
    latest.current = constrain(next, box, count)
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        if (latest.current) {
          dismiss()
          setCamera(latest.current)
          latest.current = null
        }
      })
    }
  }
  function focus(p: Point, size = spacing(count)) {
    update({
      x: p.x,
      y: p.y,
      scale: Math.max(
        detailSize({ width: window.innerWidth, height: window.innerHeight }) / size,
        Math.min(window.innerHeight, window.innerWidth) / 215,
      ),
    })
  }
  function close() {
    update(null)
    requestAnimationFrame(() => document.getElementById('explore-tree')?.focus({ preventScroll: true }))
  }
  function zoom(factor: number, at = { x: box.width / 2, y: box.height / 2 }) {
    update(zoomAt(view, box, count, factor, at))
  }
  function local(e: { clientX: number; clientY: number }) {
    const rect = plane.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  useEffect(() => {
    const el = plane.current!
    function wheel(e: WheelEvent) {
      if (blocked || !count || (!expanded && e.deltaY >= 0)) return
      e.preventDefault()
      if (!expanded) {
        focus(unproject(local(e), view, box))
        return
      }
      const factor = Math.exp(
        -Math.min(300, Math.max(-300, e.deltaY * (e.deltaMode === 1 ? 20 : 1))) *
          (e.ctrlKey ? 0.011 : 0.0025),
      )
      move(zoomAt(latest.current ?? view, box, count, factor, local(e)))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })
  useEffect(() => {
    if (!expanded) return
    plane.current?.focus({ preventScroll: true })
  }, [expanded])

  useEffect(() => {
    if (!expanded || blocked) return
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.gift-peek')) close()
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  })
  function key(e: KeyboardEvent) {
    if (!expanded || e.altKey || e.ctrlKey || e.metaKey) return
    const step = (e.shiftKey ? 220 : 87) / view.scale
    switch (e.key) {
      case '+':
      case '=':
        zoom(1.5)
        break
      case '-':
        zoom(1 / 1.5)
        break
      case 'Home':
      case '0':
        update(home)
        break
      case 'ArrowUp':
        move({ ...view, y: view.y - step })
        break
      case 'ArrowDown':
        move({ ...view, y: view.y + step })
        break
      case 'ArrowLeft':
        move({ ...view, x: view.x - step })
        break
      case 'ArrowRight':
        move({ ...view, x: view.x + step })
        break
      default:
        return
    }
    e.preventDefault()
  }
  const end = (e: PointerEvent) => {
    points.current.delete(e.pointerId)
    if (!points.current.size) {
      down.current = undefined
      plane.current?.removeAttribute('data-dragging')
    }
  }
  const handlers = {
    onKeyDown: key,
    onPointerDownCapture: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return
      if (!points.current.size) {
        down.current = local(e)
        moved.current = false
      }
      points.current.set(e.pointerId, local(e))
      if (points.current.size === 2) {
        moved.current = true
        dismiss()
        for (const k of points.current.keys())
          if (e.currentTarget.hasPointerCapture(k) || e.pointerType === 'touch')
            e.currentTarget.setPointerCapture(k)
      }
    },
    onPointerMoveCapture: (e: PointerEvent<HTMLDivElement>) => {
      const tracked = points.current
      const old = tracked.get(e.pointerId)
      if (!old || !down.current) return
      const p = local(e)
      if (!moved.current && distance(p, down.current) < 7) return
      moved.current = true
      if (!expanded && tracked.size === 1) return
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.dataset.dragging = 'true'
      const second = [...tracked].find(([key]) => key !== e.pointerId)?.[1]
      tracked.set(e.pointerId, p)
      const current = latest.current ?? view
      if (second) {
        const from = mid(old, second),
          to = mid(p, second)
        const ratio = distance(p, second) / Math.max(distance(old, second), 1)
        if (!expanded) {
          if (ratio > 1.01) focus(unproject(from, view, box))
          return
        }
        const next = zoomAt(current, box, count, ratio, from)
        move({ ...next, x: next.x + (from.x - to.x) / next.scale, y: next.y + (from.y - to.y) / next.scale })
      } else
        move({
          ...current,
          x: current.x + (old.x - p.x) / current.scale,
          y: current.y + (old.y - p.y) / current.scale,
        })
    },
    onPointerUpCapture: end,
    onPointerCancelCapture: end,
    onPointerLeave: (e: PointerEvent<HTMLDivElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) end(e)
    },
    onClickCapture: (e: MouseEvent) => {
      if (moved.current && e.detail !== 0) {
        e.preventDefault()
        e.stopPropagation()
        moved.current = false
      }
    },
  }
  return {
    plane,
    box,
    view,
    expanded,
    handlers,
    focus,
    close,
    zoom,
    fitTree: () => update(home),
    centerOn: (p: Point) => update({ ...view, ...p }),
    world: (e: MouseEvent) => unproject(local(e), view, box),
  }
}
