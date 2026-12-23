import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { THREAD, createDraft, createNote } from './globeNote.js'
import OrbitCapsule from '../sky/OrbitCapsule.jsx'
import { MAP_TILES } from '../../services/mapTiles.js'
import { TILE_HEIGHT, createTiles } from './globeTiles.js'
import {
  CLOSE_ALTITUDE,
  MIN_ALTITUDE,
  altitudeFor,
  groupMemories,
  radiusAt,
  restingGlobe,
  threadBetween,
  turn,
} from './globeMath.js'
import './globe.css'

const NOTHING = []
const NOTE_GAP = 75 // px between two pins before they become one
const TILE_ALTITUDE = 0.5 // map tiles are shown below this height
const ADD_ALTITUDE = 0.15 // a click is exact enough to add a memory below this height
const DIVE_ALTITUDE = 0.04 // how deep the login dive goes

// how high the middle of a line piece must be so it does not go under the ground.
// a piece of 6 degrees sinks about 0.0006 globe radiuses, a short one almost nothing
function lineHeight(degrees) {
  const half = (degrees * Math.PI) / 360
  const sink = 1 - (Math.cos(half) + 3 * Math.cos(half / 2)) / 4
  return TILE_HEIGHT * 3 + sink * 1.2
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// the place under a point of the screen (px), or null next to the globe.
// globe.gl has toGlobeCoords for this, but its globe is made of flat pieces:
// at street level that is off by a lot, so we use a perfect ball
function coordsAt(globe, x, y) {
  const camera = globe.camera()
  camera.updateMatrixWorld()
  const { width, height } = globe.renderer().domElement.getBoundingClientRect()
  const from = camera.position
  const ray = from.clone().set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5)
  ray.unproject(camera).sub(from).normalize()
  const radius = globe.getGlobeRadius() * (1 + TILE_HEIGHT)
  const along = from.dot(ray)
  const inside = along ** 2 - from.lengthSq() + radius ** 2
  if (inside < 0) return null
  const point = ray.multiplyScalar(-along - Math.sqrt(inside)).add(from)
  const { lat, lng } = globe.toGeoCoords(point)
  return { lat, lng }
}

