import { useEffect, useState } from 'react'
import { api } from '../../services/api.js'
import { applySiteColor } from '../profile/colors.js'
import { updateMyProfile } from '../../services/socialApi.js'
import { Tack } from '../layout/Logo.jsx'
import '../memory/memoryCard.css'
import './register.css'

const ERRORS = {
  400: 'Bilgilerini kontrol et. Kullanıcı adında boşluk olamaz.',
  429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
}
const TAKEN = {
  username: 'Bu kullanıcı adı alınmış, başka bir tane dene.',
  email: 'Bu e-posta ile açılmış bir hesap var.',
}

// one line of the form. problem: what is wrong with it, shown under the field
function Field({ label, hint, problem, ...input }) {
  const noteId = 'su-' + input.name + '-note'
  return (
    <label className="grid content-start gap-1 font-semibold">
      {label}
      <input
        className="field su-field"
        aria-invalid={Boolean(problem)}
        aria-describedby={hint || problem ? noteId : undefined}
        {...input}
      />
      {(hint || problem) && (
        <span id={noteId} role={problem ? 'alert' : undefined} className={'su-hint' + (problem ? ' su-problem' : '')}>
          {problem || hint}
        </span>
      )}
    </label>
  )
}

// the sign up form, a yellow note that opens over the spinning globe
// onRegistered({ name, photoFailed })
function RegisterForm({ onRegistered, onLogin, onClose }) {
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [problems, setProblems] = useState({}) // field name -> what is wrong
  const [busy, setBusy] = useState(false)

  // show the chosen photo before it is uploaded
  useEffect(() => {
    if (!photo) return setPreview(null)
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  function pickPhoto(e) {
    const chosen = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (!chosen) return
    let problem = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) problem = 'JPEG, PNG veya WebP seç.'
    else if (chosen.size > 5242880) problem = 'Fotoğraf en fazla 5 MB olabilir.'
    else setPhoto(chosen)
    setProblems((old) => ({ ...old, photo: problem }))
  }

  function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    setProblems({})
    api('auth/register', 'POST', data)
      .then((result) => {
        localStorage.setItem('token', result.token)
        applySiteColor() // the colour of this account, not of whoever used the browser before
        // a photo can only be uploaded with an account, so it goes second.
        // if it fails the account is still fine
        if (!photo) return false
        return updateMyProfile({ file: photo }).then(
          () => false,
          () => true,
        )
      })
      .then((photoFailed) => onRegistered({ name: data.name.trim(), photoFailed }))
      .catch((err) => {
        setBusy(false)
        if (TAKEN[err.field]) {
          setProblems({ [err.field]: TAKEN[err.field] })
          form.elements[err.field].focus()
        } else {
          setProblems({ form: ERRORS[err.message] || 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.' })
        }
      })
  }

  return (
    <form onSubmit={submit} className="su-paper oc-note">
      <Tack className="su-tack" />
      <button type="button" onClick={onClose} aria-label="Kapat" className="su-close">
        ✕
      </button>
      <h2 className="su-title">Haritanı aç</h2>

      <div className="su-photo-side">
        {/* the whole polaroid is the file button */}
        <label className="su-polaroid">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} className="sr-only" />
          <span className="su-photo">
            {preview ? <img src={preview} alt="Seçtiğin profil fotoğrafı" /> : 'Fotoğraf ekle'}
          </span>
          <span className="su-caption" aria-hidden="true">
            {name.trim() || 'Sen'}
          </span>
        </label>
        {preview ? (
          <button type="button" className="su-link" onClick={() => setPhoto(null)}>
            Fotoğrafı kaldır
          </button>
        ) : (
          <p className={'su-hint' + (problems.photo ? ' su-problem' : '')} role={problems.photo ? 'alert' : undefined}>
            {problems.photo || 'İsteğe bağlı'}
          </p>
        )}
      </div>

      <div className="su-fields">
        <Field
          label="Adın"
          name="name"
          autoComplete="name"
          maxLength={40}
          pattern=".*\S.*"
          title="Adını yaz"
          required
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Kullanıcı adı"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          minLength={3}
          maxLength={40}
          pattern="[\p{L}\p{N}_.\-]+"
          title="Harf, rakam, nokta, tire ve alt çizgi kullanabilirsin"
          required
          hint="Arkadaşların seni bununla bulur."
          problem={problems.username}
        />
        <Field
          label="E-posta"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={120}
          required
          problem={problems.email}
        />
        <div className="relative">
          <Field
            label="Şifre"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            hint="En az 8 karakter."
          />
          <button
            type="button"
            className="su-link su-show"
            aria-pressed={showPassword}
            aria-label="Şifreyi göster"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'Gizle' : 'Göster'}
          </button>
        </div>
        <label className="su-wide grid gap-1 font-semibold">
          <span>
            Kendinden kısaca bahset <span className="font-normal">(isteğe bağlı)</span>
          </span>
          <textarea className="field su-field" name="bio" rows={2} maxLength={200} />
        </label>
        {problems.form && (
          <p role="alert" className="su-wide su-problem">
            {problems.form}
          </p>
        )}
        <div className="su-wide flex flex-wrap items-center gap-x-6 gap-y-1">
          <button disabled={busy} className="btn btn-pin">
            {busy ? 'Hesabın açılıyor…' : 'Hesabımı aç'}
          </button>
          <button type="button" className="su-link" onClick={onLogin}>
            Zaten hesabım var
          </button>
        </div>
      </div>
    </form>
  )
}

export default RegisterForm
