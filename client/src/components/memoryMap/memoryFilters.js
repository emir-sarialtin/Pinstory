// filter helpers for the memory map and the list (plain functions, no react)
import { normalizeTag, plainText } from '../memory/memoryUtils.js'

// shared: 'yes' = only shared memories ("ortak anı"), 'no' = only the ones that are not shared
export const EMPTY_FILTERS = { name: '', year: '', month: '', emotion: '', person: '', tag: '', shared: '' }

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

// which years / emotions / people exist in the data, for the filter dropdowns
export function getFilterOptions(memories) {
  const years = new Set()
  const emotions = new Set()
  const people = new Set()

  memories.forEach((m) => {
    years.add(m.date.slice(0, 4))
    if (m.emotion) emotions.add(m.emotion)
    m.people.forEach((p) => people.add(p))
  })

  return {
    years: [...years].sort().reverse(),
    emotions: [...emotions],
    people: [...people].sort((a, b) => a.localeCompare(b, 'tr')),
  }
}

// the name is searched in the title and in the people
function hasName(memory, name) {
  return [memory.title, ...memory.people].some((text) => plainText(text).includes(name))
}

// the start of the tag is enough, so the list already follows while typing.
// "Doğum günü" and "#dogum-gunu" find the same tag
export function hasTag(memory, text) {
  const tag = normalizeTag(text)
  return memory.tags.some((t) => t.startsWith(tag))
}

// an empty filter value means "all"
export function filterMemories(memories, filters) {
  const name = plainText(filters.name.trim())
  return memories.filter(
    (m) =>
      (!name || hasName(m, name)) &&
      (!filters.year || m.date.startsWith(filters.year)) &&
      (!filters.month || m.date.slice(5, 7) === filters.month) &&
      (!normalizeTag(filters.tag) || hasTag(m, filters.tag)) &&
      (!filters.emotion || m.emotion === filters.emotion) &&
      (!filters.person || m.people.includes(filters.person)) &&
      (!filters.shared || Boolean(m.shared) === (filters.shared === 'yes'))
  )
}

export function hasActiveFilter(filters) {
  return Object.values(filters).some((value) => value.trim())
}
