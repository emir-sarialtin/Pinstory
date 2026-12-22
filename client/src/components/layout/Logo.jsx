import logoOnLight from '../../assets/logo/logo-light-bg.svg'
import logoOnDark from '../../assets/logo/logo-dark-bg.svg'

// the pushpin drawing that is used for the pins on the cards
export function Tack({ className }) {
  return (
    <svg viewBox="0 0 26 34" className={className} aria-hidden="true">
      <path d="M13 19v14" stroke="#4b5a5f" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="13" cy="18" rx="8" ry="3.5" fill="#8f231c" />
      <path d="M8 9h10l1.5 9h-13z" fill="#a92c23" />
      <ellipse cx="13" cy="8" rx="9" ry="6" fill="#c2352b" />
      <ellipse cx="10.5" cy="6" rx="3.5" ry="1.8" fill="#ec8a7c" />
    </svg>
  )
}

// the logo comes in two colors: dark text for light pages, yellow text for dark pages
// to change one of them, only the file here has to be swapped
const FILES = { light: logoOnLight, dark: logoOnDark }

// on: 'light' or 'dark', the background the logo sits on
// the size follows the font size of the parent, like the old text logo did
function Logo({ on = 'light' }) {
  return <img src={FILES[on]} alt="PinStory" className="inline-block h-[2em] w-auto max-w-full" />
}

export default Logo
