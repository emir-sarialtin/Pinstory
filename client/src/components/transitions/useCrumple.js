import { useState } from 'react'
import './transitions.css'

const CRUMPLE_TIME = 900 // ms, the same as oc-crumple in transitions.css

// a deleted memory is crumpled like paper and thrown away.
// gives [crumpled, crumple]: put the class "crumpled" on the window while it is true,
// and call crumple(id) instead of onDeleted(id). onDeleted runs when the paper is gone
export function useCrumple(onDeleted) {
  const [crumpled, setCrumpled] = useState(false)

  function crumple(id) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onDeleted(id)
    setCrumpled(true)
    setTimeout(() => onDeleted(id), CRUMPLE_TIME)
  }

  return [crumpled, crumple]
}
