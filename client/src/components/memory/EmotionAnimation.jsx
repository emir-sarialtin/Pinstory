import { useEffect, useRef } from 'react'
import HeartThread from './HeartThread.jsx'
import './emotion.css'

// the emotion animations around a memory card. they play once in full when the card opens,
// after that only a very light part keeps moving. everything moves with CSS (emotion.css):
// mutluluk = sun and confetti, huzun = rain on a window, ask = a red thread draws a heart,
// nostalji = old film, heyecan = sparks, huzur = water rings

const CONFETTI = ['#c2352b', '#f6d56b', '#bfd8d1', '#e8743b', '#fffcf3', '#d9546e']

// small repeatable "random", so the pieces do not jump to new places on every render
function rand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

// count spans with this class. style(r, i) gets a function that gives random numbers
function pieces(className, count, style) {
  return Array.from({ length: count }, (_, i) => (
    <span key={className + i} className={className} style={style((n) => rand(i * 13 + n), i)} />
  ))
}

const seconds = (n) => n.toFixed(2) + 's'

// what is behind the card
const BACK = {
  mutluluk: (
    <>
      <span className="em-glow" />
      <span className="em-rays" />
      {pieces('em-confetti', 54, (r, i) => ({
        '--x': (r(1) - 0.5) * 2,
        '--up': 0.35 + r(2) * 0.65,
        '--turn': Math.round(400 + r(3) * 900) + 'deg',
        '--delay': seconds(0.25 + r(4) * 0.35),
        '--time': seconds(3 + r(5) * 1.6),
        '--size': 0.7 + r(6) * 0.7,
        background: CONFETTI[i % CONFETTI.length],
      }))}
      {pieces('em-confetti-late', 7, (r, i) => ({
        left: (i % 2 ? 4 + r(1) * 24 : 72 + r(1) * 24) + '%',
        '--delay': seconds(4.5 + i * 1.7),
        '--size': 0.6 + r(2) * 0.5,
        background: CONFETTI[i % CONFETTI.length],
      }))}
    </>
  ),
  huzun: <span className="em-grey" />,
  nostalji: (
    <>
      <span className="em-projector" />
      {pieces('em-dust', 22, (r) => ({
        left: r(1) * 100 + '%',
        top: 20 + r(2) * 75 + '%',
        '--drift': Math.round((r(3) - 0.5) * 120) + 'px',
        '--delay': seconds(-r(4) * 9),
        '--time': seconds(8 + r(5) * 6),
        '--size': 0.6 + r(6),
      }))}
    </>
  ),
  heyecan: (
    <>
      <span className="em-flash" />
      {pieces('em-spark', 90, (r, i) => ({
        '--angle': Math.round((i * 360) / 45 + r(1) * 8) + 'deg',
        '--far': 0.55 + r(2) * 0.45,
        '--delay': seconds((i < 45 ? 0.3 : 0.85) + r(3) * 0.18),
        '--size': 0.6 + r(4) * 0.8,
      }))}
      {pieces('em-twinkle', 10, (r, i) => ({
        left: (i % 2 ? 5 + r(1) * 22 : 73 + r(1) * 22) + '%',
        top: 10 + r(2) * 78 + '%',
        '--delay': seconds(2 + i * 0.7),
        '--size': 0.6 + r(3) * 0.8,
      }))}
    </>
  ),
  huzur: (
    <>
      <span className="em-water" />
      {pieces('em-ring', 4, (r, i) => ({ '--delay': seconds(i * 0.8) }))}
      {pieces('em-ring em-ring-late', 3, (r, i) => ({ '--delay': seconds(4 + i * 4) }))}
    </>
  ),
}

// what is in front of the card
const FRONT = {
  mutluluk: pieces('em-confetti-late em-confetti-front', 12, (r, i) => ({
    left: 5 + r(1) * 90 + '%',
    '--delay': seconds(0.7 + r(2) * 1.4),
    '--size': 0.8 + r(3) * 0.6,
    background: CONFETTI[i % CONFETTI.length],
  })),
  huzun: (
    <>
      {pieces('em-drop', 70, (r) => ({
        left: r(1) * 100 + '%',
        top: r(2) * 96 + '%',
        '--delay': seconds(r(3) * 1.8),
        '--time': seconds(3 + r(4) * 2.5),
        '--size': 0.5 + r(5) * r(5) * 1.5,
      }))}
      {pieces('em-run', 16, (r) => ({
        left: 2 + r(1) * 96 + '%',
        '--delay': seconds(0.2 + r(2) * 2.2),
        '--time': seconds(2.2 + r(3) * 1.8),
        '--size': 0.8 + r(4) * 0.6,
      }))}
      {pieces('em-run em-run-late', 6, (r, i) => ({
        left: (i % 2 ? 3 + r(1) * 24 : 73 + r(1) * 24) + '%',
        '--delay': seconds(5 + i * 2.1),
        '--time': '12.6s',
        '--size': 0.6 + r(2) * 0.4,
      }))}
    </>
  ),
  nostalji: (
    <>
      <span className="em-film" />
      <span className="em-scratch" />
      <span className="em-scratch em-scratch-2" />
    </>
  ),
}

// children: the card. change playKey to play the animation again
function EmotionAnimation({ emotion, playKey = 0, children }) {
  const box = useRef()

  // start every emotion animation from the beginning. the card itself is not rebuilt,
  // otherwise the song would start again too
  useEffect(() => {
    if (playKey === 0) return
    box.current.getAnimations({ subtree: true }).forEach((a) => {
      if (!a.animationName?.startsWith('em-')) return
      a.cancel()
      a.play()
    })
  }, [playKey])

  return (
    <div ref={box} className={'em' + (emotion ? ' em-' + emotion : '')}>
      {BACK[emotion] && (
        <div className="em-layer" aria-hidden="true">
          {BACK[emotion]}
        </div>
      )}
      <div className="em-holder">
        {emotion === 'ask' && <HeartThread />}
        <div className="em-card">{children}</div>
        {emotion === 'heyecan' && (
          // more sparks jump out of the pin, also over the card
          <div className="em-pin-sparks" aria-hidden="true">
            {pieces('em-spark em-spark-pin', 34, (r) => ({
              '--angle': Math.round(-200 + r(1) * 220) + 'deg',
              '--far': 0.4 + r(2) * 0.6,
              '--delay': seconds(0.3 + r(3) * 0.9),
              '--size': 0.5 + r(4) * 0.6,
            }))}
          </div>
        )}
      </div>
      {FRONT[emotion] && (
        <div className="em-layer em-front" aria-hidden="true">
          {FRONT[emotion]}
        </div>
      )}
    </div>
  )
}

export default EmotionAnimation
