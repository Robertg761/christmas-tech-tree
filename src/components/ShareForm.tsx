import { useRef, useState, type FormEvent } from 'react'
import { Globe2 } from 'lucide-react'
import {
  detectKind,
  deviceTypes,
  finishes,
  finishKeys,
  kinds,
  limits,
  suggestedSpecs,
  suggestFinish,
  type GiftInput,
  type Device,
  type Kind,
  type Finish,
} from '../lib/devices'
import { Panel } from './Panel'
import { ModelViewer } from './DeviceArt'
import { Icon } from './Icon'

type Props = {
  previous?: Device
  defaultName?: string
  close: () => void
  save: (input: GiftInput, id: string, previous?: Device) => Promise<void>
  ready: boolean
  retry: () => void
  loading: boolean
}
type Extra = { key: number; label: string; value: string }
export function ShareForm({ previous: initial, defaultName, close, save, ready, retry, loading }: Props) {
  // Keep the revision we started editing even if a background refresh arrives.
  const [previous] = useState(initial)
  const [id] = useState(() => previous?.id || crypto.randomUUID())
  const [name, setName] = useState(previous?.name || '')
  const [author, setAuthor] = useState(previous?.author || defaultName || '')
  const [note, setNote] = useState(previous?.note || '')
  const [selected, setSelected] = useState<Kind | undefined>(previous?.kind)
  const kind = selected || detectKind(name) || 'other'
  const [chosenFinish, setFinish] = useState<Finish | undefined>(previous?.finish)
  const finish = chosenFinish ?? suggestFinish(name, kind)
  const [open, setOpen] = useState(Boolean(previous?.specs.length || previous?.note))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [extra, setExtra] = useState<Extra[]>(() => previous?.specs.map((s, key) => ({ ...s, key })) || [])
  const index = useRef(extra.length)
  const labels = suggestedSpecs[kind]
  const allLabels = extra.map((s) => s.label)
  const useful = extra.filter((s) => s.value.trim())
  const suggestions = labels.filter((label) => !allLabels.includes(label))
  const scroll = useRef<HTMLDivElement>(null)
  function addSpec(label = '') {
    const key = index.current++
    setExtra((old) => [...old, { key, label, value: '' }])
    requestAnimationFrame(() => {
      const target = document.getElementById((label ? 'value-' : 'label-') + key)
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'nearest' })
    })
  }
  function updateSpec(key: number, patch: Partial<Extra>) {
    setExtra((old) => old.map((s) => (s.key === key ? { ...s, ...patch } : s)))
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (!name.trim()) {
      setError('Give your device a name.')
      document.getElementById('device-name')?.focus()
      return
    }
    const incomplete = extra.find((s) => s.value.trim() && !s.label.trim())
    if (incomplete) {
      setOpen(true)
      setError('Give each spec a name.')
      requestAnimationFrame(() => document.getElementById('label-' + incomplete.key)?.focus())
      return
    }
    const specs = useful.map(({ label, value }) => ({ label: label.trim(), value: value.trim() }))
    setError('')
    setBusy(true)
    try {
      await save(
        { name: name.trim(), author: author.trim(), note: note.trim(), specs, kind, finish },
        id,
        previous,
      )
    } catch (ex) {
      setError((ex as Error).message)
      setBusy(false)
    }
  }
  return (
    <Panel label={previous ? 'Edit my tech' : 'Add my tech'} variant="form-panel" onClose={close} busy={busy}>
      <form onSubmit={submit} className="share-form">
        <div className="panel-body form-layout" ref={scroll}>
          <div className="preview-column">
            <ModelViewer device={{ kind, finish }} small />
            <fieldset className="color-field">
              <legend>
                Color <span>{finishes[finish][0]}</span>
              </legend>
              <div className="swatches">
                {finishKeys.map((key) => (
                  <label
                    className="swatch"
                    title={finishes[key][0]}
                    key={key}
                    style={{ color: finishes[key][1] }}
                  >
                    <input
                      type="radio"
                      name="color"
                      aria-label={finishes[key][0]}
                      checked={key === finish}
                      onChange={() => setFinish(key)}
                    />
                    <span>{key === finish && <Icon name="tick" size={17} />}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="fields">
            <label>
              Device name
              <input
                required
                id="device-name"
                placeholder="e.g. Steam Deck OLED"
                name="name"
                maxLength={limits.name}
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
              />
            </label>
            <label>
              3D model <span>{!selected && detectKind(name) ? 'Auto-selected' : ''}</span>
              <div className="select-wrap">
                <select
                  name="kind"
                  value={kind}
                  aria-label="3D model"
                  onChange={(e) => setSelected(e.target.value as Kind)}
                >
                  {kinds.map((key) => (
                    <option key={key} value={key}>
                      {deviceTypes[key]}
                    </option>
                  ))}
                </select>
                <Icon name="down" size={15} />
              </div>
            </label>
            <label>
              Display name <span>Optional</span>
              <input
                name="author"
                maxLength={limits.author}
                placeholder="Anonymous"
                autoComplete="off"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </label>
            <div className="spec-edit">
              <button
                type="button"
                aria-expanded={open}
                aria-controls="specs"
                className="spec-toggle"
                onClick={() => {
                  setOpen(!open)
                  if (!open)
                    requestAnimationFrame(() =>
                      scroll.current?.querySelector('.spec-edit')?.scrollIntoView({ block: 'nearest' }),
                    )
                }}
              >
                <Icon name={open ? 'minus' : 'plus'} size={18} />
                Specs &amp; note{' '}
                <span>
                  {useful.length
                    ? useful.length + ' spec' + (useful.length === 1 ? '' : 's')
                    : note.trim()
                      ? 'Note added'
                      : 'Optional'}
                </span>
              </button>
              <div id="specs" hidden={!open}>
                {extra.length < limits.specs && (
                  <div className="suggestions">
                    {suggestions.map((label) => (
                      <button key={label} className="suggestion" type="button" onClick={() => addSpec(label)}>
                        <Icon name="plus" size={11} />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                {extra.map(({ label, value, key }, n) => (
                  <div className="spec-row" key={key}>
                    <input
                      aria-label={'Spec ' + (n + 1) + ' name'}
                      id={'label-' + key}
                      placeholder="Spec name"
                      maxLength={limits.label}
                      value={label}
                      onChange={(e) => updateSpec(key, { label: e.target.value })}
                    />
                    <input
                      aria-label={'Spec ' + (n + 1) + ' value'}
                      id={'value-' + key}
                      placeholder="Value"
                      maxLength={limits.value}
                      value={value}
                      onChange={(e) => updateSpec(key, { value: e.target.value })}
                    />
                    <button
                      type="button"
                      aria-label={'Remove spec ' + (n + 1)}
                      className="remove-spec"
                      onClick={() => setExtra((old) => old.filter((s) => s.key !== key))}
                    >
                      <Icon name="close" size={15} />
                    </button>
                  </div>
                ))}
                {extra.length < limits.specs && (
                  <button type="button" className="custom" onClick={() => addSpec()}>
                    <Icon name="plus" size={15} />
                    Custom spec
                  </button>
                )}
                <label className="note-label">
                  Gift note{' '}
                  <span>
                    {note.length}/{limits.note}
                  </span>
                  <textarea
                    rows={3}
                    placeholder="What are you excited to try?"
                    maxLength={limits.note}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {!ready && !loading && (
          <p className="error" role="alert">
            The tree is offline.{' '}
            <button type="button" onClick={retry}>
              Reconnect
            </button>
          </p>
        )}
        <div className="panel-foot">
          <p className="privacy">
            <Globe2 size={17} />
            Public on the tree.
            <br />
            Manage from this browser.
          </p>
          <button type="submit" className="primary" disabled={busy || !ready}>
            {busy ? 'Saving…' : previous ? 'Save changes' : 'Add to tree'}
            <Icon name={previous ? 'tick' : 'next'} size={18} />
          </button>
        </div>
      </form>
    </Panel>
  )
}
