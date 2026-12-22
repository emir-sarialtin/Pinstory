import { useState } from 'react'
import { api } from '../../services/api.js'

const ERRORS = {
  400: 'E-posta adresini kontrol et.',
  429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
  503: 'Şu an e-posta gönderemiyoruz. Biraz sonra tekrar dene.',
}

// "Şifremi unuttum": asks for the e-mail and the server sends a link to it.
// email: what was already typed in the login form
function ForgotForm({ email = '', onLogin, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('') // the address the link went to

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    api('auth/forgot', 'POST', data)
      .then(() => setSentTo(data.email))
      .catch((err) => setError(ERRORS[err.message] || 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.'))
      .finally(() => setBusy(false))
  }

  return (
    <form
      onSubmit={submit}
      className="grid w-full max-w-sm gap-4 rounded-md bg-card p-6 text-left text-ink shadow-xl"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">{sentTo ? 'Postanı kontrol et' : 'Şifremi unuttum'}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="-mr-3 h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
      {sentTo ? (
        // the same text whether the account exists or not, so nobody can find out who is a member
        <div role="status" className="grid gap-3">
          <p>
            <strong className="break-all">{sentTo}</strong> adresiyle bir hesap varsa, yeni şifre linkini oraya
            gönderdik.
          </p>
          <p className="text-sm text-muted">
            Link 30 dakika geçerli. Birkaç dakika içinde gelmezse spam klasörüne de bak.
          </p>
        </div>
      ) : (
        <>
          <p className="text-muted">Olur böyle şeyler. E-postanı yaz, sana yeni şifre için bir link gönderelim.</p>
          <label className="grid gap-1 font-semibold">
            E-posta
            <input
              className="field font-normal"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={email}
              required
              autoFocus
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-medium text-pin">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn btn-pin">
            {busy ? 'Bekle…' : 'Link gönder'}
          </button>
        </>
      )}
      <button
        type="button"
        className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
        onClick={onLogin}
      >
        Girişe dön
      </button>
    </form>
  )
}

export default ForgotForm
