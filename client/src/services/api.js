// all requests to our backend go through here
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export function checkHealth() {
  return fetch(API_URL + '/api/health').then((res) => res.json())
}

// year review of the logged in user, or demo data (no login needed)
export function getYearReview(year, { demo = false, token } = {}) {
  const path = demo ? '/api/year-review/demo/' + year : '/api/year-review/' + year
  const headers = token ? { Authorization: 'Bearer ' + token } : {}

  return fetch(API_URL + path, { headers }).then((res) => {
    if (!res.ok) throw new Error('year review failed: ' + res.status)
    return res.json()
  })
}

// the years that have memories, newest first: [{ year, count }]
export function getYears({ demo = false, token } = {}) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {}

  return fetch(API_URL + (demo ? '/api/year-review/demo' : '/api/year-review'), { headers }).then((res) => {
    if (!res.ok) throw new Error('years failed: ' + res.status)
    return res.json()
  })
}

// memories for the map. demo = sample data from the server (no login needed);
// otherwise the logged in user's own memories (GET /api/memories, comes with issue #8)
export function getMemories({ demo = false, token } = {}) {
  const path = demo ? '/api/memories/demo' : '/api/memories'
  const headers = token ? { Authorization: 'Bearer ' + token } : {}

  return fetch(API_URL + path, { headers }).then((res) => {
    if (!res.ok) throw new Error('memories failed: ' + res.status)
    return res.json().then(async (list) => {
      if (demo) return list
      const rows = await api('memories/participation')
      const pins = new Map(list.map((m) => [m.id, m]))
      for (const r of rows)
        if (r.kind === 'shared' && r.approved && !pins.has(r.memory.id)) pins.set(r.memory.id, r.memory)
      return [...pins.values()]
    })
  })
}

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token')
  const response = await fetch(API_URL + '/api/' + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
  })
  if (!response.ok) {
    if (path.startsWith('auth/')) {
      const { field } = await response.json().catch(() => ({}))
      throw Object.assign(new Error(String(response.status)), { field })
    }
    if (response.status === 401) {
      localStorage.removeItem('token')
      window.location.replace('/')
    }
    // status: for the forms that want to say something more exact
    throw Object.assign(
      new Error(
        {
          404: 'Kayıt bulunamadı veya erişim kapalı.',
          409: 'Bu istek zaten mevcut.',
          415: 'JPEG, PNG veya WebP seç.',
          413: 'Fotoğraf en fazla 5 MB olabilir.',
          429: 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.',
        }[response.status] || 'İşlem tamamlanamadı. Tekrar dene.',
      ),
      { status: response.status },
    )
  }
  if (response.headers.get('content-type')?.includes('application/json')) return response.json()
}

export async function uploadPhoto(file) {
  if (file.size > 5242880) throw new Error('Fotoğraf 5 MB sınırını aşıyor.')
  const data = new FormData()
  data.append('photo', file)
  const result = await api('photos', 'POST', data)
  return result.photoKey
}