// a frozen copy of what is on the screen, and where the pin of each memory is.
// the list page uses it: there the pins fly away and become the list
function takePicture(globe, stage) {
  if (!globe || lessMotion()) return null
  const pins = new Map()
  stage.querySelectorAll('.gn-spot').forEach((spot) => {
    const pin = spot.querySelector('.gn-pin')?.getBoundingClientRect()
    // a pin behind the globe is hidden, so it has no size
    if (!pin?.width) return
    spot.memories.forEach((m) => pins.set(m.id, { x: pin.left + 13, y: pin.top + 33 }))
  })

  const picture = stage.cloneNode(true)
  // the copy of a canvas is empty. webgl only keeps its picture right after drawing it
  const canvas = globe.renderer().domElement
  globe.renderer().render(globe.scene(), globe.camera())
  const copy = picture.querySelectorAll('canvas')[[...stage.querySelectorAll('canvas')].indexOf(canvas)]
  copy.getContext('2d').drawImage(canvas, 0, 0)
  const box = stage.getBoundingClientRect()
  picture.classList.add('nl-ghost')
  Object.assign(picture.style, { inset: 'auto', left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' })
  return { picture, pins }
}

// the big atlas globe with its lower half below the edge of the screen.
// spinning: landing page, turns by itself and can not be touched.
// otherwise: the user's memory network. zooming in goes down to the streets on the same globe.
// start: where to look first, onOpen(memories): a note was clicked, onAdd(place): "add a memory here"
// (without onAdd nothing can be added, that is the map of a friend)
// capsules: the closed time capsules, each one flies around the globe as a satellite. onCapsules(capsule): one was clicked or came down
// sky: what is shown over the sky while the globe rests (the question), it goes away when we zoom in
function AtlasGlobe({
  ref,
  width,
  height,
  spinning,
  start,
  memories = NOTHING,
  capsules = NOTHING,
  onOpen,
  onAdd,
  onClose,
  onCapsules,
  sky,
}) {
  const globeRef = useRef()
  const stageRef = useRef()
  const tilesRef = useRef(null)

  // the resting size. the landing page shows a bit less of the globe
  const rest = restingGlobe(width, height)
  const homeRadius = spinning ? clamp(width * 0.485, height * 0.5, height * 0.6) : rest.radius
  const homeAltitude = altitudeFor(homeRadius, height)

  // view = the place we look at + how high we are.
  // it lives in a ref because it changes on every frame of a movement
  const view = useRef({ lat: 39, lng: 10, altitude: homeAltitude })
  const goal = useRef(null)
  const frame = useRef(0)
  const tileTimer = useRef(0)
  const [ready, setReady] = useState(false)
  const [altitude, setAltitude] = useState(homeAltitude)
  const [draft, setDraft] = useState(null)
  const canAdd = Boolean(onAdd)

  // 1 = resting (lower half cut), 0 = close, globe centered on the screen
  const cutAt = useCallback(
    (alt) => clamp((alt - CLOSE_ALTITUDE) / (homeAltitude - CLOSE_ALTITUDE), 0, 1),
    [homeAltitude],
  )
  const offsetY = cutAt(altitude) * height * (spinning ? 0.5 : 0.46)

  // load the tiles for what we see now, but not on every frame
  const updateTiles = useCallback(() => {
    const tiles = tilesRef.current
    if (!tiles) return
    tiles.visible = view.current.altitude < TILE_ALTITUDE
    if (!tiles.visible || tileTimer.current) return
    tileTimer.current = setTimeout(() => {
      tileTimer.current = 0
      tiles.updatePov(globeRef.current.camera())
    }, 150)
  }, [])

  // with the lower half cut we aim the camera lower, so the place itself stays in the visible part
  const applyView = useCallback(() => {
    const v = view.current
    globeRef.current?.pointOfView({ lat: v.lat - 21 * cutAt(v.altitude), lng: v.lng, altitude: v.altitude }, 0)
    setAltitude(v.altitude)
    updateTiles()
  }, [cutAt, updateTiles])

  // the movement always uses the newest applyView, also when the window size changes meanwhile
  const applyRef = useRef(applyView)
  useEffect(() => {
    applyRef.current = applyView
  }, [applyView])

  const homeRef = useRef(homeAltitude) // the newest resting height, for the movements

  // move a bit closer to the goal on every frame.
  // goal.hold = { x, y, place }: zoom, but keep this place under this point of the screen
  const moveTo = useCallback((next) => {
    goal.current = next
    cancelAnimationFrame(frame.current)
    let last = performance.now()

    function step(now) {
      const v = view.current
      const g = goal.current
      const part = lessMotion() ? 1 : 1 - Math.exp(-(now - last) / 160)
      last = now
      let dLat = 0
      let dLng = 0
      if (g.hold) {
        const under = coordsAt(globeRef.current, g.hold.x, g.hold.y)
        const max = v.altitude * 20 // near the edge of the globe one pixel can be many degrees
        if (under) {
          dLat = clamp(g.hold.place.lat - under.lat, -max, max)
          dLng = clamp(turn(under.lng, g.hold.place.lng), -max, max)
        }
      } else {
        dLat = g.lat - v.lat
        dLng = turn(v.lng, g.lng)
      }
      const ratio = g.altitude / v.altitude
      const done = Math.abs(dLat) + Math.abs(dLng) < v.altitude * 0.01 && Math.abs(ratio - 1) < 0.003
      const move = done || g.hold ? 1 : part
      view.current = {
        lat: clamp(v.lat + dLat * move, -80, 85),
        lng: v.lng + dLng * move,
        altitude: done ? g.altitude : v.altitude * ratio ** part,
      }
      applyRef.current()
      if (done) goal.current = null
      else frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }, [])

  // one more full turn that slows down and stops at this place, takes `time` ms.
  // if we were zoomed in, it also goes back up to the resting height
  const spinTo = useCallback(
    (place, time) => {
      if (lessMotion()) return moveTo({ ...place, altitude: homeRef.current })
      cancelAnimationFrame(frame.current)
      const from = view.current
      // the same direction as the slow spin of the landing page
      const way = turn(from.lng, place.lng)
      const degrees = (way > 0 ? way - 360 : way) - 360
      goal.current = { ...place, altitude: homeRef.current }
      const began = performance.now()

      function step(now) {
        const t = clamp((now - began) / time, 0, 1)
        const eased = 1 - (1 - t) ** 3
        view.current = {
          lat: from.lat + (place.lat - from.lat) * eased,
          lng: from.lng + degrees * eased,
          altitude: from.altitude + (homeRef.current - from.altitude) * eased,
        }
        applyRef.current()
        if (t < 1) frame.current = requestAnimationFrame(step)
        else goal.current = null
      }
      frame.current = requestAnimationFrame(step)
    },
    [moveTo],
  )

  // login: fly straight down into the globe, slow at first and then very fast. takes `time` ms.
  // the globe stays down there, the resting position below brings it back up after the login
  const dive = useCallback((time) => {
    cancelAnimationFrame(frame.current)
    const from = view.current
    goal.current = { ...from, altitude: DIVE_ALTITUDE }
    const began = performance.now()

    function step(now) {
      const t = clamp((now - began) / time, 0, 1)
      // heights are multiplied, not added: this way the ground comes closer at an even speed
      view.current = { ...from, altitude: from.altitude * (DIVE_ALTITUDE / from.altitude) ** (t * t) }
      applyRef.current()
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }, [])

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      clearTimeout(tileTimer.current)
      tileTimer.current = 0
    },
    [],
  )

  // factor < 1 = closer. hold: the place under the cursor stays there, without it we zoom to the middle
  const zoomBy = useCallback(
    (factor, hold) => {
      if (spinning) return
      const from = goal.current || view.current
      const altitude = clamp(from.altitude * factor, MIN_ALTITUDE, homeAltitude * 1.25)
      // after a zoom with `hold` the goal has no place of its own, so take the current one
      const { lat, lng } = from.hold ? view.current : from
      moveTo({ lat, lng, altitude, hold })
    },
    [spinning, homeAltitude, moveTo],
  )

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomBy(0.5),
      zoomOut: () => zoomBy(2),
      flyTo: (place, alt) => moveTo({ lat: place.lat, lng: place.lng, altitude: Math.min(alt, view.current.altitude) }),
      spinTo,
      dive,
      clearDraft: () => setDraft(null),
      takePicture: () => takePicture(globeRef.current, stageRef.current),
    }),
    [zoomBy, moveTo, spinTo, dive],
  )

  // camera settings
  useEffect(() => {
    if (!ready) return
    const controls = globeRef.current.controls()
    controls.enableZoom = false // we do the zooming ourselves (see below)
    controls.enableRotate = !spinning
    controls.autoRotateSpeed = 0.5
    controls.autoRotate = spinning && !lessMotion()
  }, [ready, spinning])

  // the map tiles are only needed on the user's own globe
  useEffect(() => {
    if (!ready || spinning) return
    const globe = globeRef.current
    const tiles = createTiles(globe.getGlobeRadius())
    tilesRef.current = tiles
    globe.scene().add(tiles)
    updateTiles()
    return () => {
      globe.scene().remove(tiles)
      tiles.clearTiles()
      tilesRef.current = null
    }
  }, [ready, spinning, updateTiles])

  // resting position. after login this is the move from the spinning globe to the user's memories
  useEffect(() => {
    if (!ready) return
    if (spinning) {
      cancelAnimationFrame(frame.current)
      goal.current = null
      view.current = { lat: 39, lng: view.current.lng, altitude: homeRef.current }
      applyRef.current()
    } else {
      // before the memories are loaded there is no place yet: only go (back) up to the resting height
      moveTo({ ...(start || view.current), altitude: homeRef.current })
    }
  }, [ready, spinning, start, moveTo])

  // the window size changed: keep the resting size right, but do not move when zoomed in
  useEffect(() => {
    const wasResting = view.current.altitude > homeRef.current * 0.95
    homeRef.current = homeAltitude
    if (goal.current && goal.current.altitude > CLOSE_ALTITUDE) goal.current.altitude = homeAltitude
    else if (wasResting) view.current = { ...view.current, altitude: homeAltitude }
    if (ready) applyView()
  }, [ready, homeAltitude, applyView])

  // wheel, pinch and click
  useEffect(() => {
    const stage = stageRef.current
    if (!ready || spinning) return
    let hold = null // the place under the cursor, remembered until the gesture ends
    let fingers = 0
    let down = null

    function placeAt(x, y) {
      const box = stage.getBoundingClientRect()
      return coordsAt(globeRef.current, x - box.left, y - box.top)
    }
    function holdAt(x, y) {
      const box = stage.getBoundingClientRect()
      const place = placeAt(x, y)
      return place && { x: x - box.left, y: y - box.top, place, clientX: x, clientY: y }
    }
    function onWheel(e) {
      e.preventDefault()
      const moved = hold && Math.hypot(e.clientX - hold.clientX, e.clientY - hold.clientY) > 4
      // while the globe still moves keep the same place, otherwise small errors add up
      if (!goal.current?.hold || moved) hold = holdAt(e.clientX, e.clientY)
      const pixels = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY
      zoomBy(Math.exp(clamp(pixels, -120, 120) * 0.0024), hold)
    }
    function fingerGap(e) {
      const [a, b] = e.touches
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    }
    function onTouchStart(e) {
      if (e.touches.length !== 2) return
      down = null
      const [a, b] = e.touches
      fingers = fingerGap(e)
      hold = holdAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
    }
    function onTouchMove(e) {
      if (e.touches.length !== 2 || !fingers) return
      const gap = fingerGap(e)
      zoomBy(fingers / gap, hold)
      fingers = gap
    }
    function onDown(e) {
      // a drag takes over from a movement that is still running
      if (e.target.closest('.gn-spot, .ob-spot')) return
      cancelAnimationFrame(frame.current)
      goal.current = null
      down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null
    }
    // a click on an empty spot: close what is open, or offer to add a memory there
    function onUp(e) {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
      down = null
      const spot = placeAt(e.clientX, e.clientY)
      const exact = canAdd && view.current.altitude < ADD_ALTITUDE
      setDraft((old) => (old || !exact ? null : spot))
      onClose()
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    stage.addEventListener('touchstart', onTouchStart, { passive: true })
    stage.addEventListener('touchmove', onTouchMove, { passive: true })
    stage.addEventListener('pointerdown', onDown, true)
    stage.addEventListener('pointerup', onUp, true)
    return () => {
      stage.removeEventListener('wheel', onWheel)
      stage.removeEventListener('touchstart', onTouchStart)
      stage.removeEventListener('touchmove', onTouchMove)
      stage.removeEventListener('pointerdown', onDown, true)
      stage.removeEventListener('pointerup', onUp, true)
    }
  }, [ready, spinning, zoomBy, onClose, canAdd])

  // turned by hand (or by the spin): keep our view in sync
  function onTurn(pov) {
    if (goal.current) return
    view.current = { ...view.current, lat: pov.lat + 21 * cutAt(view.current.altitude), lng: pov.lng }
    updateTiles()
  }

  // how far apart pins must be (in degrees) at this height, so the grouping follows the zoom.
  // it changes in steps, so the notes are not rebuilt on every frame
  const pxPerDegree = radiusAt(Math.max(altitude, CLOSE_ALTITUDE), height) / 57.3
  const closer = Math.max(1, CLOSE_ALTITUDE / altitude)
  const gap = 2 ** (Math.round(Math.log2(NOTE_GAP / pxPerDegree / closer) * 2) / 2)
  const groups = useMemo(() => groupMemories(memories, gap), [memories, gap])
  const thread = useMemo(() => threadBetween(groups, gap * 0.2), [groups, gap])

  function openGroup(group) {
    setDraft(null)
    // turn to it without zooming. a shared pin opens too, the card has next / previous
    moveTo({ lat: group.lat, lng: group.lng, altitude: view.current.altitude })
    onOpen(group.memories)
  }

  const spots = useMemo(() => (draft ? [...groups, { ...draft, draft: true }] : groups), [groups, draft])
  const radius = radiusAt(altitude, height) + 14

  return (
    <div ref={stageRef} className="globe-stage" style={{ pointerEvents: spinning ? 'none' : 'auto' }}>
      {/* only from far away, up close the ring is outside of the screen */}
      {altitude > CLOSE_ALTITUDE * 0.8 && (
        <div
          className="globe-ring"
          style={{
            width: radius * 2,
            height: radius * 2,
            top: height / 2 + offsetY,
          }}
        />
      )}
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
        htmlElementsData={spinning ? NOTHING : spots}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={TILE_HEIGHT}
        htmlTransitionDuration={0}
        htmlElement={(spot) =>
          spot.draft ? createDraft(() => onAdd({ lat: spot.lat, lng: spot.lng })) : createNote(spot, openGroup)
        }
        arcsData={spinning ? NOTHING : thread}
        arcColor={(arc) => THREAD[arc.emotion]}
        arcStroke={gap * 0.045}
        // close to the ground, but always above the map tiles (see lineHeight)
        arcStartAltitude={TILE_HEIGHT * 1.5}
        arcEndAltitude={TILE_HEIGHT * 1.5}
        arcAltitude={(arc) => lineHeight(arc.length)}
        arcDashLength="dashLength"
        arcDashGap="dashGap"
        arcsTransitionDuration={0}
      />
      {!spinning && altitude > homeAltitude * 0.9 && sky}
      {/* the time capsules in orbit, they leave when we go down to the map */}
      {!spinning && capsules.length > 0 && altitude > CLOSE_ALTITUDE && (
        <OrbitCapsule
          centerX={width / 2}
          centerY={height / 2 + offsetY}
          globeRadius={radius}
          // the same share of the globe as when it rests, so the path grows with the globe
          orbitRadius={radius * (1 + rest.orbitGap / rest.radius)}
          width={width}
          height={height}
          capsules={capsules}
          onOpen={onCapsules}
        />
      )}
      {altitude < TILE_ALTITUDE && !spinning && (
        // our own constant text, nothing from the user
        <p
          className="absolute right-0 bottom-16 bg-card/80 px-2 text-xs text-ink sm:bottom-0 [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: MAP_TILES.attribution }}
        />
      )}
    </div>
  )
}

export default AtlasGlobe
