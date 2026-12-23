// what is drawn in the sky behind the globe (no react here)

// the figures of an old sky atlas. stars: [x, y] from 0 to 1 inside the figure's own box,
// lines: which two stars are joined. tall: height of the box compared to its width
export const FIGURES = {
  buyukayi: {
    name: 'Büyükayı',
    tall: 0.5,
    stars: [[0, 0.2], [0.2, 0.06], [0.37, 0.15], [0.55, 0.32], [0.6, 0.72], [0.92, 0.8], [0.98, 0.34]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  kralice: {
    name: 'Kraliçe',
    tall: 0.55,
    stars: [[0, 0.1], [0.22, 0.85], [0.5, 0.35], [0.75, 0.95], [1, 0.2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  avci: {
    name: 'Avcı',
    tall: 1.45,
    stars: [[0.18, 0.08], [0.78, 0.14], [0.38, 0.47], [0.5, 0.5], [0.62, 0.53], [0.28, 0.93], [0.85, 0.88]],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
  },
  kugu: {
    name: 'Kuğu',
    tall: 1.2,
    stars: [[0.55, 0], [0.5, 0.33], [0.42, 1], [0, 0.2], [1, 0.52]],
    lines: [[0, 1], [1, 2], [3, 1], [1, 4]],
  },
  calgi: {
    name: 'Çalgı',
    tall: 1.3,
    stars: [[0.35, 0], [0.55, 0.3], [0.15, 0.36], [0.4, 1], [0.8, 0.9]],
    lines: [[0, 1], [0, 2], [1, 2], [2, 3], [1, 4], [3, 4]],
  },
}

// where each figure goes: [figure, left, top, width], all as a share of the screen width / height.
// a figure that does not fit next to the globe on this screen is left out (see fits below)
const WIDE = [
  ['buyukayi', 0.05, 0.06, 0.15],
  ['kralice', 0.8, 0.07, 0.11],
  ['calgi', 0.67, 0.03, 0.035],
  ['avci', 0.035, 0.36, 0.075],
  ['kugu', 0.89, 0.34, 0.075],
]
const NARROW = [
  ['buyukayi', 0.05, 0.012, 0.32],
  ['kralice', 0.7, 0.012, 0.25],
]

// the questions of the sky. one of them is asked on a visit, and the "i" button next to it
// shows them all as examples. {ad} is the first name, it is left out until we know it
export const QUESTIONS = [
  'Bugün neyi hatırlıyorsun{ad}?',
  'Aklına ilk gelen yer neresi{ad}?',
  'En son nerede çok güldün?',
  'Hangi şarkı seni bir yere götürüyor{ad}?',
  'Bugün kimi özledin?',
  'Unutmak istemediğin bir an var mı{ad}?',
  'Geçen yaz neredeydin?',
  'Gökyüzüne bir yıldız daha ekleyelim mi{ad}?',
]
export function questionFor(index, name) {
  return QUESTIONS[index % QUESTIONS.length].replace('{ad}', name ? ', ' + name : '')
}

// the question of this visit: picked once and kept until the tab is closed,
// so it does not change when we come back from another page
export function visitQuestion() {
  let index = Number(sessionStorage.getItem('sky-question') ?? NaN)
  if (!(index >= 0 && index < QUESTIONS.length)) {
    index = Math.floor(Math.random() * QUESTIONS.length)
    sessionStorage.setItem('sky-question', index)
  }
  return index
}

// the same seed always gives the same "random" numbers, so a star never jumps to a new place
function randomFrom(seed) {
  let n = (seed * 2654435761) % 4294967296
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296
    return n / 4294967296
  }
}

// a number for any id, also for a text id
function seedOf(id) {
  if (Number.isFinite(Number(id))) return Math.abs(Number(id)) + 1
  return [...String(id)].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) % 1000003
}

// is this point in the open sky? not behind the globe, not on the question, not at the very edge.
// sky: restingGlobe() of globeMath.js plus width and height
function inSky(x, y, sky, room) {
  if (x < room || x > sky.width - room || y < room || y > sky.height - room) return false
  if (Math.hypot(x - sky.centerX, y - sky.centerY) < sky.radius + 18 + room) return false
  const onText = Math.abs(x - sky.centerX) < Math.min(sky.width * 0.46, 340) + room && Math.abs(y - sky.textY) < 30 + room
  return !onText
}

// the small pale stars that are always there. they drift to the left in two layers (NightSky),
// so they fill the whole screen, also behind the globe: an empty spot would drift along
// layer 0 = far and slow, layer 1 = a bit closer, bigger and faster
export function backgroundStars(sky, layer) {
  const random = randomFrom(11 + layer * 6)
  const all = Math.min(190, Math.round((sky.width * sky.height) / 8500))
  const count = Math.round(layer === 0 ? all * 0.65 : all * 0.35)
  const stars = []
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * sky.width,
      y: random() * sky.height,
      size: (layer === 0 ? 0.35 : 0.6) + random() * 0.45,
      blinks: i % 4 === 0,
      wait: random() * 6,
    })
  }
  return stars
}

// the figures that fit on this screen, with their stars in px
export function figuresFor(sky) {
  const places = sky.width < 640 ? NARROW : WIDE
  const shown = []
  places.forEach(([key, left, top, share]) => {
    const figure = FIGURES[key]
    const width = share * sky.width
    const height = width * figure.tall
    const stars = figure.stars.map(([x, y]) => ({ x: left * sky.width + x * width, y: top * sky.height + y * height }))
    if (!stars.every((s) => inSky(s.x, s.y, sky, 6))) return
    shown.push({
      key,
      // on a phone there is no room for the names
      name: sky.width < 640 ? '' : figure.name,
      stars,
      lines: figure.lines.map(([a, b]) => [stars[a], stars[b]]),
      // the name goes under the figure
      nameX: left * sky.width + width / 2,
      nameY: top * sky.height + height + 22,
    })
  })
  return shown
}

// one star for every memory. the place comes from the id of the memory,
// so a memory keeps its star and a new memory lights a new one
export function memoryStars(memories, sky) {
  const stars = []
  memories.forEach((memory) => {
    const random = randomFrom(seedOf(memory.id))
    for (let tries = 0; tries < 40; tries++) {
      const x = random() * sky.width
      const y = random() * sky.height
      // the first tries also keep away from the other stars
      const room = tries < 25 ? 14 : 0
      if (!inSky(x, y, sky, 10) || stars.some((s) => Math.hypot(s.x - x, s.y - y) < room)) continue
      stars.push({ id: memory.id, x, y, size: 0.55 + random() * 0.45, wait: random() * 1.2, blink: 3 + random() * 4 })
      break
    }
  })
  return stars
}
