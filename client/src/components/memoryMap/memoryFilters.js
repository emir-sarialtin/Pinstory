// filter helpers for the memory map and the list (plain functions, no react)
import { plainText } from '../memory/memoryUtils.js'

export const EMPTY_FILTERS = { name: '', year: '', month: '', emotion: '', person: '', tag: '' }

export const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
]

// which years / emotions / people / tags exist in the data, for the filter dropdowns
export function getFilterOptions(memories) {
  const years = new Set()
  const emotions = new Set()
  const people = new Set()
  const tags = new Set()

  memories.forEach((m) => {
    years.add(m.date.slice(0, 4))
    if (m.emotion) emotions.add(m.emotion)
    m.people.forEach((p) => people.add(p))
    m.tags.forEach((t) => tags.add(t))
  })

  return {
    years: [...years].sort().reverse(),
    emotions: [...emotions],
    people: [...people].sort((a, b) => a.localeCompare(b, 'tr')),
    tags: [...tags].sort(),
  }
}

// the name is searched in the title and in the people
function hasName(memory, name) {
  return [memory.title, ...memory.people].some((text) => plainText(text).includes(name))
}

// an empty filter value means "all"
export function filterMemories(memories, filters) {
  const name = plainText(filters.name.trim())
  return memories.filter(
    (m) =>
      (!name || hasName(m, name)) &&
      (!filters.year || m.date.startsWith(filters.year)) &&
      (!filters.month || m.date.slice(5, 7) === filters.month) &&
      (!filters.tag || m.tags.includes(filters.tag)) &&
      (!filters.emotion || m.emotion === filters.emotion) &&
      (!filters.person || m.people.includes(filters.person))
  )
}

export function hasActiveFilter(filters) {
  return Object.values(filters).some((value) => value.trim())
}
