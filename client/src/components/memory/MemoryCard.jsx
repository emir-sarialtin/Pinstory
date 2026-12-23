import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { capsuleFriend } from '../capsule/capsuleText.js'
import ShareActions from '../shared/ShareActions.jsx'
import ViewThread from '../shared/ViewThread.jsx'
import { partnersOf, sharedTitle, viewsOf } from '../shared/sharedUtils.js'
import { emotionOf } from '../yearReview/emotions.js'
import Atmosphere from './Atmosphere.jsx'
import EditMemory from './EditMemory.jsx'
import EmotionAnimation from './EmotionAnimation.jsx'
import MemoryVideo from './MemoryVideo.jsx'
import OwnerActions from './OwnerActions.jsx'
import SongPlayer from './SongPlayer.jsx'
import { useCrumple } from '../transitions/useCrumple.js'
import { currentUserId, formatDay, isOwnMemory, placeOf, tagLabel } from './memoryUtils.js'
import './memory.css'
import './memoryCard.css'

// one side of the card: the polaroid (or the note paper) with the text of one person.
// a normal memory has one side. title, place and date are the same on every side.
// order: 0 for the owner's side, 1, 2, ... for the partners, each one writes on a paper of another colour.
// children: the song and the buttons, only the side that is shown gets them.
// sound, onSound: the sound of the video, if this side has one instead of a photo
function Paper({ memory, view, shown, order, sound, onSound, children }) {
  const place = placeOf(memory)
  const friend = capsuleFriend(memory)
  const ownerSide = view.userId === memory.ownerId
  return (
    <article className={'oc-paper' + (view.photoUrl ? ' oc-polaroid' : ' oc-note') + (order ? ' oc-second oc-side-' + (((order - 1) % 5) + 1) : '')}>
      <span className="mc-tack" style={{ '--pin-color': emotionOf(view.emotion).color }} aria-hidden="true" />
      {view.videoUrl ? (
        <MemoryVideo
          src={view.videoUrl}
          poster={view.photoUrl}
          title={memory.title}
          active={shown}
          sound={shown && sound}
          onSound={onSound}
        />
      ) : (
        view.photoUrl && <img className="oc-photo" src={view.photoUrl} alt={memory.title} />
      )}

      <h2 id={shown ? 'oc-title' : undefined} className="oc-title">
        {memory.title}
      </h2>
      {view.note && <p className="oc-text">{view.note}</p>}

      {/* the people and tags were written by the owner */}
      {ownerSide && memory.people.length > 0 && <p className="oc-small">Birlikte: {memory.people.join(', ')}</p>}
      {ownerSide && memory.tags.length > 0 && <p className="oc-small">{memory.tags.map(tagLabel).join('  ')}</p>}
      {friend && <p className="oc-small">Zaman kapsülü. {friend}</p>}
      {memory.shared && <p className="oc-small oc-shared">{sharedTitle(memory)}</p>}

      <div className="oc-foot">
        <span className="oc-place">{place}</span>
        <time className="oc-date" dateTime={memory.date}>
          {formatDay(memory.date, memory.time)}
        </time>
      </div>
      {children}
    </article>
  )
}

