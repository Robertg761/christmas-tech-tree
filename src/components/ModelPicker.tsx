import { useState } from 'react'
import { Search } from 'lucide-react'
import { deviceTypes, kinds, suggestFinish } from '../lib/devices'
import { isProduct, matchProduct, productIds, products, words, type Shape } from '../lib/products'
import { kindOf, modelName } from '../lib/identity'
import { Sprite } from './DeviceArt'
import { Icon } from './Icon'
import { Panel } from './Panel'

type Props = {
  current: Shape
  choose: (model?: Shape) => void
  close: () => void
}

const featured: Shape[] = [
  'duo',
  'mbAir',
  'mbPro',
  'switch2',
  'airPro',
  'steamDeck',
  'watchUltra',
  'ps5',
  'galaxyFold',
  'instax',
  'keychron',
  'quest3',
]
const inventory: Shape[] = [...featured, ...productIds.filter((k) => !featured.includes(k)), ...kinds]

export function ModelPicker({ current, choose, close }: Props) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(16)
  const match = matchProduct(query)
  const terms = words(query).split(' ')
  const list = inventory.filter((shape) => {
    if (filter === 'generic' ? isProduct(shape) : filter !== 'all' && filter !== kindOf(shape)) return false
    const description = words(modelName(shape) + ' ' + deviceTypes[kindOf(shape)])
    return shape === match || terms.every((term) => description.includes(term))
  })
  const rank = (shape: Shape) =>
    shape === match
      ? -3
      : shape === current && current !== 'other'
        ? -2
        : current !== 'other' && kindOf(shape) === kindOf(current)
          ? -1
          : 0
  list.sort((a, b) => rank(a) - rank(b))
  return (
    <Panel label="Choose a model" variant="gallery model-picker" onBack={close} onClose={close}>
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search 3D models"
            placeholder="Search models"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(16)
            }}
          />
        </label>
        <div className="select-wrap">
          <select
            aria-label="Filter models"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value)
              setLimit(16)
            }}
          >
            <option value="all">All types</option>
            <option value="generic">Generic models</option>
            {kinds.map((kind) => (
              <option key={kind} value={kind}>
                {deviceTypes[kind]}
              </option>
            ))}
          </select>
          <Icon name="down" size={15} />
        </div>
      </div>
      <div className="panel-body gallery-body" key={query + filter}>
        {!list.length ? (
          <div className="empty-state">
            <h3>No matching models</h3>
            <button
              className="secondary"
              type="button"
              onClick={() => {
                setFilter('generic')
                setQuery('')
              }}
            >
              See generic models
            </button>
          </div>
        ) : (
          <div className="gallery-grid">
            {list.slice(0, limit).map((shape) => {
              const kind = kindOf(shape)
              const finish = isProduct(shape) ? products[shape].finish : suggestFinish('', kind)
              return (
                <button
                  key={shape}
                  className="gallery-item"
                  type="button"
                  onClick={() => choose(shape)}
                  aria-pressed={shape === current}
                >
                  <span className="miniature">
                    <Sprite device={{ kind, finish, model: shape }} interactive />
                    {shape === current && <Icon name="tick" size={17} className="selected-tick" />}
                  </span>
                  <strong>{modelName(shape)}</strong>
                  <span>{isProduct(shape) ? deviceTypes[kind] : 'Generic model'}</span>
                </button>
              )
            })}
          </div>
        )}
        {limit < list.length && (
          <button className="secondary more" type="button" onClick={() => setLimit((n) => n + 16)}>
            Show more
          </button>
        )}
      </div>
      <div className="panel-foot">
        <span className="dim">
          {list.length} {list.length === 1 ? 'model' : 'models'}
        </span>
        <button type="button" className="secondary" onClick={() => choose()}>
          Match by name
        </button>
      </div>
    </Panel>
  )
}
