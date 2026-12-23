// the small note / polaroid pinned on the globe.
// globe.gl wants a plain html element, so this is normal DOM code and not a component

// paper colors from the style guide
export const PAPER = {
  mutluluk: '#F6D56B',
  ask: '#F0B9A6',
  huzur: '#C9DFD8',
  nostalji: '#C5CBE0',
  huzun: '#C5CBE0',
  heyecan: '#D3D59B',
  gurur: '#EBD9A6',
  korku: '#B9BFC4',
}
// a memory without an emotion is a plain white paper, so it does not look like "Mutluluk"
const PLAIN_PAPER = '#FFFCF3'
export function paperOf(emotion) {
  return PAPER[emotion] || PLAIN_PAPER
}

// the thread between memories of the same emotion. darker than the papers, so it shows on land and sea
export const THREAD = {
  mutluluk: '#D9920A',
  ask: '#C2352B',
  huzur: '#3E8E5A',
  nostalji: '#8A5A2B',
  huzun: '#3F6FB0',
  heyecan: '#E0601F',
  gurur: '#7B4BA0',
  korku: '#3D4A5C',
}

const TACK =
  '<svg class="gn-tack" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 19v14" stroke="#4b5a5f" stroke-width="2" stroke-linecap="round"/><ellipse cx="13" cy="18" rx="8" ry="3.5" fill="#8f231c"/><path d="M8 9h10l1.5 9h-13z" fill="#a92c23"/><ellipse cx="13" cy="8" rx="9" ry="6" fill="#c2352b"/><ellipse cx="10.5" cy="6" rx="3.5" ry="1.8" fill="#ec8a7c"/></svg>'

function add(parent, tag, className, text) {
  const el = document.createElement(tag)
  el.className = className
  if (text) el.textContent = text // textContent, so user text can never become html
  parent.appendChild(el)
  return el
}

function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
}

export function createNote(group, onOpen) {
  const memory = group.memories[0]
  const more = group.memories.length - 1

  // globe.gl moves the outer element, so our own animation needs an inner one
  const outer = document.createElement('div')
  outer.className = 'gn-spot'
  outer.memories = group.memories // for takePicture in AtlasGlobe
  const button = add(outer, 'button', 'gn-pin')
  button.type = 'button'
  button.style.setProperty('--tilt', (Number(memory.id) % 2 ? -3 : 2) + 'deg')

  const paper = add(button, 'span', memory.photoUrl ? 'gn-paper gn-polaroid' : 'gn-paper')
  if (memory.photoUrl) {
    add(paper, 'img', 'gn-photo').src = memory.photoUrl
  } else {
    paper.style.background = paperOf(memory.emotion)
  }
  add(paper, 'span', 'gn-title', memory.title)
  const place = memory.city || memory.placeName
  add(paper, 'span', 'gn-meta', (place ? place + ', ' : '') + formatDate(memory.date))
  if (more > 0) add(paper, 'span', 'gn-more', '+' + more + ' anı daha')
  button.insertAdjacentHTML('beforeend', TACK)
  if (more > 0) add(button, 'span', 'gn-count', String(more + 1))

  // hover or keyboard focus makes it big, one click or tap opens the memory
  button.addEventListener('focus', () => button.classList.add('is-open'))
  button.addEventListener('blur', () => button.classList.remove('is-open'))
  button.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') button.blur()
  })
  button.addEventListener('click', () => onOpen(group))
  return outer
}

// a new pin on a clicked spot, with a button that opens the "Yeni anı" window
export function createDraft(onAdd) {
  const outer = document.createElement('div')
  outer.className = 'gn-spot'
  outer.insertAdjacentHTML('beforeend', TACK)
  const button = add(outer, 'button', 'btn btn-card gn-draft', 'Buraya anı ekle')
  button.type = 'button'
  button.addEventListener('click', onAdd)
  return outer
}
