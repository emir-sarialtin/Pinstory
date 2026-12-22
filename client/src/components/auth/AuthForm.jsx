import { useState } from 'react'
import { api } from '../../services/api.js'

const ERRORS = {
  400: 'Kullanıcı adını ve şifreni kontrol et.',
  401: 'E-posta veya şifre hatalı.',
  409: 'Bu e-posta veya kullanıcı adı alınmış.',
  429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
}

// login and register are almost the same form.
// mode: 'login' | 'register'
function AuthForm({ mode, onModeChange, onSignedIn, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const register = mode === 'register'

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    api(register ? 'auth/register' : 'auth/login', 'POST', data)
      .then((result) => {
        localStorage.setItem('token', result.token)
        onSignedIn(result.user)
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
        <h2 className="font-display text-2xl">{register ? 'Kayıt ol' : 'Giriş yap'}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="-mr-3 h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
      {register && (
        <label className="grid gap-1 font-semibold">
          Kullanıcı adı
          <input
            className="field font-normal"
            name="username"
            autoComplete="username"
            minLength={3}
            maxLength={40}
            required
            autoFocus
          />
        </label>
      )}
      <label className="grid gap-1 font-semibold">
        E-posta
        <input
          className="field font-normal"
          name="email"
          type="email"
          autoComplete="email"
          required
          autoFocus={!register}
        />
      </label>
      <label className="grid gap-1 font-semibold">
        Şifre
        <input
          className="field font-normal"
          name="password"
          type="password"
          autoComplete={register ? 'new-password' : 'current-password'}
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
        {busy ? 'Bekle…' : register ? 'Kayıt ol' : 'Giriş yap'}
      </button>
      <button
        type="button"
        className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
        onClick={() => {
          setError('')
          onModeChange(register ? 'login' : 'register')
        }}
      >
        {register ? 'Zaten hesabım var' : 'Hesabım yok, kayıt ol'}
      </button>
    </form>
  )
}

export default AuthForm
