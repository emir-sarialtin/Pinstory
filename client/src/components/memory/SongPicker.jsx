import { useState } from 'react'
import { searchSongs } from '../../services/songs.js'
import { appleSong } from '../yearReview/music.js'
import SongPlayer from './SongPlayer.jsx'
import SongRow from './SongRow.jsx'

// music field of the form: write a song name and choose it, or paste a YouTube / Spotify link.
// value: the text in the box, or the link of the chosen song. kind: what the form recognized
function SongPicker({ id, value, onChange, kind, invalid }) {
  const [results, setResults] = useState(null)
  const [status, setStatus] = useState('')

  if (appleSong(value)) {
    return (
      <div className="rounded-md border border-edge p-2">
        <SongPlayer url={value}>
          <button type="button" className="btn btn-card btn-line" onClick={() => onChange('')}>
            Kaldır
          </button>
        </SongPlayer>
      </div>
    )
  }

  const isLink = kind === 'YouTube' || kind === 'Spotify'

  function search() {
    const text = value.trim()
    if (isLink) return
    if (!text) return setStatus('Önce bir şarkı adı yaz.')
    setStatus('Aranıyor…')
    setResults(null)
    searchSongs(text)
      .then((list) => {
        setResults(list)
        setStatus(list.length ? 'Sonuçlar ve önizlemeler iTunes tarafından sağlanır.' : 'Bu adla bir şarkı bulunamadı.')
      })
      .catch(() => setStatus('Arama şu an çalışmıyor. YouTube ya da Spotify bağlantısı yapıştırabilirsin.'))
  }

  function pick(song) {
    setResults(null)
    setStatus('')
    onChange(song.url)
  }

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <input
          id={id}
          className="field"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setStatus('')
          }}
          onKeyDown={(e) => {
            // enter searches the song, it should not send the whole form
            if (e.key === 'Enter') {
              e.preventDefault()
              search()
            }
          }}
          placeholder="Şarkı ya da şarkıcı adı"
          maxLength={2000}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={id + '-hint'}
        />
        <button type="button" className="btn btn-card btn-line" onClick={search} disabled={isLink}>
          Bul
        </button>
      </div>

      {results?.length > 0 && (
        <ul className="rounded-md border border-edge">
          {results.map((song) => (
            <li key={song.id} className="border-b border-shallow p-2 last:border-0">
              <SongRow song={song}>
                <button
                  type="button"
                  className="btn btn-card btn-line"
                  aria-label={song.title + ' şarkısını seç'}
                  onClick={() => pick(song)}
                >
                  Seç
                </button>
              </SongRow>
            </li>
          ))}
        </ul>
      )}

      <p id={id + '-hint'} role="status" className="text-sm text-muted">
        {status ||
          (isLink
            ? kind + ' bağlantısı tanındı.'
            : 'Adını yazıp Bul’a bas. YouTube ya da Spotify bağlantısı da yapıştırabilirsin.')}
      </p>
    </div>
  )
}

export default SongPicker
