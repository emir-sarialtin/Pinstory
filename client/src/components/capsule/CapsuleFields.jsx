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

// quick choices under the opening date of a capsule
export function CapsuleShortcuts({ onPick }) {
  return (
    <div className="flex flex-wrap gap-x-5">
      {SHORTCUTS.map((s) => (
        <button
          key={s.label}
          type="button"
          className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
          onClick={() => onPick(later(s))}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}

// what only a time capsule has in the form: the rule it lives by, and who it is for.
// recipientId: null (for myself) or the id of a friend
function CapsuleFields({ id, recipientId, onRecipient }) {
  const [friends, setFriends] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let ignore = false
    getFriends()
      .then((all) => !ignore && setFriends(all.friends))
      .catch(() => !ignore && setFailed(true))
    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="cp-fields">
      <p className="cp-rule">
        <strong>Mühürlenince geri dönüş yok.</strong> Açılış zamanına kadar sen dahil kimse içini göremez ve
        değiştiremez. Vazgeçersen sadece silebilirsin.
      </p>
      <div className="grid gap-1">
        <label htmlFor={id} className="font-semibold">
          Kime?
        </label>
        <select
          id={id}
          className="field"
          value={recipientId ?? ''}
          onChange={(e) => onRecipient(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Kendime</option>
          {/* a friend who switched capsules off in the settings can not be picked */}
          {friends?.map((f) => (
            <option key={f.id} value={f.id} disabled={f.takesCapsules === false}>
              {f.name}
              {f.takesCapsules === false ? ' (kapsül almıyor)' : ''}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted">
          {failed
            ? 'Arkadaşların yüklenemedi. Şimdilik sadece kendine yapabilirsin.'
            : recipientId
              ? 'Kapsül ikinizin yörüngesinde de döner, içini sadece ikiniz açabilirsiniz.'
              : friends?.length === 0
                ? 'Arkadaş ekleyince onlara da kapsül gönderebilirsin.'
                : 'Bir arkadaşını seçersen kapsül ona da gider.'}
        </p>
      </div>
    </div>
  )
}

export default CapsuleFields
