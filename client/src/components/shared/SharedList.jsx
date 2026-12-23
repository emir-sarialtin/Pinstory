import { Link } from 'react-router-dom'
import { currentUserId, formatDate } from '../memory/memoryUtils.js'
import { newestFirst } from '../../services/memories.js'
import { faceOf, otherNames } from './sharedUtils.js'
import './shared.css'

// the shared memories of the signed-in user on the profile page, as small pinned papers.
// a click opens the memory on the map.
// on the profile of a friend the same list shows only the ones we have together (title says so)
function SharedList({ memories, title = 'Ortak anılar' }) {
  const me = currentUserId()

  return (
    <section className="sh-list" aria-labelledby="sh-list-title">
      <h2 id="sh-list-title" className="font-display text-2xl">
        {title}
      </h2>
      {memories.length === 0 ? (
        <p className="sh-list-empty">
          Henüz ortak anın yok. Bir arkadaşının haritasında bir anıyı açıp “Ortak ol” diyerek başlayabilirsin.
        </p>
      ) : (
        <ul className="sh-papers">
          {newestFirst(memories).map((whole, i) => {
            const memory = faceOf(whole, me)
            return (
              <li key={memory.id}>
                <Link
                  to={'/?memory=' + memory.id}
                  className={'sh-paper' + (memory.photoUrl ? ' has-photo' : '')}
                  style={{ '--tilt': (i % 2 ? 1 : -1) * (0.8 + (i % 3) * 0.4) + 'deg' }}
                >
                  <span className="mc-tack" aria-hidden="true" />
                  {memory.photoUrl && <img src={memory.photoUrl} alt="" loading="lazy" />}
                  <span className="sh-paper-title">{memory.title}</span>
                  <span className="sh-paper-meta">{otherNames(memory, me)} ile</span>
                  <span className="sh-paper-meta">
                    {formatDate(memory.date)}
                    {memory.shared.views && ', ' + memory.shared.views.length + ' gözden'}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default SharedList
