import { useCallback, useEffect, useState } from 'react'

export type Route =
  '' | 'all' | 'mine' | 'new' | 'help' | `tech/${string}` | `person/${string}` | `edit/${string}`
function current(): Route {
  const hash = window.location.hash.slice(1)
  if (['all', 'mine', 'new', 'help'].includes(hash) || /^(tech|person|edit)\/[a-z0-9-]+$/.test(hash))
    return hash as Route
  return ''
}
export function useNavigation() {
  const [route, setRoute] = useState(current)
  const back = (history.state?.back ?? '') as Route
  useEffect(() => {
    const parse = () => setRoute(current())
    window.addEventListener('popstate', parse)
    window.addEventListener('hashchange', parse)
    return () => {
      window.removeEventListener('popstate', parse)
      window.removeEventListener('hashchange', parse)
    }
  }, [])
  const navigate = useCallback((next: Route, replace = false) => {
    if (!next) {
      history.replaceState(null, '', location.pathname + location.search)
    } else {
      const url = '#' + next
      if (replace) history.replaceState({ back: history.state?.back || '' }, '', url)
      else history.pushState({ back: current() }, '', url)
    }
    setRoute(next)
  }, [])
  const close = useCallback(() => {
    navigate('')
  }, [navigate])
  return { route, back, navigate, close }
}
