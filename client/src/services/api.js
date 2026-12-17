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
