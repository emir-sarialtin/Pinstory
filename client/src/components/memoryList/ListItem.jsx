import { paperOf } from '../globe/globeNote.js'
import { emotionOf } from '../yearReview/emotions.js'
import { currentUserId, formatDate, tagLabel } from '../memory/memoryUtils.js'
import { faceOf, otherNames } from '../shared/sharedUtils.js'

// one memory on the nerve line: the same note / polaroid as on the globe, just opened.
// link: what it shares with the memory under the mouse (or undefined)
function ListItem({ memory: whole, index, link, active, onActive, onOpen }) {
  // a shared memory with more than one side shows our own side in the list
  const me = currentUserId()
  const memory = faceOf(whole, me)
  const place = memory.placeName || memory.city
  const reasons = link && [...link.people, link.place, link.emotion && emotionOf(link.emotion).label].filter(Boolean)

  return (
    <li
      data-memory={memory.id}
      className={
        'nl-item ' + (index % 2 ? 'nl-right' : 'nl-left') + (link ? ' is-linked' : '') + (active ? ' is-active' : '')
      }
      style={{ '--tilt': (index % 2 ? 1 : -1) * (0.6 + (index % 3) * 0.5) + 'deg', '--order': Math.min(index, 8) }}
    >
      <span className={'nl-node' + (index % 4 > 1 ? ' nl-node-far' : '')} />
      <button
        type="button"
        className={'nl-card' + (memory.photoUrl ? ' nl-polaroid' : '')}
        style={memory.photoUrl ? undefined : { background: paperOf(memory.emotion) }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && onActive(memory.id)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && onActive(null)}
        onFocus={(e) => e.target.matches(':focus-visible') && onActive(memory.id)}
        onBlur={() => onActive(null)}
        onClick={() => onOpen(whole)}
      >
        {memory.photoUrl && (
          // a memory with a video shows a still picture of it here, with a small play mark
          <span className={'nl-media' + (memory.videoUrl ? ' is-video' : '')}>
            <img src={memory.photoUrl} alt="" loading="lazy" className="nl-photo" />
          </span>
        )}
        <span className="nl-title">{memory.title}</span>
        <span className="nl-meta">
          <time dateTime={memory.date}>{formatDate(memory.date)}</time>
          {place && ', ' + place}
        </span>
        {memory.note && <span className="nl-note">{memory.note}</span>}
        {(memory.people.length > 0 || memory.tags.length > 0) && (
          <span className="nl-meta">{[...memory.people, ...memory.tags.map(tagLabel)].join('  ')}</span>
        )}
        {memory.shared && <span className="nl-meta nl-shared">{otherNames(memory, me)} ile ortak anı</span>}
      </button>
      {reasons && <span className={'nl-why nl-' + link.kind}>{reasons.join(', ')}</span>}
    </li>
  )
}

export default ListItem
