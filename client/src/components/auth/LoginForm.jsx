import { useState } from 'react'
import { api } from '../../services/api.js'
import { applySiteColor } from '../profile/colors.js'

const ERRORS = {
  400: 'E-postanı ve şifreni kontrol et.',
  401: 'E-posta veya şifre hatalı.',
  429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
}

// login form. signing up has its own one, RegisterForm.jsx
// onForgot(email): "Şifremi unuttum", with the e-mail that is already typed
function LoginForm({ onRegister, onForgot, onSignedIn, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    api('auth/login', 'POST', data)
      .then((result) => {
        localStorage.setItem('token', result.token)
        applySiteColor() // the colour of this account, not of whoever used the browser before
        onSignedIn()
      })
      .catch((err) => {
        setError(ERRORS[err.message] || 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.')
        setBusy(false)
      })
  }

  return (
    <form
      onSubmit={submit}
      className="grid w-full max-w-sm gap-4 rounded-md bg-card p-6 text-left text-ink shadow-xl"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Giriş yap</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="-mr-3 h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
      <label className="grid gap-1 font-semibold">
        E-posta
        <input
          className="field font-normal"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus
        />
      </label>
      <label className="grid gap-1 font-semibold">
        Şifre
        <input
          className="field font-normal"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={8}
          placeholder="En az 8 karakter"
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-pin">
          {error}
        </p>
      )}
      <button disabled={busy} className="btn btn-pin">
        {busy ? 'Bekle…' : 'Giriş yap'}
      </button>
      <div className="grid">
        <button
          type="button"
          className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
          onClick={(e) => onForgot(e.currentTarget.form.email.value)}
        >
          Şifremi unuttum
        </button>
        <button
          type="button"
          className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
          onClick={onRegister}
        >
          Hesabım yok, kayıt ol
        </button>
      </div>
    </form>
  )
}

export default LoginForm
