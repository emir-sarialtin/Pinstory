export const PRIVACY_OPTIONS = [
  { value: 'public', label: '🌍 Herkese açık' },
  { value: 'friends', label: '👥 Arkadaşlar' },
  { value: 'private', label: '🔒 Sadece ben' },
]

export function privacyLabel(value) {
  const option = PRIVACY_OPTIONS.find((o) => o.value === value)
  return option ? option.label : value
}

export function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}
