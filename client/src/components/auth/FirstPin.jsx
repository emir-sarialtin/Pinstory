import { Link, useLocation } from 'react-router-dom'
import { Tack } from '../layout/Logo.jsx'
import '../memory/memoryCard.css'
import './register.css'

// right after signing up: the globe has just stopped, a pin drops and holds this note.
// so a new user does not start with an empty map
function FirstPin({ name, photoFailed, onClose }) {
  const location = useLocation()

  return (
    <div className="fp-place">
      <section className="fp-note oc-note" aria-labelledby="fp-title">
        <Tack className="su-tack fp-tack" />
        <p className="fp-hello">Hoş geldin {name}!</p>
        <h2 id="fp-title" className="fp-title">
          İlk anını iğnele
        </h2>
        <p className="fp-text">Aklına ilk gelen anı nerede geçti? Yerini seç, raptiyesi haritanda dursun.</p>
        {photoFailed && (
          <p role="alert" className="fp-text su-problem">
            Hesabın açıldı ama fotoğrafın yüklenemedi. Profil sayfandan tekrar ekleyebilirsin.
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link to="/add" state={{ behind: location }} className="btn btn-card">
            İlk anımı ekle
          </Link>
          <button type="button" className="su-link" onClick={onClose}>
            Önce küreye bakayım
          </button>
        </div>
      </section>
    </div>
  )
}

export default FirstPin
