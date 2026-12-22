import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react'
import './transitions.css'

const TURN_CLASSES = ['turn-next', 'turn-back']
// the sheets of the atlas, in the order of the navbar
const SHEETS = ['', 'memories', 'friends', 'profile']

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// "/u/5" and the new password form are on the same globe as "/", so that is not another page
function isGlobe(path) {
  return path === '/' || path.startsWith('/u/') || path === '/reset-password'
}

// 'next' | 'back' when the page should turn, null when it just changes
function turnFor(from, to) {
  if (from === to || (isGlobe(from) && isGlobe(to))) return null
  // between our own globe and the list the pins slide along the red thread, that is the transition there
  if ((from === '/' && to === '/memories') || (from === '/memories' && to === '/')) return null
  if (!document.startViewTransition || lessMotion()) return null
  const before = SHEETS.indexOf(isGlobe(from) ? '' : from.split('/')[1])
  const after = SHEETS.indexOf(isGlobe(to) ? '' : to.split('/')[1])
  return after !== -1 && after < before ? 'back' : 'next'
}

// pages turn like the sheets of an atlas.
// gives back the location the <Routes> should show: the old page stays until the browser
// has taken a picture of it, then the picture turns away over the new page (see transitions.css).
// preload(path): a promise that is done when the code of that page is downloaded
export function usePageTurn(location, preload) {
  const [shown, setShown] = useState(location)
  const newest = useRef(location)
  const onShown = useRef(null) // tells the browser that the new page is drawn
  const turn = turnFor(shown.pathname, location.pathname)

  useEffect(() => {
    newest.current = location
    if (!turn) {
      setShown(location)
      return
    }
    preload(location.pathname).then(() => {
      // the user already went somewhere else
      if (newest.current !== location) return
      const root = document.documentElement
      root.classList.remove(...TURN_CLASSES)
      root.classList.add('turn-' + turn)
      // the browser waits for this promise before it shows the new page
      const transition = document.startViewTransition(
        () =>
          new Promise((done) => {
            onShown.current = done
            setTimeout(done, 1000) // never keep the screen frozen if something goes wrong
            // inside startTransition react keeps the old page until the new one is really ready
            startTransition(() => setShown(location))
          }),
      )
      transition.finished.then(() => {
        if (newest.current === location) root.classList.remove(...TURN_CLASSES)
      })
    })
  }, [location])

  useLayoutEffect(() => {
    if (onShown.current) onShown.current()
    onShown.current = null
  }, [shown])

  return turn ? shown : location
}
