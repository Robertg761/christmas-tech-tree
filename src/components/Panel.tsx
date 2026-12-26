import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Link2 } from 'lucide-react'
import type { Route } from '../lib/navigation'
import { Icon } from './Icon'

type PanelProps = {
  children: ReactNode
  label: string
  variant?: string
  onClose: () => void
  onBack?: () => void
  busy?: boolean
}

export function Panel({ children, label, variant = '', onClose, onBack, busy }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const outside = useRef(false)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={label}
      ref={ref}
      className={'panel ' + variant}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onPointerDown={(e) => {
        outside.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (!busy && outside.current && e.target === e.currentTarget) onClose()
      }}
    >
      <div className="frame">
        <div className="panel-head">
          {onBack && (
            <button type="button" onClick={onBack} disabled={busy} className="tool" aria-label="Back">
              <Icon name="next" className="flip" size={17} />
            </button>
          )}
          <h2>{label}</h2>
          <button type="button" className="tool close" aria-label="Close" onClick={onClose} disabled={busy}>
            <Icon name="close" size={17} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function AddButton({ onClick, label = 'Add my tech' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="primary" onClick={onClick}>
      <Icon name="plus" size={22} />
      {label}
    </button>
  )
}

export function CopyLink({ to }: { to: Route }) {
  const collection = to.startsWith('person/')
  const label = collection ? 'Share collection' : 'Copy link'
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState(false)
  const link = location.origin + location.pathname + '#' + to
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2400)
    return () => clearTimeout(timer)
  }, [copied])
  if (fallback)
    return (
      <input
        className="copy-fallback"
        aria-label="Share link"
        readOnly
        onFocus={(e) => e.target.select()}
        autoFocus
        value={link}
      />
    )
  return (
    <button
      type="button"
      className="secondary copy-link"
      aria-label={copied ? 'Copied!' : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(link)
          setCopied(true)
        } catch {
          setFallback(true)
        }
      }}
    >
      {copied ? <Check size={17} /> : <Link2 size={17} />}
      <span aria-live="polite">
        {copied ? (
          'Copied!'
        ) : collection ? (
          <>
            Share<span className="copy-context"> collection</span>
          </>
        ) : (
          label
        )}
      </span>
    </button>
  )
}
