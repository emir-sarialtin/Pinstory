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
// otherwise the logged in user's own memories and the shared ones they joined (GET /api/memories)
export function getMemories({ demo = false, token } = {}) {
  const path = demo ? '/api/memories/demo' : '/api/memories'
  const headers = token ? { Authorization: 'Bearer ' + token } : {}

  return fetch(API_URL + path, { headers }).then((res) => {
    if (!res.ok) throw new Error('memories failed: ' + res.status)
    return res.json()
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

// a short video and a still picture of it (see components/memory/videoFile.js).
// the key that comes back is saved as the photoKey of the memory
export async function uploadVideo({ file, poster }) {
  const data = new FormData()
  data.append('video', file)
  data.append('poster', poster, 'poster.jpg')
  try {
    const result = await api('videos', 'POST', data)
    return result.photoKey
  } catch (err) {
    // the texts of api() are about photos
    throw new Error(
      {
        409: 'En fazla 10 anına video ekleyebilirsin. Yenisi için eski videolardan birini kaldır.',
        413: 'Video en fazla 25 MB olabilir.',
        415: 'MP4, MOV ya da WebM video seç.',
      }[err.status] || 'Video yüklenemedi. Tekrar dene.',
    )
  }
}
