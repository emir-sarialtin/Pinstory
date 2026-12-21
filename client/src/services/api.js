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

// memories for the map. demo = sample data from the server (no login needed);
// otherwise the logged in user's own memories (GET /api/memories, comes with issue #8)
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
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(String(response.status))
  if (response.status !== 204) return response.json()
}
