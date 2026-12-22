import { useEffect, useLayoutEffect, useRef } from 'react'
import './atmosphere.css'

// the mood of the whole screen while a memory is open. the card has its own animation
// (EmotionAnimation.jsx), this one changes the site behind it: the colors of the globe and
// the menu, the light, and a few slow things in the air. everything moves with CSS (atmosphere.css)
// mutluluk = golden daylight and pollen, huzun = grey rain, ask = rose sunset and petals,
// nostalji = old film and projector dust, heyecan = fireworks at night, huzur = mist over water,
// gurur = dawn with rising light, korku = dark, only a torch

const PETALS = ['#e8a0a8', '#d9546e', '#f4c6c2', '#c2352b']
const FIREWORKS = [
  { left: 14, top: 24, color: '#ffd98a', delay: 0.4 },
  { left: 84, top: 20, color: '#ee7a69', delay: 1.5 },
  { left: 28, top: 62, color: '#8cc4bf', delay: 3.1 },
  { left: 74, top: 58, color: '#f4a6c0', delay: 4.2 },
  { left: 50, top: 12, color: '#fff6d8', delay: 5.3 },
]

// small repeatable "random", so the pieces do not jump to new places on every render
function rand(seed) {
  const x = Math.sin(seed * 91.7 + 47.3) * 43758.5453
  return x - Math.floor(x)
}

// count pieces with this class. style(r, i) gets a function that gives random numbers
function pieces(className, count, style) {
  return Array.from({ length: count }, (_, i) => (
    <span key={className + i} className={'at-piece ' + className} style={style((n) => rand(i * 17 + n), i)} />
  ))
}

const seconds = (n) => n.toFixed(2) + 's'

// something small that floats: where it starts, how far it drifts, how long it takes
function floating(r) {
  return {
    left: r(1) * 100 + '%',
    '--drift': Math.round((r(2) - 0.5) * 160) + 'px',
    '--delay': seconds(-r(3) * 30),
    '--time': seconds(16 + r(4) * 14),
    '--size': 0.6 + r(5) * 0.9,
  }
}

const AIR = {
  mutluluk: (
    <>
      <span className="at-beams" />
      {pieces('at-pollen', 30, floating)}
    </>
  ),
  huzun: (
    <>
      {pieces('at-rain', 44, (r) => ({
        left: r(1) * 108 - 4 + '%',
        '--delay': seconds(-r(2) * 2),
        '--time': seconds(0.75 + r(3) * 0.6),
        '--size': 0.6 + r(4) * 0.8,
      }))}
      {pieces('at-run', 8, (r, i) => ({
        left: (i % 2 ? 2 + r(1) * 22 : 76 + r(1) * 22) + '%',
        '--delay': seconds(-r(2) * 14),
        '--time': seconds(11 + r(3) * 6),
        '--size': 0.7 + r(4) * 0.5,
      }))}
      <span className="at-fog" />
    </>
  ),
  ask: (
    <>
      <span className="at-sunset" />
      {pieces('at-petal', 20, (r, i) => ({
        ...floating(r),
        '--turn': Math.round(300 + r(6) * 500) + 'deg',
        background: PETALS[i % PETALS.length],
      }))}
    </>
  ),
  nostalji: (
    <>
      <span className="at-beam" />
      {pieces('at-dust', 20, (r) => ({
        left: r(1) * 55 + '%',
        top: 8 + r(2) * 70 + '%',
        '--drift': Math.round((r(3) - 0.5) * 90) + 'px',
        '--delay': seconds(-r(4) * 12),
        '--time': seconds(9 + r(5) * 7),
        '--size': 0.6 + r(6),
      }))}
      <span className="at-grain" />
      <span className="at-scratch" />
      <span className="at-flicker" />
    </>
  ),
  heyecan: (
    <>
      {pieces('at-star', 34, (r) => ({
        left: r(1) * 100 + '%',
        top: r(2) * 80 + '%',
        '--delay': seconds(-r(3) * 5),
        '--size': 0.5 + r(4),
      }))}
      {FIREWORKS.map((f, n) => (
        <span
          key={'fw' + n}
          className="at-firework"
          style={{ left: f.left + '%', top: f.top + '%', '--color': f.color, '--delay': seconds(f.delay) }}
        >
          <span className="at-rocket" />
          <span className="at-bang" />
          {pieces('at-ray', 16, (r, i) => ({
            '--angle': Math.round(i * 22.5 + r(n + 1) * 10) + 'deg',
            '--far': 0.7 + r(n + 2) * 0.3,
          }))}
        </span>
      ))}
    </>
  ),
  huzur: (
    <>
      {pieces('at-mist', 3, (r, i) => ({
        top: [4, 26, 44][i] + '%',
        '--delay': seconds(-i * 17),
        '--time': seconds(46 + i * 12),
      }))}
      <span className="at-water" />
      {pieces('at-wave', 5, (r, i) => ({
        bottom: 3 + i * 6.5 + '%',
        '--time': seconds(16 + i * 5),
        opacity: 0.6 - i * 0.09,
      }))}
      <span className="at-shimmer" />
    </>
  ),
  gurur: (
    <>
      <span className="at-dawn" />
      <span className="at-rays" />
      {pieces('at-mote', 18, floating)}
    </>
  ),
  korku: <span className="at-blink" />,
}

// one mood, inside the dialog of the open memory
function Atmosphere({ emotion }) {
  const box = useRef()

  // korku: the torch follows the mouse (or the finger)
  useEffect(() => {
    if (emotion !== 'korku') return
    // on the dialog, because two layers need the place of the torch
    const node = box.current.parentElement
    function move(e) {
      node.style.setProperty('--mx', e.clientX + 'px')
      node.style.setProperty('--my', e.clientY + 'px')
    }
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointermove', move)
      node.style.removeProperty('--mx')
      node.style.removeProperty('--my')
    }
  }, [emotion])

  // when the card closes (or the emotion changes), a copy stays behind for a moment
  // and fades away, so the site does not jump back to its normal colors
  useLayoutEffect(() => {
    const node = box.current
    if (!node) return
    return () => {
      const copy = node.cloneNode(true)
      copy.classList.add('at-leaving')
      document.body.append(copy)
      setTimeout(() => copy.remove(), 1300)
    }
  }, [emotion])

  if (!AIR[emotion]) return null

  return (
    <>
      {/* the key builds it new for another emotion, so it fades in again */}
      <div key={emotion} ref={box} className={'at at-' + emotion} aria-hidden="true">
        {/* colors the site behind */}
        <div className="at-world" />
        <div className="at-air">{AIR[emotion]}</div>
        <div className="at-edge" />
      </div>
      {/* korku: the dark also falls on the card, but less, so it can still be read */}
      {emotion === 'korku' && <div className="at-dark" aria-hidden="true" />}
    </>
  )
}

export default Atmosphere
