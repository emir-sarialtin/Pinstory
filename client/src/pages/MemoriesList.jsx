import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Navbar from '../components/layout/Navbar.jsx'
import { EMPTY_FILTERS, filterMemories, getFilterOptions, hasTag } from '../components/memoryMap/memoryFilters.js'
import MemoryCard from '../components/memory/MemoryCard.jsx'
import { arriveFromGlobe, leaveList } from '../components/memoryList/handoff.js'
import { linksOf } from '../components/memoryList/nerve.js'
import ListFilters from '../components/memoryList/ListFilters.jsx'
import ListItem from '../components/memoryList/ListItem.jsx'
import MemoryLinks from '../components/memoryList/MemoryLinks.jsx'
import NerveLine from '../components/memoryList/NerveLine.jsx'
import ThreadFlight from '../components/memoryList/ThreadFlight.jsx'
import { takeListPicture } from '../components/memoryList/thread.js'
import { listMemories, newestFirst } from '../services/memories.js'
import ErrorNote from '../components/errors/ErrorNote.jsx'
import { errorKind } from '../components/errors/errorTexts.js'
import '../components/memoryMap/memoryMap.css'
import '../components/memoryList/memoryList.css'

const NO_LINKS = new Map()

// [{ year, memories: [{ memory, index }] }], the list is already sorted
function groupByYear(memories) {
  const years = []
  memories.forEach((memory, index) => {
    const year = memory.date.slice(0, 4)
    if (years[years.length - 1]?.year !== year) years.push({ year, memories: [] })
    years[years.length - 1].memories.push({ memory, index })
  })
  return years
}

