import { emotionOf } from '../yearReview/emotions.js'
import { EMPTY_FILTERS, hasActiveFilter } from './memoryFilters.js'

// year / emotion / person / shared dropdowns on top of the map
function MemoryFilters({ options, filters, onChange, shown, total }) {
  function set(name, value) {
    onChange({ ...filters, [name]: value })
  }

  return (
    <div className="mm-filters">
      <label>
        <span>Yıl</span>
        <select value={filters.year} onChange={(e) => set('year', e.target.value)}>
          <option value="">Tümü</option>
          {options.years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span>Duygu</span>
        <select value={filters.emotion} onChange={(e) => set('emotion', e.target.value)}>
          <option value="">Tümü</option>
          {options.emotions.map((key) => (
            <option key={key} value={key}>
              {emotionOf(key).particle} {emotionOf(key).label}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span>Kişi</span>
        <select value={filters.person} onChange={(e) => set('person', e.target.value)}>
          <option value="">Herkes</option>
          {options.people.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span>Ortaklık</span>
        <select value={filters.shared} onChange={(e) => set('shared', e.target.value)}>
          <option value="">Tüm anılar</option>
          <option value="yes">Ortak anılar</option>
          <option value="no">Ortak olmayanlar</option>
        </select>
      </label>

      <p className="mm-count">
        {shown} / {total} anı
        {hasActiveFilter(filters) && (
          <button type="button" onClick={() => onChange(EMPTY_FILTERS)}>
            Temizle
          </button>
        )}
      </p>
    </div>
  )
}

export default MemoryFilters
