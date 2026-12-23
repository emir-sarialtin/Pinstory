import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import FirstPin from '../components/auth/FirstPin.jsx'
import ForgotForm from '../components/auth/ForgotForm.jsx'
import LoginForm from '../components/auth/LoginForm.jsx'
import ResetForm from '../components/auth/ResetForm.jsx'
import RegisterForm from '../components/auth/RegisterForm.jsx'
import Logo from '../components/layout/Logo.jsx'
import Navbar from '../components/layout/Navbar.jsx'
import { useWindowSize } from '../components/layout/useWindowSize.js'
import {
  EMPTY_FILTERS,
  filterMemories,
  getFilterOptions,
  hasActiveFilter,
} from '../components/memoryMap/memoryFilters.js'
import MemoryFilters from '../components/memoryMap/MemoryFilters.jsx'
import ReelButton from '../components/yearReview/ReelButton.jsx'
import CapsuleWindow from '../components/capsule/CapsuleWindow.jsx'
import { isReady, soonestFirst } from '../components/capsule/capsuleText.js'
import MemoryCard from '../components/memory/MemoryCard.jsx'
import { currentUserId } from '../components/memory/memoryUtils.js'
import JoinActions from '../components/shared/JoinActions.jsx'
import { faceOf } from '../components/shared/sharedUtils.js'
import { VisitBanner, VisitNote } from '../components/visit/VisitBanner.jsx'
import { useVisit } from '../components/visit/useVisit.js'
import { mainPlace } from '../components/globe/globeMath.js'
import NightSky from '../components/sky/NightSky.jsx'
import SkyQuestion from '../components/sky/SkyQuestion.jsx'
import { applySiteColor } from '../components/profile/colors.js'
import { firstName } from '../components/visit/turkish.js'
import { arriveFromList, leaveGlobe } from '../components/memoryList/handoff.js'
import ThreadReturn from '../components/memoryList/ThreadReturn.jsx'
import { getMemories } from '../services/api.js'
import { getMyProfile } from '../services/profile.js'
import ErrorNote from '../components/errors/ErrorNote.jsx'
import { errorKind } from '../components/errors/errorTexts.js'
import '../components/memoryMap/memoryMap.css'
import '../components/transitions/transitions.css'

// three.js is big, so the page shows up first and the globe comes right after
const AtlasGlobe = lazy(() => import('../components/globe/AtlasGlobe.jsx'))

const FIRST_VIEW = { lat: 39, lng: 35 } // Turkey, a new user has no memories to look at
const SPIN_TIME = 2800 // ms, how long the globe turns after signing up
const VISIT_TIME = 2200 // ms, the turn to the map of a friend and back
const DIVE_TIME = 750 // ms, the dive into the globe after a login (dive-in in transitions.css)
const RISE_TIME = 700 // ms, coming back up over our own memories (dive-out)
const CAPSULE_CHECK = 15000 // ms, how often we ask if a capsule that opens soon is ready now

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// next / previous one of the opened list, the first one is shown
function turnList([...list], step) {
  if (step > 0) list.push(list.shift())
  else list.unshift(list.pop())
  return list
}

function Pager({ text, onStep }) {
  return (
    <div className="oc-pager">
      <button className="h-11 cursor-pointer px-4 font-semibold" onClick={() => onStep(-1)}>
        Önceki
      </button>
      <span className="text-sm text-muted">{text}</span>
      <button className="h-11 cursor-pointer px-4 font-semibold" onClick={() => onStep(1)}>
        Sonraki
      </button>
    </div>
  )
}

