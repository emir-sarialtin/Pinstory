// small helpers shared by the memory card, form, list and detail pages
import { appleSong, spotifyPath, youtubeId } from '../yearReview/music.js'

export const PRIVACY = {
  private: '🔒 Sadece ben',
  friends: '👥 Arkadaşlar',
  public: '🌍 Herkese açık',
}

// tags the year review gives special captions to (server/src/services/yearReview.js)
export const SUGGESTED_TAGS = ['mezuniyet', 'dogum-gunu', 'kutlama', 'gezi', 'okul', 'veda', 'vefat']

export function formatDate(isoDate, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', options)
}

export function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

// the text of a memory: more letters do not fit on the card (the server checks the same number)
export const NOTE_MAX = 500

// the oldest day a memory can have: 100 years ago
export function oldestDay() {
  const day = today()
  return Number(day.slice(0, 4)) - 100 + day.slice(4)
}

// "24 Aralık 2026", and with an hour "24 Aralık 2026, 18:30"
export function formatDay(isoDate, time) {
  return formatDate(isoDate) + (time ? ', ' + time : '')
}

// "Malatya, Battalgazi, Malatya" -> "Malatya, Battalgazi"
export function placeOf(memory) {
  return [...new Set([memory.placeName, memory.district, memory.city].filter(Boolean))].join(', ')
}

// id of the signed-in user, read from the token (only to decide which buttons to show;
// the server checks ownership itself)
export function currentUserId() {
  const token = localStorage.getItem('token')
  if (!token) return null
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).id
  } catch {
    return null
  }
}

export function isOwnMemory(memory) {
  const me = currentUserId()
  return me != null && (memory.ownerId == null || memory.ownerId === me)
}

// "Yağmur" -> "yagmur", so a search also works without turkish letters
export function plainText(text) {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
}

// "Doğum günü" / "dogum gunu" / "#dogum-gunu" -> "dogum-gunu"
export function normalizeTag(text) {
  return plainText(text.trim().replace(/^#/, ''))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function tagLabel(tag) {
  return '#' + tag
}

// links are often copied without https://, the server wants it
export function fullLink(text) {
  const link = text.trim()
  if (!link) return ''
  return 'https://' + link.replace(/^https?:\/\//i, '')
}

export function musicKind(url) {
  if (!url) return null
  if (appleSong(url)) return 'iTunes'
  if (youtubeId(url)) return 'YouTube'
  if (spotifyPath(url)) return 'Spotify'
  return 'invalid'
}
