import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import { hang, project, spacing, type Camera, type Hanging, type Point, type Viewport } from '../lib/branches'
import type { Connection } from '../lib/community'
import type { Device } from '../lib/devices'
import { useGiftPreview } from './GiftPreview'
import { Sprite } from './DeviceArt'
import { Icon } from './Icon'
import { TreeArt } from './TreeArt'
import { useTreeMap } from './useTreeMap'
import { AddButton } from './Panel'

type Props = {
  devices: Device[]
  highlight: string
  added: string
  connection: Connection
  loading: boolean
  blocked: boolean
  onSelect: (item: Device) => void
  add: () => void
  compare: () => void
}
const states = { live: 'Live', connecting: 'Connecting', offline: 'Offline', retrying: 'Reconnecting' }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const pct = (value: number, total: number) => (100 * value) / total + '%'

function MiniMap({
  view,
  box,
  move,
  marker,
}: {
  view: Camera
  box: Viewport
  move: (p: Point) => void
  marker?: Point
}) {
  const width = Math.min(232, box.width / view.scale)
  const height = Math.min(288, box.height / view.scale)
  return (
    <button
      className="minimap"
      aria-label="Move around the tree"
      title="Move around the tree"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        move(
          e.detail
            ? { x: (232 * (e.clientX - rect.x)) / rect.width, y: (288 * (e.clientY - rect.y)) / rect.height }
            : { x: 116, y: 144 },
        )
      }}
    >
      <img src="/tree.png" alt="" draggable="false" />
      <span
        style={{
          width: pct(width, 232),
          height: pct(height, 288),
          left: pct(view.x - width / 2, 232),
          top: pct(view.y - height / 2, 288),
        }}
      />
      {marker && <i style={{ left: pct(marker.x, 232), top: pct(marker.y, 288) }} />}
    </button>
  )
}

// Keep a handful of recent devices legible on the postcard, even when each
// individual light represents a gift. Zooming in reveals their exact neighbors.
function featured(gifts: Hanging[]) {
  const chosen: Hanging[] = []
  for (const g of gifts) {
    if (chosen.every((other) => distance(other, g) > 48)) chosen.push(g)
    if (chosen.length === 7) break
  }
  return chosen
}

