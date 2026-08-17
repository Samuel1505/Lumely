import { useCallback, useEffect, useState } from 'react'
import { getPoints } from '../lib/rewards'

export function useRewardsPoints(publicKey) {
  const [points, setPoints] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!publicKey) {
      setPoints(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      setPoints(await getPoints(publicKey))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rewards points.')
    } finally {
      setLoading(false)
    }
  }, [publicKey])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { points, loading, error, refresh }
}
