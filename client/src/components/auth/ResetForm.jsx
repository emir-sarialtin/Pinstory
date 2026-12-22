import { useState } from 'react'
import { api } from '../../services/api.js'

const ERRORS = {
  429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
}

// the page the link in the mail opens: /reset-password?token=...
function ResetForm({ token, onLogin, onForgot, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(token ? 'form' : 'expired') // form | done | expired

  function submit(e) {
    e.preventDefault()
    const { password, again } = Object.fromEntries(new FormData(e.currentTarget))
    if (password !== again) return setError('İki şifre aynı değil.')
    setBusy(true)
    setError('')
    api('auth/reset', 'POST', { token, password })
      .then(() => {
        // an old login on this browser is not kept
        localStorage.removeItem('token')
        setStep('done')
      })
      .catch((err) => {
        // 400: the link is too old, was already used or is broken
        if (err.message === '400') setStep('expired')
        else setError(ERRORS[err.message] || 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.')
        setBusy(false)
      })
  }

  const titles = { form: 'Yeni şifre', done: 'Şifren yenilendi', expired: 'Bu link artık geçersiz' }

  return (
    <form
      onSubmit={submit}
      className="grid w-full max-w-sm gap-4 rounded-md bg-card p-6 text-left text-ink shadow-xl"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">{titles[step]}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="-mr-3 h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
        >
          ✕
        </button>
      </div>
      {step === 'form' && (
        <>
          <label className="grid gap-1 font-semibold">
            Yeni şifre
            <input
              className="field font-normal"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              placeholder="En az 8 karakter"
              required
              autoFocus
            />
          </label>
          <label className="grid gap-1 font-semibold">
            Yeni şifre, bir daha
            <input
              className="field font-normal"
              name="again"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-medium text-pin">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn btn-pin">
            {busy ? 'Bekle…' : 'Şifremi yenile'}
          </button>
        </>
      )}
      {step === 'done' && (
        <>
          <p role="status">Anıların seni bekliyor. Yeni şifrenle giriş yapabilirsin.</p>
          <button type="button" className="btn btn-pin" onClick={onLogin}>
            Giriş yap
          </button>
        </>
      )}
      {step === 'expired' && (
        <>
          <p role="alert">
            Linkler 30 dakika geçerli ve yalnızca bir kez kullanılabiliyor. Yeni bir link isteyebilirsin.
          </p>
          <button type="button" className="btn btn-pin" onClick={onForgot}>
            Yeni link iste
          </button>
        </>
      )}
    </form>
  )
}

export default ResetForm
