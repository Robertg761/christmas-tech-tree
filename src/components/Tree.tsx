import type { CSSProperties } from 'react'
import { examples } from '../lib/examples'
import type { Device } from '../lib/devices'
import { Sprite } from './DeviceArt'
import { Icon } from './Icon'

// In the coordinate system of tree.png. The third number is the size of
// a square in which the model is projected.
const hooks = [
  [98, 76, 39],
  [148, 99, 52],
  [66, 125, 42],
  [121, 141, 48],
  [175, 158, 45],
  [95, 187, 50],
  [48, 205, 46],
  [151, 213, 56],
]
const pageSize = hooks.length

export function branches(items: Device[], page: number) {
  const slice = items.slice(pageSize * page, pageSize * (page + 1))
  const open = pageSize - slice.length
  if (page || !open) return slice
  return [...slice, ...examples.filter((d) => !slice.some((s) => s.kind === d.kind)).slice(0, open)]
}
type Props = {
  devices: Device[]
  page: number
  onPage: (p: number) => void
  onSelect: (item: Device) => void
}
export function Tree({ devices, page, onPage, onSelect }: Props) {
  const pages = Math.max(1, Math.ceil(devices.length / pageSize))
  const gifts = branches(devices, page)
  return (
    <section className="tree-scene" aria-label="Christmas tech tree">
      <div className="fir">
        <img className="tree" src="/tree.png" alt="" draggable="false" />
        <img className="star" src="/star.png" alt="" draggable="false" />
        {[
          [104, 56],
          [86, 90],
          [145, 116],
          [57, 158],
          [124, 156],
          [191, 186],
          [108, 219],
          [39, 225],
          [160, 227],
        ].map(([x, y], index) => (
          <i
            key={index}
            className="twinkle"
            style={{ left: x / 2.32 + '%', top: y / 2.88 + '%', animationDelay: -index * 1.7 + 's' }}
          />
        ))}
        {gifts.map((item, i) => {
          const [x, y, w] = hooks[i]
          return (
            <button
              className="ornament"
              key={item.id}
              style={
                {
                  left: x / 2.32 + '%',
                  top: y / 2.88 + '%',
                  width: w / 2.32 + '%',
                  '--offset': -i * 2.22 + 's',
                } as CSSProperties
              }
              onClick={() => onSelect(item)}
              aria-label={'Inspect ' + item.name}
            >
              <span className="bauble">
                <Sprite device={item} />
              </span>
              <span className="ornament-tip" aria-hidden="true">
                {item.name}
              </span>
            </button>
          )
        })}
      </div>
      {pages === 1 ? (
        <div className="hint">
          <Icon name="mouse" size={17} />
          <span className="mouse-tip">Click</span>
          <span className="touch-tip">Tap</span>&nbsp;a device to inspect
        </div>
      ) : (
        <div className="pages">
          <button
            aria-label="Previous branches"
            className="tool"
            onClick={() => onPage((page + pages - 1) % pages)}
          >
            <Icon name="next" className="flip" size={16} />
          </button>
          <span>
            Branch {page + 1} of {pages}
          </span>
          <button aria-label="Next branches" className="tool" onClick={() => onPage((page + 1) % pages)}>
            <Icon name="next" size={16} />
          </button>
        </div>
      )}
    </section>
  )
}
