import { useCallback, useEffect, useState } from 'react'
import type { GalleryPosition, Filters } from './filters'

export type Route =
  '' | 'all' | 'mine' | 'new' | 'help' | 'examples' | `tech/${string}` | `person/${string}` | `edit/${string}`
function current(): Route {
  const hash = window.location.hash.slice(1)
  if (
    ['all', 'mine', 'new', 'help', 'examples'].includes(hash) ||
    /^(tech|person|edit)\/[a-z0-9-]+$/.test(hash)
  )
    return hash as Route
  return ''
}
// A search belongs to a particular visit to a collection. Browser history lets
// nested profiles keep their own scroll positions without changing shared links.
export function rememberGallery(position: GalleryPosition) {
  history.replaceState({ ...history.state, gallery: position }, '')
}

export function useNavigation() {
  const [route, setRoute] = useState(current)
  // An empty route means the visitor clicked the tree. A direct link has no previous route.
  const back = history.state?.back as Route | undefined
  const gallery = history.state?.gallery as GalleryPosition | undefined
  const filters = history.state?.filters as Filters | undefined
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
      const filters = next.startsWith('tech/')
        ? replace
          ? history.state?.filters
          : history.state?.gallery
        : undefined
      if (replace) history.replaceState({ back: history.state?.back, filters }, '', url)
      else history.pushState({ back: current(), filters }, '', url)
    }
    setRoute(next)
  }, [])
  const close = useCallback(() => {
    navigate('')
  }, [navigate])
  return { route, back, navigate, close, gallery, filters }
}
