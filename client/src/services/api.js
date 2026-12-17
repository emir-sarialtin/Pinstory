// all requests to our backend go through here
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export function checkHealth() {
  return fetch(API_URL + '/api/health').then((res) => res.json())
}
