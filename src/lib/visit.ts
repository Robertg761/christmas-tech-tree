let recorded = false

// Wait for the tree to establish its HttpOnly cookie and for a visible tab.
// Renewing a stream, reopening a panel or resuming this document isn't a view.
export function recordPageView() {
  if (
    recorded ||
    document.hidden ||
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true) ||
    !crypto.randomUUID
  )
    return
  recorded = true
  void fetch('/api/visit', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-Page-Id': crypto.randomUUID() },
    keepalive: true,
    referrerPolicy: 'no-referrer',
  }).catch(() => {})
}
