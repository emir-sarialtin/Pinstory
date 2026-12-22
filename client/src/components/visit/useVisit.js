import { useCallback, useEffect, useState } from 'react'
import { getUserMap } from '../../services/socialApi.js'

// the map of someone else, as far as we may see it. userId = null: we are on our own map.
// gives { data, error, reload }. data is null until the map of this user has arrived
export function useVisit(userId) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(null) // { userId, text }
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!userId) return
    let ignore = false
    getUserMap(userId)
      .then((map) => {
        if (ignore) return
        setData(map)
        setFailed(null)
      })
      .catch((err) => !ignore && setFailed({ userId, text: err.message }))
    return () => {
      ignore = true
    }
  }, [userId, version])

  // the friendship with this person changed, here or in the navbar
  useEffect(() => {
    const onChange = (e) => e.detail === userId && reload()
    window.addEventListener('friends-changed', onChange)
    return () => window.removeEventListener('friends-changed', onChange)
  }, [userId, reload])

  // the old map stays in the state while the next one loads, so check whose it is
  return {
    data: data?.user.id === userId ? data : null,
    error: failed?.userId === userId ? failed.text : '',
    reload,
  }
}
