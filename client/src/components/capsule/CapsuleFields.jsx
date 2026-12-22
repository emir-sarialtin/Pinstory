import { useEffect, useState } from 'react'
import { getFriends } from '../../services/socialApi.js'
import { today } from '../memory/memoryUtils.js'

// "2026-12-22" + 1 year -> "2027-12-22"
function later({ months }) {
  const [y, m, d] = today().split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate() // 31 January + 1 month = 28 February
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

const SHORTCUTS = [
  { label: '1 ay sonra', months: 1 },
  { label: '1 yıl sonra', months: 12 },
  { label: '5 yıl sonra', months: 60 },
]

// the "Zaman kapsülü yap" part of the form.
// value: null (a normal memory) or { opensOn, recipientId }
function CapsuleFields({ id, value, onChange, problem }) {
  const [friends, setFriends] = useState(null)
  const [failed, setFailed] = useState(false)
  const on = value !== null

  // the friend list is only needed when the box is checked
  useEffect(() => {
    if (!on) return
    let ignore = false
    getFriends()
      .then((all) => !ignore && setFriends(all.friends))
      .catch(() => !ignore && setFailed(true))
    return () => {
      ignore = true
    }
  }, [on])

  return (
    <div className={'cp-fields' + (on ? ' is-on' : '')}>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="h-5 w-5 accent-pin"
          checked={on}
          onChange={(e) => onChange(e.target.checked ? { opensOn: '', recipientId: null } : null)}
        />
        Zaman kapsülü yap
      </label>

      {on && (
        <div className="grid gap-4 pt-1">
          <p className="text-sm">
            Bu anı mühürlenir. Açılış gününe kadar sen dahil kimse içini göremez, sen de değiştiremezsin.
          </p>
          <div className="grid gap-1">
            <label htmlFor={id} className="font-semibold">
              Ne zaman açılsın? <span className="font-normal text-muted">(zorunlu)</span>
            </label>
            <input
              id={id}
              className="field"
              type="date"
              min={today()}
              value={value.opensOn}
              onChange={(e) => onChange({ ...value, opensOn: e.target.value })}
              aria-required="true"
              aria-invalid={Boolean(problem)}
              aria-describedby={id + '-problem'}
            />
            {problem && (
              <p id={id + '-problem'} className="text-sm font-medium text-pin">
                {problem}
              </p>
            )}
            <div className="flex flex-wrap gap-x-5">
              {SHORTCUTS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                  onClick={() => onChange({ ...value, opensOn: later(s) })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-1">
            <label htmlFor={id + '-to'} className="font-semibold">
              Kime?
            </label>
            <select
              id={id + '-to'}
              className="field"
              value={value.recipientId ?? ''}
              onChange={(e) => onChange({ ...value, recipientId: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Kendime</option>
              {friends?.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <p className="text-sm text-muted">
              {failed
                ? 'Arkadaşların yüklenemedi. Şimdilik sadece kendine yapabilirsin.'
                : value.recipientId
                  ? 'Zarf ikinizin haritasında da görünür, içini sadece ikiniz açabilirsiniz.'
                  : friends?.length === 0
                    ? 'Arkadaş ekleyince onlara da kapsül gönderebilirsin.'
                    : 'Bir arkadaşını seçersen zarf onun haritasına da gider.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default CapsuleFields