// what is in front of the globe before login
// leaving: the login was right and we are diving into the globe
// resetToken: the page was opened with the link from the "Şifremi unuttum" mail
function Welcome({ leaving, resetToken, onSignedIn, onRegistered }) {
  const [form, setForm] = useState(resetToken == null ? null : 'reset') // null | 'login' | 'register' | 'forgot' | 'reset'
  const [email, setEmail] = useState('') // typed in the login form, the "forgot" form starts with it

  const register = form === 'register'

  return (
    <main
      className={
        'absolute flex flex-col items-center px-4 text-center text-paper ' +
        (leaving ? 'dive-away ' : '') +
        // the sign up form is long, so it can scroll and the logo gets smaller
        (register ? 'inset-0 gap-9 overflow-y-auto pt-[4vh] pb-8' : 'inset-x-0 top-0 gap-6 pt-[9vh]')
      }
    >
      <h1 className={register ? 'text-4xl sm:text-5xl' : 'text-6xl sm:text-8xl'}>
        <Logo on="dark" />
      </h1>
      {register && (
        <RegisterForm
          onRegistered={onRegistered}
          onLogin={() => setForm('login')}
          onClose={() => setForm(null)}
        />
      )}
      {form === 'login' && (
        <LoginForm
          onSignedIn={onSignedIn}
          onRegister={() => setForm('register')}
          onForgot={(typed) => {
            setEmail(typed)
            setForm('forgot')
          }}
          onClose={() => setForm(null)}
        />
      )}
      {form === 'forgot' && (
        <ForgotForm email={email} onLogin={() => setForm('login')} onClose={() => setForm(null)} />
      )}
      {form === 'reset' && (
        <ResetForm
          token={resetToken}
          onLogin={() => setForm('login')}
          onForgot={() => setForm('forgot')}
          onClose={() => setForm(null)}
        />
      )}
      {!form && (
        <div className="flex gap-3">
          <button className="btn btn-pin" onClick={() => setForm('login')}>
            Giriş yap
          </button>
          <button className="btn btn-card" onClick={() => setForm('register')}>
            Kayıt ol
          </button>
        </div>
      )}
    </main>
  )
}

