import { useCallback, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import SocialHeader from '../components/social/SocialHeader.jsx'
import Avatar from '../components/social/Avatar.jsx'
import SocialMemoryCard from '../components/social/SocialMemoryCard.jsx'
import { pinIcon } from '../components/memoryMap/pinIcon.js'
import KeepSelectedVisible from '../components/memoryMap/KeepSelectedVisible.jsx'
import { acceptFriendRequest, getDemoUserId, getUserMap, sendFriendRequest } from '../services/socialApi.js'
import '../components/memoryMap/memoryMap.css'
import '../components/social/social.css'

function FitAll({ memories }) {
  const map = useMap()
  useEffect(() => {
    if (memories.length === 0) return
    if (memories.length === 1) map.setView([memories[0].lat, memories[0].lng], 12)
    else map.fitBounds(memories.map((m) => [m.lat, m.lng]), { padding: [50, 50], maxZoom: 12 })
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
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let ignore = false
    setError('')
    getUserMap(userId)
      .then((d) => !ignore && setData(d))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [userId, version])

  const viewerId = getDemoUserId()
  const selected = data && data.memories.find((m) => m.id === selectedId)

  function befriend(action) {
    action()
      .then(reload)
      .catch((err) => setError(err.message))
  }

  return (
    <div className="sc-page sc-page-map">
      <SocialHeader
        onUserChange={() => {
          setSelectedId(null)
          reload()
        }}
      />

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
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                  subdomains="abcd"
                  maxZoom={19}
                />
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
