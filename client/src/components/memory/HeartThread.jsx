import { useId, useLayoutEffect, useRef, useState } from 'react'

// one line: starts at the pin, goes around like a heart and comes back to the pin.
// w, h: size of the heart, dip: where the pin is (px from the top)
function heartPath(w, h, dip) {
  const x = (n) => (n * w).toFixed(1)
  const y = (n) => (dip + n * (h - dip)).toFixed(1)
  const top = (n) => (n * dip).toFixed(1)
  return (
    `M${x(0.5)} ${dip} C${x(0.47)} ${top(0.4)} ${x(0.38)} 0 ${x(0.26)} 0` +
    ` C${x(0.1)} 0 0 ${top(0.7)} 0 ${y(0.16)} C0 ${y(0.5)} ${x(0.32)} ${y(0.74)} ${x(0.5)} ${h}` +
    ` C${x(0.68)} ${y(0.74)} ${w} ${y(0.5)} ${w} ${y(0.16)} C${w} ${top(0.7)} ${x(0.9)} 0 ${x(0.74)} 0` +
    ` C${x(0.62)} 0 ${x(0.53)} ${top(0.4)} ${x(0.5)} ${dip}`
  )
}

// "ask": a red thread that is tied to the pin and draws a heart around the card
function HeartThread() {
  const id = useId()
  const svg = useRef()
  const [heart, setHeart] = useState(null)

  // the heart needs the size of the card, and the card grows when the song is loaded
  useLayoutEffect(() => {
    const card = svg.current.parentElement
    const stage = card.parentElement
    function measure() {
      const w = card.offsetWidth
      const h = card.offsetHeight
      const beside = Math.min((stage.clientWidth - w) / 2 - 10, h * 0.32 + 40)
      if (beside < w * 0.2) {
        // phones: no room around the card, so the heart is drawn over it and fades away
        const size = w * 0.86
        const dip = Math.min(size * 0.2, card.offsetTop - 8)
        setHeart({ front: true, w: size, h: size * 1.05, dip, left: (w - size) / 2, top: -dip })
        return
      }
      const above = Math.max(24, Math.min(card.offsetTop - 12, h * 0.26))
      // the buttons are under the card, the tip of the heart should not go behind them
      const buttons = parseFloat(getComputedStyle(stage).paddingBottom) * 0.8
      const below = Math.max(16, Math.min(stage.clientHeight - card.offsetTop - h - buttons, h * 0.3))
      setHeart({ w: w + beside * 2, h: h + above + below, dip: above, left: -beside, top: -above })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(card)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  const d = heart && heartPath(heart.w, heart.h, heart.dip)
  return (
    <svg
      ref={svg}
      className={'em-thread' + (heart?.front ? ' em-thread-front' : '')}
      style={heart && { left: heart.left, top: heart.top, transformOrigin: heart.w / 2 + 'px ' + heart.dip + 'px' }}
      width={heart?.w || 0}
      height={heart?.h || 0}
      aria-hidden="true"
    >
      {heart && (
        <>
          {/* the mask is what gets drawn, so the twisted look of the thread stays */}
          <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-20" width={heart.w + 40} height={heart.h + 40}>
            <path className="em-draw" d={d} pathLength="1" />
          </mask>
          <g mask={`url(#${id})`} fill="none" strokeLinecap="round">
            <path d={d} stroke="#0b1a1e" strokeOpacity="0.35" strokeWidth="5" transform="translate(2 5)" />
            <path d={d} stroke="#a3231b" strokeWidth="5" />
            <path d={d} stroke="#ee6a5c" strokeWidth="2.5" strokeDasharray="5 6" />
          </g>
        </>
      )}
    </svg>
  )
}

export default HeartThread