// "/" : landing page before login, the user's memory globe after it.
// both use the same globe, so logging in feels like the globe stops at your memories.
// "/u/5" : the same globe again, it turns and shows the memories of user 5 ("Burcu'nun zihnindesin")
function Home() {
  // the link from the "Şifremi unuttum" mail: /reset-password?token=... (null on every other address)
  const [resetToken] = useState(() =>
    window.location.pathname === '/reset-password'
      ? new URLSearchParams(window.location.search).get('token') || ''
      : null,
  )
  // with that link the new password form comes first, also on a browser that is still logged in
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem('token')) && resetToken == null)
  const [newUser, setNewUser] = useState(null) // just signed up: { name, photoFailed }
  const [firstPin, setFirstPin] = useState(false) // the "İlk anını iğnele" note is open
  const [dive, setDive] = useState(null) // after a login: 'in' = diving into the globe, 'out' = coming up in our own map
  const [demo, setDemo] = useState(false)
  const [memories, setMemories] = useState([])
  const [capsules, setCapsules] = useState([]) // closed time capsules, soonest first
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [problem, setProblem] = useState('server') // which error note to show
  const [tries, setTries] = useState(0) // bump to load the memories again
  const [start, setStart] = useState(null) // where the globe looks first
  const [opened, setOpened] = useState([]) // memories of the clicked pin, the first one is shown
  const [openedCapsules, setOpenedCapsules] = useState([]) // same for the capsules, the clicked one first
  const [myName, setMyName] = useState('') // first name, for the question in the sky
  const [sealedId, setSealedId] = useState(null) // the capsule that was made just now
  const [unsealedId, setUnsealedId] = useState(null) // the memory that just came out of its envelope
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [emptyClosed, setEmptyClosed] = useState(false) // the "Haritan seni bekliyor" note was put away
  const globe = useRef()
  const navigate = useNavigate()
  const location = useLocation()
  // coming back from the list: its pins slide back onto the globe.
  // the list leaves its copy while it closes, that is after our first render, so we look in an effect
  const [fromList, setFromList] = useState(null)
  useLayoutEffect(() => setFromList(arriveFromList()), [])
  const endReturn = useCallback(() => setFromList(null), [])
  // whose map we are on: null = our own
  const urlId = Number(useParams().userId) || null
  const visitId = signedIn && urlId !== currentUserId() ? urlId : null
  const visit = useVisit(visitId)
  const theirs = visit.data // null on our own map and while their map loads
  // a notification links to one memory: /u/2?memory=15
  const [searchParams] = useSearchParams()
  const wantedId = Number(searchParams.get('memory')) || null
  const visiting = useRef(visitId) // for the code that runs later
  const shownVisit = useRef(null) // the map the globe has turned to
  const turnEnd = useRef(0) // when that turn is over
  const { width, height } = useWindowSize()
  // the globe starts under the navbar
  const phone = width < 640
  const top = signedIn ? (phone ? 56 : 64) : 0

  // the pins on the globe: ours, or the ones the other person lets us see.
  // a shared memory with two sides shows the side of the person whose map this is
  const pins = useMemo(() => {
    if (!theirs) return memories.map((m) => faceOf(m, currentUserId()))
    if (!theirs.canSee) return []
    return theirs.memories.filter((m) => m.lat != null && m.lng != null).map((m) => faceOf(m, theirs.user.id))
  }, [theirs, memories])
  const options = useMemo(() => getFilterOptions(pins), [pins])
  const visible = useMemo(() => filterMemories(pins, filters), [pins, filters])
  const closeMemory = useCallback(() => {
    setOpened([])
    setUnsealedId(null)
  }, [])

  useEffect(() => {
    if (!signedIn) return
    let ignore = false
    setStatus('loading')
    setOpened([])
    getMemories({ demo, token: localStorage.getItem('token') })
      .then((list) => {
        if (ignore) return
        const placed = list.filter((m) => !m.locked && m.lat != null && m.lng != null)
        setMemories(placed)
        setCapsules(soonestFirst(list.filter((m) => m.locked)))
        // a new user gets the turning globe instead (see below), a visitor looks at the other map
        if (!newUser && !visiting.current) setStart(mainPlace(placed))
        setStatus('ready')
      })
      .catch((err) => {
        if (ignore) return
        setProblem(errorKind(err))
        setStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [signedIn, demo, newUser, tries])

  // a capsule that opens today or tomorrow can get ready while the page is open.
  // only the server knows the time, so we ask it again until the capsule is ready
  const opensSoon = capsules.some((c) => !isReady(c) && c.daysLeft <= 1)
  useEffect(() => {
    if (!signedIn || demo || !opensSoon) return
    const timer = setInterval(() => {
      getMemories({ token: localStorage.getItem('token') })
        .then((list) => setCapsules(soonestFirst(list.filter((m) => m.locked))))
        .catch(() => {})
    }, CAPSULE_CHECK)
    return () => clearInterval(timer)
  }, [signedIn, demo, opensSoon])

  // the sky asks its question by name, and the site takes the colour of the profile.
  // without them it still works, so a failed request is fine
  useEffect(() => {
    if (!signedIn) return
    let ignore = false
    getMyProfile()
      .then((me) => {
        if (ignore || !me) return
        if (me.name) setMyName(firstName(me.name))
        applySiteColor(me.color) // the background colour picked in the settings
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [signedIn])

  // after signing up the globe turns once, stops, and then the "İlk anını iğnele" note comes
  useEffect(() => {
    if (!newUser) return
    globe.current?.spinTo(FIRST_VIEW, SPIN_TIME)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => setFirstPin(true), calm ? 0 : SPIN_TIME)
    return () => clearTimeout(timer)
  }, [newUser])

  // a correct login: the globe comes at us fast, as if we enter the mind.
  // it gets dark around us, and we come back up over our own memories
  function enterMind() {
    if (lessMotion() || !globe.current) return setSignedIn(true)
    setDive('in')
    globe.current.dive(DIVE_TIME)
  }
  useEffect(() => {
    if (!dive) return
    const timer = setTimeout(
      () => {
        if (dive === 'in') setSignedIn(true)
        setDive(dive === 'in' ? 'out' : null)
      },
      dive === 'in' ? DIVE_TIME : RISE_TIME,
    )
    return () => clearTimeout(timer)
  }, [dive])

  // the token is kept above, it does not have to stay in the address bar
  useEffect(() => {
    if (resetToken != null) navigate('/', { replace: true })
  }, [resetToken, navigate])

  // "/u/5" only works after login, and our own id is just our own map
  useEffect(() => {
    visiting.current = visitId
    if (urlId && !visitId) navigate('/', { replace: true })
  }, [urlId, visitId, navigate])

  // their map has arrived (or we go back to ours): the globe turns once and the pins change
  useEffect(() => {
    if (visitId && !theirs) return // still loading, our own pins stay until then
    if (visitId === shownVisit.current) return
    shownVisit.current = visitId
    closeMemory()
    setOpenedCapsules([])
    setFilters(EMPTY_FILTERS)
    setFiltersOpen(false)
    globe.current?.clearDraft()
    const list = theirs ? theirs.memories : memories
    const place = list.find((m) => m.id === wantedId) || mainPlace(list)
    turnEnd.current = lessMotion() ? 0 : performance.now() + VISIT_TIME
    // the globe is not there yet when the page was opened with this address
    if (globe.current) globe.current.spinTo(place, VISIT_TIME)
    else setStart({ lat: place.lat, lng: place.lng })
  }, [visitId, theirs])

  // the memory of the notification opens when the globe has stopped
  const theirId = theirs?.user.id
  useEffect(() => {
    const memory = theirs?.memories.find((m) => m.id === wantedId)
    if (!memory) return
    const wait = Math.max(0, turnEnd.current - performance.now())
    const timer = setTimeout(() => {
      if (wait === 0) globe.current?.flyTo(memory, Infinity)
      setOpened([memory])
    }, wait)
    return () => clearTimeout(timer)
  }, [theirId, wantedId])

  // our own memory from a link: "/?memory=15" (the shared memories on the profile and in the notification box)
  useEffect(() => {
    if (visitId || status !== 'ready' || !wantedId) return
    const memory = memories.find((m) => m.id === wantedId)
    navigate('/', { replace: true }) // so it does not open again after it was closed
    if (!memory) return
    setFilters(EMPTY_FILTERS)
    setOpened([memory])
    globe.current?.flyTo(memory, Infinity)
  }, [visitId, status, wantedId, memories, navigate])

  // a shared memory was approved, changed or ended (on a card or in the notification box):
  // load the map again, without moving the globe
  const reloadVisit = visit.reload
  useEffect(() => {
    if (!signedIn || demo) return
    function onShares() {
      if (visiting.current) reloadVisit()
      getMemories({ token: localStorage.getItem('token') })
        .then((list) => {
          const placed = list.filter((m) => !m.locked && m.lat != null && m.lng != null)
          setMemories(placed)
          // a memory we left is not on our map any more, its card closes
          if (!visiting.current) setOpened((old) => old.filter((o) => placed.some((m) => m.id === o.id)))
        })
        .catch(() => {})
    }
    window.addEventListener('shares-changed', onShares)
    return () => window.removeEventListener('shares-changed', onShares)
  }, [signedIn, demo, reloadVisit])

  // a memory was saved in the "Anı ekle" window
  useEffect(() => {
    function onAdded(e) {
      setDemo(false)
      globe.current?.clearDraft()
      // saved while looking at a friend's map: it waits on our own map
      if (visiting.current) {
        if (e.detail.locked) setCapsules((list) => soonestFirst([...list, e.detail]))
        else setMemories((list) => [...list, e.detail])
        return
      }
      if (e.detail.locked) {
        setCapsules((list) => soonestFirst([...list, e.detail]))
        setSealedId(e.detail.id)
        setOpenedCapsules([e.detail])
        return
      }
      setMemories((list) => [...list, e.detail])
      setFilters((f) => (filterMemories([e.detail], f).length === 0 ? EMPTY_FILTERS : f))
      setOpened([e.detail])
      globe.current?.flyTo(e.detail, 0.3)
    }
    window.addEventListener('memory-added', onAdded)
    return () => window.removeEventListener('memory-added', onAdded)
  }, [])

  // the "Yeni anı" window opens over the globe, with the clicked spot already filled in
  const addHere = useCallback((place) => navigate('/add', { state: { behind: location, place } }), [navigate, location])

  // the pins on the screen turn into the list, so the list page needs to know where they are
  function openList() {
    if (status === 'ready' && !visitId) leaveGlobe({ memories, globe: globe.current?.takePicture() })
  }

  // the open memory was edited or deleted on its card
  function memoryChanged(saved) {
    const swap = (list) => list.map((m) => (m.id === saved.id ? saved : m))
    setMemories(swap)
    setOpened(swap)
  }
  function memoryDeleted(id) {
    setMemories((list) => list.filter((m) => m.id !== id))
    closeMemory()
  }

  function closeCapsule() {
    setOpenedCapsules([])
    setSealedId(null)
  }
  // the seal is broken: the envelope becomes a normal memory and its card opens
  function capsuleOpened(memory) {
    setCapsules((list) => list.filter((c) => c.id !== memory.id))
    setMemories((list) => [...list, memory])
    setUnsealedId(memory.id)
    setOpened([memory])
    globe.current?.flyTo(memory, Infinity) // turn to its place, but do not zoom
    closeCapsule()
  }
  function capsuleDeleted(id) {
    setCapsules((list) => list.filter((c) => c.id !== id))
    closeCapsule()
  }

  // after a change the map is loaded again, so show the new version of the open memory
  const fresh = theirs ? theirs.memories : memories
  const openedNow = opened.map((o) => fresh.find((m) => m.id === o.id) || o)
  // the same for the capsule window, its countdown can turn into "ready" while it is open
  const capsulesNow = openedCapsules.map((o) => capsules.find((c) => c.id === o.id) || o)
  const mine = !visitId // everything that belongs to our own map only
  // the clicked capsule comes first, "Sonraki" goes on to the others
  const openCapsules = useCallback(
    (first) => setOpenedCapsules([first, ...capsules.filter((c) => c.id !== first.id)]),
    [capsules],
  )
  // the question waits while something else has to be read in the sky
  const quiet = !mine || status !== 'ready' || firstPin || newUser

  return (
    // the sky always has our own colour, also on the map of a friend
    <div className="fixed inset-0 overflow-hidden bg-site font-sans">
      <div className="absolute inset-x-0 bottom-0" style={{ top }}>
        {/* every memory of the map we look at is a star, also on the map of a friend */}
        {signedIn && <NightSky width={width} height={height - top} memories={pins} />}
        <Suspense fallback={null}>
          <AtlasGlobe
            ref={globe}
            width={width}
            height={height - top}
            spinning={!signedIn}
            start={start}
            memories={visible}
            capsules={mine ? capsules : undefined}
            sky={!quiet && <SkyQuestion width={width} height={height - top} name={myName} />}
            onCapsules={openCapsules}
            onOpen={setOpened}
            onAdd={mine ? addHere : undefined}
            onClose={closeMemory}
          />
        </Suspense>
      </div>

      {dive && <div className={'dive-veil dive-' + dive} />}
      {fromList && <ThreadReturn list={fromList} onEnd={endReturn} />}

      {!signedIn && (
        <Welcome
          leaving={dive === 'in'}
          resetToken={resetToken}
          onSignedIn={enterMind}
          onRegistered={(user) => {
            setNewUser(user)
            setSignedIn(true)
          }}
        />
      )}

      {signedIn && (
        <>
          <Navbar />
          {mine && <h1 className="sr-only">Anı haritam</h1>}

          {theirs && <VisitBanner visit={theirs} />}
          {theirs && <VisitNote visit={theirs} />}
          {visitId && !theirs && !visit.error && (
            <p className="vs-status" role="status">
              Harita açılıyor…
            </p>
          )}
          {visitId && visit.error && (
            <div className="vs-note" role="alert">
              <p className="font-display text-2xl">Bu harita açılamadı</p>
              <p className="text-muted">{visit.error}</p>
              <Link to="/" className="btn btn-card btn-line">
                Kendi haritama dön
              </Link>
            </div>
          )}

          {mine && status === 'error' && (
            <div className="er-over">
              <ErrorNote kind={problem} onRetry={() => setTries(tries + 1)} />
            </div>
          )}

          {mine && firstPin && memories.length === 0 && capsules.length === 0 && (
            <FirstPin {...newUser} onClose={() => setFirstPin(false)} />
          )}

          {mine && status === 'ready' && !newUser && !emptyClosed && memories.length === 0 && capsules.length === 0 && (
            <div className="absolute inset-x-4 top-1/2 mx-auto grid max-w-sm gap-4 rounded-md bg-card p-6 text-center shadow-xl">
              <p className="font-display text-2xl">Haritan seni bekliyor</p>
              <p className="text-muted">İlk anını ekle, raptiyesi burada belirsin.</p>
              <Link to="/add" state={{ behind: location }} className="btn btn-card btn-line">
                İlk anımı ekle
              </Link>
              <button
                className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                onClick={() => setDemo(true)}
              >
                Örnek anılarla göster
              </button>
              <button
                className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                onClick={() => setEmptyClosed(true)}
              >
                Önce küreye bakayım
              </button>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-4 bottom-20 flex items-end justify-between sm:inset-x-6 sm:bottom-6">
            <div className="pointer-events-auto flex flex-wrap items-end gap-2">
              {mine && !filtersOpen && (
                <div className="mb-1 flex basis-full items-end">
                  <ReelButton />
                </div>
              )}
              {filtersOpen && (
                <div className="mm-vars basis-full rounded-md bg-card p-3 shadow-lg">
                  <MemoryFilters
                    options={options}
                    filters={filters}
                    onChange={(f) => {
                      setFilters(f)
                      closeMemory()
                    }}
                    shown={visible.length}
                    total={pins.length}
                  />
                </div>
              )}
              {pins.length > 0 && (
                <button
                  className="btn btn-note"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  Filtrele{hasActiveFilter(filters) && ' (açık)'}
                </button>
              )}
              {/* the same memories as a list by date. the pins on the screen fly there (openList) */}
              {mine && memories.length > 0 && (
                <Link to="/memories" className="btn btn-note gap-2" onClick={openList}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
                  </svg>
                  Liste
                </Link>
              )}
              {mine && demo && (
                <button className="btn btn-note" onClick={() => setDemo(false)}>
                  Örnekleri kapat
                </button>
              )}
            </div>
            <div className="pointer-events-auto grid overflow-hidden rounded-md">
              <button
                className="h-11 w-11 cursor-pointer bg-note text-2xl hover:bg-note-dark"
                aria-label="Yaklaş"
                onClick={() => globe.current?.zoomIn()}
              >
                +
              </button>
              <button
                className="h-11 w-11 cursor-pointer border-t border-brass bg-note text-2xl hover:bg-note-dark"
                aria-label="Uzaklaş"
                onClick={() => globe.current?.zoomOut()}
              >
                −
              </button>
            </div>
          </div>

          {openedNow.length > 0 && (
            // the key starts the animation again for the next memory
            <MemoryCard
              key={openedNow[0].id}
              memory={openedNow[0]}
              fromCapsule={openedNow[0].id === unsealedId}
              guest={!mine}
              firstView={theirs?.user.id}
              onClose={closeMemory}
              onChanged={memoryChanged}
              onDeleted={memoryDeleted}
            >
              {/* "Ortak ol": only on a friend's memory, and only if that friend allows it */}
              {theirs && <JoinActions memory={openedNow[0]} />}
              {opened.length > 1 && (
                <Pager
                  text={'Bu raptiyede ' + opened.length + ' anı var'}
                  onStep={(step) => setOpened((list) => turnList(list, step))}
                />
              )}
            </MemoryCard>
          )}

          {mine && openedCapsules.length > 0 && (
            <CapsuleWindow
              key={capsulesNow[0].id}
              capsule={capsulesNow[0]}
              fresh={capsulesNow[0].id === sealedId}
              onClose={closeCapsule}
              onOpened={capsuleOpened}
              onDeleted={capsuleDeleted}
            >
              {openedCapsules.length > 1 && (
                <Pager
                  text={openedCapsules.length + ' kapsül'}
                  onStep={(step) => setOpenedCapsules((list) => turnList(list, step))}
                />
              )}
            </CapsuleWindow>
          )}
        </>
      )}
    </div>
  )
}

export default Home
