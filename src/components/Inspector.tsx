import { useState } from 'react'
import { Pencil, Trash2, ArrowUpRight, TreePine } from 'lucide-react'
import { deviceTypes, finishes, type Device } from '../lib/devices'
import { AddButton, CopyLink, Panel } from './Panel'
import { configuration, modelName } from '../lib/identity'
import { profiles } from '../lib/tags'
import { isProduct } from '../lib/products'
import { ModelViewer } from './DeviceArt'
import { Icon } from './Icon'

type Props = {
  device: Device
  mine: boolean
  recent?: string
  close: () => void
  back?: () => void
  next?: (delta: number) => void
  edit: () => void
  author: () => void
  locate: () => void
  add: () => void
  remove: () => Promise<void>
}
export function Inspector({
  device,
  mine,
  recent,
  close,
  back,
  next,
  edit,
  author,
  locate,
  add,
  remove,
}: Props) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const specs = configuration(device)
  const tags = profiles(device.tags)
  const title = recent || (device.example ? 'Example gift' : 'On the tree')
  if (confirming)
    return (
      <Panel label="Remove device?" variant="small-panel" onClose={() => setConfirming(false)} busy={busy}>
        <div className="panel-body">
          <p className="confirm-text">
            Remove <b>{device.name}</b> from the shared tree? This also removes it from My tech and its shared
            link.
          </p>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="panel-foot">
          <button type="button" className="secondary" onClick={() => setConfirming(false)} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await remove()
              } catch (e) {
                setError((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Removing…' : 'Remove'}
          </button>
        </div>
      </Panel>
    )
  return (
    <Panel label={title} onClose={close} onBack={back} variant={'inspector' + (recent ? ' celebrated' : '')}>
      <div className="panel-body inspect-body">
        <ModelViewer device={device} />
        <div className="description">
          <div className="category">
            {device.model && isProduct(device.model) && modelName(device.model) !== device.name
              ? modelName(device.model)
              : deviceTypes[device.kind]}
            <span style={{ background: finishes[device.finish][1] }} />
            {finishes[device.finish][0]}
          </div>
          <h3>{device.name}</h3>
          {!device.example && (
            <div className="byline">
              <button type="button" onClick={author} className="author">
                <Icon name="user" size={16} />
                <span>
                  {device.author}
                  {mine ? ' (you)' : ''}
                </span>
                <ArrowUpRight size={16} />
              </button>
              <button type="button" className="locate" onClick={locate}>
                <TreePine size={16} />
                Show on tree
              </button>
            </div>
          )}
          {tags.length > 0 && (
            <div className="profile-links">
              {tags.map(({ label, handle, url, network }) => (
                <a
                  key={network}
                  href={url}
                  rel="noopener noreferrer nofollow ugc"
                  target="_blank"
                  aria-label={label + ' profile @' + handle}
                  title={label + ' profile shared by the contributor'}
                >
                  <span>{label}</span>
                  <b>@{handle}</b>
                  <ArrowUpRight size={15} />
                </a>
              ))}
            </div>
          )}
          {device.note && <p className="note">{device.note}</p>}
          {specs.length > 0 ? (
            <dl>
              {specs.map(({ label, value }, i) => (
                <div key={i}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="no-specs">{mine ? 'You can add specs anytime with Edit.' : 'No specs shared.'}</p>
          )}
        </div>
      </div>
      <div className="panel-foot">
        {next ? (
          <div className="cycle">
            <button className="tool" aria-label="Previous device" onClick={() => next(-1)}>
              <Icon name="next" size={16} className="flip" />
            </button>
            <button className="tool" aria-label="Next device" onClick={() => next(1)}>
              <Icon name="next" size={16} />
            </button>
          </div>
        ) : !mine ? (
          <span />
        ) : null}
        {mine && (
          <div className="owner-buttons">
            <button
              className="tool danger"
              onClick={() => setConfirming(true)}
              aria-label="Remove device"
              title="Remove device"
            >
              <Trash2 size={17} />
            </button>
            <button className="secondary" onClick={edit}>
              <Pencil size={16} />
              Edit
            </button>
          </div>
        )}
        {device.example ? <AddButton onClick={add} /> : <CopyLink to={`tech/${device.id}`} />}
      </div>
    </Panel>
  )
}
