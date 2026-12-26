import { useRef, useState, type FormEvent } from 'react'
import { Globe2 } from 'lucide-react'
import {
  detectKind,
  finishes,
  finishKeys,
  limits,
  suggestedSpecs,
  suggestFinish,
  type GiftInput,
  type Device,
  type Finish,
} from '../lib/devices'
import { isProduct, matchProduct, type Shape } from '../lib/products'
import { fieldKey, kindOf, modelName, matchedLabel } from '../lib/identity'
import { networks, networkIds, parseTag, type Tags } from '../lib/tags'
import { ModelPicker } from './ModelPicker'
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
  const [selected, setSelected] = useState<Shape | undefined>(previous?.model)
  const [picking, setPicking] = useState(false)
  const [tags, setTags] = useState<Tags>(previous?.tags || {})
  const [showTags, setShowTags] = useState(Boolean(previous?.tags))
  const [chosenFinish, setFinish] = useState<Finish | undefined>(previous?.finish)
  const [open, setOpen] = useState(Boolean(previous?.specs.length || previous?.note))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [extra, setExtra] = useState<Extra[]>(() => previous?.specs.map((s, key) => ({ ...s, key })) || [])
  const index = useRef(extra.length)
  const useful = extra.filter((s) => s.value.trim())
  const auto =
    matchProduct(name, useful) ||
    (previous && !previous.model && previous.name === name ? previous.kind : detectKind(name)) ||
    'other'
  const shape = selected ?? auto
  const kind = kindOf(shape)
  const bodyName = selected ? modelName(shape) : matchedLabel(shape, name)
  const finish = chosenFinish ?? suggestFinish(name, kind, isProduct(shape) ? shape : null)
  const labels = suggestedSpecs[kind]
  const allLabels = extra.map((s) => fieldKey(s.label))
  const suggestions = labels.filter((label) => !allLabels.includes(fieldKey(label)))
  const hasRAM = ['laptop', 'desktop', 'minipc', 'tablet', 'phone', 'handheld'].includes(kind)
  const ram = extra.find((s) => fieldKey(s.label) === 'ram')
  function setRAM(value: string) {
    if (ram) {
      if (ram.value === value) setExtra((old) => old.filter((s) => s.key !== ram.key))
      else updateSpec(ram.key, { value })
    } else {
      const key = index.current++
      setExtra((old) => [...old, { key, label: 'RAM', value }])
    }
  }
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
    const cleanTags: Tags = {}
    for (const network of networkIds) {
      const tag = parseTag(network, tags[network] || '')
      if (tag === null) {
        setShowTags(true)
        setError('Enter a valid ' + networks[network].label + ' username or profile link.')
        requestAnimationFrame(() => document.getElementById('tag-' + network)?.focus())
        return
      }
      if (tag) cleanTags[network] = tag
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
        {
          name: name.trim(),
          author: author.trim(),
          note: note.trim(),
          specs,
          kind,
          finish,
          model: selected,
          tags: cleanTags,
        },
        id,
        previous,
      )
    } catch (ex) {
      setError((ex as Error).message)
      setBusy(false)
    }
  }
  function finishPicking() {
    setPicking(false)
    requestAnimationFrame(() => document.getElementById('choose-model')?.focus({ preventScroll: true }))
  }
  if (picking)
    return (
      <ModelPicker
        current={shape}
        close={finishPicking}
        choose={(choice) => {
          setSelected(choice)
          if (choice && isProduct(choice) && !name.trim()) setName(modelName(choice))
          setError('')
          finishPicking()
        }}
      />
    )
  return (
    <Panel label={previous ? 'Edit my tech' : 'Add my tech'} variant="form-panel" onClose={close} busy={busy}>
      <form onSubmit={submit} className="share-form">
        <div className="panel-body form-layout" ref={scroll}>
          <div className="preview-column">
            <ModelViewer device={{ name, kind, finish, model: shape, specs: useful }} small />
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
            <div className="model-field">
              <label htmlFor="choose-model">
                3D model{' '}
                <span aria-live="polite">
                  {selected
                    ? 'Selected by you'
                    : isProduct(shape)
                      ? 'Matched by name'
                      : name.trim()
                        ? 'Generic model'
                        : 'Automatic'}
                </span>
              </label>
              <button
                type="button"
                className="choose-model"
                id="choose-model"
                aria-label={'3D model ' + bodyName + ' Browse'}
                aria-haspopup="dialog"
                onClick={() => setPicking(true)}
              >
                <span>{bodyName}</span> <span className="browse-copy">Browse</span>
                <Icon name="next" size={14} />
              </button>
            </div>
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
                {hasRAM && (ram || extra.length < limits.specs) && (
                  <div className="ram-options" role="group" aria-label="Quick RAM sizes">
                    <span>RAM</span>
                    {['8 GB', '16 GB', '24 GB', '32 GB', '64 GB'].map((value) => (
                      <button
                        type="button"
                        key={value}
                        aria-pressed={ram?.value === value}
                        onClick={() => setRAM(value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                )}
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
            <div className="spec-edit profile-edit">
              <button
                type="button"
                className="spec-toggle"
                aria-controls="tag-fields"
                aria-expanded={showTags}
                onClick={() => {
                  setShowTags(!showTags)
                  if (!showTags)
                    requestAnimationFrame(() =>
                      document.getElementById('tag-fields')?.scrollIntoView({ block: 'nearest' }),
                    )
                }}
              >
                <Icon name={showTags ? 'minus' : 'plus'} size={18} />
                Profile tags
                <span>
                  {networkIds
                    .filter((n) => tags[n]?.trim())
                    .map((n) => networks[n].label)
                    .join(' & ') || 'X or GitHub · Optional'}
                </span>
              </button>
              <div id="tag-fields" hidden={!showTags}>
                <p>Public on this gift only. Enter a handle or profile link.</p>
                {networkIds.map((id) => (
                  <label key={id}>
                    {networks[id].label} <span>Optional</span>
                    <input
                      type="text"
                      maxLength={200}
                      id={'tag-' + id}
                      name={id}
                      spellCheck={false}
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder={id === 'x' ? '@handle' : 'github.com/username'}
                      aria-label={networks[id].label + ' handle'}
                      value={tags[id] || ''}
                      onChange={(e) => {
                        setError('')
                        setTags({ ...tags, [id]: e.target.value })
                      }}
                    />
                  </label>
                ))}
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
