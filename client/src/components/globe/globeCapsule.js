// a closed time capsule on the globe: a small sealed envelope standing over its place.
// normal DOM code, for the same reason as in globeNote.js
import { capsuleFriend, countdown, isReady } from '../capsule/capsuleText.js'

const ENVELOPE =
  '<svg viewBox="0 0 60 40" aria-hidden="true"><rect x=".75" y=".75" width="58.5" height="38.5" rx="2" fill="#fbf3df" stroke="#b79c62" stroke-width="1.5"/><path d="M1 39 25 19M59 39 35 19" stroke="#cdb67f" stroke-width="1.2"/><path d="M1 1h58L33 23q-3 2.4-6 0z" fill="#f3e6c6" stroke="#b79c62" stroke-width="1.2"/><circle cx="30" cy="23" r="7.5" fill="#a92c23"/><circle cx="30" cy="23" r="5" fill="#c2352b"/></svg>'

export function createCapsule(group, onOpen) {
  const capsule = group.memories[0] // the one that opens first
  const more = group.memories.length - 1

  const outer = document.createElement('div')
  outer.className = 'gn-spot'
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'gn-capsule' + (isReady(capsule) ? ' is-ready' : '')
  button.innerHTML = ENVELOPE // our own drawing, nothing from the user
  const label = document.createElement('span')
  label.className = 'gn-capsule-label'
  label.textContent = countdown(capsule) + (more > 0 ? ' · ' + (more + 1) + ' kapsül' : '')
  button.appendChild(label)
  button.setAttribute(
    'aria-label',
    ['Zaman kapsülü', countdown(capsule), capsuleFriend(capsule)].filter(Boolean).join(', '),
  )
  button.addEventListener('click', () => onOpen(group))
  outer.appendChild(button)
  return outer
}
