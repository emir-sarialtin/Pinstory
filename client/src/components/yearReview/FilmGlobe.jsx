import { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import Globe from 'react-globe.gl'
import { distance, radiusAt } from '../globe/globeMath.js'
import { TILE_HEIGHT, createTiles } from '../globe/globeTiles.js'
import { emotionOf } from './emotions.js'
import { between, flyBetween, viewFor } from './filmCamera.js'
import { drawNetwork, drawPin, drawRing, drawThread, makeNetwork } from './filmDrawing.js'
import { clamp, ease, lessMotion, part, sceneTimes } from './timeline.js'

const TILE_ALTITUDE = 0.5 // same as on the home screen: map tiles only when we are close
const POINTS = 56 // of one piece of thread

// the globe of the year review film. it has no clock of its own: the film calls
// draw(sceneIndex, time) on every frame, so pause and skip always fit together.
function FilmGlobe({ ref, scenes, width, height, onReady }) {
  const globeRef = useRef()
  const canvas = useRef()
  const box = useRef()
  const shade = useRef()
  const tiles = useRef(null)
  const tilesAt = useRef(0)
  const view = useRef(null) // where the camera is now
  const from = useRef(null) // where it was when this scene started
  const lastScene = useRef(-1)

  const stops = useMemo(() => scenes.filter((s) => s.type === 'memory').map((s) => s.memory), [scenes])
  const network = useMemo(() => makeNetwork(scenes[scenes.length - 1].memories), [scenes])
  // the way of the thread between two stops, as points in the 3d world
  const threads = useRef([])

  function globeReady() {
    const globe = globeRef.current
    // we draw the globe ourselves, exactly together with the thread
    globe.pauseAnimation()
    threads.current = stops.slice(1).map((b, i) => {
      const a = stops[i]
      const far = distance(a, b)
      if (far < 0.0005) return []
      return Array.from({ length: POINTS + 1 }, (_, k) => {
        const t = k / POINTS
        const place = between(a, b, t)
        // a flat curve, higher when the way is longer
        const lift = (far / 57.3) * 0.16 * Math.sin(t * Math.PI)
        return globe.getCoords(place.lat, place.lng, TILE_HEIGHT * 2 + lift)
      })
    })
    tiles.current = createTiles(globe.getGlobeRadius())
    globe.scene().add(tiles.current)
    onReady()
  }
  useEffect(() => () => tiles.current?.clearTiles(), [])

  const draw = useCallback(
    (index, time) => {
      const globe = globeRef.current
      const scene = scenes[index]
      if (!globe || !scene) return
      const phone = width < 640
      const stop = scene.type === 'memory' ? stops.indexOf(scene.memory) : -1
      const { travel } = sceneTimes(scene)
      const goal = viewFor(scene, stops, stop, phone)

      if (lastScene.current !== index) {
        lastScene.current = index
        from.current = view.current || goal
      }
      const t = travel === 0 || lessMotion() ? 1 : clamp(time / travel)
      const v = flyBetween(from.current, goal, t)
      // a very slow move at the end, so the picture never freezes
      const rest = lessMotion() ? 0 : Math.max(0, time - travel) / 1000
      if (scene.type === 'intro') {
        v.lng -= Math.max(0, 7.6 - rest) * 6
        v.altitude *= 1 + Math.max(0, 7.6 - rest) * 0.03
      } else if (scene.type === 'memory') {
        v.altitude *= 1 - Math.min(rest, 7) * 0.012
      }
      view.current = v

      // ---------- the globe ----------
      const camera = globe.camera()
      globe.pointOfView({ lat: v.lat, lng: v.lng, altitude: v.altitude }, 0)
      camera.lookAt(0, 0, 0) // normally the paused animation does this
      camera.setViewOffset(width, height, width * (0.5 - v.x), height * (0.5 - v.y), width, height)
      camera.updateMatrixWorld()
      tiles.current.visible = v.altitude < TILE_ALTITUDE
      if (tiles.current.visible && performance.now() - tilesAt.current > 150) {
        tilesAt.current = performance.now()
        tiles.current.updatePov(camera)
      }
      globe.renderer().render(globe.scene(), camera)

      // ---------- from the 3d world to the screen ----------
      const eye = camera.position
      const radius = globe.getGlobeRadius()
      const horizon = Math.sqrt(eye.lengthSq() - radius ** 2)
      const point = eye.clone()
      const ahead = camera.getWorldDirection(eye.clone())
      function toScreen(p, always) {
        point.set(p.x, p.y, p.z).sub(eye)
        if (!always) {
          if (point.dot(ahead) <= 0) return null // behind the camera
          // behind the globe: further than the horizon and the line to it goes through the ball
          const far = point.length()
          const along = -point.dot(eye) / far
          if (far > horizon && along > 0 && eye.lengthSq() - along ** 2 < radius ** 2) return null
        }
        point.set(p.x, p.y, p.z).project(camera)
        return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }
      }
      const placeOf = (m, always) => toScreen(globe.getCoords(m.lat, m.lng, TILE_HEIGHT), always)

      // ---------- thread, pins, neurons ----------
      const c = canvas.current.getContext('2d')
      const sharp = canvas.current.width / width
      c.setTransform(sharp, 0, 0, sharp, 0, 0)
      c.clearRect(0, 0, width, height)

      const last = scene.type === 'outro'
      const all = last || scene.type === 'stats'
      // behind the numbers the thread is pale, at the end it goes away
      const fade = last ? 0.3 * (1 - part(time, 700, 1300)) : scene.type === 'stats' ? 1 - 0.7 * t : 1

      // the brass ring from the home screen, only when the whole globe is visible
      const appear = scene.type === 'intro' ? ease(part(time, 2600, 2800)) : 1
      const ring = part(v.altitude, 0.6, 0.4) * fade * appear
      if (ring > 0) {
        c.globalAlpha = ring
        c.strokeStyle = '#c9a65a'
        c.lineWidth = 3
        c.beginPath()
        c.arc(width * v.x, height * v.y, radiusAt(v.altitude, height) + 14, 0, 7)
        c.stroke()
        c.globalAlpha = 1
      }

      threads.current.forEach((points, i) => {
        const drawn = all || i + 1 < stop ? 1 : i + 1 === stop ? ease(t) : 0
        if (drawn === 0) return
        const count = drawn * POINTS
        const seen = points.slice(0, Math.floor(count) + 1).map((p) => toScreen(p))
        const next = points[Math.floor(count) + 1]
        if (next) {
          // the tip of the thread is between two points
          const tip = points[Math.floor(count)]
          const rest = count % 1
          seen.push(
            toScreen({
              x: tip.x + (next.x - tip.x) * rest,
              y: tip.y + (next.y - tip.y) * rest,
              z: tip.z + (next.z - tip.z) * rest,
            }),
          )
        }
        drawThread(c, seen, fade)
      })

      stops.forEach((m, i) => {
        const here = i === stop
        const drop = all || i < stop ? 1 : here ? part(time, travel - 350, 420) : 0
        drawPin(c, placeOf(m), lessMotion() && here ? 1 : drop, here ? 1.35 : 0.85, fade)
        if (here && !lessMotion()) drawRing(c, placeOf(m), part(time, travel + 50, 1100), emotionOf(m.emotion).color)
      })

      if (last) drawNetwork(c, network, lessMotion() ? 9000 : time, width, height, (m) => placeOf(m, true))

      // the dark opening, and less light behind the numbers and the neurons
      box.current.style.opacity = appear
      const before = scenes[index - 1]?.type === 'stats' ? 0.62 : 0
      shade.current.style.opacity =
        scene.type === 'stats' ? 0.62 * t : last ? before + (0.93 - before) * part(time, 300, 1900) : 0
    },
    [scenes, stops, network, width, height],
  )

  useImperativeHandle(ref, () => ({ draw }), [draw])

  const sharp = Math.min(window.devicePixelRatio || 1, 2)
  return (
    <div aria-hidden="true">
      <div ref={box} className="fm-globe">
        <Globe
          ref={globeRef}
          width={width}
          height={height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="/textures/atlas.jpg"
          showAtmosphere={false}
          animateIn={false} // the film has its own opening
          enablePointerInteraction={false}
          onGlobeReady={() => setTimeout(globeReady)}
        />
        <div className="fm-vignette" />
      </div>
      <div ref={shade} className="fm-shade" />
      <canvas
        ref={canvas}
        className="fm-canvas"
        width={width * sharp}
        height={height * sharp}
        style={{ width, height }}
      />
    </div>
  )
}

export default FilmGlobe
