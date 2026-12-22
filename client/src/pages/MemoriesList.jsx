import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MemoryTopbar from '../components/memory/MemoryTopbar.jsx'
import { emotionOf } from '../components/yearReview/emotions.js'
import {
  EMPTY_FILTERS,
  filterMemories,
  getFilterOptions,
  hasActiveFilter,
} from '../components/memoryMap/memoryFilters.js'
import { formatDate, isOwnMemory, placeOf } from '../components/memory/memoryUtils.js'
import { listMemories } from '../services/memories.js'
import '../components/memory/memory.css'

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
]

// title, note, place, people and tags all count for the search box
function matches(memory, query) {
  if (!query) return true
  const q = query.toLocaleLowerCase('tr')
  return [
    memory.title,
    memory.note,
    memory.placeName,
    memory.district,
    memory.city,
    ...(memory.people || []),
    ...(memory.tags || []),
  ]
    .filter(Boolean)
    .some((text) => text.toLocaleLowerCase('tr').includes(q))
}

// [{ year, months: [{ month, memories }] }], newest first (the list is already sorted)
function groupByDate(memories) {
  const years = []
  for (const m of memories) {
    const year = m.date.slice(0, 4)
    const month = Number(m.date.slice(5, 7)) - 1
    let y = years[years.length - 1]
    if (!y || y.year !== year) years.push((y = { year, months: [] }))
    let mo = y.months[y.months.length - 1]
    if (!mo || mo.month !== month) y.months.push((mo = { month, memories: [] }))
    mo.memories.push(m)
  }
  return years
}

// "Anılarım": every memory on a timeline, newest first (issue #3)
function MemoriesList() {
  const [memories, setMemories] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  useEffect(() => {
    let ignore = false
    listMemories()
      .then((list) => !ignore && setMemories(list))
      .catch(() => !ignore && setError('Anıların yüklenemedi. Tekrar dene.'))
    return () => {
      ignore = true
    }
  }, [])

  const options = useMemo(() => getFilterOptions(memories || []), [memories])
  const visible = useMemo(
    () => filterMemories(memories || [], filters).filter((m) => matches(m, query.trim())),
    [memories, filters, query],
  )
  const groups = useMemo(() => groupByDate(visible), [visible])
  const filtering = query.trim() || hasActiveFilter(filters)

  return (
    <div className="mc-page mc-scope">
      <MemoryTopbar />
      <main className="mc-main">
        <div className="mc-head">
          <h1 className="mc-h1">Anılarım</h1>
          <Link className="mc-button" to="/add">
            + Anı ekle
          </Link>
        </div>

        {memories && memories.length > 0 && (
          <div className="mc-toolbar" role="search">
            <input
              type="search"
              placeholder="Başlık, yer, kişi ya da etiket ara"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Anılarda ara"
            />
            <select
              value={filters.year}
              onChange={(e) => setFilters({ ...filters, year: e.target.value })}
              aria-label="Yıl"
            >
              <option value="">Tüm yıllar</option>
              {options.years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <select
              value={filters.emotion}
              onChange={(e) => setFilters({ ...filters, emotion: e.target.value })}
              aria-label="Duygu"
            >
              <option value="">Tüm duygular</option>
              {options.emotions.map((k) => (
                <option key={k} value={k}>
                  {emotionOf(k).particle} {emotionOf(k).label}
                </option>
              ))}
            </select>
            <select
              value={filters.person}
              onChange={(e) => setFilters({ ...filters, person: e.target.value })}
              aria-label="Kişi"
            >
              <option value="">Herkes</option>
              {options.people.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            {filtering && (
              <button
                type="button"
                className="mc-link"
                onClick={() => {
                  setQuery('')
                  setFilters(EMPTY_FILTERS)
                }}
              >
                Temizle
              </button>
            )}
          </div>
        )}

        {error && <p className="mc-error">{error}</p>}
        {!memories && !error && <p className="mc-empty">Yükleniyor…</p>}
        {memories && memories.length === 0 && (
          <p className="mc-empty">
            Henüz anın yok. <Link to="/add">İlk anını ekle</Link> ya da haritada bir yere tıkla.
          </p>
        )}
        {memories && memories.length > 0 && visible.length === 0 && (
          <p className="mc-empty">Aramana uyan anı yok.</p>
        )}
        {filtering && visible.length > 0 && (
          <p className="mc-hint">
            {visible.length} / {memories.length} anı
          </p>
        )}

        {groups.map((y) => (
          <section key={y.year} aria-labelledby={'year-' + y.year}>
            <h2 className="mc-year" id={'year-' + y.year}>
              {y.year}
            </h2>
            {y.months.map((mo) => (
              <div key={mo.month}>
                <h3 className="mc-month">{MONTHS[mo.month]}</h3>
                <ol className="mc-timeline">
                  {mo.memories.map((m, i) => {
                    const emotion = emotionOf(m.emotion)
                    const place = placeOf(m)
                    return (
                      <li key={m.id} className="mc-entry" style={{ '--pin-color': emotion.color }}>
                        <span className="mc-entry-dot" aria-hidden="true" />
                        <Link
                          to={'/memories/' + m.id}
                          className="mc-entry-link"
                          style={{ '--tilt': (i % 2 ? 0.6 : -0.6) + 'deg' }}
                        >
                          <span className="mc-entry-thumb">
                            {m.photoUrl ? (
                              <img src={m.photoUrl} alt="" />
                            ) : (
                              <span aria-hidden="true">{emotion.particle}</span>
                            )}
                          </span>
                          <span>
                            <span className="mc-entry-title">{m.title}</span>
                            <span className="mc-entry-sub">
                              <br />
                              {formatDate(m.date, { day: 'numeric', month: 'long' })}
                              {place && ' · ' + place}
                              {emotion.label && ' · ' + emotion.label}
                              {!isOwnMemory(m) && m.ownerName && ' · ' + m.ownerName + ' ile ortak anı'}
                            </span>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </div>
            ))}
          </section>
        ))}
      </main>
    </div>
  )
}

export default MemoriesList
