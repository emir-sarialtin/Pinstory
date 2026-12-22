import { Link, useNavigate } from 'react-router-dom'
import { Tack } from '../layout/Logo.jsx'
import ErrorDrawing from './ErrorDrawing.jsx'
import { ERROR_TEXTS } from './errorTexts.js'
import './errors.css'

// the pinned note that tells what went wrong.
// kind: 'notFound' | 'server' | 'offline' | 'forbidden' | 'crash'
// onRetry: try the request again (without it the page is loaded again)
// onClose: the note can be put away
// page: the note is the whole page, so its title is the h1
function ErrorNote({ kind, onRetry, onClose, page = false }) {
  const navigate = useNavigate()
  const texts = ERROR_TEXTS[kind]
  const Title = page ? 'h1' : 'h2'
  // these can be fixed by trying again, the others need another page
  const canRetry = kind === 'server' || kind === 'crash' || (kind === 'offline' && onRetry)

  function retry() {
    if (onRetry) onRetry()
    else window.location.reload()
  }

  return (
    <section className="er-note" role="alert">
      <Tack className="er-tack" />
      <ErrorDrawing kind={kind} />
      <p className="er-code">{texts.code}</p>
      <Title className="er-title">{texts.title}</Title>
      <p className="er-text">{texts.text}</p>
      <p className="er-hand">{texts.hand}</p>

      <div className="er-buttons">
        {canRetry && (
          <button type="button" className="btn btn-pin" onClick={retry}>
            {kind === 'crash' ? 'Sayfayı yenile' : 'Tekrar dene'}
          </button>
        )}
        {/* after a crash the whole site starts again, so this is a normal link */}
        {kind === 'crash' && (
          <a href="/" className="btn btn-card btn-line">
            Haritama dön
          </a>
        )}
        {(kind === 'notFound' || kind === 'forbidden') && (
          <Link to="/" className="btn btn-pin">
            Haritama dön
          </Link>
        )}
        {kind === 'notFound' && (
          <button type="button" className="btn btn-card btn-line" onClick={() => navigate(-1)}>
            Geri git
          </button>
        )}
        {onClose && (
          <button type="button" className="btn btn-card btn-line" onClick={onClose}>
            Notu kaldır
          </button>
        )}
      </div>
    </section>
  )
}

export default ErrorNote
