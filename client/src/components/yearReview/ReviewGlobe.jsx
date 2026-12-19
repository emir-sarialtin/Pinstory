import { useEffect, useMemo, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { emotionOf } from './emotions.js'

const FLY_MS = 2200

// the globe behind the year review.
// memories: all memory scenes' memories, activeIndex: which one is on screen (-1 = none),
// mode: 'intro' | 'memory' | 'stats' | 'outro'
function ReviewGlobe({ memories, activeIndex, mode, width, height }) {
  const globeRef = useRef()
  // true while the newest route line is being "drawn"
  const [drawing, setDrawing] = useState(false)

  useEffect(() => {
    if (mode !== 'memory' || activeIndex < 1) return
    setDrawing(true)
    const timer = setTimeout(() => setDrawing(false), FLY_MS)
    return () => clearTimeout(timer)
  }, [activeIndex, mode])

  // pins: everything up to the current memory is "visited"
  const pins = useMemo(
    () =>
      memories.map((m, i) => ({
        ...m,
        visited: mode === 'stats' || mode === 'outro' || i <= activeIndex,
        active: i === activeIndex,
      })),
    [memories, activeIndex, mode]
  )

  // route between visited memories, drawn like ink on an old map
  const route = useMemo(() => {
    const lastVisited = mode === 'stats' || mode === 'outro' ? memories.length - 1 : activeIndex
    const arcs = []
    for (let i = 1; i <= lastVisited; i++) {
      arcs.push({
        startLat: memories[i - 1].lat,
        startLng: memories[i - 1].lng,
        endLat: memories[i].lat,
        endLng: memories[i].lng,
        newest: drawing && i === lastVisited && mode === 'memory',
      })
    }
    return arcs
  }, [memories, activeIndex, mode, drawing])

  // camera: fly to the current memory, or zoom out to see the whole year
  useEffect(() => {
    const globe = globeRef.current
    if (!globe || memories.length === 0) return

    if (mode === 'memory' && memories[activeIndex]) {
      const m = memories[activeIndex]
      // a far trip needs more altitude so we see where we came from
      const prev = memories[activeIndex - 1]
      const far = prev && (Math.abs(prev.lat - m.lat) > 8 || Math.abs(prev.lng - m.lng) > 8)
      const altitude = far ? 1.1 : 0.5
      // the polaroid covers the left side (desktop) or the bottom (phone),
      // so aim the camera a bit off so the pin stays visible next to it
      const narrow = width < 640
      globe.pointOfView(
        {
          lat: narrow ? m.lat - altitude * 8 : m.lat,
          lng: narrow ? m.lng : m.lng - altitude * 12,
          altitude,
        },
        FLY_MS
      )
    } else {
      const lat = memories.reduce((sum, m) => sum + m.lat, 0) / memories.length
      const lng = memories.reduce((sum, m) => sum + m.lng, 0) / memories.length
      globe.pointOfView({ lat, lng, altitude: mode === 'intro' ? 2.6 : 1.6 }, FLY_MS)
    }
  }, [memories, activeIndex, mode, width])

  // slow spin on the intro screen only
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    const controls = globe.controls()
    controls.autoRotate = mode === 'intro'
    controls.autoRotateSpeed = 0.4
    controls.enableZoom = false
  }, [mode])

  return (
    <div className="yr-globe">
      <Globe
        ref={globeRef}
        width={width}
        height={height}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="/textures/earth-day.jpg"
        atmosphereColor="#f4d9a6"
        atmosphereAltitude={0.18}
        htmlElementsData={pins}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.005}
        htmlTransitionDuration={0}
        htmlElement={(pin) => {
          const el = document.createElement('div')
          el.className =
            'yr-pin' + (pin.visited ? ' is-visited' : '') + (pin.active ? ' is-active' : '')
          el.style.setProperty('--pin-color', emotionOf(pin.emotion).color)
          el.title = pin.title
          return el
        }}
        arcsData={route}
        arcColor={(arc) => (arc.newest ? '#5a1d10' : 'rgba(90,29,16,0.85)')}
        arcStroke={(arc) => (arc.newest ? 1.1 : 0.8)}
        arcAltitudeAutoScale={0.35}
        arcDashLength={(arc) => (arc.newest ? 1 : 0.06)}
        arcDashGap={(arc) => (arc.newest ? 1 : 0.04)}
        arcDashInitialGap={(arc) => (arc.newest ? 1 : 0)}
        arcDashAnimateTime={(arc) => (arc.newest ? FLY_MS : 0)}
        arcsTransitionDuration={0}
      />
    </div>
  )
}

export default ReviewGlobe
