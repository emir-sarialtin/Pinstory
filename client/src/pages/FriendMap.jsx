import { useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import SocialHeader from '../components/social/SocialHeader.jsx'
import Avatar from '../components/social/Avatar.jsx'
import SocialMemoryCard from '../components/social/SocialMemoryCard.jsx'
import { pinIcon } from '../components/memoryMap/pinIcon.js'
import KeepSelectedVisible from '../components/memoryMap/KeepSelectedVisible.jsx'
import { acceptFriendRequest, getUserMap, sendFriendRequest } from '../services/socialApi.js'
import { MAP_TILES } from '../services/mapTiles.js'
import '../components/memoryMap/memoryMap.css'
import '../components/social/social.css'

function FitAll({ memories }) {
  const map = useMap()
  useEffect(() => {
    if (memories.length === 0) return
    if (memories.length === 1) map.setView([memories[0].lat, memories[0].lng], 12)
    else
      map.fitBounds(
        memories.map((m) => [m.lat, m.lng]),
        { padding: [50, 50], maxZoom: 12 },
      )
  }, [memories.length, map]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

const LOCKED_TEXT = {
  none: 'Bu harita sadece arkadaşlarına açık.',
  sent: 'Arkadaşlık isteğin onaylanınca haritasını görebilirsin.',
  received: 'Sana arkadaşlık isteği göndermiş. Kabul edersen haritasını görebilirsin.',
  friends: 'Bu haritayı kimseye açmamış.',
}

// visiting someone's map: like being a guest in their mind.
// Only what they allow is shown; there is no feed, only this page.
function FriendMap() {
  const userId = Number(useParams().userId)
  // a notification links to one memory: /u/2?memory=15
  const [searchParams] = useSearchParams()
  const wantedId = Number(searchParams.get('memory')) || null
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(wantedId)
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let ignore = false
    setError('')
    setData(null)
    getUserMap(userId)
      .then((d) => !ignore && setData(d))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [userId, version])

  useEffect(() => setSelectedId(wantedId), [userId, wantedId])

  // the friendship with this person changed, here or in the navbar
  useEffect(() => {
    const onChange = (e) => e.detail === userId && reload()
    window.addEventListener('friends-changed', onChange)
    return () => window.removeEventListener('friends-changed', onChange)
  }, [userId, reload])

  const viewerId = data?.viewerId
  const selected = data && data.memories.find((m) => m.id === selectedId)

  function befriend(action) {
    action().catch((err) => setError(err.message))
  }

  return (
    <div className="sc-page sc-page-map">
      <SocialHeader />
      {error && <p className="sc-error sc-main">{error}</p>}

      {data && (
        <>
          <section className="sc-visit">
            <Avatar user={data.user} size={52} />
            <div>
              <h1 className="sc-h1">
                {data.relation === 'self' ? 'Senin haritan' : data.user.name + ' haritası'}
              </h1>
              {data.user.bio && <p className="sc-meta">{data.user.bio}</p>}
            </div>
            <div className="sc-visit-actions">
              {data.relation === 'none' && (
                <button className="sc-button" onClick={() => befriend(() => sendFriendRequest(userId))}>
                  Arkadaş ekle
                </button>
              )}
              {data.relation === 'received' && (
                <button className="sc-button" onClick={() => befriend(() => acceptFriendRequest(userId))}>
                  İsteği kabul et
                </button>
              )}
              {data.relation === 'self' && (
                <Link className="sc-link" to="/profile">
                  Gizlilik ayarları
                </Link>
              )}
            </div>
          </section>

          {!data.canSee ? (
            <div className="sc-main">
              <div className="sc-paper sc-locked">
                <p className="sc-locked-icon">🔒</p>
                <p>{LOCKED_TEXT[data.relation] || LOCKED_TEXT.none}</p>
              </div>
            </div>
          ) : (
            <div className="sc-map-wrap">
              <MapContainer center={[38.42, 27.14]} zoom={10} className="sc-map">
                <TileLayer attribution={MAP_TILES.attribution} url={MAP_TILES.url} maxZoom={19} />
                <FitAll memories={data.memories} />
                <KeepSelectedVisible memory={selected} />
                {data.memories.map((m) => (
                  <Marker
                    key={m.id}
                    position={[m.lat, m.lng]}
                    icon={pinIcon(m.emotion, { active: m.id === selectedId })}
                    title={m.title}
                    eventHandlers={{ click: () => setSelectedId(m.id) }}
                  />
                ))}
              </MapContainer>

              {data.memories.length === 0 && <p className="mm-status">Görebileceğin bir anı yok.</p>}

              {selected && (
                <aside className="sc-panel">
                  <SocialMemoryCard
                    key={selected.id}
                    memory={selected}
                    viewerId={viewerId}
                    onChange={reload}
                    onClose={() => setSelectedId(null)}
                  />
                </aside>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default FriendMap
