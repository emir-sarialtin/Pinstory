// "2026'n" written by hand. every sign is one line of a pen (w = width of the sign),
// so it can really be written on the screen instead of just fading in
const SIGNS = {
  0: { w: 62, d: ['M32 14C14 14 8 36 8 54 8 76 18 90 31 90 46 90 54 72 54 50 54 28 46 13 30 14'] },
  1: { w: 44, d: ['M12 32C22 26 28 20 33 11 32 40 31 64 31 90'] },
  2: { w: 62, d: ['M10 34C10 18 20 11 31 12 44 13 50 24 46 38 41 56 22 72 9 88 22 84 38 84 56 88'] },
  3: { w: 58, d: ['M12 24C18 13 30 10 39 14 50 20 48 36 36 43 32 46 27 47 23 47 36 46 51 52 51 67 51 84 36 92 23 90 16 89 11 85 8 80'] },
  4: { w: 62, d: ['M36 12C30 32 20 50 8 64 22 64 40 62 57 61', 'M42 40C41 58 40 76 39 92'] },
  5: { w: 58, d: ['M48 14C38 15 28 15 19 14 17 26 15 36 14 46 28 38 50 44 50 64 50 82 34 92 20 90 14 89 10 86 7 82'] },
  6: { w: 60, d: ['M44 12C26 22 10 44 9 66 9 82 18 91 31 90 44 89 52 79 51 67 50 55 40 49 30 51 20 53 12 61 10 70'] },
  7: { w: 58, d: ['M9 17C22 18 38 17 52 14 42 38 32 64 26 91'] },
  8: { w: 60, d: ['M46 24C40 12 20 10 15 24 11 40 48 48 50 68 51 84 38 91 28 90 14 89 6 78 11 66 18 52 46 44 47 28 47 18 38 13 30 13'] },
  9: { w: 58, d: ['M48 32C46 18 34 10 22 15 10 20 8 38 16 46 26 54 44 48 49 32 50 52 46 74 36 91'] },
  '’': { w: 20, d: ['M11 8C12 14 10 20 6 26'] },
  n: { w: 52, d: ['M8 48C9 62 9 76 8 90 9 70 18 50 30 50 42 50 42 66 43 90'] },
  ı: { w: 24, d: ['M11 50C11 64 9 84 15 90'] },
  i: { w: 24, d: ['M11 50C11 64 9 84 15 90', 'M12 33l.6 .6'] },
  u: { w: 54, d: ['M8 50C7 66 6 89 20 90 32 90 40 72 41 50 40 66 40 82 47 90'] },
  ü: { w: 54, d: ['M8 50C7 66 6 89 20 90 32 90 40 72 41 50 40 66 40 82 47 90', 'M17 33l.6 .6', 'M33 32l.6 .6'] },
}

// 2026 -> "2026'n" (iki bin yirmi altın), the ending follows the last spoken word
export function yearWithEnding(year) {
  const ones = ['', 'in', 'n', 'ün', 'ün', 'in', 'n', 'n', 'in', 'un'][year % 10]
  const tens = ['in', 'un', 'n', 'un', 'ın', 'n', 'ın', 'in', 'in', 'ın'][Math.floor(year / 10) % 10]
  return year + '’' + (ones || tens)
}

function HandYear({ year }) {
  const text = yearWithEnding(year)
  let x = 6
  let at = 0.5 // seconds
  const lines = []
  ;[...text].forEach((sign, i) => {
    const { w, d } = SIGNS[sign]
    d.forEach((path, k) => {
      const short = path.length < 26
      const time = short ? 0.1 : 0.42
      lines.push(
        <path
          key={i + '-' + k}
          d={path}
          pathLength="1"
          transform={`translate(${x} ${(i % 3) * 2 - 2}) rotate(${(i % 2 ? 1 : -1) * 1.5} 30 50)`}
          style={{ animationDuration: time + 's', animationDelay: at.toFixed(2) + 's' }}
        />,
      )
      at += time + 0.04
    })
    x += w
  })

  return (
    <h1 className="fm-year">
      <span className="sr-only">{text}</span>
      <svg viewBox={`0 0 ${x + 6} 104`} aria-hidden="true">
        {lines}
      </svg>
    </h1>
  )
}

export default HandYear
