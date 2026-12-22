import { useState } from 'react'
import { emotionOf } from '../yearReview/emotions.js'
import { EMPTY_FILTERS, MONTHS, hasActiveFilter } from '../memoryMap/memoryFilters.js'
import { tagLabel } from '../memory/memoryUtils.js'

function Choice({ label, all, value, onChange, children }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={'nl-select' + (value ? ' is-set' : '')}
    >
      <option value="">{all}</option>
      {children}
    </select>
  )
}

// search by name + tag, emotion and date. on phones the menus open with a button
function ListFilters({ options, filters, onChange, shown, total }) {
  const [open, setOpen] = useState(false)
  const active = hasActiveFilter(filters)
  const set = (name) => (value) => onChange({ ...filters, [name]: value })

  return (
    <div role="search" className="mx-auto flex max-w-[1080px] flex-wrap items-center gap-2 px-4 py-2">
      <input
        type="search"
        value={filters.name}
        onChange={(e) => set('name')(e.target.value)}
        placeholder="İsimle ara"
        aria-label="Anı ya da kişi adıyla ara"
        className="field nl-search"
      />
      <button
        type="button"
        className="btn btn-card btn-line sm:hidden!"
        aria-expanded={open}
        aria-controls="nl-menus"
        onClick={() => setOpen(!open)}
      >
        Filtrele{active && ' (açık)'}
      </button>
      <div
        id="nl-menus"
        className={(open ? 'grid' : 'hidden') + ' w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-1'}
      >
        <Choice label="Etiket" all="Tüm etiketler" value={filters.tag} onChange={set('tag')}>
          {options.tags.map((t) => (
            <option key={t} value={t}>
              {tagLabel(t)}
            </option>
          ))}
        </Choice>
        <Choice label="Duygu" all="Tüm duygular" value={filters.emotion} onChange={set('emotion')}>
          {options.emotions.map((key) => (
            <option key={key} value={key}>
              {emotionOf(key).label}
            </option>
          ))}
        </Choice>
        <Choice label="Yıl" all="Tüm yıllar" value={filters.year} onChange={set('year')}>
          {options.years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </Choice>
        <Choice label="Ay" all="Tüm aylar" value={filters.month} onChange={set('month')}>
          {MONTHS.map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, '0')}>
              {name}
            </option>
          ))}
        </Choice>
      </div>
      <p role="status" className={'text-sm text-muted' + (active ? ' flex items-center gap-3' : ' sr-only')}>
        {shown} / {total} anı
        {active && (
          <button
            type="button"
            className="min-h-11 cursor-pointer font-semibold text-sea underline underline-offset-4"
            onClick={() => onChange(EMPTY_FILTERS)}
          >
            Temizle
          </button>
        )}
      </p>
    </div>
  )
}

export default ListFilters
