const DAY = 86400

// "az önce", "5 dakika önce", "2 gün önce", and the date after a week
export function timeAgo(isoTime) {
  const seconds = (Date.now() - new Date(isoTime)) / 1000
  if (seconds < 60) return 'az önce'
  if (seconds < 3600) return Math.floor(seconds / 60) + ' dakika önce'
  if (seconds < DAY) return Math.floor(seconds / 3600) + ' saat önce'
  if (seconds < 7 * DAY) return Math.floor(seconds / DAY) + ' gün önce'
  return new Date(isoTime).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}
