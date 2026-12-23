import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Navbar from '../components/layout/Navbar.jsx'
import CapsuleWindow from '../components/capsule/CapsuleWindow.jsx'
import MemoryCard from '../components/memory/MemoryCard.jsx'
import { currentUserId } from '../components/memory/memoryUtils.js'
import FriendsBox from '../components/profile/FriendsBox.jsx'
import GlassCapsule from '../components/profile/GlassCapsule.jsx'
import ProfileCard from '../components/profile/ProfileCard.jsx'
import ProfileStats from '../components/profile/ProfileStats.jsx'
import Settings from '../components/profile/Settings.jsx'
import { applySiteColor, siteStyle } from '../components/profile/colors.js'
import SharedList from '../components/shared/SharedList.jsx'
import { getUserProfile, savePhoto, signOut } from '../services/profile.js'
import { acceptFriendRequest, getFriends, profileData, sendFriendRequest } from '../services/socialApi.js'
import '../components/profile/profile.css'

// the photo window is only needed when a photo is picked
const PhotoCropper = lazy(() => import('../components/profile/PhotoCropper.jsx'))

// color: on the profile of somebody else the page takes the colour that person picked.
// our own profile has the colour of the whole site
function Page({ color, children }) {
  return (
    <div className="pf-page" style={color === undefined ? undefined : siteStyle(color)}>
      <Navbar />
      <main className="pf-main">{children}</main>
    </div>
  )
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

// the signed-in user's own profile, with the time capsule and the settings
function MyProfile() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [window_, setWindow] = useState(null) // null | 'settings' | 'friends'
  const [cropFile, setCropFile] = useState(null) // the photo that is being placed
  const [photoState, setPhotoState] = useState({ busy: false, error: '' })
  const [openedCapsules, setOpenedCapsules] = useState([])
  const [memory, setMemory] = useState(null) // what came out of a capsule
  const fileInput = useRef()
  const location = useLocation()

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let ignore = false
    profileData()
      .then((result) => {
        if (ignore) return
        setData(result)
        applySiteColor(result.profile.color) // in case it was changed on another device
      })
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [version])

  // a friend request answered in the navbar or a new capsule changes what this page shows
  useEffect(() => {
    window.addEventListener('friends-changed', reload)
    window.addEventListener('memory-added', reload)
    window.addEventListener('shares-changed', reload)
    return () => {
      window.removeEventListener('shares-changed', reload)
      window.removeEventListener('friends-changed', reload)
      window.removeEventListener('memory-added', reload)
    }
  }, [reload])

  // settings change the profile right away, without loading everything again
  function profileChanged(changes) {
    setData((old) => ({ ...old, profile: { ...old.profile, ...changes } }))
  }

  function photoPicked(e) {
    const file = e.target.files[0]
    e.target.value = '' // so the same file can be picked again
    if (!file) return
    let problem = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) problem = 'JPEG, PNG veya WebP seç.'
    else if (file.size > 20971520) problem = 'Bu fotoğraf çok büyük, 20 MB altında bir tane seç.'
    setPhotoState({ busy: false, error: problem })
    if (!problem) setCropFile(file)
  }

  function photoPlaced(blob) {
    setPhotoState({ busy: true, error: '' })
    savePhoto(blob)
      .then((saved) => {
        profileChanged(saved)
        setCropFile(null)
        setPhotoState({ busy: false, error: '' })
      })
      .catch((err) => setPhotoState({ busy: false, error: err.message }))
  }

  function closeCapsule() {
    setOpenedCapsules([])
  }
  function capsuleGone(id) {
    setData((old) => ({ ...old, capsules: old.capsules.filter((c) => c.id !== id) }))
    closeCapsule()
  }
  // the seal is broken: the letter becomes a normal memory and its card opens
  function capsuleOpened(opened) {
    capsuleGone(opened.id)
    setMemory(opened)
  }
  function closeMemory() {
    setMemory(null)
    reload() // one more memory in the numbers
  }

  if (!data) {
    return (
      <Page>
        {error ? (
          <p role="alert" className="pf-problem text-center">
            {error}
          </p>
        ) : (
          <p className="text-center">Yükleniyor…</p>
        )}
      </Page>
    )
  }

  const { profile, capsules } = data
  const pickPhoto = () => fileInput.current.click()

  return (
    <Page>
      <div className="pf-top">
        <button type="button" className="pf-settings" onClick={() => setWindow('settings')}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"
            />
          </svg>
          Ayarlar
        </button>
      </div>

      {/* one column on a phone. on a computer: who it is on the left, the rest on the right */}
      <div className="pf-columns">
        <ProfileCard profile={profile} onPhoto={pickPhoto} />
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={photoPicked}
        />

        <div className="pf-rest">
          <div className="pf-facts">
            <ProfileStats profile={profile} onFriends={() => setWindow('friends')} />
            <p className="pf-privacy-note">
              {profile.mapPrivacy === 'public'
                ? 'Profilin ve haritan herkese açık.'
                : 'Profilin ve haritan gizli, sadece arkadaşların görür.'}
            </p>
            {photoState.error && !cropFile && (
              <p role="alert" className="pf-problem">
                {photoState.error}
              </p>
            )}
          </div>

          <div className="pf-capsule-side">
            <GlassCapsule capsules={capsules} onOpen={() => setOpenedCapsules(capsules)} />
            {capsules.length === 0 && (
              <Link to="/add" state={{ behind: location }} className="pf-link mx-auto">
                İlk kapsülünü mühürle
              </Link>
            )}
          </div>

          <SharedList memories={data.shared} />
        </div>
      </div>

      <div className="pf-foot">
        {profile.role === 'admin' && (
          <Link className="pf-foot-button" to="/admin">
            Yönetim
          </Link>
        )}
        <button type="button" className="pf-foot-button" onClick={signOut}>
          {/* a door with an arrow going out */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />
          </svg>
          Çıkış yap
        </button>
      </div>

      {window_ === 'settings' && (
        <Settings
          profile={profile}
          onChanged={profileChanged}
          onPickPhoto={pickPhoto}
          onClose={() => setWindow(null)}
        />
      )}
      {window_ === 'friends' && (
        <FriendsBox
          onClose={() => setWindow(null)}
          onChanged={(friendCount) => profileChanged({ friendCount })}
        />
      )}
      {cropFile && (
        <Suspense fallback={null}>
          <PhotoCropper
            file={cropFile}
            busy={photoState.busy}
            error={photoState.error}
            onSave={photoPlaced}
            onClose={() => setCropFile(null)}
          />
        </Suspense>
      )}

      {openedCapsules.length > 0 && (
        <CapsuleWindow
          key={openedCapsules[0].id}
          capsule={openedCapsules[0]}
          onClose={closeCapsule}
          onOpened={capsuleOpened}
          onDeleted={capsuleGone}
        >
          {openedCapsules.length > 1 && (
            <Pager
              text={openedCapsules.length + ' kapsül'}
              onStep={(step) =>
                setOpenedCapsules(([...list]) => {
                  if (step > 0) list.push(list.shift())
                  else list.unshift(list.pop())
                  return list
                })
              }
            />
          )}
        </CapsuleWindow>
      )}
      {memory && (
        <MemoryCard
          memory={memory}
          fromCapsule
          onClose={closeMemory}
          onChanged={setMemory}
          onDeleted={closeMemory}
        />
      )}
    </Page>
  )
}

