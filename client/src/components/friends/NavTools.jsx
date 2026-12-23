import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  countNew,
  countWaiting,
  getNotifications,
  markSeen,
  markSharesSeen,
  watchNotifications,
} from '../../services/notifications.js'
import FriendSearch from './FriendSearch.jsx'
import NotificationBox from './NotificationBox.jsx'
import '../social/social.css'
import './friends.css'

// every page has its own navbar. the last answer is kept here, so the number does not blink on a page change
let lastNews = null

function ToolButton({ label, open, onClick, buttonRef, children }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={
        'relative grid h-11 w-11 cursor-pointer place-items-center rounded-md ' +
        (open ? 'bg-paper text-ink' : 'text-shallow hover:text-card')
      }
      aria-label={label}
      aria-expanded={open}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function Icon({ path }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

// the magnifier and the bell in the navbar, each opens a small panel under it.
// children: the menu links. on a computer the magnifier stands before them and the bell after them
function NavTools({ children }) {
  const [open, setOpen] = useState(null) // null | 'search' | 'news'
  const [news, setNews] = useState(lastNews)
  const [failed, setFailed] = useState(false)
  const searchBox = useRef()
  const newsBox = useRef()
  const searchButton = useRef()
  const newsButton = useRef()
  const location = useLocation()
  const count = news ? countNew(news) : 0

  const load = useCallback(() => {
    return getNotifications()
      .then((result) => {
        lastNews = result
        setNews(result)
        setFailed(false)
        return result
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    load()
    return watchNotifications(load)
  }, [load])

  // a link in a panel was followed
  useEffect(() => setOpen(null), [location])

  // a click somewhere else or Esc closes the panel
  useEffect(() => {
    if (!open) return
    function onPointerDown(e) {
      const box = open === 'search' ? searchBox : newsBox
      if (!box.current.contains(e.target)) setOpen(null)
    }
    function onKeyDown(e) {
      if (e.key !== 'Escape') return
      setOpen(null)
      const button = open === 'search' ? searchButton : newsButton
      button.current.focus()
    }
    // true: before the globe gets the event
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function openNews() {
    if (open === 'news') return setOpen(null)
    setOpen('news')
    load().then((result) => {
      if (!result) return
      const seen = (list) => list.map((n) => ({ ...n, seen: true }))
      // new memories and capsules from friends are numbered together, the highest number is the newest
      const told = [...result.memories, ...(result.capsules || [])]
      const newMemory = told.some((n) => !n.seen)
      const newAnswer = result.shareAnswers.some((n) => !n.seen)
      if (!newMemory && !newAnswer) return
      // the number goes away now, the marks in the open panel stay until it is closed
      lastNews = {
        ...result,
        memories: seen(result.memories),
        capsules: seen(result.capsules || []),
        shareAnswers: seen(result.shareAnswers),
      }
      if (newMemory) markSeen(Math.max(...told.map((n) => n.id))).catch(() => {})
      if (newAnswer) markSharesSeen().catch(() => {})
    })
  }

  // closed again: now the marks can go too
  useEffect(() => {
    if (open !== 'news' && lastNews) setNews(lastNews)
  }, [open])

  const shownCount = open === 'news' ? (news ? countWaiting(news) : 0) : count

  return (
    <div className="flex items-center sm:ml-auto sm:gap-1 md:gap-3">
      <div ref={searchBox} className="fr-tool">
        <ToolButton
          label="Arkadaş ara"
          open={open === 'search'}
          buttonRef={searchButton}
          onClick={() => setOpen(open === 'search' ? null : 'search')}
        >
          <Icon path="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20.5 20.5" />
        </ToolButton>
        {open === 'search' && <FriendSearch />}
      </div>

      {children}

      <div ref={newsBox}>
        <ToolButton
          label={shownCount > 0 ? 'Bildirimler, ' + shownCount + ' yeni' : 'Bildirimler'}
          open={open === 'news'}
          buttonRef={newsButton}
          onClick={openNews}
        >
          <Icon path="M6 16V10.5a6 6 0 0 1 12 0V16l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" />
          {shownCount > 0 && <span className="fr-count">{shownCount > 9 ? '9+' : shownCount}</span>}
        </ToolButton>
        {open === 'news' && <NotificationBox news={news} failed={failed} />}
      </div>
    </div>
  )
}

export default NavTools
