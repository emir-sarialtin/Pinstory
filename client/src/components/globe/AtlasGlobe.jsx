import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { createNote } from './globeNote.js'
import {
  MAP_ALTITUDE,
  altitudeFor,
  flatZoom,
  groupMemories,
  mainPlace,
  radiusAt,
  threadBetween,
  turn,
} from './globeMath.js'
import './globe.css'

const NOTHING = []
const NOTE_GAP = 75 // px between two pins before they become one

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

// the big atlas globe with its lower half below the edge of the screen.
// spinning: landing page, turns by itself and can not be touched.
// otherwise: the user's memory network. when zoomed in enough, onOpenMap is called
function AtlasGlobe({ ref, width, height, spinning, memories = NOTHING, onOpenMap, leaving }) {
  const globeRef = useRef()
  const stageRef = useRef()

  // the resting size: as wide as the screen allows, but the top always fits.
  // on phones it is wider than the screen, otherwise it would look tiny
  const homeRadius = clamp(width * 0.485, height * (spinning ? 0.5 : 0.6), height * (spinning ? 0.6 : 0.76))
  const homeAltitude = altitudeFor(homeRadius, height)

  // view = the place we look at + how high we are.
  // it lives in a ref because it changes on every frame of a movement
  const view = useRef({ lat: 39, lng: 10, altitude: homeAltitude })
  const goal = useRef(null)
  const frame = useRef(0)
  const opened = useRef(false)
  const [ready, setReady] = useState(false)
  const [altitude, setAltitude] = useState(homeAltitude)

  // 1 = resting (lower half cut), 0 = close, globe centered on the screen
  const cut = clamp((altitude - MAP_ALTITUDE) / (homeAltitude - MAP_ALTITUDE), 0, 1)
  const offsetY = cut * height * (spinning ? 0.5 : 0.46)

  // with the lower half cut we aim the camera lower, so the place itself stays in the visible part
  const tiltAt = useCallback(
    (alt) => 21 * clamp((alt - MAP_ALTITUDE) / (homeAltitude - MAP_ALTITUDE), 0, 1),
    [homeAltitude]
  )

  const applyView = useCallback(() => {
    const v = view.current
    globeRef.current?.pointOfView({ lat: v.lat - tiltAt(v.altitude), lng: v.lng, altitude: v.altitude }, 0)
    setAltitude(v.altitude)
  }, [tiltAt])

  // move a bit closer to the goal on every frame
  const moveTo = useCallback(
    (next) => {
      goal.current = next
      cancelAnimationFrame(frame.current)
      let last = performance.now()
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      function step(now) {
        const v = view.current
        const g = goal.current
        const part = still ? 1 : 1 - Math.exp(-(now - last) / 160)
        last = now
        const dLat = g.lat - v.lat
        const dLng = turn(v.lng, g.lng)
        const dAlt = g.altitude - v.altitude
        const done = Math.abs(dLat) + Math.abs(dLng) + Math.abs(dAlt) * 50 < 0.05
        view.current = done
          ? { ...g }
          : { lat: v.lat + dLat * part, lng: v.lng + dLng * part, altitude: v.altitude + dAlt * part }
        applyView()
        if (done) goal.current = null
        else frame.current = requestAnimationFrame(step)
      }
      frame.current = requestAnimationFrame(step)
    },
    [applyView]
  )
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // close enough: hand over to the flat map at the same place and scale
  const openMap = useCallback(
    (place, zoom) => {
      if (opened.current) return
      opened.current = true
      onOpenMap({ center: [place.lat, place.lng], zoom })
    },
    [onOpenMap]
  )

  // zoom towards `place` (or the middle). factor < 1 = closer
  const zoomBy = useCallback(
    (factor, place) => {
      if (spinning || opened.current) return
      const from = goal.current || view.current
      const next = { ...from, altitude: clamp(from.altitude * factor, 0.2, homeAltitude * 1.25) }
      if (place && factor < 1) {
        const part = 1 - factor ** 3
        next.lat += (place.lat - next.lat) * part
        next.lng += turn(next.lng, place.lng) * part
      }
      moveTo(next)
      if (next.altitude < MAP_ALTITUDE) {
        openMap(place || next, flatZoom(MAP_ALTITUDE, height, (place || next).lat))
      }
    },
    [spinning, homeAltitude, height, moveTo, openMap]
  )
  useImperativeHandle(ref, () => ({ zoomIn: () => zoomBy(0.75), zoomOut: () => zoomBy(1.35) }), [zoomBy])

  // camera settings
  useEffect(() => {
    if (!ready) return
    const controls = globeRef.current.controls()
    controls.enableZoom = false // we do the zooming ourselves (see below)
    controls.enableRotate = !spinning
    controls.autoRotateSpeed = 0.5
    controls.autoRotate = spinning && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [ready, spinning])

  // resting position. after login this is the move from the spinning globe to the user's memories
  useEffect(() => {
    if (!ready) return
    if (spinning) {
      cancelAnimationFrame(frame.current)
      goal.current = null
      view.current = { lat: 39, lng: view.current.lng, altitude: homeAltitude }
      applyView()
    } else {
      moveTo({ ...mainPlace(memories), altitude: homeAltitude })
    }
  }, [ready, spinning, memories, homeAltitude, moveTo, applyView])

  // wheel and pinch. the place under the cursor is remembered until the gesture ends,
  // otherwise it would slide away while the globe moves
  useEffect(() => {
    const stage = stageRef.current
    if (!ready || spinning) return
    let place = null
    let timer = 0
    let fingers = 0

    function placeAt(x, y) {
      const box = stage.getBoundingClientRect()
      return globeRef.current.toGlobeCoords(x - box.left, y - box.top)
    }
    function onWheel(e) {
      e.preventDefault()
      if (!timer) place = placeAt(e.clientX, e.clientY)
      clearTimeout(timer)
      timer = setTimeout(() => (timer = 0), 400)
      const pixels = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY
      zoomBy(Math.exp(clamp(pixels, -120, 120) * 0.0014), place)
    }
    function fingerGap(e) {
      const [a, b] = e.touches
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    }
    function onTouchStart(e) {
      if (e.touches.length !== 2) return
      const [a, b] = e.touches
      fingers = fingerGap(e)
      place = placeAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
    }
    function onTouchMove(e) {
      if (e.touches.length !== 2 || !fingers) return
      const gap = fingerGap(e)
      zoomBy(fingers / gap, place)
      fingers = gap
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    stage.addEventListener('touchstart', onTouchStart, { passive: true })
    stage.addEventListener('touchmove', onTouchMove, { passive: true })
    return () => {
      clearTimeout(timer)
      stage.removeEventListener('wheel', onWheel)
      stage.removeEventListener('touchstart', onTouchStart)
      stage.removeEventListener('touchmove', onTouchMove)
    }
  }, [ready, spinning, zoomBy])

  // turned by hand (or by the spin): keep our view in sync
  function onTurn(pov) {
    if (goal.current) return
    view.current = { ...view.current, lat: pov.lat + tiltAt(view.current.altitude), lng: pov.lng }
  }

  // pins get closer to each other when the globe is small, so the grouping depends on its size.
  // rounded, so the notes are not rebuilt on every frame
  const gap = Math.max(1, Math.round((NOTE_GAP / radiusAt(altitude, height)) * 57.3))
  const groups = useMemo(() => groupMemories(memories, gap), [memories, gap])
  const thread = useMemo(() => threadBetween(groups), [groups])

  function openGroup(group) {
    if (opened.current) return
    moveTo({ lat: group.lat, lng: group.lng, altitude: MAP_ALTITUDE })
    const spread = Math.max(...group.memories.map((m) => Math.abs(m.lat - group.lat) + Math.abs(m.lng - group.lng)))
    // one place: street level. many places: far enough to see all of them
    openMap(group, spread < 0.02 ? 14 : clamp(Math.round(8.5 - Math.log2(spread)), 4, 13))
  }

  const radius = radiusAt(altitude, height) + 14

  return (
    <div
      ref={stageRef}
      className={'globe-stage' + (leaving ? ' is-leaving' : '')}
      style={{ pointerEvents: spinning ? 'none' : 'auto' }}
    >
      <div
        className="globe-ring"
        style={{ width: radius * 2, height: radius * 2, top: height / 2 + offsetY }}
      />
      <Globe
        ref={globeRef}
        width={width}
        height={height}
        globeOffset={[0, offsetY]}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="/textures/atlas.jpg"
        showAtmosphere={false}
        onGlobeReady={() => setTimeout(() => setReady(true))}
        onZoom={onTurn}
        htmlElementsData={spinning ? NOTHING : groups}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0}
        htmlTransitionDuration={0}
        htmlElement={(group) => createNote(group, openGroup)}
        arcsData={spinning ? NOTHING : thread}
        arcColor={() => '#c2352b'}
        arcStroke={0.35}
        arcAltitudeAutoScale={0.12}
        arcDashLength={0.03}
        arcDashGap={0.025}
        arcsTransitionDuration={0}
      />
    </div>
  )
}

export default AtlasGlobe
