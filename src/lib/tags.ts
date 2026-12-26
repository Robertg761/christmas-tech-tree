export const networks = {
  x: { label: 'X', host: 'x.com', path: /^(?:x|twitter)\.com$/i, handle: /^[a-z0-9_]{1,15}$/i },
  github: {
    label: 'GitHub',
    host: 'github.com',
    path: /^github\.com$/i,
    handle: /^(?!.*--)[a-z0-9][a-z0-9-]{0,38}(?<!-)$/i,
  },
}
export type Network = keyof typeof networks
export type Tags = Partial<Record<Network, string>>
export const networkIds = Object.keys(networks) as Network[]

// Never store an arbitrary URL. Reject a repo or status link in place of a profile.
export function parseTag(network: Network, value: string) {
  const { path, handle } = networks[network]
  let text = value.trim()
  if (!text) return ''
  if (text.length > 200) return null
  if (text.includes('/')) {
    const link = text.match(/^(?:https?:\/\/)?(?:www\.)?([\w.]+)\/(@?[\w-]+)\/?(?:[?#][^\s]*)?$/i)
    if (!link || !path.test(link[1])) return null
    text = link[2]
  }
  const user = text.replace(/^@/, '')
  return handle.test(user) ? user : null
}
export function profiles(tags?: Tags) {
  return networkIds.flatMap((network) => {
    const handle = parseTag(network, tags?.[network] || '')
    if (!handle) return []
    const { label, host } = networks[network]
    return [{ network, label, handle, url: 'https://' + host + '/' + handle }]
  })
}