export function Tree({
  devices,
  onSelect,
  highlight,
  added,
  connection,
  loading,
  blocked,
  add,
  compare,
}: Props) {
  const count = devices.length
  const previous = useRef<Hanging[]>([])
  const gifts = useMemo(() => hang(devices, previous.current), [devices])
  useLayoutEffect(() => {
    previous.current = gifts
  }, [gifts])
  const { preview, events, dismiss, activeId } = useGiftPreview(devices, true)
  const map = useTreeMap(count, dismiss, blocked)
  const { view, box, expanded } = map
  const [arrival, setArrival] = useState('')
  const last = useRef<{ id: string; count: number }>(undefined)
  const top = gifts[0]
  const [jump, setJump] = useState('')
  const mark = jump || highlight
  const marked = mark ? gifts.find((g) => g.device.id === mark) : undefined
  useEffect(() => {
    if (loading) return
    const id = top?.device.id || ''
    if (last.current && id && last.current.id !== id && id !== highlight && count > last.current.count)
      setArrival(id)
    last.current = { id, count }
  }, [top, count, loading, highlight])
  useEffect(() => {
    if (!arrival) return
    const timer = setTimeout(() => setArrival(''), 10_000)
    return () => clearTimeout(timer)
  }, [arrival])
  useEffect(() => {
    if (!jump) return
    const timer = setTimeout(() => setJump(''), 4800)
    return () => clearTimeout(timer)
  }, [jump])
  useLayoutEffect(() => {
    if (blocked) {
      dismiss()
      setJump('')
      return
    }
    if (highlight && marked) {
      setArrival('')
      if (expanded || count > 20) map.focus(marked, marked.size)
    }
    // A live addition must never pull the camera away from another branch.
  }, [highlight, blocked])
  useEffect(() => {
    if (!count && expanded) map.close()
  }, [count, expanded])

  const visible = useMemo(
    () =>
      !expanded
        ? gifts
        : gifts.filter((g) => {
            const r = g.size / 2
            return (
              Math.abs(g.x - view.x) <= box.width / (2 * view.scale) + r &&
              Math.abs(g.y - view.y) <= box.height / (2 * view.scale) + r
            )
          }),
    [expanded, gifts, view.x, view.y, view.scale, box],
  )
  const interactive = visible.length <= 32
  const crowded = !interactive && (visible.length > 160 || spacing(count) * view.scale < 32)
  const features = useMemo(() => (!expanded && crowded ? featured(gifts) : []), [gifts, expanded, crowded])
  const buttons = crowded ? features : visible
  const raised = new Set(features.map((g) => g.device.id))
  for (const id of [activeId, mark, arrival])
    if (id && buttons.some((g) => g.device.id === id)) raised.add(id)
  function zoomTo(e: MouseEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || !count) return
    if (expanded && !crowded) return
    const at = map.world(e)
    const closest = visible.reduce<Hanging | undefined>(
      (best, g) => (!best || distance(g, at) < distance(best, at) ? g : best),
      undefined,
    )
    if (closest) map.focus(closest, closest.size)
  }
  function latest() {
    if (!top) return
    setArrival('')
    setJump(top.device.id)
    map.focus(top, top.size)
  }

  return (
    <section
      className={'tree-scene' + (expanded ? ' exploring' : '')}
      aria-label="Christmas tech tree"
      data-count={count}
      data-connection={connection}
      data-loaded={!loading}
      data-crowded={crowded}
    >
      <div
        className="fir"
        ref={map.plane}
        {...map.handlers}
        tabIndex={expanded ? 0 : undefined}
        onClick={zoomTo}
        role={expanded ? 'group' : undefined}
        aria-label={
          expanded
            ? 'Drag to explore, or use arrow keys. Plus and minus zoom. Home fits the tree.'
            : undefined
        }
      >
        <TreeArt
          view={view}
          box={box}
          visible={visible}
          count={count}
          interactive={interactive}
          distant={crowded && !expanded}
          raised={raised}
          latest={arrival}
        />
        {buttons.map((g) => {
          const { device: item } = g
          const point = project(g, view, box)
          const width = (crowded ? 40 : g.size) * view.scale
          const selected = item.id === mark
          return (
            <button
              className={'ornament' + (selected ? ' highlighted' : item.id === arrival ? ' arriving' : '')}
              key={item.id}
              style={
                {
                  left: point.x,
                  top: point.y,
                  width,
                  '--offset': -(g.slot % 19) * 2.22 + 's',
                } as CSSProperties
              }
              {...events(item)}
              onClick={() => onSelect(item)}
              aria-label={'Inspect ' + item.name}
            >
              {(interactive || raised.has(item.id)) && (
                <span className="bauble">
                  <Sprite device={item} interactive />
                </span>
              )}
              {selected && !preview && (
                <span className="ornament-tip" aria-hidden="true">
                  {item.name}
                </span>
              )}
            </button>
          )
        })}
        {!loading && !count && connection !== 'offline' && (
          <button className="first-gift" onClick={add} aria-label="Your gift here">
            <img src="/gift.png" draggable="false" alt="" />
            <span>
              <Icon name="plus" size={16} />
              Your gift here
            </span>
          </button>
        )}
      </div>
      {!blocked && preview}
      {expanded && (
        <>
          <div className="map-actions">
            <button className="map-back" onClick={map.close} aria-label="Back to home">
              <Icon name="next" className="flip" size={15} />
              Back
            </button>
            <AddButton onClick={add} />
            <button className="map-add" onClick={add} aria-label="Add my tech">
              <Icon name="plus" size={16} />
              Add
            </button>
          </div>
          <div className="zoom-controls">
            <button title="Zoom in" aria-label="Zoom in" onClick={() => map.zoom(1.55)}>
              <Icon name="plus" />
            </button>
            <button title="Zoom out" aria-label="Zoom out" onClick={() => map.zoom(1 / 1.55)}>
              <Icon name="minus" />
            </button>
            <button title="Fit whole tree" aria-label="Fit whole tree" onClick={map.fitTree}>
              <Icon name="expand" size={17} />
            </button>
          </div>
          <MiniMap box={box} view={view} move={map.centerOn} marker={marked || top} />
        </>
      )}
      {expanded && crowded && <span className="zoom-hint">Select a light to zoom in</span>}
      <div className="tree-tools">
        <span className="tree-status">
          <i />
          {states[connection]}
          {!loading && (
            <span>
              {' '}
              · {count.toLocaleString()} {count === 1 ? 'gift' : 'gifts'}
            </span>
          )}
        </span>
        {count > 0 ? (
          <>
            {!expanded && (
              <button
                id="explore-tree"
                onClick={() => map.focus(top, Math.min(top.size, spacing(count) * 0.86))}
              >
                <Icon name="expand" size={15} />
                Explore tree
              </button>
            )}
            {(expanded || arrival) && (
              <button className={'latest' + (arrival ? ' just-in' : '')} onClick={latest}>
                <Icon name="sparkle" size={14} />
                {arrival ? 'New gift' : 'Latest'}
              </button>
            )}
          </>
        ) : (
          !loading && (
            <button onClick={compare}>
              See examples <Icon name="next" size={13} />
            </button>
          )
        )}
      </div>
      {added && marked && added === mark && !blocked && (
        <div className="tree-receipt">
          <span role="status">
            <Icon name="tick" size={16} /> Added to the tree!
          </span>
          <button onClick={() => onSelect(marked.device)}>
            View gift <Icon name="next" size={13} />
          </button>
        </div>
      )}
    </section>
  )
}
