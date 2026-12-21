// filter helpers for the memory map (plain functions, no react)

export const EMPTY_FILTERS = { year: '', emotion: '', person: '' }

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

// an empty filter value means "all"
export function filterMemories(memories, filters) {
  return memories.filter(
    (m) =>
      (!filters.year || m.date.startsWith(filters.year)) &&
      (!filters.emotion || m.emotion === filters.emotion) &&
      (!filters.person || m.people.includes(filters.person))
  )
}

export function hasActiveFilter(filters) {
  return Boolean(filters.year || filters.emotion || filters.person)
}
