import { useCallback, useEffect, useState } from 'react'
import { server } from '../lib/stellar'

export function useBalance(publicKey) {
  const [balance, setBalance] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [unfunded, setUnfunded] = useState(false)

  const refresh = useCallback(async () => {
    if (!publicKey) {
      setBalance(null)
      return
    }
    setLoading(true)
    setError(null)
    setUnfunded(false)
    try {
      const account = await server.loadAccount(publicKey)
      const native = account.balances.find((b) => b.asset_type === 'native')
      setBalance(native ? native.balance : '0')
    } catch (err) {
      if (err?.response?.status === 404) {
        setUnfunded(true)
        setBalance(null)
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load balance.')
      }
    } finally {
      setLoading(false)
    }
  }, [publicKey])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { balance, loading, error, unfunded, refresh }
}
