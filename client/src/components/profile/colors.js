// background colours of a profile. the server knows the same names (userController.js)
// ink + muted: text colours that can be read on that background
export const PROFILE_COLORS = {
  kagit: { label: 'Kâğıt', bg: '#f1ead6', ink: '#20323a', muted: '#54646a' },
  deniz: { label: 'Sığ deniz', bg: '#bfd8d1', ink: '#20323a', muted: '#3d5258' },
  kum: { label: 'Kum', bg: '#ead7ae', ink: '#20323a', muted: '#4e5a57' },
  gul: { label: 'Gül kurusu', bg: '#e9cbc0', ink: '#20323a', muted: '#55504f' },
  adacayi: { label: 'Adaçayı', bg: '#cfd9b8', ink: '#20323a', muted: '#47564f' },
  gece: { label: 'Gece denizi', bg: '#1f5259', ink: '#f1ead6', muted: '#bcd3cf' },
}

export function colorOf(key) {
  return PROFILE_COLORS[key] || PROFILE_COLORS.kagit
}
