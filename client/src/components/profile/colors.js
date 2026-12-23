import { currentUserId } from '../memory/memoryUtils.js'

// background colours of the site. the user picks one in the settings, and the map,
// the list and the profile take it. the server knows the same names (userController.js).
// all of them are dark: the stars, the yellow logo and the light text can be read on each one.
// the top bar keeps its own colour. muted: the pale text colour on that background
export const SITE_COLORS = {
  petrol: { label: 'Petrol', bg: '#1f5259', muted: '#bcd3cf' },
  lacivert: { label: 'Gece laciverti', bg: '#1b2a4a', muted: '#bcc6dc' },
  murdum: { label: 'Mürdüm', bg: '#47233f', muted: '#dcc3d5' },
  orman: { label: 'Orman yeşili', bg: '#1d4632', muted: '#bdd6c6' },
  kahve: { label: 'Koyu kahve', bg: '#44302a', muted: '#dccbc1' },
}

// before, only the profile had a colour and some of them were light.
// an account that still has an old name gets the dark colour closest to it
const OLD_NAMES = { kagit: 'petrol', deniz: 'petrol', gece: 'petrol', kum: 'kahve', gul: 'murdum', adacayi: 'orman' }

export function colorName(key) {
  if (SITE_COLORS[key]) return key
  return OLD_NAMES[key] || 'petrol'
}

export function colorOf(key) {
  return SITE_COLORS[colorName(key)]
}

function siteStyle(key) {
  const color = colorOf(key)
  return { '--site-bg': color.bg, '--site-muted': color.muted }
}

// the colour is kept in the browser too, so the next visit starts with the right colour
// before the profile has arrived. it is kept under the id of the account:
// somebody else who signs in on the same computer never gets it
function storageKey() {
  const id = currentUserId()
  return id == null ? null : 'site-color-' + id
}

// the colour of the signed-in account goes on the whole document. nobody else's colour is ever shown,
// also not on the map or the profile of a friend.
// without a key: what this browser remembers for the account, petrol if nobody is signed in
export function applySiteColor(key) {
  const place = storageKey()
  if (key === undefined) key = place && localStorage.getItem(place)
  else if (place) localStorage.setItem(place, key || '')
  const style = document.documentElement.style
  Object.entries(siteStyle(key)).forEach(([name, value]) => style.setProperty(name, value))
}

// an older version kept one colour for the whole browser, whoever was signed in
localStorage.removeItem('site-color')