// "Anılarım": every memory by date along a nerve line, newest first.
// coming from the globe, its pins slide here on the red thread and become the list
function MemoriesList() {
  const [arrival] = useState(arriveFromGlobe)
  const [memories, setMemories] = useState(arrival ? newestFirst(arrival.memories) : null)
  const [failed, setFailed] = useState('') // which error note to show, '' = none
  const [tries, setTries] = useState(0) // bump to load the list again
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [flight, setFlight] = useState(arrival?.globe ? 'flying' : 'done') // flying | landing | done
  const [layout, setLayout] = useState(null) // where the cells of the nerve are
  const [hovered, setHovered] = useState(null)
  const [rested, setRested] = useState(null) // where the light stopped
  const [opened, setOpened] = useState(null)
  const [added, setAdded] = useState(null)
  const list = useRef()
  const location = useLocation()

  const options = useMemo(() => getFilterOptions(memories || []), [memories])
  const visible = useMemo(() => filterMemories(memories || [], filters), [memories, filters])
  const unknownTag = filters.tag.trim() !== '' && !memories?.some((m) => hasTag(m, filters.tag))
  const years = useMemo(() => groupByYear(visible), [visible])

  // touch screens have no hover, there the memory at the light shows its links
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches)
  const activeId = flight === 'done' ? (hovered ?? (touch ? rested : null)) : null
  const active = visible.find((m) => m.id === activeId)
  const links = useMemo(() => (active ? linksOf(active, visible, touch ? 3 : 7) : NO_LINKS), [active, visible, touch])

  useEffect(() => {
    if (arrival) return // the globe already had them
    let ignore = false
    listMemories()
      .then((all) => !ignore && setMemories(all))
      .catch((err) => !ignore && setFailed(errorKind(err)))
    return () => {
      ignore = true
    }
  }, [arrival, tries])

  // always start at the newest memory
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // leaving the page: keep a copy of the list, if the globe is next the pins go back to it (ThreadReturn).
  // a layout effect, because here the list is still on the screen
  useLayoutEffect(() => () => leaveList(takeListPicture(document.querySelector('.nl-list'))), [])

  // measure where the cards are, the nerve is drawn from that
  useLayoutEffect(() => {
    const box = list.current
    if (!box) return
    function measure() {
      const { left, top } = box.getBoundingClientRect()
      const nodes = [...box.querySelectorAll('.nl-item')].map((el, i) => {
        const item = el.getBoundingClientRect()
        const cell = el.querySelector('.nl-node').getBoundingClientRect()
        const card = el.querySelector('.nl-card')
        const x = cell.left - left
        // offsetLeft does not care about the tilt of the card
        const cardLeft = item.left - left + card.offsetLeft
        const edge = cardLeft > x ? cardLeft : cardLeft + card.offsetWidth
        return { id: visible[i].id, el, x, y: cell.top - top, edge }
      })
      const years = [...box.querySelectorAll('.nl-year')].map((el) => {
        const title = el.getBoundingClientRect()
        return { x: title.left + title.width / 2 - left, y: title.top + title.height / 2 - top }
      })
      setLayout({ nodes, years, width: box.offsetWidth, height: box.offsetHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [visible])

  // a memory was saved in the "Anı ekle" window: show it, even when a filter would hide it
  useEffect(() => {
    function onAdded(e) {
      if (e.detail.locked) return // a closed time capsule is only on the globe
      setMemories((all) => newestFirst([...(all || []), e.detail]))
      setFilters((f) => (filterMemories([e.detail], f).length === 0 ? EMPTY_FILTERS : f))
      setAdded(e.detail.id)
    }
    window.addEventListener('memory-added', onAdded)
    return () => window.removeEventListener('memory-added', onAdded)
  }, [])
  useEffect(() => {
    if (added == null) return
    list.current?.querySelector(`[data-memory="${added}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    setAdded(null)
  }, [added])

  // a shared memory changed or ended: load the list again and show the new version of the open card
  useEffect(() => {
    function onShares() {
      listMemories()
        .then((all) => {
          setMemories(all)
          setOpened((old) => (old ? all.find((m) => m.id === old.id) || null : null))
        })
        .catch(() => {})
    }
    window.addEventListener('shares-changed', onShares)
    return () => window.removeEventListener('shares-changed', onShares)
  }, [])

  // the open memory was edited or deleted on its card
  function memoryChanged(saved) {
    setMemories((all) => newestFirst(all.map((m) => (m.id === saved.id ? saved : m))))
    setOpened(saved)
  }
  function memoryDeleted(id) {
    setMemories((all) => all.filter((m) => m.id !== id))
    setOpened(null)
  }

  const land = useCallback(() => setFlight('landing'), [])
  const endFlight = useCallback(() => setFlight('done'), [])

  // the layout belongs to the old list for one moment after a filter changes
  const ready = layout && layout.nodes.length > 0 && layout.nodes.length === visible.length

  return (
    <div className="min-h-screen bg-deep pb-16 font-sans sm:pb-0">
      <div className="sticky -top-14 z-[1100] bg-card shadow-md sm:top-0">
        <Navbar />
        {memories?.length > 0 && (
          <div className="relative border-t border-shallow">
            <ListFilters
              options={options}
              filters={filters}
              onChange={setFilters}
              shown={visible.length}
              total={memories.length}
            />
          </div>
        )}
      </div>

      <main className="mx-auto max-w-[1080px] px-4">
        <h1 className="pt-8 pb-3 font-display text-4xl text-paper md:text-center">Anılarım</h1>

        {failed && (
          <div className="grid place-items-center pt-8">
            <ErrorNote
              kind={failed}
              onRetry={() => {
                setFailed('')
                setTries(tries + 1)
              }}
            />
          </div>
        )}
        {!memories && !failed && <p className="text-shallow md:text-center">Anıların geliyor…</p>}
        {memories?.length === 0 && (
          <div className="mx-auto mt-10 grid max-w-sm gap-4 rounded-md bg-card p-6 text-center">
            <p className="font-display text-2xl">Henüz bir anın yok</p>
            <p className="text-muted">İlk anını ekle, hat buradan büyümeye başlasın.</p>
            <Link to="/add" state={{ behind: location }} className="btn btn-card btn-line">
              İlk anımı ekle
            </Link>
          </div>
        )}
        {memories?.length > 0 && visible.length === 0 && (
          <p className="py-10 text-lg break-words text-paper md:text-center">
            {unknownTag ? `“${filters.tag.trim()}” etiketli bir anı bulunamadı.` : 'Bu aramaya uyan bir anı yok.'}
          </p>
        )}

        {visible.length > 0 && (
          <div
            ref={list}
            className={'nl-list' + (flight === 'done' ? '' : ' is-' + flight) + (hovered != null ? ' has-active' : '')}
          >
            {ready && <NerveLine {...layout} running={flight === 'done'} onRest={setRested} />}
            {years.map((y) => (
              <section key={y.year} className="nl-year-part" aria-labelledby={'year-' + y.year}>
                <h2 className="nl-year" id={'year-' + y.year}>
                  {y.year}
                </h2>
                <ol className="nl-items">
                  {y.memories.map(({ memory, index }) => (
                    <ListItem
                      key={memory.id}
                      memory={memory}
                      index={index}
                      link={links.get(memory.id)}
                      active={memory.id === activeId}
                      onActive={setHovered}
                      onOpen={setOpened}
                    />
                  ))}
                </ol>
              </section>
            ))}
            {ready && active && <MemoryLinks {...layout} from={active.id} links={links} />}
          </div>
        )}
      </main>

      {ready && flight !== 'done' && (
        <ThreadFlight globe={arrival.globe} nodes={layout.nodes} listRef={list} onLand={land} onEnd={endFlight} />
      )}

      {opened && (
        <MemoryCard
          memory={opened}
          onClose={() => setOpened(null)}
          onChanged={memoryChanged}
          onDeleted={memoryDeleted}
        />
      )}
    </div>
  )
}

export default MemoriesList
