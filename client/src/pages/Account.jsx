import { useState, useEffect } from 'react'
import { api } from '../services/api.js'
import { Link } from 'react-router-dom'
const button = 'rounded-lg bg-teal-900 text-white py-2 px-4 cursor-pointer disabled:opacity-50'
const input = 'block border border-stone-300 rounded-lg p-2 w-full mt-1'
export default function Account() {
  const [register, setRegister] = useState(false)
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(!!localStorage.getItem('token'))
  useEffect(() => {
    if (localStorage.getItem('token'))
      api('profile')
        .then(setUser)
        .catch(() => setError('Oturum açılamadı. Tekrar giriş yap.'))
        .finally(() => setBusy(false))
  }, [])
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api(
        register ? 'auth/register' : 'auth/login',
        'POST',
        Object.fromEntries(new FormData(e.currentTarget)),
      )
      localStorage.setItem('token', result.token)
      setUser(result.user)
    } catch (err) {
      setError(
        {
          401: 'E-posta veya şifre hatalı.',
          409: 'Bu e-posta veya kullanıcı adı alınmış.',
          400: 'Kullanıcı adını ve şifreni kontrol et.',
        }[err.message] || 'İşlem tamamlanamadı. Lütfen tekrar dene.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (user)
    return (
      <div className="flex flex-wrap justify-center gap-4 items-center">
        <Link className="underline" to="/profile">
          Profil
        </Link>
        <Link className="underline" to="/friends">
          Arkadaşlar
        </Link>
        <span>Merhaba, {user.username}</span>
        {user.role === 'admin' && (
          <Link className="underline" to="/admin">
            Yönetim
          </Link>
        )}
        <button
          className={button}
          onClick={() => {
            localStorage.removeItem('token')
            setUser(null)
          }}
        >
          Çıkış
        </button>
      </div>
    )
  return (
    <form onSubmit={submit} className="w-80 bg-white shadow-md rounded-xl p-6 grid gap-4 my-5">
      {register && (
        <label>
          Kullanıcı adı
          <input className={input} name="username" minLength={3} maxLength={40} required />
        </label>
      )}
      <label>
        E-posta
        <input className={input} name="email" type="email" required />
      </label>
      <label>
        Şifre
        <input
          className={input}
          type="password"
          name="password"
          minLength={8}
          placeholder="En az 8 karakter"
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className={button}>
        {register ? 'Kayıt ol' : 'Giriş yap'}
      </button>
      <button
        type="button"
        className="underline cursor-pointer"
        onClick={() => {
          setRegister(!register)
          setError('')
        }}
      >
        {register ? 'Hesabım var' : 'Hesap oluştur'}
      </button>
    </form>
  )
}

export function Admin() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    api('admin/users')
      .then(setUsers)
      .catch(() => setError('Yönetici hesabıyla giriş yapmalısın.'))
  }, [])
  async function remove(user) {
    if (!window.confirm(user.username + ' ve tüm anıları kalıcı olarak silinsin mi?')) return
    try {
      await api('admin/users/' + user.id, 'DELETE')
      setUsers((list) => list.filter((u) => u.id !== user.id))
    } catch {
      setError('Kullanıcı silinemedi.')
    }
  }
  return (
    <main className="max-w-3xl mx-auto p-6">
      <Link to="/" className="underline">
        Ana sayfa
      </Link>
      <h1 className="text-3xl my-6">Kullanıcılar</h1>
      <p role="alert">{error}</p>
      {users.map((u) => (
        <div key={u.id} className="flex justify-between gap-3 border-b py-3">
          <span>
            {u.username} · {u.email}
          </span>
          {u.role === 'admin' ? (
            'Yönetici'
          ) : (
            <button className={button} onClick={() => remove(u)}>
              Sil
            </button>
          )}
        </div>
      ))}
    </main>
  )
}
