import {
  useEffect,
  useMemo,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { finishes, type Device } from '../lib/devices'
import { modelName, summarySpecs } from '../lib/identity'
import { isProduct, words } from '../lib/products'
import { profiles } from '../lib/tags'
import { Icon } from './Icon'

type Anchor = {
  id: string
  button: HTMLButtonElement
  input: 'pointer' | 'keyboard' | 'touch'
}
type PreviewProps = {
  anchor: Anchor
  device: Device
  peers: Device[]
  tipId: string
}
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(min, n), max)

// Keep the card beside the ornament on wide screens. On touch screens place
// it above the finger whenever possible. The top layer escapes panel clips.
function Preview({ anchor, device, peers, tipId }: PreviewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const specs = useMemo(() => summarySpecs(device, peers), [device, peers])
  const tags = profiles(device.tags)
  const model = device.model && isProduct(device.model) ? modelName(device.model) : ''
  useLayoutEffect(() => {
    const el = ref.current!
    el.showPopover?.()
    function position() {
      const box = anchor.button.getBoundingClientRect()
      const pad = 12,
        gap = 15
      const { offsetWidth: w, offsetHeight: h } = el
      const mx = box.x + box.width / 2,
        my = box.y + box.height / 2
      const roomLeft = box.left > pad + w + gap,
        roomRight = innerWidth - box.right > pad + w + gap
      const tree = anchor.button.closest('.fir')?.getBoundingClientRect()
      const preferLeft = tree ? mx < tree.left + tree.width / 2 : mx > innerWidth / 2
      let x = mx - w / 2,
        y = my - h / 2
      let edge
      // Keep neighbors in the same gallery row visible for comparison.
      const roomAbove = box.top > pad + h + gap
      const roomBelow = innerHeight - box.bottom > pad + h + gap
      if ((roomLeft || roomRight) && (tree || (!roomAbove && !roomBelow))) {
        const left = roomLeft && (!roomRight || preferLeft)
        x = left ? box.left - w - gap : box.right + gap
        edge = left ? 'right' : 'left'
      } else {
        const above = roomAbove || (!roomBelow && my > innerHeight / 2)
        y = above ? box.top - h - gap : box.bottom + gap
        edge = above ? 'bottom' : 'top'
      }
      x = clamp(x, pad, innerWidth - pad - w)
      y = clamp(y, pad, innerHeight - pad - h)
      el.style.left = Math.round(x) + 'px'
      el.style.top = Math.round(y) + 'px'
      el.dataset.edge = edge
      el.style.setProperty('--arrow-x', clamp(mx - x, 18, w - 18) + 'px')
      el.style.setProperty('--arrow-y', clamp(my - y, 18, h - 18) + 'px')
    }
    position()
    const resize = new ResizeObserver(position)
    resize.observe(el)
    window.addEventListener('resize', position)
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', position)
      el.hidePopover?.()
    }
  }, [anchor])
  return (
    <div id={tipId} className="gift-peek" role="tooltip" popover="manual" ref={ref}>
      <div className="peek-frame">
        <div className="peek-content">
          <strong>{device.name}</strong>
          {model && !words(device.name).includes(words(model)) && <span className="peek-model">{model}</span>}
          <div className="peek-meta">
            <Icon name="user" size={14} />
            <span>{device.example ? 'Example gift' : device.author}</span>
            <i style={{ background: finishes[device.finish][1] }} />
            {finishes[device.finish][0]}
          </div>
          {specs.length > 0 && (
            <div className="peek-specs">
              {specs.slice(0, 5).map(({ label, value }, i) => (
                <div key={i}>
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
              {specs.length > 5 && (
                <small>
                  + {specs.length - 5} more {specs.length === 6 ? 'spec' : 'specs'}
                </small>
              )}
            </div>
          )}
          {!!tags.length && (
            <div className="peek-tags">
              {tags.map((t) => (
                <span key={t.network}>
                  {t.label} <b>@{t.handle}</b>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function useGiftPreview(items: Device[], waitForMove = false) {
  const [active, setActive] = useState<Anchor>()
  const tipId = useId()
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined)
  const finger = useRef<{ x: number; y: number }>(undefined)
  const held = useRef(false)
  function cancelHold() {
    clearTimeout(hold.current)
    finger.current = undefined
  }
  function stay() {
    clearTimeout(hide.current)
    hide.current = undefined
  }
  function dismiss() {
    cancelHold()
    stay()
    setActive(undefined)
  }
  function leave() {
    if (active?.input !== 'pointer' || hide.current !== undefined) return
    hide.current = setTimeout(() => {
      hide.current = undefined
      setActive((latest) => (latest === active ? undefined : latest))
    }, 135)
  }
  useEffect(
    () => () => {
      cancelHold()
      stay()
    },
    [],
  )
  useEffect(() => {
    if (!active) return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        dismiss()
      }
    }
    function away(e: Event) {
      if (!active?.button.contains(e.target as Node)) dismiss()
    }
    // The preview is transparent to hit testing. A pointer can travel to an
    // adjacent gift beneath it without having to take a detour. Still allow
    // readers to rest over the card until another gift takes priority.
    function move(e: globalThis.PointerEvent) {
      if (active?.input !== 'pointer' || e.pointerType === 'touch') return
      if (e.target instanceof Element && e.target.closest('.ornament,.gallery-item')) return stay()
      const rect = document.getElementById(tipId)?.getBoundingClientRect()
      if (
        rect &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      )
        stay()
      else leave()
    }
    function scrolled(e: Event) {
      if (!(e.target instanceof Element && e.target.closest('.gift-peek'))) dismiss()
    }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away, true)
    document.addEventListener('pointermove', move)
    document.addEventListener('scroll', scrolled, true)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', away, true)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('scroll', scrolled, true)
    }
  }, [active])
  function events(d: Device) {
    function show(button: HTMLButtonElement, input: Anchor['input']) {
      stay()
      setActive({ id: d.id, button, input })
    }
    return {
      'aria-describedby': active?.id === d.id ? tipId : undefined,
      onPointerEnter: (e: PointerEvent<HTMLButtonElement>) => {
        if (!waitForMove && e.pointerType !== 'touch') show(e.currentTarget, 'pointer')
      },
      onPointerLeave: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.pointerType !== 'touch') leave()
      },
      onFocus: (e: FocusEvent<HTMLButtonElement>) => {
        if (e.currentTarget.matches(':focus-visible')) show(e.currentTarget, 'keyboard')
      },
      onBlur: () => {
        if (active?.id === d.id) dismiss()
      },
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        held.current = false
        if (e.pointerType !== 'touch') return
        dismiss()
        const button = e.currentTarget
        finger.current = { x: e.clientX, y: e.clientY }
        hold.current = setTimeout(() => {
          held.current = true
          show(button, 'touch')
        }, 390)
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        // New arrivals, pan gestures and closing a dialog can all put a
        // different button under a stationary cursor.
        if (waitForMove && !e.buttons && e.pointerType !== 'touch' && active?.id !== d.id)
          show(e.currentTarget, 'pointer')
        const start = finger.current
        if (start && Math.hypot(start.x - e.clientX, start.y - e.clientY) > 10) cancelHold()
      },
      onPointerUp: () => {
        cancelHold()
        if (held.current) hide.current = setTimeout(dismiss, 4800)
      },
      onPointerCancel: dismiss,
      onContextMenu: (e: MouseEvent) => {
        if (finger.current || held.current) e.preventDefault()
      },
      onClickCapture: (e: MouseEvent) => {
        if (held.current && e.detail !== 0) {
          held.current = false
          e.preventDefault()
          e.stopPropagation()
        } else dismiss()
      },
    }
  }
  const device = active && items.find((d) => d.id === active.id)
  const preview =
    active && device ? <Preview anchor={active} device={device} peers={items} tipId={tipId} /> : null
  return { preview, events, dismiss, activeId: device?.id }
}
