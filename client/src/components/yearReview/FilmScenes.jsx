import EmotionAnimation from '../memory/EmotionAnimation.jsx'
import { formatDate, placeOf } from '../memory/memoryUtils.js'
import { emotionOf } from './emotions.js'
import HandYear from './HandYear.jsx'
import '../memory/memory.css'
import '../memory/memoryCard.css'

// what is written over the globe in each scene of the film

export function IntroScene({ scene }) {
  return (
    <div className="fm-center">
      <p className="fm-kicker">Yıl özeti</p>
      <HandYear year={scene.year} />
      <p className="fm-caption fm-intro-caption">{scene.caption}</p>
    </div>
  )
}

// phase: travel = on the way (only the month is shown), stay = the card is pinned, leave = it goes away.
// the card is the same polaroid / note as on the map, with the emotion animation of the memory
export function MemoryScene({ scene, phase }) {
  const m = scene.memory
  const place = placeOf(m)

  if (phase === 'travel') {
    return scene.monthLabel ? <p className="fm-month">{scene.monthLabel}</p> : null
  }
  return (
    <>
      <div className={'fm-card' + (phase === 'leave' ? ' is-leaving' : '')}>
        <EmotionAnimation emotion={m.emotion}>
          <article className={'oc-paper' + (m.photoUrl ? ' oc-polaroid' : ' oc-note')}>
            <span className="mc-tack" style={{ '--pin-color': emotionOf(m.emotion).color }} aria-hidden="true" />
            {/* a video plays without its sound here, the film has its own music */}
            {m.videoUrl ? (
              <video className="oc-photo" src={m.videoUrl} poster={m.photoUrl} muted loop playsInline autoPlay />
            ) : (
              m.photoUrl && <img className="oc-photo" src={m.photoUrl} alt="" />
            )}
            <h2 className="oc-title">{m.title}</h2>
            {m.note && <p className="oc-text">{m.note}</p>}
            {m.people.length > 0 && <p className="oc-small">Birlikte: {m.people.join(', ')}</p>}
            <div className="oc-foot">
              <span className="oc-place">{place}</span>
              <time className="oc-date" dateTime={m.date}>
                {formatDate(m.date)}
              </time>
            </div>
          </article>
        </EmotionAnimation>
      </div>
      <p className={'fm-subtitle' + (phase === 'leave' ? ' is-leaving' : '')}>{scene.caption}</p>
    </>
  )
}

function names(list) {
  return list.length > 1 ? list.slice(0, -1).join(', ') + ' ve ' + list[list.length - 1] : list[0]
}

// the numbers of the year, they come one after the other
export function StatsScene({ scene }) {
  const { total, cities, places, topEmotion, topPerson } = scene.stats
  // memories without a known city still have a place
  const where = cities > 0 ? { count: cities, text: 'farklı şehir' } : { count: places, text: 'farklı yer' }
  const together = topPerson && topPerson.names.length <= 3 ? topPerson : null

  return (
    <div className="fm-center">
      <h2 className="fm-kicker">Yılın sayıları</h2>
      <ul className="fm-stats">
        <li>
          <span className="fm-number" style={{ '--to': total }} aria-hidden="true" />
          <span className="sr-only">{total}</span>
          <span className="fm-label">anı iğneledin</span>
        </li>
        <li>
          <span className="fm-number" style={{ '--to': where.count }} aria-hidden="true" />
          <span className="sr-only">{where.count}</span>
          <span className="fm-label">{where.text}</span>
        </li>
        {topEmotion && (
          <li>
            <span className="fm-word" style={{ '--color': emotionOf(topEmotion.key).color }}>
              {names(topEmotion.labels)}
            </span>
            <span className="fm-label">en çok hissettiğin duygu</span>
          </li>
        )}
        {together && (
          <li>
            <span className="fm-word">{names(together.names)}</span>
            <span className="fm-label">
              en çok {together.names.length > 1 ? 'onlarlaydın' : 'onunlaydın'} ({together.count} anı)
            </span>
          </li>
        )}
      </ul>
    </div>
  )
}

// the neurons are drawn by FilmGlobe, here is only the text under them
export function OutroScene({ scene, onReplay, onYears, onHome }) {
  const empty = scene.memories.length === 0
  return (
    <div className={'fm-outro' + (empty ? ' is-empty' : '')}>
      {!empty && <h2 className="fm-last-words">Bu yıl zihninde kalanlar</h2>}
      <p className="fm-caption">{scene.caption}</p>
      <div className="fm-buttons">
        <button type="button" className="btn btn-card" onClick={onReplay}>
          Baştan izle
        </button>
        <button type="button" className="btn btn-card" onClick={onYears}>
          Başka bir yıl
        </button>
        <button type="button" className="btn btn-card" onClick={onHome}>
          Haritama dön
        </button>
      </div>
    </div>
  )
}
