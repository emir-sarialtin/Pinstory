// the pushpin next to the name, same drawing is used for the pins on the globe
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

function Logo() {
  return (
    <span className="inline-flex items-center gap-[0.3em] font-display leading-none">
      <Tack className="h-[1.1em] w-auto" />
      Pinstory
    </span>
  )
}

export default Logo
