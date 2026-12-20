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
