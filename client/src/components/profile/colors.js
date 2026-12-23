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

// for one page of somebody else (their profile, their map): style={siteStyle(their colour)}
export function siteStyle(key) {
  const color = colorOf(key)
  return { '--site-bg': color.bg, '--site-muted': color.muted }
}

// our own colour goes on the whole document. it is also kept in the browser,
// so the next visit starts with the right colour before the profile has arrived
export function applySiteColor(key) {
  const style = document.documentElement.style
  if (key === undefined) key = localStorage.getItem('site-color')
  else localStorage.setItem('site-color', key || '')
  Object.entries(siteStyle(key)).forEach(([name, value]) => style.setProperty(name, value))
}

// signing out: the page before login is always petrol
export function forgetSiteColor() {
  localStorage.removeItem('site-color')
}
