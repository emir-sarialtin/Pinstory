import { useState, useEffect } from 'react'
import { api } from '../services/api.js'
import { Link } from 'react-router-dom'
const button = 'rounded-lg bg-teal-900 text-white py-2 px-4 cursor-pointer disabled:opacity-50'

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