// an opened memory: a pinned polaroid in the middle of the screen (note paper if it has no photo).
// its emotion animation plays around it, the whole screen takes the mood of the emotion
// (Atmosphere.jsx) and its song starts by itself.
// onChanged(memory) after an edit, onDeleted(id) after a delete.
// fromCapsule: it just came out of its envelope.
// guest: we are on the map of someone else, so there is nothing to change.
// children: extra buttons under the card (previous / next)
function MemoryCard({ memory, fromCapsule, guest, firstView, onClose, onChanged, onDeleted, children }) {
  const dialog = useRef()
  const [playKey, setPlayKey] = useState(0)
  const [editing, setEditing] = useState(false)
  // the video of a memory plays without sound until the user switches it on. then the song waits
  const [videoSound, setVideoSound] = useState(false)
  // after a delete the paper is crumpled first, then onDeleted runs
  const [crumpled, crumple] = useCrumple(onDeleted)
  const me = currentUserId()
  const own = isOwnMemory(memory)
  // the sample memories have no owner, they can not be changed
  const canChange = own && memory.ownerId != null && !guest
  const friend = capsuleFriend(memory)
  const received = !own && friend !== null && !guest
  // a shared memory has one more view for every partner who wrote their own side
  const views = viewsOf(memory)
  const [wanted, setWanted] = useState(() => Math.max(0, views.findIndex((v) => v.userId === (firstView ?? me))))
  const side = Math.min(wanted, views.length - 1)
  const view = views[side]
  const emotion = emotionOf(view.emotion)
  // the owner and the partners can end the sharing, each from their own map
  const canShare = memory.shared && (partnersOf(memory).some((p) => p.id === me) || canChange)

  // a partner wrote their own side (or left) while the card was open: show it
  const many = views.length > 1
  useEffect(() => {
    if (many) setWanted(Math.max(0, views.findIndex((v) => v.userId === (firstView ?? me))))
  }, [views.length])

  // turning the card over plays the animation of that side from the beginning
  const turned = useRef(false)
  useEffect(() => {
    if (turned.current) setPlayKey((key) => key + 1)
    turned.current = true
    setVideoSound(false)
  }, [side, memory.id])

  // showModal keeps the keyboard inside the card, close gives the focus back to the pin
  useLayoutEffect(() => {
    const box = dialog.current
    box.showModal()
    return () => box.close()
  }, [])

  // a click next to the card closes it
  function clickedOutside(e) {
    if (!e.target.closest('.oc-paper, .oc-bar, .sh-names, .sh-pin')) onClose()
  }

  function renderSide(sideView, index) {
    const shown = index === side
    return (
      <Paper
        memory={memory}
        view={sideView}
        shown={shown}
        order={index}
        sound={videoSound}
        onSound={setVideoSound}
      >
        {/* only one song plays. the key starts it again when another memory or side is opened */}
        {shown && sideView.musicUrl && (
          <div className="oc-song">
            <SongPlayer key={memory.id + '-' + index} url={sideView.musicUrl} autoPlay={!videoSound} />
          </div>
        )}
        {/* the owner changes the memory itself, so these are on their own side */}
        {shown && (received || (canChange && index === 0)) && (
          <OwnerActions
            memory={memory}
            onEdit={canChange ? () => setEditing(true) : undefined}
            onDeleted={crumple}
          />
        )}
        {shown && canShare && <ShareActions memory={memory} />}
      </Paper>
    )
  }

  return (
    <>
      <dialog
        ref={dialog}
        className={'oc-dialog' + (fromCapsule ? ' oc-from-capsule' : '') + (crumpled ? ' crumpled' : '')}
        aria-labelledby="oc-title"
        onCancel={(e) => {
          // Esc in a window that was opened from the card (own side, joining) is not for the card
          if (e.target !== dialog.current) return
          e.preventDefault()
          onClose()
        }}
        onClick={clickedOutside}
      >
        <Atmosphere emotion={view.emotion} />
        <button type="button" className="oc-close" onClick={onClose} aria-label="Kapat">
          ✕
        </button>

        <EmotionAnimation emotion={view.emotion} playKey={playKey}>
          {many ? (
            // the key starts the thread again when someone joins or leaves
            <ViewThread key={views.length} views={views} side={side} onSide={setWanted} me={me} renderSide={renderSide} />
          ) : (
            renderSide(view, 0)
          )}
        </EmotionAnimation>

        {((emotion.label && !emotion.onlyAtmosphere) || children) && (
          <div className="oc-bar">
            {children}
            {emotion.label && !emotion.onlyAtmosphere && (
              <button type="button" className="oc-replay" onClick={() => setPlayKey(playKey + 1)}>
                {emotion.label} animasyonunu tekrar oynat
              </button>
            )}
          </div>
        )}
      </dialog>
      {editing && (
        <EditMemory
          memory={memory}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setEditing(false)
            onChanged(saved)
          }}
        />
      )}
    </>
  )
}

export default MemoryCard
