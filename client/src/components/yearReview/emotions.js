// name and color of each emotion.
// onlyAtmosphere: it has no animation around the card yet, only the mood of the whole screen
export const EMOTIONS = {
  nostalji: { label: 'Nostalji', color: '#b08d57', particle: '🍂' },
  mutluluk: { label: 'Mutluluk', color: '#f2b134', particle: '🎉' },
  huzun: { label: 'Hüzün', color: '#6b8bb5', particle: '💧' },
  ask: { label: 'Aşk', color: '#d9546e', particle: '❤️' },
  heyecan: { label: 'Heyecan', color: '#e8743b', particle: '✨' },
  huzur: { label: 'Huzur', color: '#7aa37a', particle: '🍃' },
  gurur: { label: 'Gurur', color: '#c9a65a', particle: '🌅', onlyAtmosphere: true },
  korku: { label: 'Korku', color: '#3d4a5c', particle: '🔦', onlyAtmosphere: true },
}

export const DEFAULT_EMOTION = { label: '', color: '#a0846a', particle: '📍' }

export function emotionOf(key) {
  return EMOTIONS[key] || DEFAULT_EMOTION
}