// someone else's profile, read only. a private one only shows name and photo to strangers
function OtherProfile({ id }) {
  const [profile, setProfile] = useState(null)
  const [relation, setRelation] = useState('none') // none | sent | received | friends
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    Promise.all([getUserProfile(id), getFriends()])
      .then(([user, mine]) => {
        if (ignore) return
        setProfile(user)
        setRelation(
          mine.friends.some((f) => f.id === id)
            ? 'friends'
            : mine.outgoing.some((f) => f.id === id)
              ? 'sent'
              : mine.incoming.some((f) => f.id === id)
                ? 'received'
                : 'none',
        )
      })
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [id, version])

  // also when the request is answered in the navbar
  useEffect(() => {
    const reload = () => setVersion((v) => v + 1)
    window.addEventListener('friends-changed', reload)
    return () => window.removeEventListener('friends-changed', reload)
  }, [])

  function act(action) {
    setError('')
    action(id).catch((err) => setError(err.message))
  }

  if (!profile) {
    return (
      <Page>
        {error ? (
          <p role="alert" className="pf-problem text-center">
            {error}
          </p>
        ) : (
          <p className="text-center">Yükleniyor…</p>
        )}
      </Page>
    )
  }

  return (
    <Page color={profile.color}>
      <div className="pf-columns">
        <ProfileCard profile={profile} />
        <div className="pf-rest">
          <div className="pf-facts">
            {!profile.locked && <ProfileStats profile={profile} />}
              {profile.locked && (
                <p className="pf-locked">Bu profil gizli. Profilini ve haritasını sadece arkadaşları görebilir.</p>
              )}
              <div className="pf-buttons">
                {!profile.locked && (
                  <Link to={'/u/' + profile.id} className="btn pf-save">
                    Haritasına git
                  </Link>
                )}
                {relation === 'none' && (
                  <button type="button" className="btn btn-card btn-line" onClick={() => act(sendFriendRequest)}>
                    Arkadaş ekle
                  </button>
                )}
                {relation === 'received' && (
                  <button type="button" className="btn btn-card btn-line" onClick={() => act(acceptFriendRequest)}>
                    Arkadaşlık isteğini kabul et
                  </button>
                )}
              </div>
              {relation === 'sent' && <p className="pf-privacy-note">Arkadaşlık isteği gönderildi, cevap bekleniyor.</p>}
              {relation === 'friends' && <p className="pf-privacy-note">Arkadaşsınız.</p>}
              {error && (
                <p role="alert" className="pf-problem">
                  {error}
                </p>
              )}
          </div>
        </div>
      </div>
    </Page>
  )
}

// /profile is the own profile, /profile/5 the profile of user 5
function Profile() {
  const { userId } = useParams()
  const id = Number(userId)
  if (!userId || id === currentUserId()) return <MyProfile />
  return <OtherProfile key={id} id={id} />
}

export default Profile
